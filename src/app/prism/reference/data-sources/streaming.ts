// =============================================================================
// Streaming / Foundation tier — the data plane that knits Operations and
// Commercial together: Cognite Data Fusion (industrial knowledge graph),
// Azure Event Hubs (event bus), and the Enterprise Data Warehouse (analytical store).
// =============================================================================
import type { DataSource } from '../types';

export const STREAMING_SOURCES: DataSource[] = [
  {
    id: 'cognite-cdf',
    name: 'Cognite Data Fusion',
    kind: 'cognite-cdf',
    vendor: 'Cognite',
    description:
      'Industrial knowledge graph and time-series store. Holds the canonical asset hierarchy across all five MPC refineries plus MPLX terminals. Hosts contextualized PI tags, lab sequences, P&ID files, 3D models, and the relationships that link them.',
    freshness: 'real-time — extractor ingest <2 s end-to-end',
    jsonSample: `{
  "externalId": "pi:GVR:GVR.COK1.TI4501.PV",
  "name": "Coke drum A skin temperature",
  "assetId": 8810244213,
  "unit": "DEGF",
  "isStep": false,
  "metadata": {
    "site": "GVR",
    "unit": "COKER1",
    "loop": "TI4501",
    "criticality": "high"
  },
  "dataSetId": 4471109823
}`,
    qualityMetrics: [
      { label: 'Time-series coverage', value: '1.79M of 2.1M PI tags', tone: 'ok' },
      { label: 'Asset contextualisation', value: '93.4%', tone: 'ok' },
      { label: 'Extractor lag p95', value: '1.6 s', tone: 'ok' },
      { label: 'Failed contextualisations', value: '218', tone: 'warn' },
      { label: 'Data sets governed', value: '142', tone: 'ok' },
    ],
    schema: 'Cognite native data model (assets, time-series, events, sequences, files, relationships)',
    integrationDetails: {
      'pi-af': {
        resource: 'cognite.extractor.pi (GBR + GVR + RBR + DTR + CAR)',
        notes: 'Five Cognite PI Extractors mirror tag values + AF metadata into CDF.',
      },
      'sap-erp': {
        resource: 'cognite.extractor.sap (RFC modules MM/PM/QM)',
        notes: 'Daily delta of materials, equipment, work orders.',
      },
      'lab-lims': {
        resource: 'cognite/sequences from LabWare',
      },
      'rest-api': {
        resource: 'GET /cognite/v1/timeseries/data',
        notes: 'Optimizer service reads CDF directly — Cognite is the canonical input plane.',
      },
    },
    group: 'Streaming',
  },
  {
    id: 'eventhubs-bus',
    name: 'Azure Event Hubs — MPC Event Bus',
    kind: 'eventhubs',
    vendor: 'Microsoft Azure',
    description:
      'Azure Event Hubs namespace carrying APC events, MES batch markers, optimizer solve notifications, margin updates, and inventory deltas. Acts as the backbone for sub-second cross-app integration. Event Hubs Schema Registry governs Avro/JSON Schema topics.',
    freshness: 'streaming — sub-second end-to-end p99 < 350 ms',
    jsonSample: `{
  "eventHub": "ops-apc-events-v1",
  "partitionId": "3",
  "offset": 198452211,
  "partitionKey": "GBR-CDU1-DMC3",
  "enqueuedTimeUtc": "2026-04-28T14:12:07.812Z",
  "body": {
    "controller": "GBR-CDU1-DMC3",
    "event": "constraint_violation",
    "cv": "TIC3210",
    "magnitude_pct": 0.4
  }
}`,
    qualityMetrics: [
      { label: 'Producer ACK latency p95', value: '38 ms', tone: 'ok' },
      { label: 'Consumer lag (optimizer)', value: '120 ms', tone: 'ok' },
      { label: 'Event Hubs in namespace', value: '184', tone: 'ok' },
      { label: 'Throttled requests (1h)', value: '0', tone: 'ok' },
      { label: 'Schema-registry rejections (24h)', value: '4', tone: 'warn' },
    ],
    schema: 'Event Hubs Schema Registry — Avro for ops.* hubs, JSON Schema for cmrcl.*',
    integrationDetails: {
      'pi-af': {
        resource: 'hub ot-pi-<site>-tags-v1 (3.2k hot tags)',
      },
      apc: {
        resource: 'hub ops-apc-events-v1',
      },
      mes: {
        resource: 'hub ops-mes-events-v1',
      },
      'rest-api': {
        resource: 'Event Hubs REST API at /messages?api-version=2014-01',
        notes: 'Lightweight REST clients can enqueue events without an AMQP client.',
      },
    },
    group: 'Streaming',
  },
  {
    id: 'edw-mpc',
    name: 'EDW — Azure Synapse Analytics',
    kind: 'edw',
    vendor: 'Microsoft Azure',
    description:
      'Azure Synapse Analytics dedicated SQL pool consolidating SAP financials, reconciled production volumes, MES events, lab results, and contracts. Backs all batch reporting and feeds the model registry feature store. Synapse Pipelines + Spark pools handle Bronze → Silver → Gold zone transformations.',
    freshness: 'micro-batch — Synapse Pipelines continuous, marts refresh every 15 min',
    jsonSample: `{
  "sqlPool": "prism_analytics_pool",
  "schema": "mart_margin",
  "table": "fct_daily_margin_by_site",
  "row": {
    "site": "GVR",
    "as_of_date": "2026-04-27",
    "gross_margin_usd_bbl": 14.82,
    "net_margin_usd_bbl": 11.04,
    "throughput_kbbl_d": 588.4
  }
}`,
    qualityMetrics: [
      { label: 'Pipeline freshness p95', value: '14 min', tone: 'ok' },
      { label: 'Failed loads (7d)', value: '1', tone: 'ok' },
      { label: 'Storage', value: '142 TB', tone: 'neutral' },
      { label: 'Cost variance vs budget', value: '+3.2%', tone: 'warn' },
      { label: 'Reconciled daily close', value: '08:42 (target 09:00)', tone: 'ok' },
    ],
    schema: 'Kimball-style marts: fct_*, dim_*, plus raw raw_* schemas (Synapse dedicated SQL pool).',
    integrationDetails: {
      'sap-erp': {
        resource: 'raw.sap_bseg / sap_vbak / sap_mara',
        notes: 'SLT replication from S/4HANA into Synapse via Synapse Link for SAP.',
      },
      mes: {
        resource: 'raw.mes_events',
      },
      'lab-lims': {
        resource: 'raw.lims_results',
      },
      'rest-api': {
        resource: 'POST /feature-store/online/upsert',
        notes: 'Feature store batch-publishes SHAP-relevant features for the model-registry online store.',
      },
    },
    group: 'Analytics',
  },
];
