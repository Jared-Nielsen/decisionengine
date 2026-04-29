// =============================================================================
// Intelligence Lens viz catalog
// -----------------------------------------------------------------------------
// The 14 lens prototypes (under `src/app/prism/pages/intelligence/`) each
// expose multiple visualizations that aren't yet wired through the
// stochastic-style FormulaIcon path. To make the new "Visualizations" index
// inclusive of these surfaces, every section header from each lens file is
// captured here as a VizFormulaSet — one with an empty `formulas: []` stub
// (TODO: backfill the math when the lenses graduate to the stochastic
// formula-set treatment).
//
// The vizId scheme is `<app-slug>:<viz-slug>` and aligns with FormulaIcon's
// existing convention. The labels below mirror the section headers visible
// on the corresponding page so the index is searchable by the same string a
// user would read on screen.
//
// Lenses covered (14 total):
//   feedstock-intelligence, crude-scheduling, yield-slate, energy-carbon,
//   blending-offsites, digital-twin, digital-twin-3d, asset-reliability,
//   process-safety, logistics-mplx, inventory-capital, decarbonization,
//   model-explainability, cybersecurity-ot, production-accounting
//
// (Note: digital-twin-3d is the 3D scene flavor of digital-twin and is
// listed as its own group so the sub-components show up distinctly.)
// =============================================================================
import type { VizFormulaSet } from '../types';

const TODO_FORMULAS: VizFormulaSet['formulas'] = []; // TODO: backfill from lens math

function set(
  appSlug: string,
  appLabel: string,
  vizSlug: string,
  label: string,
): VizFormulaSet {
  return {
    vizId: `${appSlug}:${vizSlug}`,
    label,
    appSlug,
    appLabel,
    formulas: TODO_FORMULAS,
  };
}

// ─── Feedstock Intelligence ──────────────────────────────────────────────────
const feedstock = (() => {
  const a = 'feedstock-intelligence';
  const al = 'Feedstock Intelligence';
  return [
    set(a, al, 'kpi-strip', 'Feedstock KPI strip'),
    set(a, al, 'crude-assay-radar', 'Crude assay radar'),
    set(a, al, 'crude-basket', 'Crude basket: cost vs uplift'),
    set(a, al, 'tbp-curves', 'Distillation TBP curves'),
    set(a, al, 'source-heatmap', 'Source heatmap'),
    set(a, al, 'spread-monitor', 'Spread monitor'),
    set(a, al, 'optionality-tree', 'Optionality tree'),
  ];
})();

// ─── Crude Scheduling & Trading ──────────────────────────────────────────────
const crudeScheduling = (() => {
  const a = 'crude-scheduling';
  const al = 'Crude Scheduling';
  return [
    set(a, al, 'kpi-strip', 'Scheduling KPI strip'),
    set(a, al, 'tank-to-unit-flow', 'Tank-to-unit flow'),
    set(a, al, 'marine-arrival', 'Marine arrival schedule'),
    set(a, al, 'slate-composition', 'Slate composition'),
    set(a, al, 'trading-pnl', 'Trading P&L attribution'),
    set(a, al, 'crude-by-rail', 'Crude-by-rail unit-trains'),
    set(a, al, 'crude-spread-monitor', 'Crude spread monitor'),
    set(a, al, 'scenario-comparison', 'Scenario comparison'),
  ];
})();

// ─── Yield & Product Slate ───────────────────────────────────────────────────
const yieldSlate = (() => {
  const a = 'yield-slate';
  const al = 'Yield & Product Slate';
  return [
    set(a, al, 'kpi-strip', 'Yield KPI strip'),
    set(a, al, 'optimal-vs-actual', 'Optimal vs Actual slate'),
    set(a, al, 'yield-by-crude', 'Yield by candidate crude'),
    set(a, al, 'margin-pareto', 'Margin contribution Pareto'),
    set(a, al, 'yield-surface-heatmap', 'Yield-surface margin heatmap'),
    set(a, al, 'spread-to-market', 'Spread to market'),
    set(a, al, 'slate-scenarios', 'Slate scenario comparison'),
  ];
})();

