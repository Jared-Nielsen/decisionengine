# ── DecisionEngine Portal — Prototype Stack ───────────────────────────────────
# Terraform mirror of main.bicep. Single subscription / single resource group.
# Per-project separation is by Container Apps revision + ADX database + SQL DB.
# ──────────────────────────────────────────────────────────────────────────────

terraform {
  required_version = ">= 1.8"
  required_providers {
    azurerm    = { source = "hashicorp/azurerm",    version = "~> 3.110" }
    azapi      = { source = "Azure/azapi",          version = "~> 1.13" }
    azuread    = { source = "hashicorp/azuread",    version = "~> 2.50" }
    random     = { source = "hashicorp/random",     version = "~> 3.6" }
  }
}

provider "azurerm" {
  features {}
}

# ── Inputs ────────────────────────────────────────────────────────────────────

variable "slug"                { type = string  default = "depproto" }
variable "location"            { type = string  default = "eastus2" }
variable "environment"         { type = string  default = "dev" }
variable "admin_principal_id"  { type = string }
variable "enable_gpu_pool"     { type = bool    default = false }
variable "enable_openai"       { type = bool    default = true }

locals {
  tags = {
    Workload    = "DecisionEngine"
    Environment = var.environment
    ManagedBy   = "iac-generator-d30"
  }
  sql_databases = [
    "ipwatcher",       # IP Watcher inventory + scores
    "taggap",          # Tag Gap Analyzer master + sites
    "assetlifecycle",  # Asset master, forecast runs
    "dlda",            # Driver dispatch state
    "patchdesk",       # Patch windows, approvals, CHGs
  ]
}

resource "random_string" "suffix" {
  length  = 6
  upper   = false
  special = false
}

resource "azurerm_resource_group" "rg" {
  name     = "rg-${var.slug}-${var.environment}"
  location = var.location
  tags     = local.tags
}

# ── 1. Shell + SPA hosting ────────────────────────────────────────────────────

resource "azurerm_static_web_app" "spa" {
  name                = "swa-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = "eastus2"
  sku_tier            = "Standard"
  sku_size            = "Standard"
  tags                = local.tags
}

resource "azurerm_cdn_frontdoor_profile" "fd" {
  name                = "fd-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  sku_name            = "Standard_AzureFrontDoor"
  tags                = local.tags
}

# ── 2. Identity + secrets ─────────────────────────────────────────────────────

resource "azurerm_log_analytics_workspace" "law" {
  name                = "log-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  sku                 = "PerGB2018"
  retention_in_days   = 30
  tags                = local.tags
}

resource "azurerm_application_insights" "appi" {
  name                = "appi-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  workspace_id        = azurerm_log_analytics_workspace.law.id
  application_type    = "web"
  tags                = local.tags
}

data "azurerm_client_config" "current" {}

resource "azurerm_key_vault" "kv" {
  name                       = "kv-${var.slug}-${var.environment}-${random_string.suffix.result}"
  resource_group_name        = azurerm_resource_group.rg.name
  location                   = azurerm_resource_group.rg.location
  tenant_id                  = data.azurerm_client_config.current.tenant_id
  sku_name                   = "standard"
  enable_rbac_authorization  = true
  soft_delete_retention_days = 7
  tags                       = local.tags
}

# ── 3. Container Apps environment with workload profiles ──────────────────────
# Consumption + D4 (asset/iac) + F4 (PdM solver) + F8 (DLDA dispatch).

resource "azurerm_container_app_environment" "cae" {
  name                       = "cae-${var.slug}-${var.environment}"
  resource_group_name        = azurerm_resource_group.rg.name
  location                   = azurerm_resource_group.rg.location
  log_analytics_workspace_id = azurerm_log_analytics_workspace.law.id
  tags                       = local.tags

  workload_profile { name = "Consumption" workload_profile_type = "Consumption" }

  workload_profile {
    name                  = "d4-general"
    workload_profile_type = "D4"
    minimum_count         = 0
    maximum_count         = 3
  }

  workload_profile {
    name                  = "f4-solver"
    workload_profile_type = "F4"
    minimum_count         = 0
    maximum_count         = 3
  }

  workload_profile {
    name                  = "f8-dispatch"
    workload_profile_type = "F8"
    minimum_count         = 0
    maximum_count         = 2
  }
}

