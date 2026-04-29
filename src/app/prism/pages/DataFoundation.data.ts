// =============================================================================
// Data Foundation prototype — synthesised data.
//
// Grounded in the Silo 2 SRD (Data Foundation & Integration). Re-uses the
// canonical DATA_SOURCES + CONNECTORS registry from
// `src/app/prism/reference/data-sources` so the source-of-truth for sources
// stays single-keyed.
//
// All randomness comes from a single mulberry32 PRNG seeded `0xda7a` so the
// page renders identically on every load.
// =============================================================================

import { CONNECTORS, DATA_SOURCES } from '../reference/data-sources';
import type { Connector, DataSource, SystemKind } from '../reference/types';

// --------------------------------------------------------------------------
// Re-exports of the canonical registry for the page component.
// --------------------------------------------------------------------------
export { DATA_SOURCES, CONNECTORS };
export type { Connector, DataSource, SystemKind };

// --------------------------------------------------------------------------
// Mulberry32 — deterministic PRNG.
// --------------------------------------------------------------------------
export const SEED = 0xda7a;

export function makeRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rng: () => number, lo: number, hi: number) => lo + (hi - lo) * rng();

// --------------------------------------------------------------------------
// Lenses (14 consumer apps) — taken from `nav.ts` intelligenceNav. Used by
// the latency map and coverage rollup.
// --------------------------------------------------------------------------
export interface Lens {
  id: string;
  short: string;
  title: string;
}

export const LENSES: Lens[] = [
  { id: 'feedstock-intelligence', short: 'Feed', title: 'Feedstock Intelligence' },
  { id: 'crude-scheduling', short: 'Crude', title: 'Crude Scheduling & Trading' },
  { id: 'yield-slate', short: 'Yield', title: 'Yield & Slate Maximizer' },
  { id: 'energy-carbon', short: 'Energy', title: 'Energy & Carbon' },
  { id: 'blending-offsites', short: 'Blend', title: 'Blending & Offsites' },
  { id: 'digital-twin', short: 'Twin', title: 'Digital Twin' },
  { id: 'asset-reliability', short: 'Asset', title: 'Asset Reliability' },
  { id: 'process-safety', short: 'Safety', title: 'Process Safety' },
  { id: 'logistics-mplx', short: 'Logi', title: 'Logistics & MPLX' },
  { id: 'inventory-capital', short: 'Inv', title: 'Inventory & Capital' },
  { id: 'decarbonization', short: 'Decarb', title: 'Decarbonization' },
  { id: 'model-explainability', short: 'Audit', title: 'Model Explainability' },
  { id: 'cybersecurity-ot', short: 'Cyber', title: 'Cybersecurity / OT' },
  { id: 'production-accounting', short: 'PA', title: 'Production Accounting' },
];

// --------------------------------------------------------------------------
// SystemKind groupings + display labels.
// --------------------------------------------------------------------------
export const KIND_LABELS: Record<SystemKind, string> = {
  'pi-af': 'PI System AF',
  'cognite-cdf': 'Cognite CDF',
  'sap-erp': 'SAP S/4HANA',
  flowcal: 'Flowcal',
  tips: 'TIPS Terminals',
  sirion: 'SIRION CLM',
  'argus-platts': 'Argus / Platts',
  'lab-lims': 'Lab LIMS',
  apc: 'APC (DMC3 / RMPCT)',
  mes: 'MES (aspenONE)',
  edw: 'EDW (Azure Synapse)',
  eventhubs: 'Azure Event Hubs',
  'rest-api': 'Internal REST',
  other: 'External / Other',
};

export const KIND_ORDER: SystemKind[] = [
  'pi-af',
  'cognite-cdf',
  'sap-erp',
  'flowcal',
  'tips',
  'sirion',
  'argus-platts',
  'lab-lims',
  'apc',
  'mes',
  'edw',
  'eventhubs',
  'rest-api',
  'other',
];

// --------------------------------------------------------------------------
// KPI strip
// --------------------------------------------------------------------------
export type Status = 'ok' | 'warn' | 'danger' | 'neutral';

export interface Kpi {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;
  status: Status;
  spark: number[];
  icon: 'database' | 'activity' | 'network' | 'gitbranch' | 'shield' | 'zap';
}

export const STATUS_COLOR: Record<Status, string> = {
  ok: '#10b981',
  warn: '#f59e0b',
  danger: '#ef4444',
  neutral: '#94a3b8',
};

function trend(rng: () => number, start: number, drift: number, vol: number, n = 28): number[] {
  const out: number[] = [];
  let v = start;
  for (let i = 0; i < n; i++) {
    v += drift + (rng() - 0.5) * vol;
    out.push(v);
  }
  return out;
}

