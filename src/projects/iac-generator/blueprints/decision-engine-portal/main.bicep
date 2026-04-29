// ── DecisionEngine Portal — Prototype Stack ────────────────────────────────────
// Backs the 8 sub-projects (compressor-pdm, ip-watcher, tag-gap, asset-lifecycle,
// iac-generator, dlda, patching-scheduler, evo) with the minimum set of Azure
// resources needed for the prototypes to read as "real" rather than demo.
//
// Targets a single subscription / single resource group. Per-project workload
// separation is by Container Apps revision + ADX database + SQL DB, not by RG.
// ──────────────────────────────────────────────────────────────────────────────

targetScope = 'resourceGroup'

@description('Short slug used in resource names. 2–10 chars, lowercase.')
@minLength(2)
@maxLength(10)
param slug string = 'depproto'

@description('Primary Azure region.')
param location string = resourceGroup().location

@description('Environment tag. Drives auto-pause / scale-to-zero behaviour.')
@allowed([ 'dev', 'test', 'prod' ])
param environment string = 'dev'

@description('Tenant for Entra ID auth.')
param tenantId string = subscription().tenantId

@description('Object ID of the human / SP that should get data-plane RBAC for prototyping.')
param adminPrincipalId string

@description('Enable the GPU pool used by EVO entity-matching embeddings. Off by default — expensive.')
param enableGpuPool bool = false

@description('Enable Azure OpenAI deployment for the Copilot voice tour.')
param enableOpenAi bool = true

var tags = {
  Workload:    'DecisionEngine'
  Environment: environment
  ManagedBy:   'iac-generator-d30'
}

// ── 1. Shell + SPA hosting ────────────────────────────────────────────────────
// Static Web App (Standard) hosts the Vite build. Front Door fronts it.

resource swa 'Microsoft.Web/staticSites@2023-12-01' = {
  name: 'swa-${slug}-${environment}'
  location: 'eastus2'        // SWA Standard regions
  sku: { name: 'Standard', tier: 'Standard' }
  tags: tags
  properties: {
    repositoryUrl: ''        // wired by GitHub Action, not Bicep
    branch:        'main'
    buildProperties: {
      appLocation:    '/'
      outputLocation: 'dist'
    }
  }
}

resource frontDoor 'Microsoft.Cdn/profiles@2024-02-01' = {
  name: 'fd-${slug}-${environment}'
  location: 'global'
  sku: { name: 'Standard_AzureFrontDoor' }
  tags: tags
}

// ── 2. Identity + secrets ─────────────────────────────────────────────────────

resource law 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'log-${slug}-${environment}'
  location: location
  tags: tags
  properties: {
    sku:           { name: 'PerGB2018' }
    retentionInDays: 30
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: 'appi-${slug}-${environment}'
  location: location
  kind: 'web'
  tags: tags
  properties: {
    Application_Type:  'web'
    WorkspaceResourceId: law.id
  }
}

resource keyVault 'Microsoft.KeyVault/vaults@2024-04-01-preview' = {
  name: 'kv-${slug}-${environment}-${uniqueString(resourceGroup().id)}'
  location: location
  tags: tags
  properties: {
    tenantId:                   tenantId
    enableRbacAuthorization:    true
    enableSoftDelete:           true
    softDeleteRetentionInDays:  7
    sku: { name: 'standard', family: 'A' }
  }
}

// ── 3. API / orchestration tier — Container Apps ──────────────────────────────
// Hosts every project's API: PdM solver invoker, IP scoring orchestrator,
// tag-gap diff runner, asset forecast service, dlda dispatch service,
// iac generator runner (terraform/checkov in container), patch-desk API,
// evo ingest API. Scale-to-zero per app.

resource cae 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: 'cae-${slug}-${environment}'
  location: location
  tags: tags
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: law.properties.customerId
        sharedKey:  law.listKeys().primarySharedKey
      }
    }
    workloadProfiles: [
      // Default consumption — most APIs.
      { name: 'Consumption', workloadProfileType: 'Consumption' }
      // D4 dedicated — asset-lifecycle scenario sweep, iac-generator runner.
      { name: 'd4-general',  workloadProfileType: 'D4',  minimumCount: 0, maximumCount: 3 }
      // F4 compute-optimised — compressor-pdm HiGHS solver bursts.
      { name: 'f4-solver',   workloadProfileType: 'F4',  minimumCount: 0, maximumCount: 3 }
      // F8 compute-optimised — DLDA dispatch MIP (largest in portfolio).
      { name: 'f8-dispatch', workloadProfileType: 'F8',  minimumCount: 0, maximumCount: 2 }
    ]
  }
}

// ── 4. Telemetry — Azure Data Explorer ────────────────────────────────────────
// Shared cluster, two databases:
//   db_compressor   — vibration / performance time-series (PdM)
//   db_evo          — ingest events, lineage, quality scores (EVO Silo 2)
// Dev SKU keeps cost down; promotes to standard SKU in prod.

