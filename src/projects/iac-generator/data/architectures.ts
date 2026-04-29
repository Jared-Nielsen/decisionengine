// ── Type definitions ──────────────────────────────────────────────────────────

export type AzureCategory =
  | 'iot'
  | 'compute'
  | 'network'
  | 'data'
  | 'analytics'
  | 'ml'
  | 'security'
  | 'devops'
  | 'digital'
  | 'messaging'
  | 'identity';

export type BoundaryKind = 'rg' | 'vnet' | 'subnet' | 'region';

export interface ServiceNodeSpec {
  id: string;
  kind: 'service';
  label: string;
  serviceType: string;
  category: AzureCategory;
  sku?: string;
  position: { x: number; y: number };
  details?: string[];
}

export interface BoundaryNodeSpec {
  id: string;
  kind: 'boundary';
  boundaryKind: BoundaryKind;
  label: string;
  sublabel?: string;
  position: { x: number; y: number };
  width: number;
  height: number;
}

export type ArchNodeSpec = ServiceNodeSpec | BoundaryNodeSpec;

export interface ArchEdgeSpec {
  id: string;
  source: string;
  target: string;
  label?: string;
  animated?: boolean;
  dashed?: boolean;
}

export interface BlueprintArch {
  blueprintId: string;
  nodes: ArchNodeSpec[];
  edges: ArchEdgeSpec[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const svc = (
  id: string,
  label: string,
  serviceType: string,
  category: AzureCategory,
  x: number,
  y: number,
  sku?: string,
  details?: string[],
): ServiceNodeSpec => ({ id, kind: 'service', label, serviceType, category, sku, position: { x, y }, details });

const bnd = (
  id: string,
  boundaryKind: BoundaryKind,
  label: string,
  sublabel: string,
  x: number,
  y: number,
  width: number,
  height: number,
): BoundaryNodeSpec => ({ id, kind: 'boundary', boundaryKind, label, sublabel, position: { x, y }, width, height });

const edge = (id: string, source: string, target: string, label?: string, animated = true): ArchEdgeSpec =>
  ({ id, source, target, label, animated });

const dedge = (id: string, source: string, target: string, label?: string): ArchEdgeSpec =>
  ({ id, source, target, label, animated: false, dashed: true });

// ── BP1: Real-time Pipeline Leak Detection ────────────────────────────────────

const bp1: BlueprintArch = {
  blueprintId: 'pipeline-leak-detect',
  nodes: [
    bnd('rg',    'rg',     'Resource Group',  'rg-pipeline-leak-uksouth', 5,  5,   1290, 620),
    bnd('vnet',  'vnet',   'Virtual Network', '10.10.0.0/22',             15, 50,  960,  555),
    bnd('snet-edge',   'subnet', 'Subnet · Edge Tier',       '10.10.0.0/26', 25,  100, 215, 470),
    bnd('snet-proc',   'subnet', 'Subnet · Processing',      '10.10.0.64/26',260, 100, 215, 470),
    bnd('snet-store',  'subnet', 'Subnet · Output',          '10.10.0.128/26',500,100, 215, 310),
    svc('iot-edge',   'IoT Edge Gateway',  'Azure IoT Edge',         'iot',       40,  200, 'Standard',  ['On-device anomaly inference', 'Cert rotation every 90 days via DPS', 'Offline buffering up to 24h']),
    svc('iot-hub',    'IoT Hub',           'Azure IoT Hub',          'iot',       40,  400, 'S2 Standard',['256k messages/day', 'Private endpoint — no public access', 'Device twin & direct methods enabled']),
    svc('evhubs',     'Event Hubs',        'Azure Event Hubs',       'messaging', 280, 270, 'Standard',  ['32 partitions', 'Auto-inflate to 8 TU', '7-day retention', 'Private endpoint']),
    svc('stream-ana', 'Stream Analytics',  'Azure Stream Analytics', 'analytics', 520, 270, '3 SU',      ['Sliding-window anomaly rules', 'Pressure delta threshold: ±5 psi/min', 'Alert fan-out to Blob + Event Grid']),
    svc('blob',       'Alert Storage',     'Azure Blob Storage',     'data',      520, 460, 'LRS Hot',   ['Immutable policy: 90-day lock', 'Soft-delete enabled', 'Private endpoint only']),
    svc('log-ana',    'Log Analytics',     'Azure Monitor Workspace','security',  1010, 110, 'PerGB2018', ['30-day retention', 'Centralized diagnostics from all resources', 'Alert rules wired to Azure Monitor']),
    svc('key-vault',  'Key Vault',         'Azure Key Vault',        'security',  1010, 300, 'Standard',  ['Certificate storage for IoT Edge devices', 'Private endpoint', 'Soft-delete + purge protection']),
    svc('monitor',    'Azure Monitor',     'Azure Monitor',          'analytics', 1010, 490, 'Included',  ['Metric alerts for pressure thresholds', 'Action group → PagerDuty + Email']),
  ],
  edges: [
    edge('e1',  'iot-edge',   'evhubs',     'AMQP/TLS · telemetry'),
    edge('e2',  'iot-hub',    'evhubs',     'AMQP · device events'),
    edge('e3',  'evhubs',     'stream-ana', 'Streaming'),
    edge('e4',  'stream-ana', 'blob',       'HTTPS · alerts'),
    edge('e5',  'stream-ana', 'monitor',    'Metrics'),
    dedge('d1', 'iot-edge',   'log-ana',    'Diagnostics'),
    dedge('d2', 'evhubs',     'log-ana',    'Diagnostics'),
    dedge('d3', 'stream-ana', 'log-ana',    'Diagnostics'),
    dedge('d4', 'iot-edge',   'key-vault',  'Cert fetch (TLS)'),
  ],
};

// ── BP2: Storage Terminal Command Center ──────────────────────────────────────

const bp2: BlueprintArch = {
  blueprintId: 'storage-terminal',
  nodes: [
    bnd('rg',   'rg',   'Resource Group', 'rg-storage-terminal-uksouth', 5, 5, 1290, 580),
    bnd('vnet', 'vnet', 'Virtual Network', '10.20.0.0/22',               15, 50, 940, 515),
    svc('dcs',       'DCS / SCADA Feed',    'OPC-UA Bridge',             'iot',      40,  170, 'On-prem',    ['OPC-UA over TLS', 'Tag filtering at edge']),
    svc('iot-hub',   'IoT Hub',             'Azure IoT Hub',             'iot',      40,  380, 'S2',         ['Ingests DCS telemetry', 'Device identity managed via DPS']),
    svc('dt',        'Digital Twins',       'Azure Digital Twins',       'digital',  280, 260, 'Standard',   ['Tank-farm ontology pre-loaded', 'Real-time twin graph updates', 'RBAC: operators read-only']),
    svc('adx',       'Data Explorer',       'Azure Data Explorer',       'analytics',520, 170, 'D11 v2',     ['Hot cache: 30 days', 'Cold storage: 3 years', 'Private endpoint', 'KQL dashboards']),
    svc('apim',      'API Management',      'Azure API Management',      'network',  520, 380, 'Consumption',['Rate limiting: 1000 req/min', 'OAuth2 via AAD', 'Internal VNet integration']),
    svc('powerbi',   'Power BI Embedded',   'Power BI Embedded',         'analytics',760, 170, 'A2 SKU',     ['Inventory trend dashboards', 'Embedded in operator portal']),
    svc('log-ana',   'Log Analytics',       'Azure Monitor Workspace',   'security', 1010, 110, 'PerGB2018', ['All resource diagnostics']),
    svc('key-vault', 'Key Vault',           'Azure Key Vault',           'security', 1010, 300, 'Standard',  ['DCS bridge certs', 'ADX admin keys']),
    svc('monitor',   'Azure Monitor',       'Azure Monitor',             'analytics',1010, 490, 'Included',  ['Alert on twin staleness > 5 min']),
  ],
  edges: [
    edge('e1', 'dcs',     'iot-hub', 'OPC-UA/TLS'),
    edge('e2', 'iot-hub', 'dt',      'HTTPS · twin updates'),
    edge('e3', 'dt',      'adx',     'History ingestion'),
    edge('e4', 'adx',     'powerbi', 'KQL queries'),
    edge('e5', 'apim',    'dt',      'REST · operator reads'),
    dedge('d1','dt',      'log-ana', 'Diagnostics'),
    dedge('d2','adx',     'log-ana', 'Diagnostics'),
  ],
};

// ── BP3: Multi-Region Pipeline SCADA Hub ─────────────────────────────────────

const bp3: BlueprintArch = {
  blueprintId: 'pipeline-scada',
  nodes: [
    bnd('reg1', 'region', 'Primary Region · uksouth',  '', 5,   5,  600, 580),
    bnd('reg2', 'region', 'DR Region · ukwest',        '', 620, 5,  620, 580),
    bnd('net1', 'vnet',   'VNet · Primary',  '10.30.0.0/22',   15, 50, 580, 510),
    bnd('net2', 'vnet',   'VNet · DR',       '10.31.0.0/22',   630, 50, 600, 510),
    svc('tm',         'Traffic Manager',     'Azure Traffic Manager', 'network',  560, 240, 'Standard',  ['Priority-based routing', 'Health probe: /health every 30s', 'Automatic failover < 30s RTO']),
    svc('aks-pri',    'AKS Primary',         'Azure Kubernetes Service','compute',  50,  200, 'D4s v3 ×3',['Private cluster', 'Calico network policy', 'Workload Identity', 'Uptime SLA 99.95%']),
    svc('lb-pri',     'Load Balancer',       'Azure Load Balancer',    'network',  50,  400, 'Standard',  ['Internal ILB', 'Zone-redundant', 'Health probe TCP:8080']),
    svc('aks-dr',     'AKS DR',             'Azure Kubernetes Service','compute',  670, 200, 'D2s v3 ×2', ['Scaled-down standby', 'Promoted on failover', 'Same image as primary']),
    svc('lb-dr',      'Load Balancer',       'Azure Load Balancer',    'network',  670, 400, 'Standard',  ['Activates on DR failover']),
    svc('acr',        'Container Registry',  'Azure Container Registry','devops',   670, 560, 'Premium',   ['Geo-replicated primary→DR', 'Vulnerability scanning', 'Private endpoint']),
    svc('log-ana',    'Log Analytics',       'Azure Monitor Workspace', 'security', 50,  540, 'PerGB2018', ['Cross-region workspace', 'SCADA audit trail']),
  ],
  edges: [
    edge('e1', 'tm',     'lb-pri',  'Active traffic'),
    edge('e2', 'tm',     'lb-dr',   'Failover traffic'),
    edge('e3', 'lb-pri', 'aks-pri', 'HTTPS'),
    edge('e4', 'lb-dr',  'aks-dr',  'HTTPS'),
    edge('e5', 'acr',    'aks-pri', 'Image pull'),
    edge('e6', 'acr',    'aks-dr',  'Image pull'),
    dedge('d1','aks-pri','log-ana', 'Diagnostics'),
    dedge('d2','aks-dr', 'log-ana', 'Diagnostics'),
  ],
};

// ── BP4: Refinery Unit Predictive Maintenance ─────────────────────────────────

const bp4: BlueprintArch = {
  blueprintId: 'refinery-predict-maint',
  nodes: [
    bnd('rg',   'rg',   'Resource Group', 'rg-refinery-pred-maint-eastus2', 5, 5, 1290, 600),
    bnd('vnet', 'vnet', 'Virtual Network', '10.40.0.0/22',                   15, 50, 960, 530),
    svc('adls',     'Data Lake Gen2',     'Azure Data Lake Storage Gen2', 'data',      40,  180, 'LRS',      ['Bronze / Silver / Gold zones', 'Hierarchical namespace enabled', 'Private endpoint']),
    svc('eventhub', 'Event Hubs',         'Azure Event Hubs',             'messaging', 40,  380, 'Standard', ['Sensor telemetry ingestion (vibration, temp)', '1 Hz · 32 partitions']),
    svc('synapse',  'Synapse Analytics', 'Azure Synapse Analytics',      'analytics', 290, 270, 'Gold',     ['Synapse Spark + dedicated SQL pools', 'Purview lineage governance', 'CMK at rest', 'Managed VNet']),
    svc('aml',      'ML Workspace',       'Azure Machine Learning',       'ml',        540, 180, 'Standard', ['Compute cluster: D4s v3 ×4', 'Model registry', 'Automated ML for anomaly detection']),
    svc('aml-inf',  'Inference Endpoint', 'AML Managed Endpoint',         'ml',        540, 380, 'Standard', ['Real-time scoring endpoint', 'Private endpoint', 'Blue/green deployment']),
    svc('cosmos',   'Feature Store',      'Azure Cosmos DB',              'data',      790, 270, 'Serverless',['Feature vector storage', 'Point-in-time restore', 'Private endpoint']),
    svc('log-ana',  'Log Analytics',      'Azure Monitor Workspace',      'security',  1010, 110,'PerGB2018', ['ML experiment tracking', 'Training job audit logs']),
    svc('key-vault','Key Vault',          'Azure Key Vault',              'security',  1010, 310,'Standard',  ['Synapse CMK', 'AML workspace secrets', 'HSM-backed']),
    svc('monitor',  'Azure Monitor',      'Azure Monitor',                'analytics', 1010, 510,'Included',  ['Inference latency alerts', 'Drift detection dashboard']),
  ],
  edges: [
    edge('e1', 'eventhub',  'synapse',    'Streaming · Synapse Spark'),
    edge('e2', 'synapse',   'adls',       'Delta writes'),
    edge('e3', 'adls',      'aml',        'Training data'),
    edge('e4', 'aml',       'aml-inf',    'Model deploy'),
    edge('e5', 'synapse',   'cosmos',     'Feature publish'),
    edge('e6', 'cosmos',    'aml-inf',    'Feature lookup'),
    dedge('d1','synapse',   'log-ana',    'Diagnostics'),
    dedge('d2','aml',       'log-ana',    'Experiment logs'),
    dedge('d3','synapse',   'key-vault',  'CMK access'),
  ],
};

// ── BP5: Digital Twin of Refinery Process Flow ────────────────────────────────

const bp5: BlueprintArch = {
  blueprintId: 'refinery-digital-twin',
  nodes: [
    bnd('rg',   'rg',   'Resource Group', 'rg-refinery-dt-eastus2', 5, 5, 1290, 580),
    bnd('vnet', 'vnet', 'Virtual Network', '10.50.0.0/22',           15, 50, 960, 510),
    svc('iot-hub',  'IoT Hub',           'Azure IoT Hub',          'iot',      40,  170, 'S2',        ['Refinery sensor telemetry input', 'Device provisioning via DPS']),
    svc('event-hub','Event Hubs',        'Azure Event Hubs',        'messaging',40,  370, 'Standard',  ['Telemetry fan-out', 'Dead-letter queue']),
    svc('adt',      'Digital Twins',     'Azure Digital Twins',     'digital',  290, 260, 'Standard',  ['O&G asset ontology pre-loaded', 'Hydrocracker + distillation twins', 'Live process-flow graph', 'RBAC: operators read-only']),
    svc('tsi',      'Time Series Insights','Azure TSI Gen2',        'analytics',540, 170, 'Gen2',      ['Process historian', 'KQL queries', 'Private endpoint']),
    svc('signalr',  'SignalR Service',   'Azure SignalR Service',   'messaging', 540, 370, 'Standard',  ['Push twin updates to operator UI', 'WebSocket transport', '100k concurrent connections']),
    svc('app-svc',  'Operator Portal',   'Azure App Service',       'compute',  790, 260, 'P2v3',      ['Twin visualization UI', 'AAD auth required', 'HTTPS only']),
    svc('log-ana',  'Log Analytics',     'Azure Monitor Workspace', 'security', 1010, 120,'PerGB2018', ['Twin graph change events', 'Diagnostics']),
    svc('key-vault','Key Vault',         'Azure Key Vault',         'security', 1010, 350,'Standard',  ['App Service SSL cert', 'ADT access keys']),
  ],
  edges: [
    edge('e1', 'iot-hub',  'adt',      'HTTPS · twin updates'),
    edge('e2', 'iot-hub',  'event-hub','AMQP · telemetry fan-out'),
    edge('e3', 'event-hub','tsi',      'Streaming'),
    edge('e4', 'adt',      'signalr',  'Change notifications'),
    edge('e5', 'signalr',  'app-svc',  'WebSocket push'),
    edge('e6', 'tsi',      'app-svc',  'Historical queries'),
    dedge('d1','adt',      'log-ana',  'Audit log'),
    dedge('d2','app-svc',  'key-vault','Cert / secret access'),
  ],
};

// ── BP6: Smart Refinery AR/VR Interface ──────────────────────────────────────

const bp6: BlueprintArch = {
  blueprintId: 'refinery-ar-vr',
  nodes: [
    bnd('rg',       'rg',     'Resource Group',      'rg-refinery-arvr-uksouth', 5, 5, 1290, 580),
    bnd('vnet',     'vnet',   'Virtual Network (Low-Latency)', '10.60.0.0/22',  15, 50, 960, 510),
    bnd('snet-gw',  'subnet', 'Subnet · Gateway',    '10.60.0.0/27',            25, 90, 180, 150),
    bnd('snet-arr', 'subnet', 'Subnet · Rendering',  '10.60.0.64/26',           25, 270, 460, 270),
    svc('er-gw',    'ExpressRoute Gateway', 'VNet Gateway (ER)',    'network',  45,  120, 'ErGw2AZ',    ['Dedicated 2 Gbps private circuit', 'BGP peered with on-prem refinery network', 'Zone-redundant']),
    svc('arr',      'Remote Rendering',     'Azure Remote Rendering','analytics', 50, 320, 'Standard',  ['Photorealistic 3D model streaming', 'GPU cluster: NVads A10 v5', 'Session-based: 1h max', 'Operator AAD group-scoped']),
    svc('storage',  '3D Asset Storage',     'Azure Blob Storage',   'data',     530, 320, 'LRS Hot',    ['CAD model repository (GLTF/FBX)', 'CDN-cached for low-latency delivery', 'Versioned containers']),
    svc('cdn',      'CDN Endpoint',         'Azure CDN',            'network',  530, 470, 'Verizon Prem',['Edge-cached 3D assets', '< 20ms delivery SLA']),
    svc('aad',      'Azure AD',             'Azure Active Directory','identity', 790, 200, 'P2',         ['MFA enforced for headset auth', 'Conditional Access: device compliance check', 'App roles: operator, supervisor']),
    svc('log-ana',  'Log Analytics',        'Azure Monitor Workspace','security',1010, 120,'PerGB2018',  ['ARR session telemetry', 'Rendering performance metrics']),
    svc('key-vault','Key Vault',            'Azure Key Vault',       'security', 1010, 360,'Standard',   ['App registration secrets', 'TLS certs']),
  ],
  edges: [
    edge('e1', 'er-gw',   'arr',      'Private · 2 Gbps'),
    edge('e2', 'arr',     'storage',  'Asset fetch (private)'),
    edge('e3', 'storage', 'cdn',      'CDN origin pull'),
    edge('e4', 'aad',     'arr',      'OAuth2 session token'),
    dedge('d1','arr',     'log-ana',  'Session telemetry'),
    dedge('d2','er-gw',   'log-ana',  'Gateway diagnostics'),
    dedge('d3','arr',     'key-vault','Secret access'),
  ],
};

// ── BP7: Sovereign Pipeline Data Perimeter ────────────────────────────────────

const bp7: BlueprintArch = {
  blueprintId: 'sovereign-perimeter',
  nodes: [
    bnd('rg',      'rg',     'Resource Group',      'rg-sovereign-perimeter-uksouth', 5,  5, 1290, 600),
    bnd('hub-vnet','vnet',   'Hub VNet (Sovereign)', '10.70.0.0/22',                  15, 50, 940,  530),
    bnd('snet-gw', 'subnet', 'Subnet · GatewaySubnet', '10.70.0.0/27',               25, 90, 180,  120),
    bnd('snet-fw', 'subnet', 'Subnet · AzureFirewallSubnet', '10.70.1.0/26',          25, 250,240,  310),
    bnd('snet-bst','subnet', 'Subnet · AzureBastionSubnet',  '10.70.0.32/27',         290,90, 180,  120),
    svc('ddos',     'DDoS Protection Plan', 'Azure DDoS Network Protection','network',  540, 110, 'Standard',  ['All resources in VNet protected', 'Attack mitigation SLA']),
    svc('vpn-gw',   'VPN / ER Gateway',    'VNet Gateway',                 'network',   45, 120, 'VpnGw2AZ',  ['IPSec to field sites', 'Zone-redundant SKU', 'BGP enabled']),
    svc('firewall', 'Firewall Premium',     'Azure Firewall Premium',       'security',  45, 330, 'Premium',   ['IDPS: Alert + Deny mode', 'TLS inspection enabled', 'Signatures updated daily via MSFT Threat Intel', 'Data-sovereignty policy: deny cross-jurisdiction']),
    svc('bastion',  'Bastion Host',         'Azure Bastion',                'network',  310, 120, 'Standard',  ['Secure RDP/SSH over TLS 1.3', 'No public IP on VMs', 'Session recording']),
    svc('udr',      'Route Table (UDR)',    'Azure Route Table',            'network',  540, 330, 'N/A',       ['Default route 0.0.0.0/0 → Firewall private IP', 'Applied to all spoke subnets']),
    svc('dns',      'Private DNS Zone',     'Azure Private DNS Zone',       'network',  800, 220, 'N/A',       ['Resolves privatelink.* zones', 'Linked to all spoke VNets', 'No public resolution']),
    svc('log-ana',  'Log Analytics',        'Azure Monitor Workspace',      'security', 1010, 120,'PerGB2018', ['Firewall logs: all accepted + denied flows', '1-year retention for sovereign audit']),
    svc('key-vault','Key Vault',            'Azure Key Vault',              'security', 1010, 350,'Standard',  ['Firewall TLS inspection cert', 'HSM-backed', 'Private endpoint']),
    svc('sentinel', 'Microsoft Sentinel',   'Microsoft Sentinel',           'security', 1010, 530,'Standard',  ['SIEM for sovereign pipeline threat detection', 'IDPS alerts ingested', 'IEC 62443 playbooks']),
  ],
  edges: [
    edge('e1', 'vpn-gw',  'firewall', 'All egress forced → FW'),
    edge('e2', 'firewall', 'udr',     'Policy enforcement'),
    edge('e3', 'firewall', 'dns',     'DNS proxy'),
    edge('e4', 'ddos',    'firewall', 'DDoS mitigation upstream'),
    dedge('d1','firewall','log-ana',  'All flow logs'),
    dedge('d2','firewall','sentinel', 'IDPS alerts'),
    dedge('d3','bastion', 'log-ana',  'Session audit'),
  ],
};

// ── BP8: Refinery Audit Compliance Vault ─────────────────────────────────────

const bp8: BlueprintArch = {
  blueprintId: 'refinery-audit-vault',
  nodes: [
    bnd('rg',   'rg',   'Resource Group', 'rg-audit-vault-uksouth', 5, 5, 1290, 560),
    bnd('vnet', 'vnet', 'Virtual Network', '10.80.0.0/24',           15, 50, 940, 490),
    svc('hsm',      'Managed HSM',       'Azure Key Vault Managed HSM', 'security',  50,  180, 'Standard B1',['FIPS 140-3 Level 3', 'HSM-backed keys only', 'Private endpoint', 'Activation quorum: 3-of-5']),
    svc('kv',       'Key Vault',         'Azure Key Vault',              'security',  50,  390, 'Standard',   ['Soft-delete: enabled', 'Purge protection: 90 days', 'RBAC authorization model', 'No access policies']),
    svc('eg',       'Event Grid',        'Azure Event Grid',             'messaging', 310, 270, 'System Topic',['Key lifecycle events', 'Routing: expiry → renewal workflow', 'Dead-letter to storage']),
    svc('la-immut', 'Log Analytics (Immutable)','Azure Monitor Workspace', 'security', 560, 180, 'PerGB2018', ['Immutable tables enabled', 'Append-only: no update/delete', '7-year retention', 'Exported to Blob nightly']),
    svc('blob',     'Audit Archive',     'Azure Blob Storage',           'data',      560, 390, 'GRS',        ['Immutable blob policy: legal hold', 'WORM compliance tier', 'Cross-region copy to ukwest']),
    svc('policy',   'Azure Policy',      'Azure Policy',                 'network',   800, 270, 'Included',   ['Deny: non-HSM keys in this RG', 'Audit: key expiry > 1 year', 'Deny: soft-delete disabled']),
    svc('log-ana',  'Log Analytics',     'Azure Monitor Workspace',      'security',  1010, 120,'PerGB2018',  ['Key access audit trail', 'Who accessed what key, when']),
    svc('monitor',  'Azure Monitor',     'Azure Monitor',                'analytics', 1010, 380,'Included',   ['Alert: key access outside business hours', 'Alert: HSM quorum broken']),
  ],
  edges: [
    edge('e1', 'hsm',     'eg',      'Key lifecycle events'),
    edge('e2', 'kv',      'eg',      'Secret events'),
    edge('e3', 'eg',      'la-immut','Append audit record'),
    edge('e4', 'la-immut','blob',    'Nightly export'),
    edge('e5', 'policy',  'hsm',     'Deny non-HSM'),
    dedge('d1','hsm',     'log-ana', 'Access audit'),
    dedge('d2','kv',      'log-ana', 'Access audit'),
    dedge('d3','hsm',     'monitor', 'Quorum alerts'),
  ],
};

// ── BP9: Private VNet-Injected DevOps Runner ──────────────────────────────────

const bp9: BlueprintArch = {
  blueprintId: 'devops-runner-vnet',
  nodes: [
    bnd('rg',      'rg',     'Resource Group',      'rg-devops-runners-uksouth', 5, 5, 1290, 580),
    bnd('vnet',    'vnet',   'Virtual Network (Private)', '10.90.0.0/24',         15, 50, 940, 510),
    bnd('snet-r',  'subnet', 'Subnet · Runner Instances', '10.90.0.0/26',         25, 90, 220, 450),
    svc('aci',      'Runner Pool (ACI)',     'Azure Container Instances',  'compute',  45, 180, '4 vCPU / 8 GB ×8', ['Auto-scaled KEDA runner pool', 'Ephemeral: destroyed after each job', 'CIS-hardened base image', 'No public IP — egress via proxy only']),
    svc('proxy',    'Corporate Proxy',       'Squid / Zscaler (on-prem)', 'network',  45, 420, 'External',          ['All internet traffic via approved proxy', 'TLS inspection at proxy', 'Allowlist: *.azure.com, *.github.com']),
    svc('pe-acr',   'Private Endpoint (ACR)','Azure Private Endpoint',    'network',  290, 180, 'Standard',         ['Resolves mcr.microsoft.com + company ACR via private DNS']),
    svc('pe-kv',    'Private Endpoint (KV)', 'Azure Private Endpoint',    'network',  290, 380, 'Standard',         ['Resolves Key Vault vault.azure.net via private DNS']),
    svc('acr',      'Container Registry',    'Azure Container Registry',  'devops',   560, 180, 'Premium',          ['Geo-replicated', 'Vulnerability scanning on push', 'Signed images (Notary v2)']),
    svc('kv',       'Key Vault (Secrets)',    'Azure Key Vault',           'security', 560, 380, 'Standard',         ['Runner agent PAT tokens', 'Deploy service-principal creds', 'Rotation workflow via Event Grid']),
    svc('ado',      'Azure DevOps',           'Azure DevOps Service',      'devops',   800, 270, 'Organization',     ['Self-hosted agent pool registered', 'Pipeline runs on ephemeral agent', 'ITSM: deployment approval gate']),
    svc('log-ana',  'Log Analytics',          'Azure Monitor Workspace',   'security', 1010, 120,'PerGB2018',         ['Runner job audit trail', 'Build pipeline telemetry']),
    svc('dns',      'Private DNS Zones',      'Azure Private DNS',         'network',  800, 480, 'N/A',              ['privatelink.azurecr.io', 'privatelink.vaultcore.azure.net']),
  ],
  edges: [
    edge('e1', 'ado',    'aci',     'Job dispatch'),
    edge('e2', 'aci',    'pe-acr',  'Image pull (private)'),
    edge('e3', 'aci',    'pe-kv',   'Secret fetch (private)'),
    edge('e4', 'aci',    'proxy',   'Egress (allow-listed)'),
    edge('e5', 'pe-acr', 'acr',     'Private Link'),
    edge('e6', 'pe-kv',  'kv',      'Private Link'),
    dedge('d1','aci',    'log-ana', 'Job audit'),
    dedge('d2','dns',    'pe-acr',  'DNS resolution'),
    dedge('d3','dns',    'pe-kv',   'DNS resolution'),
  ],
};

// ── Registry ──────────────────────────────────────────────────────────────────

export const ARCHITECTURES: BlueprintArch[] = [bp1, bp2, bp3, bp4, bp5, bp6, bp7, bp8, bp9];

export const ARCH_BY_BLUEPRINT_ID = Object.fromEntries(
  ARCHITECTURES.map((a) => [a.blueprintId, a]),
);