export function buildKpis(): Kpi[] {
  const rng = makeRng(SEED ^ 0x4b);
  const sourcesConnected = DATA_SOURCES.length;
  const piTagCount = 2_100_000 + 1_800_000 + 1_100_000; // GBR + GVR + RBR (per ops registry)
  const tagsIngested = 1_790_000 + 1_640_000 + 980_000; // mirrored to CDF (~93% per Cognite metric)

  return [
    {
      key: 'sources',
      label: 'Sources connected',
      value: String(sourcesConnected),
      unit: '/ 24',
      delta: +4.2,
      status: 'ok',
      spark: trend(rng, 18, 0.18, 0.4),
      icon: 'database',
    },
    {
      key: 'tags',
      label: 'Time-series tags',
      value: (tagsIngested / 1_000_000).toFixed(2) + 'M',
      unit: `of ${(piTagCount / 1_000_000).toFixed(1)}M`,
      delta: +1.8,
      status: 'ok',
      spark: trend(rng, 4.05, 0.012, 0.04),
      icon: 'activity',
    },
    {
      key: 'kg-nodes',
      label: 'KG nodes',
      value: '1.42M',
      unit: 'entities',
      delta: +2.6,
      status: 'ok',
      spark: trend(rng, 1.36, 0.0028, 0.012),
      icon: 'network',
    },
    {
      key: 'kg-edges',
      label: 'KG edges',
      value: '8.94M',
      unit: 'relationships',
      delta: +3.4,
      status: 'ok',
      spark: trend(rng, 8.42, 0.024, 0.08),
      icon: 'gitbranch',
    },
    {
      key: 'latency',
      label: 'Ingest latency p95',
      value: '1.2',
      unit: 's (rt) / 12 m (batch)',
      delta: -6.4,
      status: 'ok',
      spark: trend(rng, 1.6, -0.022, 0.18),
      icon: 'zap',
    },
    {
      key: 'quality',
      label: 'Data quality score',
      value: '93.6',
      unit: '/ 100',
      delta: +0.8,
      status: 'ok',
      spark: trend(rng, 91.4, 0.082, 0.32),
      icon: 'shield',
    },
  ];
}

// --------------------------------------------------------------------------
// Source inventory matrix — filter the canonical DATA_SOURCES, attach an
// integration-cross-ref count and a "top metric" for the row preview.
// --------------------------------------------------------------------------
export interface SourceRow {
  source: DataSource;
  topMetric: { label: string; value: string; tone: Status };
  integrationCount: number;
}

export function buildSourceRows(): SourceRow[] {
  return DATA_SOURCES.map((s) => {
    const integrationCount = s.integrationDetails ? Object.keys(s.integrationDetails).length : 0;
    // Pick the highest-signal quality metric — first one, but prefer non-neutral.
    const top =
      s.qualityMetrics.find((m) => m.tone !== 'neutral' && m.tone !== undefined) ??
      s.qualityMetrics[0];
    return {
      source: s,
      integrationCount,
      topMetric: {
        label: top?.label ?? '',
        value: top?.value ?? '',
        tone: (top?.tone ?? 'neutral') as Status,
      },
    };
  });
}

// --------------------------------------------------------------------------
// Knowledge-graph schema viewer.
// 16 entity types, 24 relationships — the Silo 2 ontology that backs every
// PRISM lens (refinery → unit → equipment → sensor → time-series; crude →
// blend → batch; contract → supplier; lab-sample → spec → cert).
// --------------------------------------------------------------------------
export interface KgNode {
  id: string;
  label: string;
  group: 'asset' | 'measurement' | 'commercial' | 'governance';
  x: number;
  y: number;
  definition: string;
}

export interface KgEdge {
  from: string;
  to: string;
  label: string;
}