resource adx 'Microsoft.Kusto/clusters@2023-08-15' = {
  name: 'kusto${slug}${environment}'
  location: location
  tags: tags
  sku: {
    name:     environment == 'prod' ? 'Standard_D11_v2' : 'Dev(No SLA)_Standard_E2a_v4'
    tier:     environment == 'prod' ? 'Standard' : 'Basic'
    capacity: environment == 'prod' ? 2 : 1
  }
  identity: { type: 'SystemAssigned' }
}

resource adxDbCompressor 'Microsoft.Kusto/clusters/databases@2023-08-15' = {
  parent: adx
  name:   'db_compressor'
  location: location
  kind:   'ReadWrite'
  properties: {
    softDeletePeriod: 'P30D'
    hotCachePeriod:   'P7D'
  }
}

resource adxDbEvo 'Microsoft.Kusto/clusters/databases@2023-08-15' = {
  parent: adx
  name:   'db_evo'
  location: location
  kind:   'ReadWrite'
  properties: {
    softDeletePeriod: 'P30D'
    hotCachePeriod:   'P7D'
  }
}

// ── 5. Relational — Azure SQL DB (Serverless GP_S_Gen5_2) ─────────────────────
// Shared logical server; one DB per project that needs OLTP.

resource sqlServer 'Microsoft.Sql/servers@2023-08-01-preview' = {
  name: 'sql-${slug}-${environment}-${uniqueString(resourceGroup().id)}'
  location: location
  tags: tags
  properties: {
    administrators: {
      administratorType:    'ActiveDirectory'
      principalType:        'User'
      login:                'depproto-admin'
      sid:                  adminPrincipalId
      tenantId:             tenantId
      azureADOnlyAuthentication: true
    }
    minimalTlsVersion: '1.2'
    publicNetworkAccess: 'Enabled'  // tighten in prod via private endpoint
  }
}

var sqlDatabases = [
  'ipwatcher'        // IP Watcher inventory + scores
  'taggap'           // Tag Gap Analyzer master + sites
  'assetlifecycle'   // Asset master, forecast runs
  'dlda'             // Driver dispatch state
  'patchdesk'        // Patch windows, approvals, CHGs
]

resource sqlDbs 'Microsoft.Sql/servers/databases@2023-08-01-preview' = [for name in sqlDatabases: {
  parent: sqlServer
  name:   name
  location: location
  tags: tags
  sku: {
    name:     'GP_S_Gen5_2'
    tier:     'GeneralPurpose'
    family:   'Gen5'
    capacity: 2
  }
  properties: {
    autoPauseDelay:           60       // pause after 60 min idle
    minCapacity:              json('0.5')
    maxSizeBytes:             34359738368  // 32 GB
    requestedBackupStorageRedundancy: 'Local'
  }
}]

// ── 6. Knowledge graph — Cosmos DB Gremlin (EVO) ──────────────────────────────
// Azure-native graph; no third-party graph engines.

resource cosmos 'Microsoft.DocumentDB/databaseAccounts@2024-05-15' = {
  name: 'cosmos-${slug}-${environment}-${uniqueString(resourceGroup().id)}'
  location: location
  kind: 'GlobalDocumentDB'
  tags: tags
  properties: {
    capabilities: [ { name: 'EnableGremlin' } ]
    databaseAccountOfferType: 'Standard'
    consistencyPolicy: { defaultConsistencyLevel: 'Session' }
    locations: [
      { locationName: location, failoverPriority: 0, isZoneRedundant: false }
    ]
  }
}

// ── 7. Messaging — Event Hubs (EVO ingest, PdM stream) ────────────────────────

resource eventHubs 'Microsoft.EventHub/namespaces@2024-01-01' = {
  name: 'evh-${slug}-${environment}'
  location: location
  tags: tags
  sku: { name: 'Standard', tier: 'Standard', capacity: 1 }
  properties: { isAutoInflateEnabled: true, maximumThroughputUnits: 4 }
}

resource ehCompressor 'Microsoft.EventHub/namespaces/eventhubs@2024-01-01' = {
  parent: eventHubs
  name:   'compressor-telemetry'
  properties: { partitionCount: 4, messageRetentionInDays: 1 }
}

resource ehEvo 'Microsoft.EventHub/namespaces/eventhubs@2024-01-01' = {
  parent: eventHubs
  name:   'evo-ingest'
  properties: { partitionCount: 4, messageRetentionInDays: 1 }
}

// ── 8. Search + cache ─────────────────────────────────────────────────────────

resource search 'Microsoft.Search/searchServices@2024-03-01-preview' = {
  name: 'srch-${slug}-${environment}'
  location: location
  tags: tags
  sku: { name: 'standard' }       // S1 — IP Watcher CVE/threat enrichment, Reference search
  properties: { replicaCount: 1, partitionCount: 1, hostingMode: 'default' }
}