# ── 4. Azure Data Explorer — shared cluster, two databases ────────────────────

resource "azurerm_kusto_cluster" "adx" {
  name                = "kusto${var.slug}${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  tags                = local.tags

  sku {
    name     = var.environment == "prod" ? "Standard_D11_v2" : "Dev(No SLA)_Standard_E2a_v4"
    capacity = var.environment == "prod" ? 2 : 1
  }

  identity { type = "SystemAssigned" }
}

resource "azurerm_kusto_database" "adx_compressor" {
  name                = "db_compressor"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  cluster_name        = azurerm_kusto_cluster.adx.name
  hot_cache_period    = "P7D"
  soft_delete_period  = "P30D"
}

resource "azurerm_kusto_database" "adx_evo" {
  name                = "db_evo"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  cluster_name        = azurerm_kusto_cluster.adx.name
  hot_cache_period    = "P7D"
  soft_delete_period  = "P30D"
}

# ── 5. Azure SQL — shared logical server, one DB per OLTP project ─────────────

resource "azurerm_mssql_server" "sql" {
  name                          = "sql-${var.slug}-${var.environment}-${random_string.suffix.result}"
  resource_group_name           = azurerm_resource_group.rg.name
  location                      = azurerm_resource_group.rg.location
  version                       = "12.0"
  minimum_tls_version           = "1.2"
  public_network_access_enabled = true   # tighten in prod via private endpoint
  tags                          = local.tags

  azuread_administrator {
    login_username              = "depproto-admin"
    object_id                   = var.admin_principal_id
    azuread_authentication_only = true
  }
}

resource "azurerm_mssql_database" "db" {
  for_each            = toset(local.sql_databases)
  name                = each.key
  server_id           = azurerm_mssql_server.sql.id
  sku_name            = "GP_S_Gen5_2"
  min_capacity        = 0.5
  auto_pause_delay_in_minutes = 60
  max_size_gb         = 32
  storage_account_type = "Local"
  tags                = local.tags
}

# ── 6. Cosmos DB Gremlin — EVO knowledge graph ────────────────────────────────

resource "azurerm_cosmosdb_account" "cosmos" {
  name                = "cosmos-${var.slug}-${var.environment}-${random_string.suffix.result}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  offer_type          = "Standard"
  kind                = "GlobalDocumentDB"
  capabilities { name = "EnableGremlin" }
  consistency_policy { consistency_level = "Session" }
  geo_location { location = azurerm_resource_group.rg.location, failover_priority = 0 }
  tags                = local.tags
}

# ── 7. Event Hubs — EVO ingest + PdM telemetry stream ─────────────────────────

resource "azurerm_eventhub_namespace" "evh" {
  name                = "evh-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  sku                 = "Standard"
  capacity            = 1
  auto_inflate_enabled    = true
  maximum_throughput_units = 4
  tags                = local.tags
}

resource "azurerm_eventhub" "compressor" {
  name                = "compressor-telemetry"
  namespace_name      = azurerm_eventhub_namespace.evh.name
  resource_group_name = azurerm_resource_group.rg.name
  partition_count     = 4
  message_retention   = 1
}

resource "azurerm_eventhub" "evo" {
  name                = "evo-ingest"
  namespace_name      = azurerm_eventhub_namespace.evh.name
  resource_group_name = azurerm_resource_group.rg.name
  partition_count     = 4
  message_retention   = 1
}

# ── 8. Search + cache ─────────────────────────────────────────────────────────

resource "azurerm_search_service" "search" {
  name                = "srch-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  sku                 = "standard"
  replica_count       = 1
  partition_count     = 1
  tags                = local.tags
}

resource "azurerm_redis_cache" "redis" {
  name                = "redis-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  sku_name            = "Basic"
  family              = "C"
  capacity            = 1
  minimum_tls_version = "1.2"
  tags                = local.tags
}

# ── 9. Storage — blueprints, 3D twin assets, report exports ───────────────────

resource "azurerm_storage_account" "st" {
  name                            = "st${var.slug}${var.environment}${random_string.suffix.result}"
  resource_group_name             = azurerm_resource_group.rg.name
  location                        = azurerm_resource_group.rg.location
  account_tier                    = "Standard"
  account_replication_type        = "LRS"
  min_tls_version                 = "TLS1_2"
  allow_nested_items_to_be_public = false
  tags                            = local.tags
}

