// =============================================================================
// Internal REST services — the application-tier APIs that PRISM lenses (and
// the optimizer) call into. These are not raw data sources but they hold
// computed truth — margin, optimization solutions, and model lineage.
// =============================================================================
import type { DataSource } from '../types';

export const SERVICE_SOURCES: DataSource[] = [
  {
    id: 'rest-margin-svc',
    name: 'REST — Margin Service',
    kind: 'rest-api',
    vendor: 'MPC internal (FastAPI on EKS)',
    description:
      'Live margin attribution service. Computes $/bbl gross and net margin per site, per stream, and per decision over rolling 5-minute windows. Backs the Margin Intelligence lens.',
    freshness: 'on-demand REST; underlying compute updated every 60 s',
    jsonSample: `{
  "site": "GVR",
  "as_of": "2026-04-28T14:10:00Z",
  "gross_margin_usd_bbl": 14.74,
  "net_margin_usd_bbl": 11.02,
  "decomposition": {
    "crude": -71.42,
    "products": 88.18,
    "energy": -2.94,
    "logistics": -1.18,
    "carry": -0.62
  },
  "confidence": "high"
}`,
    qualityMetrics: [
      { label: 'p95 latency', value: '142 ms', tone: 'ok' },
      { label: 'Cache hit rate', value: '88.4%', tone: 'ok' },
      { label: 'Reconciliation gap (vs PA)', value: '0.4%', tone: 'ok' },
      { label: 'Error rate (24h)', value: '0.04%', tone: 'ok' },
    ],
    schema: 'OpenAPI 3.1 — /margin/v1/...',
    integrationDetails: {
      'cognite-cdf': {
        resource: 'CDF function: margin_attribution',
        notes: 'Lower compute leg runs as a Cognite function, persisted to CDF events.',
      },
      edw: {
        resource: 'Synapse: mart_margin.fct_daily_margin_by_site',
        notes: 'Daily snapshots written for accounting truth-up.',
      },
      eventhubs: {
        resource: 'event hub cmrcl-margin-updates-v1',
      },
    },
    group: 'Analytics',
  },
  {
    id: 'rest-optimizer-svc',
    name: 'REST — Stochastic Optimizer Service',
    kind: 'rest-api',
    vendor: 'MPC internal (Pyomo / Gurobi on Azure ML / AKS)',
    description:
      'Façade over the PRISM stochastic optimizer fleet. Accepts solve requests (LP / MILP / 2-stage / RL fine-tune), returns solutions, scenario trees, and audit artifacts.',
    freshness: 'request-response; LP <60 s, MILP <15 min, stochastic <30 min',
    jsonSample: `{
  "request_id": "OPT-2026-118-00184",
  "formulation": "refinery_lp_full",
  "site": "GVR",
  "submitted_at": "2026-04-28T14:00:00Z",
  "status": "complete",
  "solver": "gurobi-11.0",
  "objective_usd_d": 3284119.4,
  "gap_pct": 0.04,
  "wallclock_s": 38.2,
  "artifact_uri": "abfss://prism-opt@stprism.dfs.core.windows.net/runs/OPT-2026-118-00184/"
}`,
    qualityMetrics: [
      { label: 'p95 LP solve', value: '46 s', tone: 'ok' },
      { label: 'p95 MILP solve', value: '11.4 min', tone: 'ok' },
      { label: 'Queue depth', value: '3', tone: 'ok' },
      { label: 'Infeasible rate', value: '1.1%', tone: 'warn' },
      { label: 'License headroom (Gurobi)', value: '4 of 16 seats', tone: 'warn' },
    ],
    schema: 'OpenAPI 3.1 — /optimizer/v1/...; artifact bundle = MLflow run id',
    integrationDetails: {
      'cognite-cdf': {
        resource: 'CDF data set: prism.optimizer.inputs',
        notes: 'Optimizer pulls all canonical inputs (PI tags, lab, prices) from CDF.',
      },
      eventhubs: {
        resource: 'event hub opt-solutions-v1',
        notes: 'Solve completion events broadcast for downstream lenses.',
      },
      'rest-api': {
        resource: 'POST /digital-twin/setpoints/validate',
        notes: 'Solutions hand off to the twin for feasibility check before DCS write.',
      },
    },
    group: 'Analytics',
  },
  {
    id: 'rest-model-registry',
    name: 'REST — Model Registry (MLflow)',
    kind: 'rest-api',
    vendor: 'Azure ML Model Registry (MLflow-compatible)',
    description:
      'Authoritative registry for every model, formulation, and policy artifact in PRISM. Stores hashes, training data lineage, and deployment status. Backs the Model Explainability lens.',
    freshness: 'event-driven on registration / promotion',
    jsonSample: `{
  "model_id": "yield-fcc-gvr",
  "version": "2026.04.21-rc3",
  "stage": "Production",
  "framework": "xgboost-2.0",
  "training_run_id": "mlflow:exp4/runs/8842a1b",
  "training_data_hash": "sha256:f12a...",
  "registered_at": "2026-04-21T18:24:00Z",
  "owner": "yield_data_science"
}`,
    qualityMetrics: [
      { label: 'Models in production', value: '142', tone: 'neutral' },
      { label: 'Drift alerts (24h)', value: '3', tone: 'warn' },
      { label: 'Lineage coverage', value: '100% closed-loop, 94% advisory', tone: 'ok' },
      { label: 'Audit-bundle SLA', value: '<1 business day', tone: 'ok' },
    ],
    schema: 'MLflow REST + extension /lineage/v1/...',
    integrationDetails: {
      edw: {
        resource: 'Synapse: raw.mlflow_run / raw.mlflow_model_version',
      },
      eventhubs: {
        resource: 'event hub gov-model-lifecycle-v1',
      },
      'rest-api': {
        resource: 'GET /lineage/v1/decision/{id}',
        notes: 'Backbone of Model Explainability decision-trace queries.',
      },
    },
    group: 'Analytics',
  },
];
