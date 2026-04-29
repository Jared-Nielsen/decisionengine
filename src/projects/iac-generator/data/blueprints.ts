export type BlueprintSector = 'midstream' | 'downstream' | 'common';

export interface Blueprint {
  id: string;
  num: number;
  name: string;
  sector: BlueprintSector;
  module: string;
  moduleVersion: string;
  services: string[];
  description: string;
  securityNotes: string[];
}

export const BLUEPRINTS: Blueprint[] = [
  // ── Midstream ──────────────────────────────────────────────────────────────
  {
    id: 'pipeline-leak-detect',
    num: 1,
    name: 'Real-time Pipeline Leak Detection',
    sector: 'midstream',
    module: 'module_pipeline_leak_detect',
    moduleVersion: '2.1',
    services: ['Azure IoT Edge', 'Azure Event Hubs', 'Stream Analytics'],
    description:
      'Streaming architecture on pipeline sensors for anomalous pressure detection. IoT Edge handles on-device inference; Event Hubs carries high-throughput telemetry; Stream Analytics runs sliding-window anomaly rules.',
    securityNotes: [
      'IoT Edge device certificates rotated every 90 days via Azure DPS.',
      'Event Hubs namespace uses private endpoint only — no public access.',
      'Stream Analytics jobs run inside VNet injection for network isolation.',
    ],
  },
  {
    id: 'storage-terminal',
    num: 2,
    name: 'Storage Terminal Command Center',
    sector: 'midstream',
    module: 'module_storage_terminal',
    moduleVersion: '1.4',
    services: ['Azure Digital Twins', 'Azure Data Explorer (ADX)'],
    description:
      'Digital Twins instance pre-configured for tank-farm topology, linked to ADX for historical inventory trend analysis and cross-terminal correlation queries.',
    securityNotes: [
      'ADX cluster access restricted to corporate VNet via private endpoint.',
      'Digital Twins RBAC limited to named service principals — no interactive logins.',
    ],
  },
  {
    id: 'pipeline-scada',
    num: 3,
    name: 'Multi-Region Pipeline SCADA Hub',
    sector: 'midstream',
    module: 'module_pipeline_scada',
    moduleVersion: '3.0',
    services: ['AKS (2 regions)', 'Azure Load Balancer', 'Global Traffic Manager'],
    description:
      'Highly available AKS across two Azure regions designed to run critical pipeline SCADA control applications with <30 s RTO failover.',
    securityNotes: [
      'AKS private cluster — no public API server endpoint.',
      'Network policies enforced via Azure CNI + Calico.',
      'Pod identity managed via Azure Workload Identity (no long-lived credentials).',
    ],
  },
  // ── Downstream ────────────────────────────────────────────────────────────
  {
    id: 'refinery-predict-maint',
    num: 4,
    name: 'Refinery Unit Predictive Maintenance',
    sector: 'downstream',
    module: 'module_refinery_predict_maint',
    moduleVersion: '2.3',
    services: ['Azure Machine Learning', 'Azure Synapse Analytics (Gold)', 'Azure Data Lake Gen2'],
    description:
      'Pre-integrated AML workspace and Gold-tier Azure Synapse Spark + dedicated SQL pools, optimised for vibration and temperature analysis of hydrocrackers, distillation columns, and rotating equipment.',
    securityNotes: [
      'Synapse workspace uses customer-managed keys for data at rest.',
      'AML compute clusters deployed inside VNet with no public IP.',
    ],
  },
  {
    id: 'refinery-digital-twin',
    num: 5,
    name: 'Digital Twin of Refinery Process Flow',
    sector: 'downstream',
    module: 'module_refinery_digital_twin',
    moduleVersion: '1.7',
    services: ['Azure Digital Twins', 'O&G Asset Ontologies', 'SignalR', 'Time Series Insights'],
    description:
      'Modular Digital Twins instance with pre-loaded O&G asset ontologies, visualising and simulating real-time process flows from refinery sensors with sub-second update latency.',
    securityNotes: [
      'Ontology access governed by twin graph RBAC — read-only for operators, write for DCS integration.',
    ],
  },
  {
    id: 'refinery-ar-vr',
    num: 6,
    name: 'Smart Refinery Operator Interface (AR/VR)',
    sector: 'downstream',
    module: 'module_refinery_ar_vr',
    moduleVersion: '1.1',
    services: ['Azure Remote Rendering (ARR)', 'Low-latency VNet', 'ExpressRoute'],
    description:
      'Low-latency VNet configuration with high-bandwidth endpoints enabling AR/VR headsets to stream photorealistic 3D models of refinery equipment via Azure Remote Rendering.',
    securityNotes: [
      'VNet peered to on-prem refinery network via ExpressRoute — no internet path for rendering traffic.',
      'ARR sessions scoped to operator AAD group membership.',
    ],
  },
  // ── Common / Governance ───────────────────────────────────────────────────
  {
    id: 'sovereign-perimeter',
    num: 7,
    name: 'Sovereign Pipeline Data Perimeter',
    sector: 'common',
    module: 'module_sovereign_perimeter',
    moduleVersion: '4.2',
    services: ['Azure Firewall Premium', 'IDPS', 'Virtual Network (VNet)', 'Azure Policy'],
    description:
      'Hardened VNet with Firewall Premium and Intrusion Detection & Prevention System, satisfying national data sovereignty regulations for pipeline infrastructure.',
    securityNotes: [
      'Azure Policy blocks all cross-jurisdiction data transfers at the control plane.',
      'IDPS signature set updated daily via Microsoft Threat Intelligence feed.',
      'Firewall logs shipped to sovereign-region Log Analytics workspace only.',
    ],
  },
  {
    id: 'refinery-audit-vault',
    num: 8,
    name: 'Refinery Audit Compliance Vault',
    sector: 'common',
    module: 'module_refinery_audit_vault',
    moduleVersion: '2.0',
    services: ['Azure Key Vault', 'Managed HSM', 'Azure Monitor'],
    description:
      'Locked-down Key Vault with Managed HSM support for safety-critical system encryption keys and immutable audit trails for regulatory compliance.',
    securityNotes: [
      'HSM-backed keys: FIPS 140-3 Level 3 compliant.',
      'All key operations audited to immutable append-only Log Analytics workspace.',
      'Soft-delete and purge protection enabled — keys cannot be permanently deleted for 90 days.',
    ],
  },
  {
    id: 'decision-engine-portal',
    num: 10,
    name: 'DecisionEngine Portal — Prototype Stack',
    sector: 'common',
    module: 'module_decision_engine_portal',
    moduleVersion: '0.1',
    services: [
      'Static Web Apps (Standard)',
      'Front Door (Standard)',
      'Container Apps (Consumption + D4 + F4 + F8 profiles)',
      'Azure Data Explorer (D11_v2 / Dev SKU)',
      'Azure SQL DB (GP_S_Gen5_2 serverless)',
      'Cosmos DB (Gremlin API)',
      'Event Hubs (Standard)',
      'AI Search (S1)',
      'Redis Cache (Basic C1)',
      'Azure OpenAI (gpt-4o-mini)',
      'Speech Service (S0)',
      'Azure ML (NC4as_T4_v3 optional)',
      'Logic Apps Standard (WS1)',
    ],
    description:
      'Backs the eight portal sub-projects (Compressor PdM, IP Watcher, Tag Gap, Asset Lifecycle, IaC Generator, DLDA, PatchDesk, EVO) with the minimum Azure footprint needed for prototypes to read as real. Container Apps workload profiles route solver bursts (F4/F8) and scenario sweeps (D4) without standing capacity; SQL serverless auto-pauses; ADX dev SKU absorbs PdM + EVO telemetry on a shared cluster.',
    securityNotes: [
      'Single resource group; per-project isolation via Container Apps revisions, ADX databases, and SQL DBs.',
      'Entra ID-only auth on SQL — no SQL logins.',
      'Key Vault RBAC mode; Managed Identity preferred over connection strings.',
      'Storage account: TLS 1.2 minimum, public blob access disabled.',
      'GPU pool (NC4as_T4_v3) is opt-in via enable_gpu_pool — off by default to control spend.',
    ],
  },
  {
    id: 'devops-runner-vnet',
    num: 9,
    name: 'Private VNet-Injected DevOps Runner',
    sector: 'common',
    module: 'module_devops_runner_vnet',
    moduleVersion: '1.3',
    services: ['Azure DevOps Self-Hosted Runners', 'Private Subnet', 'Azure Container Instances'],
    description:
      'Pre-configured Azure DevOps self-hosted runners inside a private subnet — required for deploying updates to ICS/SCADA-integrated applications that have no internet path.',
    securityNotes: [
      'Runners have no direct internet egress — all outbound traffic via corporate proxy.',
      'Runner images rebuilt weekly from hardened base image with CIS benchmark applied.',
    ],
  },
];

export const BLUEPRINT_BY_ID = Object.fromEntries(BLUEPRINTS.map((b) => [b.id, b]));

export const SECTOR_LABELS: Record<string, string> = {
  midstream: 'Midstream',
  downstream: 'Downstream',
  common: 'Governance',
};