export const KG_NODES: KgNode[] = [
  // Asset hierarchy (left column → centre)
  { id: 'refinery',  label: 'Refinery',     group: 'asset', x: 90,  y: 90,
    definition: 'Top-level site. Five MPC refineries: Galveston Bay, Garyville, Robinson, Detroit, Catlettsburg.' },
  { id: 'unit',      label: 'Unit',         group: 'asset', x: 230, y: 90,
    definition: 'Process unit (CDU, VDU, FCC, Coker, Reformer, Hydrocracker, Alky).' },
  { id: 'equipment', label: 'Equipment',    group: 'asset', x: 380, y: 90,
    definition: 'Tag-bearing object: heater, exchanger, compressor, drum, column, pump.' },
  { id: 'sensor',    label: 'Sensor',       group: 'asset', x: 530, y: 90,
    definition: 'Field instrument or analyzer. Carries a PI tag and a Cognite externalId.' },
  { id: 'controller', label: 'Controller',  group: 'asset', x: 380, y: 30,
    definition: 'APC (DMC3 / RMPCT) controller with MV/CV/PV pins.' },

  // Measurement / time-series
  { id: 'time-series', label: 'TimeSeries', group: 'measurement', x: 700, y: 90,
    definition: 'Continuous numeric series, 1 Hz from PI mirrored into CDF.' },
  { id: 'lab-sample',  label: 'LabSample',  group: 'measurement', x: 700, y: 170,
    definition: 'Discrete sample from LIMS — assay, RVP, sulfur, octane, density.' },
  { id: 'batch',       label: 'Batch',      group: 'measurement', x: 530, y: 170,
    definition: 'MES run window — feed change → feed change. Aligns ops to accounting.' },
  { id: 'event',       label: 'Event',      group: 'measurement', x: 380, y: 170,
    definition: 'Discrete operational event (controller move, mode change, alarm, custody close).' },

  // Commercial
  { id: 'crude-cargo',  label: 'CrudeCargo',  group: 'commercial', x: 90,  y: 240,
    definition: 'Inbound crude lot — vessel, pipeline batch, or rail manifest.' },
  { id: 'blend-recipe', label: 'BlendRecipe', group: 'commercial', x: 230, y: 240,
    definition: 'Blender prescription with component fractions and target specs.' },
  { id: 'product-lift', label: 'ProductLift', group: 'commercial', x: 380, y: 240,
    definition: 'Outbound lift — rack ticket, marine load, pipeline batch.' },
  { id: 'contract',     label: 'Contract',    group: 'commercial', x: 530, y: 240,
    definition: 'SIRION contract anchored to a SAP outline agreement.' },
  { id: 'supplier',     label: 'Supplier',    group: 'commercial', x: 700, y: 240,
    definition: 'Counterparty (crude producer, midstream, JV partner).' },
  { id: 'customer',     label: 'Customer',    group: 'commercial', x: 700, y: 320,
    definition: 'Offtake counterparty — wholesale, branded retail, or marine.' },

  // Governance
  { id: 'cert',  label: 'Certificate', group: 'governance', x: 230, y: 320,
    definition: 'Lab-issued certificate of analysis for a finished-product lift.' },
  { id: 'spec',  label: 'Spec',        group: 'governance', x: 90,  y: 320,
    definition: 'Regulatory spec (ASTM D975, EPA Tier 3, RVP seasonals).' },
];

export const KG_EDGES: KgEdge[] = [
  // asset hierarchy
  { from: 'refinery',  to: 'unit',         label: 'contains' },
  { from: 'unit',      to: 'equipment',    label: 'contains' },
  { from: 'equipment', to: 'sensor',       label: 'hasSensor' },
  { from: 'sensor',    to: 'time-series',  label: 'emits' },
  { from: 'unit',      to: 'controller',   label: 'controlledBy' },
  { from: 'controller', to: 'sensor',      label: 'reads' },
  { from: 'controller', to: 'event',       label: 'produces' },

  // ops time / events
  { from: 'unit',       to: 'batch',       label: 'runs' },
  { from: 'batch',      to: 'event',       label: 'emits' },
  { from: 'sensor',     to: 'lab-sample',  label: 'sampledBy' },
  { from: 'batch',      to: 'lab-sample',  label: 'characterisedBy' },

  // commercial flow
  { from: 'supplier',    to: 'crude-cargo', label: 'supplies' },
  { from: 'crude-cargo', to: 'unit',        label: 'feeds' },
  { from: 'unit',        to: 'product-lift', label: 'produces' },
  { from: 'product-lift', to: 'customer',   label: 'shippedTo' },
  { from: 'blend-recipe', to: 'product-lift', label: 'governs' },
  { from: 'contract',    to: 'supplier',    label: 'binds' },
  { from: 'contract',    to: 'customer',    label: 'binds' },
  { from: 'crude-cargo', to: 'contract',    label: 'priceUnder' },
  { from: 'product-lift', to: 'contract',   label: 'settledOn' },

  // governance
  { from: 'product-lift', to: 'cert',       label: 'certifiedBy' },
  { from: 'cert',         to: 'spec',       label: 'attests' },
  { from: 'lab-sample',   to: 'cert',       label: 'supports' },
  { from: 'spec',         to: 'blend-recipe', label: 'constrains' },
];

// --------------------------------------------------------------------------
// Real-time vs batch flow diagram. Re-uses CONNECTORS, splits by eventDriven.
// Returns layout-ready hops for a two-lane SVG.
// --------------------------------------------------------------------------
export interface FlowHop {
  id: string;
  fromLabel: string;
  toLabel: string;
  fromKind: SystemKind;
  toKind: SystemKind;
  format: string;
  frequency: string;
  payloadKb: number;
  /** Annotated latency for this hop in ms. */
  latencyMs: number;
  realTime: boolean;
}

export function buildFlowHops(): FlowHop[] {
  const rng = makeRng(SEED ^ 0xf1);
  const byId = new Map<string, DataSource>();
  DATA_SOURCES.forEach((s) => byId.set(s.id, s));

  return CONNECTORS.map((c) => {
    const fromS = byId.get(c.fromId);
    const toS = byId.get(c.toId);
    // Latency model: real-time 250ms-1.5s, batch 90s-15min.
    const lat = c.eventDriven
      ? Math.round(between(rng, 250, 1500))
      : Math.round(between(rng, 90_000, 900_000));
    return {
      id: c.id,
      fromLabel: fromS?.name ?? c.fromId,
      toLabel: toS?.name ?? c.toId,
      fromKind: fromS?.kind ?? 'other',
      toKind: toS?.kind ?? 'other',
      format: c.format,
      frequency: c.frequency,
      payloadKb: c.payloadKbAvg,
      latencyMs: lat,
      realTime: c.eventDriven,
    };
  });
}