resource redis 'Microsoft.Cache/redis@2024-03-01' = {
  name: 'redis-${slug}-${environment}'
  location: location
  tags: tags
  properties: {
    sku: { name: 'Basic', family: 'C', capacity: 1 }   // 1 GB Basic C1
    minimumTlsVersion: '1.2'
  }
}

// ── 9. Storage — blueprints, 3D twin assets, Marathon report exports ──────────

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'st${slug}${environment}${uniqueString(resourceGroup().id)}'
  location: location
  kind:    'StorageV2'
  sku:     { name: 'Standard_LRS' }
  tags:    tags
  properties: {
    minimumTlsVersion:        'TLS1_2'
    allowBlobPublicAccess:    false
    supportsHttpsTrafficOnly: true
  }
}

// ── 10. AI — Azure OpenAI + Speech (Copilot voice tour) ───────────────────────

resource openAi 'Microsoft.CognitiveServices/accounts@2024-10-01' = if (enableOpenAi) {
  name: 'oai-${slug}-${environment}'
  location: 'eastus2'
  kind:    'OpenAI'
  sku:     { name: 'S0' }
  tags:    tags
  properties: {
    customSubDomainName: 'oai-${slug}-${environment}'
    publicNetworkAccess: 'Enabled'
  }
}

resource oaiGpt 'Microsoft.CognitiveServices/accounts/deployments@2024-10-01' = if (enableOpenAi) {
  parent: openAi
  name:   'gpt-4o-mini'
  sku:    { name: 'GlobalStandard', capacity: 50 }
  properties: {
    model: { format: 'OpenAI', name: 'gpt-4o-mini', version: '2024-07-18' }
  }
}

resource speech 'Microsoft.CognitiveServices/accounts@2024-10-01' = {
  name: 'spch-${slug}-${environment}'
  location: location
  kind:    'SpeechServices'
  sku:     { name: 'S0' }
  tags:    tags
}

// ── 11. ML — Azure ML workspace (EVO entity matching, optional GPU) ───────────

resource mlWorkspace 'Microsoft.MachineLearningServices/workspaces@2024-04-01' = {
  name: 'mlw-${slug}-${environment}'
  location: location
  tags: tags
  identity: { type: 'SystemAssigned' }
  sku: { name: 'Basic', tier: 'Basic' }
  properties: {
    storageAccount: storage.id
    keyVault:       keyVault.id
    applicationInsights: appInsights.id
  }
}

resource mlGpuPool 'Microsoft.MachineLearningServices/workspaces/computes@2024-04-01' = if (enableGpuPool) {
  parent: mlWorkspace
  name:   'gpu-t4'
  location: location
  properties: {
    computeType: 'AmlCompute'
    properties: {
      vmSize:                   'Standard_NC4as_T4_v3'
      vmPriority:               'Dedicated'
      scaleSettings: { minNodeCount: 0, maxNodeCount: 1, nodeIdleTimeBeforeScaleDown: 'PT15M' }
    }
  }
}

// ── 12. Patch-desk workflow — Logic Apps Standard ─────────────────────────────
// PatchDesk approvals + ServiceNow CHG creation. Logic Apps wins over code here.

resource asp 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: 'asp-logic-${slug}-${environment}'
  location: location
  tags: tags
  sku: { name: 'WS1', tier: 'WorkflowStandard', size: 'WS1', family: 'WS', capacity: 1 }
  properties: { reserved: false }
}

resource patchdeskLogic 'Microsoft.Web/sites@2023-12-01' = {
  name: 'logic-patchdesk-${environment}'
  location: location
  kind: 'functionapp,workflowapp'
  tags: tags
  identity: { type: 'SystemAssigned' }
  properties: {
    serverFarmId: asp.id
    httpsOnly:    true
    siteConfig: {
      appSettings: [
        { name: 'AzureWebJobsStorage',           value: 'use-managed-identity' }
        { name: 'APP_KIND',                      value: 'workflowApp' }
        { name: 'FUNCTIONS_EXTENSION_VERSION',   value: '~4' }
        { name: 'FUNCTIONS_WORKER_RUNTIME',      value: 'node' }
      ]
    }
  }
}

// ── Outputs ──────────────────────────────────────────────────────────────────

output staticWebAppHostname    string = swa.properties.defaultHostname
output containerEnvId          string = cae.id
output adxClusterUri           string = adx.properties.uri
output sqlServerFqdn           string = sqlServer.properties.fullyQualifiedDomainName
output cosmosGremlinEndpoint   string = cosmos.properties.documentEndpoint
output eventHubsNamespace      string = eventHubs.name
output searchEndpoint          string = 'https://${search.name}.search.windows.net'
output openAiEndpoint          string = enableOpenAi ? openAi.properties.endpoint : ''
output mlWorkspaceName         string = mlWorkspace.name