// ─── Energy & Carbon ─────────────────────────────────────────────────────────
const energyCarbon = (() => {
  const a = 'energy-carbon';
  const al = 'Energy & Carbon';
  return [
    set(a, al, 'kpis', 'Energy + carbon KPIs'),
    set(a, al, 'sankey', 'Site energy flow Sankey'),
    set(a, al, 'fuel-mix', 'Fuel mix · 30-day stacked'),
    set(a, al, 'intensity-heatmap', 'Energy intensity heatmap'),
    set(a, al, 'carbon-trajectory', 'Carbon trajectory · Scope 1+2'),
    set(a, al, 'efficiency-levers', 'Top efficiency levers'),
    set(a, al, 'furnace-scatter', 'Furnace efficiency vs firing rate'),
  ];
})();

// ─── Blending & Offsites ─────────────────────────────────────────────────────
const blending = (() => {
  const a = 'blending-offsites';
  const al = 'Blending & Offsites';
  return [
    set(a, al, 'kpi-strip', 'Blending KPI strip'),
    set(a, al, 'recipe-optimizer', 'Blend recipe optimizer'),
    set(a, al, 'spec-envelope', 'Property prediction · spec envelope'),
    set(a, al, 'tank-farm', 'Tank farm visualization'),
    set(a, al, 'movement-schedule', 'Movement schedule'),
    set(a, al, 'giveaway-trend', 'Giveaway trend'),
    set(a, al, 'spec-violation-forecast', 'Spec violation forecast'),
    set(a, al, 'whatif-optimizer', 'What-if optimizer'),
  ];
})();

// ─── Digital Twin (closed-loop) ──────────────────────────────────────────────
const digitalTwin = (() => {
  const a = 'digital-twin';
  const al = 'Digital Twin';
  return [
    set(a, al, 'unit-schematic', 'Unit schematic — CDU/VDU'),
    set(a, al, 'recommendation-queue', 'Recommendation queue'),
    set(a, al, 'backcast', 'Backcast — predicted vs realized'),
    set(a, al, 'constraint-distance', 'Constraint distance'),
    set(a, al, 'move-history', 'Move history — past 24 h'),
    set(a, al, 'twin-health', 'Twin health'),
  ];
})();

// ─── Digital Twin 3D ─────────────────────────────────────────────────────────
const digitalTwin3D = (() => {
  const a = 'digital-twin-3d';
  const al = 'Digital Twin 3D';
  return [
    set(a, al, 'scene', '3D unit scene'),
    set(a, al, 'live-telemetry', 'Live telemetry'),
    set(a, al, 'kpi-tags', 'KPI tags'),
    set(a, al, 'geometry', 'Geometry inspector'),
    set(a, al, 'cognite-binding', 'Cognite class binding'),
  ];
})();

// ─── Asset Reliability ───────────────────────────────────────────────────────
const assetReliability = (() => {
  const a = 'asset-reliability';
  const al = 'Asset Reliability';
  return [
    set(a, al, 'criticality-matrix', 'Asset criticality matrix'),
    set(a, al, 'health-heatmap', 'Equipment health heatmap'),
    set(a, al, 'rul-distribution', 'RUL distribution'),
    set(a, al, 'vibration-trend', 'Vibration trend · K-101A'),
    set(a, al, 'pf-curve', 'P-F curve · detection stack'),
    set(a, al, 'failure-pareto', 'Failure-mode Pareto'),
    set(a, al, 'top-at-risk', 'Top-10 at-risk assets'),
    set(a, al, 'maintenance-window', 'Maintenance window optimizer'),
  ];
})();

// ─── Process Safety ──────────────────────────────────────────────────────────
const processSafety = (() => {
  const a = 'process-safety';
  const al = 'Process Safety';
  return [
    set(a, al, 'barrier-bowtie', 'Barrier bowtie · loss of containment'),
    set(a, al, 'risk-register', 'Risk register · 5×5'),
    set(a, al, 'rounds-heatmap', 'Safety rounds heatmap'),
    set(a, al, 'rootcause-pareto', 'Incident root-cause Pareto'),
    set(a, al, 'pse-rate-trend', 'PSE rate trend · 24 months'),
    set(a, al, 'active-bypasses', 'Active bypasses'),
  ];
})();