// --------------------------------------------------------------------------
// Latency / cadence map.
// rows = SystemKind, cols = lens. Cell = bucket or null.
// --------------------------------------------------------------------------
export type LatencyBucket = 'sub-sec' | 'sec' | 'min' | 'hour' | 'day' | null;

export const LATENCY_LABELS: Record<Exclude<LatencyBucket, null>, string> = {
  'sub-sec': '<1s',
  sec: 's',
  min: 'min',
  hour: 'hr',
  day: 'd',
};

export const LATENCY_COLOR: Record<Exclude<LatencyBucket, null>, string> = {
  'sub-sec': '#fbbf24', // amber-400
  sec: '#f59e0b', // amber-500
  min: '#22d3ee', // accent-400
  hour: '#0891b2', // cyan-700
  day: '#475569', // slate-600
};

// Encode the SRD's "real-time vs batch" matrix for which lenses consume which
// kinds at which cadence. Empty cells = no edge.
const LATENCY_MATRIX_RAW: Record<SystemKind, Record<string, LatencyBucket>> = {
  'pi-af': {
    'feedstock-intelligence': 'min',
    'crude-scheduling': 'min',
    'yield-slate': 'min',
    'energy-carbon': 'sec',
    'blending-offsites': 'sec',
    'digital-twin': 'sub-sec',
    'asset-reliability': 'sec',
    'process-safety': 'sub-sec',
    'logistics-mplx': 'min',
    'inventory-capital': 'min',
    'decarbonization': 'hour',
    'model-explainability': 'min',
    'cybersecurity-ot': 'sub-sec',
    'production-accounting': 'min',
  },
  'cognite-cdf': {
    'feedstock-intelligence': 'sec',
    'crude-scheduling': 'sec',
    'yield-slate': 'sec',
    'energy-carbon': 'sec',
    'blending-offsites': 'sec',
    'digital-twin': 'sub-sec',
    'asset-reliability': 'sec',
    'process-safety': 'sec',
    'logistics-mplx': 'sec',
    'inventory-capital': 'min',
    'decarbonization': 'min',
    'model-explainability': 'sec',
    'cybersecurity-ot': 'sec',
    'production-accounting': 'min',
  },
  'sap-erp': {
    'feedstock-intelligence': 'min',
    'crude-scheduling': 'min',
    'yield-slate': null,
    'energy-carbon': null,
    'blending-offsites': 'min',
    'digital-twin': null,
    'asset-reliability': 'hour',
    'process-safety': null,
    'logistics-mplx': 'min',
    'inventory-capital': 'sec',
    'decarbonization': 'day',
    'model-explainability': 'min',
    'cybersecurity-ot': null,
    'production-accounting': 'sec',
  },
  flowcal: {
    'feedstock-intelligence': null,
    'crude-scheduling': 'min',
    'yield-slate': null,
    'energy-carbon': null,
    'blending-offsites': 'min',
    'digital-twin': null,
    'asset-reliability': null,
    'process-safety': null,
    'logistics-mplx': 'sec',
    'inventory-capital': 'min',
    'decarbonization': null,
    'model-explainability': 'min',
    'cybersecurity-ot': null,
    'production-accounting': 'sec',
  },
  tips: {
    'feedstock-intelligence': null,
    'crude-scheduling': null,
    'yield-slate': null,
    'energy-carbon': null,
    'blending-offsites': 'min',
    'digital-twin': null,
    'asset-reliability': null,
    'process-safety': null,
    'logistics-mplx': 'sec',
    'inventory-capital': 'min',
    'decarbonization': null,
    'model-explainability': 'min',
    'cybersecurity-ot': null,
    'production-accounting': 'sec',
  },
  sirion: {
    'feedstock-intelligence': 'hour',
    'crude-scheduling': 'min',
    'yield-slate': null,
    'energy-carbon': null,
    'blending-offsites': null,
    'digital-twin': null,
    'asset-reliability': null,
    'process-safety': null,
    'logistics-mplx': 'hour',
    'inventory-capital': 'hour',
    'decarbonization': null,
    'model-explainability': 'min',
    'cybersecurity-ot': null,
    'production-accounting': 'hour',
  },
  'argus-platts': {
    'feedstock-intelligence': 'sec',
    'crude-scheduling': 'sec',
    'yield-slate': 'min',
    'energy-carbon': 'min',
    'blending-offsites': 'min',
    'digital-twin': null,
    'asset-reliability': null,
    'process-safety': null,
    'logistics-mplx': 'min',
    'inventory-capital': 'min',
    'decarbonization': 'hour',
    'model-explainability': 'min',
    'cybersecurity-ot': null,
    'production-accounting': 'hour',
  },
  'lab-lims': {
    'feedstock-intelligence': 'min',
    'crude-scheduling': 'min',
    'yield-slate': 'min',
    'energy-carbon': null,
    'blending-offsites': 'min',
    'digital-twin': null,
    'asset-reliability': 'hour',
    'process-safety': 'hour',
    'logistics-mplx': null,
    'inventory-capital': 'hour',
    'decarbonization': null,
    'model-explainability': 'min',
    'cybersecurity-ot': null,
    'production-accounting': 'min',
  },
  apc: {
    'feedstock-intelligence': null,
    'crude-scheduling': null,
    'yield-slate': 'sec',
    'energy-carbon': 'sec',
    'blending-offsites': null,
    'digital-twin': 'sub-sec',
    'asset-reliability': 'sec',
    'process-safety': 'sub-sec',
    'logistics-mplx': null,
    'inventory-capital': null,
    'decarbonization': null,
    'model-explainability': 'sec',
    'cybersecurity-ot': 'sec',
    'production-accounting': null,
  },
  mes: {
    'feedstock-intelligence': null,
    'crude-scheduling': 'min',
    'yield-slate': 'sec',
    'energy-carbon': 'min',
    'blending-offsites': 'sec',
    'digital-twin': 'sec',
    'asset-reliability': null,
    'process-safety': null,
    'logistics-mplx': null,
    'inventory-capital': 'min',
    'decarbonization': null,
    'model-explainability': 'sec',
    'cybersecurity-ot': null,
    'production-accounting': 'sec',
  },
  edw: {
    'feedstock-intelligence': 'hour',
    'crude-scheduling': 'hour',
    'yield-slate': 'hour',
    'energy-carbon': 'hour',
    'blending-offsites': 'hour',
    'digital-twin': null,
    'asset-reliability': 'hour',
    'process-safety': 'day',
    'logistics-mplx': 'hour',
    'inventory-capital': 'hour',
    'decarbonization': 'hour',
    'model-explainability': 'hour',
    'cybersecurity-ot': 'day',
    'production-accounting': 'hour',
  },
  eventhubs: {
    'feedstock-intelligence': 'sec',
    'crude-scheduling': 'sec',
    'yield-slate': 'sub-sec',
    'energy-carbon': 'sub-sec',
    'blending-offsites': 'sub-sec',
    'digital-twin': 'sub-sec',
    'asset-reliability': 'sub-sec',
    'process-safety': 'sub-sec',
    'logistics-mplx': 'sub-sec',
    'inventory-capital': 'sec',
    'decarbonization': 'min',
    'model-explainability': 'sub-sec',
    'cybersecurity-ot': 'sub-sec',
    'production-accounting': 'sec',
  },
  'rest-api': {
    'feedstock-intelligence': 'sec',
    'crude-scheduling': 'sec',
    'yield-slate': 'sec',
    'energy-carbon': 'sec',
    'blending-offsites': 'sec',
    'digital-twin': 'sub-sec',
    'asset-reliability': 'sec',
    'process-safety': 'sec',
    'logistics-mplx': 'sec',
    'inventory-capital': 'sec',
    'decarbonization': 'min',
    'model-explainability': 'sec',
    'cybersecurity-ot': 'sec',
    'production-accounting': 'sec',
  },
  other: {
    'feedstock-intelligence': null,
    'crude-scheduling': 'min',
    'yield-slate': null,
    'energy-carbon': 'hour',
    'blending-offsites': null,
    'digital-twin': null,
    'asset-reliability': null,
    'process-safety': 'hour',
    'logistics-mplx': 'min',
    'inventory-capital': 'min',
    'decarbonization': 'hour',
    'model-explainability': null,
    'cybersecurity-ot': null,
    'production-accounting': null,
  },
};

