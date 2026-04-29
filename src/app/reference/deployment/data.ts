/**
 * Deployment targets surfaced under Reference → Deployment.
 *
 * Each entry mirrors the assets declared in the matching IaC recipe under
 * `src/projects/iac-generator/blueprints/<id>/main.bicep` + `main.tf`.
 * The diagram renders the same components (Terraform recipe is authoritative).
 */

export type DeploymentCategory =
  | 'compute'
  | 'network'
  | 'data'
  | 'analytics'
  | 'ml'
  | 'security'
  | 'devops'
  | 'messaging'
  | 'identity';

export interface DeploymentAsset {
  /** Stable id — also the React Flow node id. */
  id: string;
  category: DeploymentCategory;
  /** Display name. */
  label: string;
  /** Azure resource type (terraform resource). */
  serviceType: string;
  /** SKU / tier. */
  sku?: string;
  /** Resource section in Bicep/Terraform (1–12 in main.tf). */
  section: string;
  /** Bullet details rendered in the side panel + list. */
  details: string[];
  /** Diagram coordinates (px). */
  position: { x: number; y: number };
}

export interface DeploymentBoundary {
  id: string;
  kind: 'rg' | 'group';
  label: string;
  sublabel?: string;
  position: { x: number; y: number };
  width: number;
  height: number;
}

export interface DeploymentEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  /** Dashed = diagnostics / observability path. */
  dashed?: boolean;
}

export interface DeploymentTarget {
  id: string;
  name: string;
  codename?: string;
  description: string;
  /** IaC blueprint id (matches BLUEPRINTS[].id in iac-generator). */
  blueprintId: string;
  /** Recipe paths surfaced in the UI. */
  recipe: { bicep: string; terraform: string };
  /** Asset list — reflects everything the recipe deploys. */
  assets: DeploymentAsset[];
  /** Diagram boundaries (resource group / logical groupings). */
  boundaries: DeploymentBoundary[];
  /** Diagram edges — data flows from the terraform recipe. */
  edges: DeploymentEdge[];
}

// ─── PRISM — DecisionEngine Portal stack ──────────────────────────────────────
// Mirrors src/projects/iac-generator/blueprints/decision-engine-portal/main.tf