// ─── Logistics & MPLX ────────────────────────────────────────────────────────
const logistics = (() => {
  const a = 'logistics-mplx';
  const al = 'Logistics & MPLX';
  return [
    set(a, al, 'pipeline-network', 'MPLX pipeline network'),
    set(a, al, 'marine-schedule', 'Marine vessel schedule'),
    set(a, al, 'rail-in-motion', 'Rail unit-trains in motion'),
    set(a, al, 'mode-mix', 'Mode mix · cost decomposition'),
    set(a, al, 'constraint-heatmap-24h', 'Constraint heatmap · next 24h'),
    set(a, al, 'on-time-performance', 'On-time performance · 60d'),
  ];
})();

// ─── Inventory & Working Capital ─────────────────────────────────────────────
const inventory = (() => {
  const a = 'inventory-capital';
  const al = 'Inventory & Capital';
  return [
    set(a, al, 'tank-farm', 'Tank farm'),
    set(a, al, 'days-of-inventory', 'Days of inventory — 90 day trend'),
    set(a, al, 'inventory-aging', 'Inventory aging'),
    set(a, al, 'capital-release-waterfall', 'Capital release waterfall'),
    set(a, al, 'term-obligation-calendar', 'Term obligation calendar'),
    set(a, al, 'demand-vs-supply', 'Demand vs supply'),
  ];
})();

// ─── Decarbonization ─────────────────────────────────────────────────────────
const decarbonization = (() => {
  const a = 'decarbonization';
  const al = 'Decarbonization';
  return [
    set(a, al, 'mac-curve', 'Marginal abatement cost curve'),
    set(a, al, 'pathway-radar', 'Pathway profile radar'),
    set(a, al, 'emissions-sankey', 'Emissions Sankey'),
    set(a, al, 'co2e-trajectory', 'CO2e trajectory · 2020–2050'),
    set(a, al, 'project-portfolio', 'Transition project portfolio'),
    set(a, al, 'sensitivity-tornado', 'Sensitivity tornado · portfolio NPV'),
  ];
})();

// ─── Model Explainability ────────────────────────────────────────────────────
const modelExplainability = (() => {
  const a = 'model-explainability';
  const al = 'Model Explainability';
  return [
    set(a, al, 'feature-attribution', 'Feature attribution waterfall'),
    set(a, al, 'decision-dag', 'Decision DAG'),
    set(a, al, 'confidence-calibration', 'Confidence calibration'),
    set(a, al, 'audit-trail', 'Audit trail'),
    set(a, al, 'model-drift', 'Model drift · top 6 features'),
    set(a, al, 'override-pareto', 'Override Pareto'),
  ];
})();

// ─── Cybersecurity & OT ──────────────────────────────────────────────────────
const cyber = (() => {
  const a = 'cybersecurity-ot';
  const al = 'Cybersecurity & OT';
  return [
    set(a, al, 'purdue-topology', 'Purdue model topology'),
    set(a, al, 'anomaly-counts', '7-day anomaly counts'),
    set(a, al, 'threat-heatmap', 'Threat heatmap (MITRE ATT&CK ICS)'),
    set(a, al, 'ioc-funnel', 'IoC triage funnel'),
    set(a, al, 'asset-criticality-matrix', 'Asset criticality matrix'),
    set(a, al, 'incident-readiness', 'Incident response readiness'),
  ];
})();

// ─── Production Accounting ───────────────────────────────────────────────────
const productionAccounting = (() => {
  const a = 'production-accounting';
  const al = 'Production Accounting';
  return [
    set(a, al, 'mass-balance', 'Refinery mass balance'),
    set(a, al, 'allocation-waterfall', 'Allocation waterfall'),
    set(a, al, 'reconciliation-variance', 'Reconciliation variance · 14 days'),
    set(a, al, 'daily-balance-closure', 'Daily balance closure'),
    set(a, al, 'net-yield-by-unit', 'Net yield by unit'),
    set(a, al, 'custody-tickets', 'Custody-transfer tickets'),
  ];
})();

// ─── Catalog ─────────────────────────────────────────────────────────────────
export const intelligenceVizFormulas: VizFormulaSet[] = [
  ...feedstock,
  ...crudeScheduling,
  ...yieldSlate,
  ...energyCarbon,
  ...blending,
  ...digitalTwin,
  ...digitalTwin3D,
  ...assetReliability,
  ...processSafety,
  ...logistics,
  ...inventory,
  ...decarbonization,
  ...modelExplainability,
  ...cyber,
  ...productionAccounting,
];