export interface LatencyCell {
  kind: SystemKind;
  lensId: string;
  bucket: LatencyBucket;
}

export function buildLatencyMatrix(): LatencyCell[] {
  const out: LatencyCell[] = [];
  KIND_ORDER.forEach((k) => {
    LENSES.forEach((l) => {
      out.push({ kind: k, lensId: l.id, bucket: LATENCY_MATRIX_RAW[k]?.[l.id] ?? null });
    });
  });
  return out;
}

// --------------------------------------------------------------------------
// Data-quality scorecard — DAMA dimensions per source.
// 5 dims: completeness, freshness, validity, consistency, accuracy.
// 7-10 sources sorted by overall.
// --------------------------------------------------------------------------
export const DAMA_DIMS = ['completeness', 'freshness', 'validity', 'consistency', 'accuracy'] as const;
export type DamaDim = (typeof DAMA_DIMS)[number];

export interface QualityRow {
  sourceId: string;
  name: string;
  scores: Record<DamaDim, number>; // 0..100
  overall: number;
  worstDim: DamaDim;
}

export interface QualityFailure {
  sourceId: string;
  name: string;
  dim: DamaDim;
  score: number;
  detail: string;
}

export function buildQualityRows(): { rows: QualityRow[]; watchlist: QualityFailure[] } {
  const rng = makeRng(SEED ^ 0xc1);

  // Pick 9 anchor sources covering the diversity of kinds.
  const anchors = [
    'pi-galveston',
    'pi-garyville',
    'cognite-cdf',
    'sap-s4',
    'flowcal-marine',
    'lab-galveston',
    'eventhubs-bus',
    'argus-crude',
    'tips-terminals',
    'sirion-clm',
  ];

  const rows: QualityRow[] = anchors
    .flatMap<QualityRow>((id) => {
      const src = DATA_SOURCES.find((s) => s.id === id);
      if (!src) return [];
      const base = between(rng, 87, 98);
      const scores: Record<DamaDim, number> = {
        completeness: Math.min(99.5, base + between(rng, -1.4, 2.1)),
        freshness:    Math.min(99.5, base + between(rng, -2.6, 1.8)),
        validity:     Math.min(99.5, base + between(rng, -1.0, 1.4)),
        consistency:  Math.min(99.5, base + between(rng, -1.8, 1.2)),
        accuracy:     Math.min(99.5, base + between(rng, -2.4, 1.6)),
      };
      const overall = (Object.values(scores).reduce((s, v) => s + v, 0)) / 5;
      let worstDim: DamaDim = 'completeness';
      let worstVal = Infinity;
      DAMA_DIMS.forEach((d) => {
        if (scores[d] < worstVal) {
          worstVal = scores[d];
          worstDim = d;
        }
      });
      return [{
        sourceId: id,
        name: src.name,
        scores,
        overall,
        worstDim,
      }];
    })
    .sort((a, b) => b.overall - a.overall);

  // Watchlist: bottom-3 worst dimensions across the corpus.
  const all: QualityFailure[] = [];
  rows.forEach((r) => {
    DAMA_DIMS.forEach((d) => {
      all.push({
        sourceId: r.sourceId,
        name: r.name,
        dim: d,
        score: r.scores[d],
        detail: failureDetail(r.sourceId, d),
      });
    });
  });
  const watchlist = all.sort((a, b) => a.score - b.score).slice(0, 3);

  return { rows, watchlist };
}