const PRISM: DeploymentTarget = {
  id: 'prism',
  name: 'PRISM',
  codename: 'Refinery Margin Optimizer — Portal Stack',
  description:
    'Backs the eight portal sub-projects (Compressor PdM, IP Watcher, Tag Gap, Asset Lifecycle, IaC Generator, DLDA, PatchDesk, EVO) plus PRISM Mission Control. Single resource group; per-project isolation via Container Apps revisions, ADX databases, and SQL DBs. Solver bursts route through F4/F8 workload profiles; OLTP runs on serverless SQL with auto-pause.',
  blueprintId: 'decision-engine-portal',
  recipe: {
    bicep:     'src/projects/iac-generator/blueprints/decision-engine-portal/main.bicep',
    terraform: 'src/projects/iac-generator/blueprints/decision-engine-portal/main.tf',
  },

  // ── Assets — one entry per terraform resource block (12 sections) ───────────
  assets: [
    // 1. Shell + SPA hosting
    {
      id: 'swa',
      category: 'network',
      label: 'Static Web App',
      serviceType: 'Microsoft.Web/staticSites',
      sku: 'Standard',
      section: '1. Shell + SPA hosting',
      details: [
        'Hosts the Vite build output (dist/).',
        'GitHub Actions deploys on push to main.',
        'Region: eastus2 (SWA Standard region).',
      ],
      position: { x: 60, y: 80 },
    },
    {
      id: 'front_door',
      category: 'network',
      label: 'Front Door',
      serviceType: 'Microsoft.Cdn/profiles',
      sku: 'Standard_AzureFrontDoor',
      section: '1. Shell + SPA hosting',
      details: [
        'Global edge + WAF in front of the SWA.',
        'Custom domain + TLS termination.',
      ],
      position: { x: 60, y: 170 },
    },

    // 2. Identity + secrets
    {
      id: 'law',
      category: 'devops',
      label: 'Log Analytics',
      serviceType: 'Microsoft.OperationalInsights/workspaces',
      sku: 'PerGB2018',
      section: '2. Identity + secrets',
      details: [
        '30-day retention.',
        'Sink for Container Apps + AppInsights.',
      ],
      position: { x: 60, y: 290 },
    },
    {
      id: 'appi',
      category: 'devops',
      label: 'Application Insights',
      serviceType: 'Microsoft.Insights/components',
      sku: 'web',
      section: '2. Identity + secrets',
      details: [
        'Workspace-based; bound to Log Analytics.',
        'SPA telemetry + API request traces.',
      ],
      position: { x: 60, y: 380 },
    },
    {
      id: 'kv',
      category: 'security',
      label: 'Key Vault',
      serviceType: 'Microsoft.KeyVault/vaults',
      sku: 'standard',
      section: '2. Identity + secrets',
      details: [
        'RBAC mode (no access policies).',
        'Soft-delete: 7 days.',
        'Holds OpenAI keys, SQL admin SID, Speech keys.',
      ],
      position: { x: 60, y: 470 },
    },

    // 3. Container Apps environment
    {
      id: 'cae',
      category: 'compute',
      label: 'Container Apps Env',
      serviceType: 'Microsoft.App/managedEnvironments',
      sku: 'Consumption + D4 + F4 + F8',
      section: '3. Container Apps environment',
      details: [
        'Consumption profile — IP scoring, tag-gap diff, patchdesk API.',
        'D4 (4 vCPU / 16 GB) — asset-lifecycle scenario sweep, iac runner.',
        'F4 (4 vCPU / 8 GB) — compressor-pdm HiGHS solver bursts.',
        'F8 (8 vCPU / 16 GB) — DLDA dispatch MIP.',
        'All profiles scale-to-zero with min=0.',
      ],
      position: { x: 360, y: 80 },
    },

    // 4. Azure Data Explorer
    {
      id: 'adx',
      category: 'analytics',
      label: 'ADX Cluster',
      serviceType: 'Microsoft.Kusto/clusters',
      sku: 'Dev(No SLA) E2a_v4 / Prod D11_v2',
      section: '4. Telemetry — Azure Data Explorer',
      details: [
        'Shared cluster; SKU varies by environment.',
        'System-assigned managed identity for Event Hub ingestion.',
      ],
      position: { x: 360, y: 230 },
    },
    {
      id: 'adx_compressor',
      category: 'analytics',
      label: 'db_compressor',
      serviceType: 'Microsoft.Kusto/clusters/databases',
      sku: 'hot=P7D · soft-delete=P30D',
      section: '4. Telemetry — Azure Data Explorer',
      details: [
        'Vibration + performance time-series for Compressor PdM.',
        'Ingested from compressor-telemetry Event Hub.',
      ],
      position: { x: 660, y: 200 },
    },
    {
      id: 'adx_evo',
      category: 'analytics',
      label: 'db_evo',
      serviceType: 'Microsoft.Kusto/clusters/databases',
      sku: 'hot=P7D · soft-delete=P30D',
      section: '4. Telemetry — Azure Data Explorer',
      details: [
        'EVO ingest events, lineage, quality scores.',
        'Ingested from evo-ingest Event Hub.',
      ],
      position: { x: 660, y: 280 },
    },

    // 5. Azure SQL
    {
      id: 'sql',
      category: 'data',
      label: 'SQL Logical Server',
      serviceType: 'Microsoft.Sql/servers',
      sku: 'v12 · Entra ID-only auth',
      section: '5. Relational — Azure SQL',
      details: [
        'Single logical server; one DB per OLTP project.',
        'Entra ID administrator (no SQL logins).',
        'TLS 1.2 minimum.',
      ],
      position: { x: 360, y: 380 },
    },
    {
      id: 'sql_dbs',
      category: 'data',
      label: 'SQL Databases (×5)',
      serviceType: 'Microsoft.Sql/servers/databases',
      sku: 'GP_S_Gen5_2 (serverless)',
      section: '5. Relational — Azure SQL',
      details: [
        'ipwatcher · taggap · assetlifecycle · dlda · patchdesk',
        'min capacity 0.5 vCore, auto-pause after 60 min idle.',
        'Max size 32 GB, local backup redundancy.',
      ],
      position: { x: 660, y: 380 },
    },

    // 6. Cosmos DB Gremlin
    {
      id: 'cosmos',
      category: 'data',
      label: 'Cosmos DB (Gremlin)',
      serviceType: 'Microsoft.DocumentDB/databaseAccounts',
      sku: 'Session consistency · 1000 RU/s autoscale',
      section: '6. Knowledge graph (EVO)',
      details: [
        'EVO knowledge graph — entity resolution, lineage edges.',
        'Single-region; failover priority 0.',
      ],
      position: { x: 360, y: 510 },
    },

    // 7. Event Hubs
    {
      id: 'evh',
      category: 'messaging',
      label: 'Event Hubs Namespace',
      serviceType: 'Microsoft.EventHub/namespaces',
      sku: 'Standard · auto-inflate to 4 TU',
      section: '7. Messaging',
      details: [
        'Auto-inflate enabled (1 → 4 throughput units).',
        'Two hubs: compressor-telemetry, evo-ingest.',
      ],
      position: { x: 60, y: 600 },
    },
    {
      id: 'evh_compressor',
      category: 'messaging',
      label: 'compressor-telemetry',
      serviceType: 'Microsoft.EventHub/namespaces/eventhubs',
      sku: '4 partitions · 1d retention',
      section: '7. Messaging',
      details: [
        'PdM vibration + performance stream → ADX db_compressor.',
      ],
      position: { x: 60, y: 690 },
    },
    {
      id: 'evh_evo',
      category: 'messaging',
      label: 'evo-ingest',
      serviceType: 'Microsoft.EventHub/namespaces/eventhubs',
      sku: '4 partitions · 1d retention',
      section: '7. Messaging',
      details: [
        'EVO Silo 2 ingest events → ADX db_evo + Cosmos graph.',
      ],
      position: { x: 60, y: 770 },
    },

    // 8. Search + cache
    {
      id: 'search',
      category: 'analytics',
      label: 'AI Search',
      serviceType: 'Microsoft.Search/searchServices',
      sku: 'Standard (S1)',
      section: '8. Search + cache',
      details: [
        'IP Watcher CVE/threat enrichment + Reference search index.',
        '1 replica · 1 partition.',
      ],
      position: { x: 360, y: 600 },
    },
    {
      id: 'redis',
      category: 'data',
      label: 'Redis Cache',
      serviceType: 'Microsoft.Cache/redis',
      sku: 'Basic C1 (1 GB)',
      section: '8. Search + cache',
      details: [
        'In front of ADX/SQL for dashboard tile re-renders.',
        'TLS 1.2 minimum.',
      ],
      position: { x: 360, y: 690 },
    },

    // 9. Storage
    {
      id: 'storage',
      category: 'data',
      label: 'Storage Account',
      serviceType: 'Microsoft.Storage/storageAccounts',
      sku: 'Standard_LRS (StorageV2)',
      section: '9. Storage',
      details: [
        'Blueprints, 3D twin GLBs, Marathon report exports.',
        'Public blob access disabled · TLS 1.2 minimum.',
        'Backs the Logic Apps Standard runtime.',
      ],
      position: { x: 360, y: 770 },
    },

    // 10. AI — OpenAI + Speech
    {
      id: 'openai',
      category: 'ml',
      label: 'Azure OpenAI',
      serviceType: 'Microsoft.CognitiveServices/accounts',
      sku: 'S0 · region eastus2',
      section: '10. AI — OpenAI + Speech',
      details: [
        'Custom subdomain for token-based auth.',
        'Backs the Copilot voice tour + explainer.',
      ],
      position: { x: 660, y: 80 },
    },
    {
      id: 'openai_gpt',
      category: 'ml',
      label: 'gpt-4o-mini deployment',
      serviceType: 'Microsoft.CognitiveServices/accounts/deployments',
      sku: 'GlobalStandard · 50 TPM',
      section: '10. AI — OpenAI + Speech',
      details: [
        'Model: gpt-4o-mini · version 2024-07-18.',
      ],
      position: { x: 960, y: 80 },
    },
    {
      id: 'speech',
      category: 'ml',
      label: 'Speech Service',
      serviceType: 'Microsoft.CognitiveServices/accounts',
      sku: 'S0',
      section: '10. AI — OpenAI + Speech',
      details: [
        'TTS for Copilot voice tour (replaces Web Speech in prod).',
      ],
      position: { x: 660, y: 160 },
    },

    // 11. Azure ML
    {
      id: 'mlw',
      category: 'ml',
      label: 'Azure ML Workspace',
      serviceType: 'Microsoft.MachineLearningServices/workspaces',
      sku: 'Basic',
      section: '11. ML — entity matching',
      details: [
        'Hosts EVO entity-matching jobs.',
        'Bound to Storage + Key Vault + AppInsights.',
      ],
      position: { x: 660, y: 510 },
    },
    {
      id: 'ml_gpu',
      category: 'ml',
      label: 'GPU Compute Cluster',
      serviceType: 'Microsoft.MachineLearningServices/workspaces/computes',
      sku: 'NC4as_T4_v3 · 0–1 nodes (opt-in)',
      section: '11. ML — entity matching',
      details: [
        'Embeddings for EVO entity resolution.',
        'Off by default — enable_gpu_pool flag.',
        'Scale down after 15 min idle.',
      ],
      position: { x: 960, y: 510 },
    },

    // 12. PatchDesk — Logic Apps Standard
    {
      id: 'logic_asp',
      category: 'compute',
      label: 'Logic Apps Plan',
      serviceType: 'Microsoft.Web/serverfarms',
      sku: 'WS1 (Workflow Standard)',
      section: '12. PatchDesk — Logic Apps',
      details: [
        '1 vCPU / 3.5 GB Workflow Standard plan.',
      ],
      position: { x: 660, y: 690 },
    },
    {
      id: 'patchdesk',
      category: 'devops',
      label: 'PatchDesk Workflow App',
      serviceType: 'Microsoft.Web/sites (workflowapp)',
      sku: 'WS1',
      section: '12. PatchDesk — Logic Apps',
      details: [
        'Multi-role approvals + ServiceNow CHG creation.',
        'System-assigned identity for Key Vault access.',
      ],
      position: { x: 960, y: 690 },
    },
  ],

  // ── Boundaries ───────────────────────────────────────────────────────────────
  boundaries: [
    { id: 'rg',          kind: 'rg',    label: 'rg-depproto-{env}',  sublabel: 'single resource group', position: { x: 30,  y: 40 },  width: 1230, height: 880 },
    { id: 'edge',        kind: 'group', label: 'Edge',                                                  position: { x: 45,  y: 60 },  width: 270,  height: 200 },
    { id: 'observ',      kind: 'group', label: 'Observability + Secrets',                                position: { x: 45,  y: 270 }, width: 270,  height: 290 },
    { id: 'apps',        kind: 'group', label: 'Apps + Workflows',                                       position: { x: 345, y: 60 },  width: 270,  height: 130 },
    { id: 'data',        kind: 'group', label: 'Telemetry + Relational + Graph',                          position: { x: 345, y: 210 }, width: 600,  height: 350 },
    { id: 'msg',         kind: 'group', label: 'Streaming',                                              position: { x: 45,  y: 580 }, width: 270,  height: 220 },
    { id: 'cache',       kind: 'group', label: 'Search + Cache + Storage',                                position: { x: 345, y: 580 }, width: 270,  height: 220 },
    { id: 'ai',          kind: 'group', label: 'AI / Cognitive',                                         position: { x: 645, y: 60 },  width: 600,  height: 130 },
    { id: 'ml',          kind: 'group', label: 'ML',                                                     position: { x: 645, y: 490 }, width: 600,  height: 100 },
    { id: 'patchdesk',   kind: 'group', label: 'PatchDesk',                                              position: { x: 645, y: 670 }, width: 600,  height: 130 },
  ],

  // ── Edges — only flows expressed in the terraform recipe ────────────────────
  edges: [
    { id: 'fd-swa',         source: 'front_door',     target: 'swa',            label: 'edge route' },
    { id: 'swa-cae',        source: 'swa',            target: 'cae',            label: 'API calls' },
    { id: 'cae-sql',        source: 'cae',            target: 'sql',            label: 'OLTP' },
    { id: 'sql-dbs',        source: 'sql',            target: 'sql_dbs',        label: 'hosts' },
    { id: 'cae-cosmos',     source: 'cae',            target: 'cosmos',         label: 'graph queries' },
    { id: 'cae-search',     source: 'cae',            target: 'search',         label: 'search' },
    { id: 'cae-redis',      source: 'cae',            target: 'redis',          label: 'cache' },
    { id: 'cae-evh',        source: 'cae',            target: 'evh',            label: 'publish' },
    { id: 'evh-comp',       source: 'evh',            target: 'evh_compressor', label: 'hub' },
    { id: 'evh-evo',        source: 'evh',            target: 'evh_evo',        label: 'hub' },
    { id: 'comp-adx',       source: 'evh_compressor', target: 'adx',            label: 'ingest' },
    { id: 'evo-adx',        source: 'evh_evo',        target: 'adx',            label: 'ingest' },
    { id: 'adx-comp-db',    source: 'adx',            target: 'adx_compressor', label: 'hosts' },
    { id: 'adx-evo-db',     source: 'adx',            target: 'adx_evo',        label: 'hosts' },
    { id: 'cae-openai',     source: 'cae',            target: 'openai',         label: 'copilot' },
    { id: 'openai-gpt',     source: 'openai',         target: 'openai_gpt',     label: 'deploys' },
    { id: 'cae-speech',     source: 'cae',            target: 'speech',         label: 'TTS' },
    { id: 'cae-mlw',        source: 'cae',            target: 'mlw',            label: 'jobs' },
    { id: 'mlw-gpu',        source: 'mlw',            target: 'ml_gpu',         label: 'compute' },
    { id: 'mlw-storage',    source: 'mlw',            target: 'storage',        label: 'artifacts', dashed: true },
    { id: 'mlw-kv',         source: 'mlw',            target: 'kv',             label: 'secrets',   dashed: true },
    { id: 'mlw-appi',       source: 'mlw',            target: 'appi',           label: 'telemetry', dashed: true },
    { id: 'logic-plan',     source: 'logic_asp',      target: 'patchdesk',      label: 'hosts' },
    { id: 'patchdesk-storage', source: 'patchdesk',   target: 'storage',        label: 'runtime',   dashed: true },

    // Diagnostics fan-out
    { id: 'cae-law',  source: 'cae',     target: 'law',  label: 'logs',     dashed: true },
    { id: 'swa-appi', source: 'swa',     target: 'appi', label: 'RUM',      dashed: true },
    { id: 'sql-law',  source: 'sql',     target: 'law',  label: 'audit',    dashed: true },
    { id: 'kv-law',   source: 'kv',      target: 'law',  label: 'access',   dashed: true },
  ],
};

export const DEPLOYMENT_TARGETS: DeploymentTarget[] = [PRISM];

export const DEPLOYMENT_BY_ID: Record<string, DeploymentTarget> = Object.fromEntries(
  DEPLOYMENT_TARGETS.map((d) => [d.id, d]),
);