# ── 10. AI — OpenAI + Speech ──────────────────────────────────────────────────

resource "azurerm_cognitive_account" "openai" {
  count               = var.enable_openai ? 1 : 0
  name                = "oai-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = "eastus2"
  kind                = "OpenAI"
  sku_name            = "S0"
  custom_subdomain_name = "oai-${var.slug}-${var.environment}"
  tags                = local.tags
}

resource "azurerm_cognitive_deployment" "gpt" {
  count                = var.enable_openai ? 1 : 0
  name                 = "gpt-4o-mini"
  cognitive_account_id = azurerm_cognitive_account.openai[0].id
  model {
    format  = "OpenAI"
    name    = "gpt-4o-mini"
    version = "2024-07-18"
  }
  sku { name = "GlobalStandard", capacity = 50 }
}

resource "azurerm_cognitive_account" "speech" {
  name                = "spch-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  kind                = "SpeechServices"
  sku_name            = "S0"
  tags                = local.tags
}

# ── 11. Azure ML — entity matching, optional T4 GPU pool ──────────────────────

resource "azurerm_machine_learning_workspace" "mlw" {
  name                    = "mlw-${var.slug}-${var.environment}"
  resource_group_name     = azurerm_resource_group.rg.name
  location                = azurerm_resource_group.rg.location
  application_insights_id = azurerm_application_insights.appi.id
  key_vault_id            = azurerm_key_vault.kv.id
  storage_account_id      = azurerm_storage_account.st.id
  identity { type = "SystemAssigned" }
  tags                    = local.tags
}

resource "azurerm_machine_learning_compute_cluster" "gpu" {
  count                         = var.enable_gpu_pool ? 1 : 0
  name                          = "gpu-t4"
  location                      = azurerm_resource_group.rg.location
  vm_priority                   = "Dedicated"
  vm_size                       = "Standard_NC4as_T4_v3"
  machine_learning_workspace_id = azurerm_machine_learning_workspace.mlw.id

  scale_settings {
    min_node_count                       = 0
    max_node_count                       = 1
    scale_down_nodes_after_idle_duration = "PT15M"
  }
}

# ── 12. PatchDesk — Logic Apps Standard (WS1) ─────────────────────────────────

resource "azurerm_service_plan" "logic_asp" {
  name                = "asp-logic-${var.slug}-${var.environment}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  os_type             = "Windows"
  sku_name            = "WS1"
  tags                = local.tags
}

resource "azurerm_logic_app_standard" "patchdesk" {
  name                       = "logic-patchdesk-${var.environment}"
  resource_group_name        = azurerm_resource_group.rg.name
  location                   = azurerm_resource_group.rg.location
  app_service_plan_id        = azurerm_service_plan.logic_asp.id
  storage_account_name       = azurerm_storage_account.st.name
  storage_account_access_key = azurerm_storage_account.st.primary_access_key
  identity { type = "SystemAssigned" }
  tags                       = local.tags

  app_settings = {
    APP_KIND                    = "workflowApp"
    FUNCTIONS_EXTENSION_VERSION = "~4"
    FUNCTIONS_WORKER_RUNTIME    = "node"
  }
}

# ── Outputs ───────────────────────────────────────────────────────────────────

output "static_web_app_hostname"    { value = azurerm_static_web_app.spa.default_host_name }
output "container_env_id"           { value = azurerm_container_app_environment.cae.id }
output "adx_cluster_uri"            { value = azurerm_kusto_cluster.adx.uri }
output "sql_server_fqdn"            { value = azurerm_mssql_server.sql.fully_qualified_domain_name }
output "cosmos_gremlin_endpoint"    { value = azurerm_cosmosdb_account.cosmos.endpoint }
output "eventhub_namespace"         { value = azurerm_eventhub_namespace.evh.name }
output "search_endpoint"            { value = "https://${azurerm_search_service.search.name}.search.windows.net" }
output "openai_endpoint"            { value = var.enable_openai ? azurerm_cognitive_account.openai[0].endpoint : "" }
output "ml_workspace_name"          { value = azurerm_machine_learning_workspace.mlw.name }