function failureDetail(sourceId: string, dim: DamaDim): string {
  const map: Record<string, Partial<Record<DamaDim, string>>> = {
    'pi-galveston': {
      completeness: '14 stale tags on FCC overhead loop (2.1M total)',
      freshness:    'Compression deviation 0.31% rel — within band',
      consistency:  'Redundant analyzer disagreement on AI2210',
    },
    'pi-garyville': {
      validity:    'Coker drum thermocouple drift on TI4501',
      freshness:   'Replication-to-DR lag spiked to 4.2s briefly',
    },
    'cognite-cdf': {
      consistency: 'Asset hierarchy contextualisation drift on FCC tree',
      accuracy:    '218 failed contextualisations queued',
    },
    'sap-s4': {
      validity:    '47 master-data exceptions open (material master)',
      consistency: '3 failed posts (24h) on outbound delivery doc',
    },
    'flowcal-marine': {
      validity:   'Open dispute on movement GVR-MX-2026-118-A',
      accuracy:   'Meter factor at 0.014% drift — proves pending',
    },
    'lab-galveston': {
      freshness:   'Sample turnaround p95 218 min (target 180)',
      validity:    '2 instruments past calibration window',
    },
    'eventhubs-bus': {
      validity:    '4 schema-registry rejections in last 24h',
      consistency: 'Avro-vs-JSON mismatch on cmrcl-* hubs',
    },
    'argus-crude': {
      freshness:   'Tick latency p95 4.8s (within SLA)',
    },
    'tips-terminals': {
      accuracy:    '0.07% late ticket arrivals (Detroit)',
    },
    'sirion-clm': {
      freshness:   '38 contract renewals due in next 30 days',
      accuracy:    'Clause-extraction confidence 94.1%',
    },
  };
  return map[sourceId]?.[dim] ?? `${dim} dimension trending lower (DAMA dim)`;
}

// --------------------------------------------------------------------------
// Governance & access matrix — domain × role.
// Domains: Operations / Lab / Commercial / Finance / Safety / Lineage.
// Roles: planner / operator / executive / trader / external auditor.
// --------------------------------------------------------------------------
export type AccessGlyph = 'rw' | 'ro' | 'restricted' | 'denied';

export const ROLES = ['planner', 'operator', 'executive', 'trader', 'external'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  planner: 'Planner',
  operator: 'Operator',
  executive: 'Executive',
  trader: 'Trader',
  external: 'External Auditor',
};

export interface DomainRow {
  id: string;
  label: string;
  description: string;
  access: Record<Role, AccessGlyph>;
}

export const DOMAINS: DomainRow[] = [
  {
    id: 'operations',
    label: 'Operations Telemetry',
    description: 'PI tags, APC pins, MES batch markers',
    access: { planner: 'ro', operator: 'rw', executive: 'ro', trader: 'restricted', external: 'restricted' },
  },
  {
    id: 'lab',
    label: 'Lab & Quality',
    description: 'Assays, RVP/sulfur, cert-of-analysis',
    access: { planner: 'ro', operator: 'ro', executive: 'ro', trader: 'restricted', external: 'ro' },
  },
  {
    id: 'commercial',
    label: 'Commercial',
    description: 'SAP nominations, prices, contracts',
    access: { planner: 'rw', operator: 'denied', executive: 'ro', trader: 'rw', external: 'restricted' },
  },
  {
    id: 'finance',
    label: 'Finance & Reconciled',
    description: 'EDW marts, BSEG, daily margin',
    access: { planner: 'restricted', operator: 'denied', executive: 'rw', trader: 'restricted', external: 'ro' },
  },
  {
    id: 'safety',
    label: 'Safety & Cyber',
    description: 'Alarm logs, OT zone events',
    access: { planner: 'restricted', operator: 'rw', executive: 'ro', trader: 'denied', external: 'ro' },
  },
  {
    id: 'lineage',
    label: 'Decision Lineage',
    description: 'Model registry, decision logs',
    access: { planner: 'ro', operator: 'ro', executive: 'ro', trader: 'ro', external: 'rw' },
  },
];

export function activeAccessRequests(): number {
  // Deterministic count derived from PRNG.
  const rng = makeRng(SEED ^ 0xa1);
  return Math.round(between(rng, 6, 14));
}

// --------------------------------------------------------------------------
// Ingestion enrichment pipeline — Land → Validate → Contextualize → Enrich →
// Publish. Per-stage runtime ms + error rate. Click-through samples.
// --------------------------------------------------------------------------
export interface PipelineStage {
  id: string;
  label: string;
  runtimeMs: number;
  errorRatePct: number;
  description: string;
  before: string;
  after: string;
}

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 'land',
    label: 'Land',
    runtimeMs: 28,
    errorRatePct: 0.02,
    description: 'Raw ingest from PI extractor / Event Hubs / Synapse Link replicator. Append-only landing zone, schema-on-read.',
    before: '{"raw":"{\\"tag\\":\\"GBR.CDU1.FI3402.PV\\",\\"v\\":84217.6,\\"t\\":1745847127512}"}',
    after:  '{"externalId":"pi:GBR:GBR.CDU1.FI3402.PV","ts":"2026-04-28T14:12:07.512Z","value":84217.6}',
  },
  {
    id: 'validate',
    label: 'Validate',
    runtimeMs: 41,
    errorRatePct: 0.18,
    description: 'Schema, range, unit, and quality-flag checks. Quarantine bucket for rejects.',
    before: '{"value":84217.6,"uom":"BBL/D","quality":"Good"}',
    after:  '{"value":84217.6,"uom":"BBL/D","quality":"Good","valid":true,"checks":["range","uom","quality_flag"]}',
  },
  {
    id: 'contextualize',
    label: 'Contextualize',
    runtimeMs: 86,
    errorRatePct: 0.72,
    description: 'Bind tag → equipment → unit → refinery via Cognite asset graph. Enrich with AF metadata + SAP equipment id.',
    before: '{"externalId":"pi:GBR:GBR.CDU1.FI3402.PV","value":84217.6}',
    after:  '{"externalId":"pi:GBR:GBR.CDU1.FI3402.PV","value":84217.6,"asset":"GBR/CDU1/Charge","unit":"CDU1","sap_equip":"100214412","criticality":"high"}',
  },
  {
    id: 'enrich',
    label: 'Enrich',
    runtimeMs: 132,
    errorRatePct: 0.41,
    description: 'Derive features: rolling p95, anomaly score, lab-aligned blend ratio, $/bbl margin contribution.',
    before: '{"asset":"GBR/CDU1/Charge","value":84217.6}',
    after:  '{"asset":"GBR/CDU1/Charge","value":84217.6,"p95_24h":85102.4,"z":-0.31,"margin_contrib_usd_d":18420}',
  },
  {
    id: 'publish',
    label: 'Publish',
    runtimeMs: 22,
    errorRatePct: 0.04,
    description: 'Fan out to CDF time-series, Event Hubs, and Synapse micro-batch. Audit watermark stamped.',
    before: '{"externalId":"pi:GBR:GBR.CDU1.FI3402.PV"}',
    after:  '{"published_to":["cdf:timeseries","eventhubs:ot-pi-gbr-tags-v1","synapse:raw.pi_tick"],"watermark":"2026-04-28T14:12:07.620Z"}',
  },
];

// --------------------------------------------------------------------------
// Issue log / data incidents.
// --------------------------------------------------------------------------
export type IncidentSeverity = 'sev-1' | 'sev-2' | 'sev-3';
export type IncidentStatus = 'open' | 'mitigating' | 'monitoring' | 'resolved';

export interface Incident {
  id: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  source: string;
  openedAt: string;
  resolvedAt: string | null;
  owner: string;
}

export const INCIDENTS: Incident[] = [
  {
    id: 'INC-26-118-014',
    title: 'PI tag stale: GBR.CDU.TI-401',
    severity: 'sev-2',
    status: 'mitigating',
    source: 'pi-galveston',
    openedAt: '2026-04-28T11:42:00Z',
    resolvedAt: null,
    owner: 'GBR Ops Data',
  },
  {
    id: 'INC-26-118-013',
    title: 'Cognite contextualisation drift on FCC asset hierarchy',
    severity: 'sev-2',
    status: 'open',
    source: 'cognite-cdf',
    openedAt: '2026-04-28T08:14:00Z',
    resolvedAt: null,
    owner: 'CDF Stewards',
  },
  {
    id: 'INC-26-117-031',
    title: 'SAP material master mismatch with Flowcal cargo 2027-Q1-014',
    severity: 'sev-3',
    status: 'monitoring',
    source: 'sap-s4',
    openedAt: '2026-04-27T19:02:00Z',
    resolvedAt: null,
    owner: 'Master Data Council',
  },
  {
    id: 'INC-26-117-022',
    title: 'Event Hubs schema-registry rejection on cmrcl-margin-updates-v1',
    severity: 'sev-2',
    status: 'resolved',
    source: 'eventhubs-bus',
    openedAt: '2026-04-27T13:11:00Z',
    resolvedAt: '2026-04-27T15:48:00Z',
    owner: 'Streaming Platform',
  },
  {
    id: 'INC-26-117-008',
    title: 'LabWare instrument calibration debt — GVR HPLC-2 / GBR GC-7',
    severity: 'sev-3',
    status: 'mitigating',
    source: 'lab-galveston',
    openedAt: '2026-04-27T07:18:00Z',
    resolvedAt: null,
    owner: 'Site Lab Leads',
  },
  {
    id: 'INC-26-116-041',
    title: 'AIS ETA noise σ exceeded threshold for inbound MARAN ALEXANDRA',
    severity: 'sev-3',
    status: 'monitoring',
    source: 'ais-marine',
    openedAt: '2026-04-26T22:34:00Z',
    resolvedAt: null,
    owner: 'Logistics Platform',
  },
  {
    id: 'INC-26-116-019',
    title: 'SIRION clause extraction confidence dipped to 91% on WCS Q2 amendment',
    severity: 'sev-3',
    status: 'resolved',
    source: 'sirion-clm',
    openedAt: '2026-04-26T11:09:00Z',
    resolvedAt: '2026-04-27T09:14:00Z',
    owner: 'Contract Intelligence',
  },
  {
    id: 'INC-26-115-002',
    title: 'Synapse Pipelines backlog on raw.tips_ticket_event — recovered',
    severity: 'sev-2',
    status: 'resolved',
    source: 'edw-mpc',
    openedAt: '2026-04-25T03:48:00Z',
    resolvedAt: '2026-04-25T06:21:00Z',
    owner: 'Analytics Eng',
  },
];

// --------------------------------------------------------------------------
// Coverage rollup — each lens classed by feed status.
// "full" = all required kinds healthy.
// "partial" = some required kinds degraded.
// "pending" = key kind not yet integrated.
// --------------------------------------------------------------------------
export type Coverage = 'full' | 'partial' | 'pending';

export interface CoverageRow {
  lensId: string;
  short: string;
  title: string;
  status: Coverage;
  feedsHealthy: number;
  feedsRequired: number;
}

export function buildCoverage(): CoverageRow[] {
  const rng = makeRng(SEED ^ 0xc0);
  const lensRequired: Record<string, number> = {
    'feedstock-intelligence': 6,
    'crude-scheduling': 7,
    'yield-slate': 6,
    'energy-carbon': 5,
    'blending-offsites': 6,
    'digital-twin': 5,
    'asset-reliability': 5,
    'process-safety': 6,
    'logistics-mplx': 6,
    'inventory-capital': 6,
    'decarbonization': 5,
    'model-explainability': 8,
    'cybersecurity-ot': 4,
    'production-accounting': 7,
  };

  return LENSES.map((l) => {
    const req = lensRequired[l.id] ?? 5;
    const r = rng();
    let status: Coverage;
    let healthy: number;
    if (r > 0.8) {
      status = 'pending';
      healthy = Math.max(2, req - Math.round(between(rng, 2, 3)));
    } else if (r > 0.4) {
      status = 'partial';
      healthy = req - Math.round(between(rng, 1, 2));
    } else {
      status = 'full';
      healthy = req;
    }
    return {
      lensId: l.id,
      short: l.short,
      title: l.title,
      status,
      feedsHealthy: healthy,
      feedsRequired: req,
    };
  });
}
