/**
 * Deterministic synthetic data for the Model Explainability & Audit Trail
 * prototype. All values are derived from a seeded mulberry32 PRNG so reloads
 * produce identical dashboards.
 */

// ---------------------------------------------------------------------------
// Seeded PRNG
// ---------------------------------------------------------------------------
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function rand() {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(0xa11ce7);
const rng = () => rand();
const between = (a: number, b: number) => a + rng() * (b - a);

// ---------------------------------------------------------------------------
// Tone helpers
// ---------------------------------------------------------------------------
export type Tone = 'ok' | 'warn' | 'danger' | 'neutral';

export function toneText(t: Tone): string {
  if (t === 'ok') return 'text-ok';
  if (t === 'warn') return 'text-warn';
  if (t === 'danger') return 'text-danger';
  return 'text-slate-300';
}

export function toneBg(t: Tone): string {
  if (t === 'ok') return 'bg-ok/10 border-ok/30';
  if (t === 'warn') return 'bg-warn/10 border-warn/30';
  if (t === 'danger') return 'bg-danger/10 border-danger/30';
  return 'bg-ink-800/40 border-ink-700';
}

export function toneStroke(t: Tone): string {
  if (t === 'ok') return '#10b981';
  if (t === 'warn') return '#f59e0b';
  if (t === 'danger') return '#ef4444';
  return '#64748b';
}

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
export interface KpiCard {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;
  tone: Tone;
  spark: number[];
  hint: string;
}

function makeSpark(base: number, vol: number, drift: number): number[] {
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < 24; i += 1) {
    v += (rng() - 0.5) * vol + drift;
    out.push(v);
  }
  return out;
}

export const kpis: KpiCard[] = [
  {
    id: 'provenance',
    label: 'Decisions w/ full Provenance',
    value: '99.6',
    unit: '%',
    delta: 0.4,
    tone: 'ok',
    spark: makeSpark(99, 0.18, 0.02),
    hint: 'closed-loop & prescriptive',
  },
  {
    id: 'explainTime',
    label: 'Mean Explanation Time',
    value: '184',
    unit: 'ms',
    delta: -8.6,
    tone: 'ok',
    spark: makeSpark(210, 6, -1.2),
    hint: 'SHAP local @ p95',
  },
  {
    id: 'audits',
    label: 'Audit Closures (30d)',
    value: '47',
    delta: 12.3,
    tone: 'ok',
    spark: makeSpark(38, 1.2, 0.45),
    hint: 'SOX + ops review',
  },
  {
    id: 'driftAlerts',
    label: 'Drift Alerts Open',
    value: '6',
    delta: 50.0,
    tone: 'warn',
    spark: makeSpark(3, 0.6, 0.18),
    hint: 'PSI > 0.2 threshold',
  },
  {
    id: 'override',
    label: 'Override Rate',
    value: '11.4',
    unit: '%',
    delta: 1.7,
    tone: 'warn',
    spark: makeSpark(10, 0.5, 0.08),
    hint: 'operator dissents',
  },
  {
    id: 'models',
    label: 'Model Versions',
    value: '64',
    delta: 6.6,
    tone: 'neutral',
    spark: makeSpark(58, 0.4, 0.25),
    hint: 'across 18 model families',
  },
];

// ---------------------------------------------------------------------------
// Featured decision card
// ---------------------------------------------------------------------------
export interface FeaturedDecision {
  id: string;
  asset: string;
  recommendation: string;
  modelId: string;
  modelVersion: string;
  predicted: number;       // probability 0..1
  baseline: number;        // probability 0..1 (model's expected value)
  confidence: number;      // 0..1
  outcome: 'accepted' | 'overridden' | 'pending';
  timestamp: string;
}

export const featured: FeaturedDecision = {
  id: 'DEC-2026-04-28-7341',
  asset: 'CDU-2 charge pump P-201A',
  recommendation: 'Reduce flow setpoint −4.2% for 90m',
  modelId: 'pump_failure_prob',
  modelVersion: 'v3.4.1',
  predicted: 0.78,
  baseline: 0.34,
  confidence: 0.91,
  outcome: 'accepted',
  timestamp: '2026-04-28 09:14:33Z',
};

// ---------------------------------------------------------------------------
// SHAP-like waterfall
// ---------------------------------------------------------------------------
export interface ShapStep {
  feature: string;
  value: string;
  contribution: number;     // signed delta on the predicted probability
}

export const shapSteps: ShapStep[] = [
  { feature: 'bearing temp Δ 1h',     value: '+5.4 °C',  contribution: 0.142 },
  { feature: 'vibration RMS x1',      value: '4.8 mm/s', contribution: 0.118 },
  { feature: 'oil debris ferrous',    value: '38 ppm',   contribution: 0.087 },
  { feature: 'discharge pressure σ',  value: '0.42 bar', contribution: 0.061 },
  { feature: 'suction strainer ΔP',   value: '0.18 bar', contribution: 0.044 },
  { feature: 'ambient humidity',      value: '74 %RH',   contribution: -0.022 },
  { feature: 'last overhaul',         value: '14 mo ago', contribution: -0.038 },
  { feature: 'maintenance backlog',   value: '0 open',   contribution: -0.052 },
];

// ---------------------------------------------------------------------------
// Decision DAG nodes & edges
// ---------------------------------------------------------------------------
export interface DagNode {
  id: string;
  kind: 'input' | 'model' | 'reco' | 'action' | 'outcome';
  title: string;
  subtitle: string;
  detail: string;
  x: number;
  y: number;
}

export interface DagEdge {
  from: string;
  to: string;
  label: string;
  ts: string;
}

export const dagNodes: DagNode[] = [
  { id: 'in',   kind: 'input',   title: 'Sensor + LIMS frame', subtitle: '142 features',     detail: 'window 09:09 – 09:14 UTC',                  x: 60,  y: 70 },
  { id: 'mdl',  kind: 'model',   title: 'pump_failure_prob',   subtitle: 'v3.4.1 · GBM',     detail: 'AUC 0.94 · validated 2026-03-30',           x: 260, y: 70 },
  { id: 'rec',  kind: 'reco',    title: 'Reduce flow −4.2%',   subtitle: 'p(fail 24h)=0.78', detail: 'Pareto-optimal vs. throughput loss',        x: 460, y: 70 },
  { id: 'act',  kind: 'action',  title: 'Operator accepted',   subtitle: 'M. Park · CR-3',   detail: 'closed-loop write to DCS at 09:15 UTC',     x: 660, y: 70 },
  { id: 'out',  kind: 'outcome', title: 'Failure averted',     subtitle: 'avoided $182k',    detail: 'temp normalised within 38m',                x: 860, y: 70 },
];

export const dagEdges: DagEdge[] = [
  { from: 'in',  to: 'mdl', label: 'schema v9 · 100% complete', ts: '09:14:31Z' },
  { from: 'mdl', to: 'rec', label: 'conf 0.91',                 ts: '09:14:33Z' },
  { from: 'rec', to: 'act', label: 'shown 14s',                 ts: '09:14:47Z' },
  { from: 'act', to: 'out', label: 'observed window 90m',       ts: '10:44:47Z' },
];

// ---------------------------------------------------------------------------
// Confidence calibration (reliability diagram)
// ---------------------------------------------------------------------------
export interface CalibBin {
  bucket: number;       // bucket center 0..1
  predicted: number;    // mean predicted prob in bucket
  observed: number;     // empirical frequency 0..1
  count: number;
}

export const calibBins: CalibBin[] = (() => {
  const out: CalibBin[] = [];
  const centers = [0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95];
  for (const c of centers) {
    // mild s-shape underconfidence in middle, overconfidence in extremes
    const ideal = c;
    const skew = c < 0.5 ? 0.04 : -0.05;
    const wobble = (rng() - 0.5) * 0.06;
    const observed = Math.max(0, Math.min(1, ideal + skew * Math.sin(c * Math.PI) + wobble));
    const count = Math.round(between(40, 220) * (1 - Math.abs(c - 0.5) * 0.6));
    out.push({ bucket: c, predicted: c, observed, count });
  }
  return out;
})();

export const brierScore = (() => {
  const totalCount = calibBins.reduce((s, b) => s + b.count, 0);
  const w = calibBins.reduce((s, b) => s + b.count * (b.observed - b.predicted) ** 2, 0);
  return w / totalCount;
})();

// ---------------------------------------------------------------------------
// Audit trail (last 12 events)
// ---------------------------------------------------------------------------
export interface AuditEvent {
  id: string;
  ts: string;            // HH:MM display
  date: string;          // YYYY-MM-DD
  actor: string;
  modelVer: string;
  action: string;
  override: boolean;
  hash: string;
  app: 'AssetRel' | 'YieldSlate' | 'BlendOff' | 'CrudeSched' | 'EnergyC' | 'ProcSafety';
}

const actors = ['M. Park', 'A. Singh', 'L. Chen', 'D. Owusu', 'R. Vega', 'sys-prism'];
const apps: AuditEvent['app'][] = ['AssetRel', 'YieldSlate', 'BlendOff', 'CrudeSched', 'EnergyC', 'ProcSafety'];
const actionPhrases = [
  'accepted reco',
  'overrode reco',
  'pushed setpoint',
  'snoozed alert',
  'replayed bundle',
  'opened audit pkg',
  'approved retrain',
  'rejected drift',
];

function hex(n: number): string {
  return Math.floor(rng() * 16 ** n).toString(16).padStart(n, '0');
}

export const auditEvents: AuditEvent[] = (() => {
  const out: AuditEvent[] = [];
  let mins = 0;
  for (let i = 0; i < 12; i += 1) {
    mins += Math.round(between(8, 55));
    const totalH = Math.floor(mins / 60);
    const hh = (9 - totalH + 24) % 24;
    const mm = (60 - (mins % 60)) % 60;
    const isOverride = rng() < 0.18;
    out.push({
      id: `DEC-2026-04-28-${7341 - i}`,
      ts: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
      date: '2026-04-28',
      actor: actors[Math.floor(rng() * actors.length)],
      modelVer: ['v3.4.1', 'v3.4.0', 'v2.8.7', 'v5.1.2', 'v4.0.0'][Math.floor(rng() * 5)],
      action: isOverride ? 'overrode reco' : actionPhrases[Math.floor(rng() * actionPhrases.length)],
      override: isOverride || rng() < 0.05,
      hash: `${hex(8)}…${hex(4)}`,
      app: apps[Math.floor(rng() * apps.length)],
    });
  }
  return out;
})();

export const auditFilters = [
  { id: 'all',       label: 'All',           count: auditEvents.length },
  { id: 'overrides', label: 'Overrides',     count: auditEvents.filter((e) => e.override).length },
  { id: 'closed',    label: 'Closed-loop',   count: 5 },
  { id: 'replay',    label: 'Replays',       count: 2 },
  { id: 'retrain',   label: 'Retrain reqs',  count: 1 },
];

// ---------------------------------------------------------------------------
// Drift line chart (90 days, top 6 features, PSI)
// ---------------------------------------------------------------------------
export interface DriftSeries {
  feature: string;
  color: string;
  values: number[];        // 90 PSI samples (one per day)
  alertDay?: number;       // index where alert was raised, if any
  current: number;
}

const driftFeatures = [
  { name: 'crude API gravity',  base: 0.08, vol: 0.012, drift: 0.0009, alert: false, color: '#22d3ee' },
  { name: 'feed sulfur',        base: 0.06, vol: 0.010, drift: 0.0006, alert: false, color: '#a78bfa' },
  { name: 'ambient temp',       base: 0.10, vol: 0.014, drift: 0.0014, alert: true,  color: '#f59e0b' },
  { name: 'reformer H₂ purity', base: 0.05, vol: 0.009, drift: 0.0004, alert: false, color: '#10b981' },
  { name: 'tank turnover',      base: 0.07, vol: 0.013, drift: 0.0011, alert: false, color: '#f472b6' },
  { name: 'unit downtime hrs',  base: 0.09, vol: 0.018, drift: 0.0021, alert: true,  color: '#fb7185' },
];

export const driftSeries: DriftSeries[] = driftFeatures.map((f) => {
  const values: number[] = [];
  let v = f.base;
  let alertDay: number | undefined;
  for (let i = 0; i < 90; i += 1) {
    v += (rng() - 0.5) * f.vol + f.drift;
    if (i > 60 && f.alert) v += 0.0035;
    v = Math.max(0.005, Math.min(0.4, v));
    values.push(v);
    if (alertDay === undefined && f.alert && v >= 0.2) alertDay = i;
  }
  return {
    feature: f.name,
    color: f.color,
    values,
    alertDay,
    current: values[values.length - 1],
  };
});

export const driftThreshold = 0.2;
export const driftWarn = 0.1;

// ---------------------------------------------------------------------------
// Override pareto
// ---------------------------------------------------------------------------
export interface OverrideReason {
  id: string;
  label: string;
  count: number;
  tone: Tone;
}

export const overrideReasons: OverrideReason[] = (() => {
  const reasons: OverrideReason[] = [
    { id: 'op',     label: 'Operator disagreement', count: Math.round(between(38, 62)), tone: 'warn' },
    { id: 'cons',   label: 'Constraint violation',  count: Math.round(between(24, 40)), tone: 'danger' },
    { id: 'data',   label: 'Data quality',          count: Math.round(between(18, 32)), tone: 'warn' },
    { id: 'sched',  label: 'Scheduling conflict',   count: Math.round(between(12, 22)), tone: 'neutral' },
    { id: 'safe',   label: 'Safety override',       count: Math.round(between( 8, 16)), tone: 'danger' },
    { id: 'other',  label: 'Other',                 count: Math.round(between( 4, 12)), tone: 'neutral' },
  ];
  reasons.sort((a, b) => b.count - a.count);
  return reasons;
})();

export const overrideTotal = overrideReasons.reduce((s, r) => s + r.count, 0);

// ---------------------------------------------------------------------------
// Seedable builders
// ---------------------------------------------------------------------------
export function buildKpis(seed?: number): KpiCard[] {
  if (seed === undefined) return kpis;
  const r = mulberry32(seed);
  const sp = (base: number, vol: number, drift: number) => {
    const out: number[] = [];
    let v = base;
    for (let i = 0; i < 24; i += 1) {
      v += (r() - 0.5) * vol + drift;
      out.push(v);
    }
    return out;
  };
  return [
    { id: 'provenance', label: 'Decisions w/ full Provenance', value: '99.6', unit: '%', delta: 0.4, tone: 'ok', spark: sp(99, 0.18, 0.02), hint: 'closed-loop & prescriptive' },
    { id: 'explainTime', label: 'Mean Explanation Time', value: '184', unit: 'ms', delta: -8.6, tone: 'ok', spark: sp(210, 6, -1.2), hint: 'SHAP local @ p95' },
    { id: 'audits', label: 'Audit Closures (30d)', value: '47', delta: 12.3, tone: 'ok', spark: sp(38, 1.2, 0.45), hint: 'SOX + ops review' },
    { id: 'driftAlerts', label: 'Drift Alerts Open', value: '6', delta: 50.0, tone: 'warn', spark: sp(3, 0.6, 0.18), hint: 'PSI > 0.2 threshold' },
    { id: 'override', label: 'Override Rate', value: '11.4', unit: '%', delta: 1.7, tone: 'warn', spark: sp(10, 0.5, 0.08), hint: 'operator dissents' },
    { id: 'models', label: 'Model Versions', value: '64', delta: 6.6, tone: 'neutral', spark: sp(58, 0.4, 0.25), hint: 'across 18 model families' },
  ];
}

export function buildCalibBins(seed?: number): CalibBin[] {
  if (seed === undefined) return calibBins;
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const out: CalibBin[] = [];
  const centers = [0.05, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95];
  for (const c of centers) {
    const ideal = c;
    const skew = c < 0.5 ? 0.04 : -0.05;
    const wobble = (r() - 0.5) * 0.06;
    const observed = Math.max(0, Math.min(1, ideal + skew * Math.sin(c * Math.PI) + wobble));
    const count = Math.round(btw(40, 220) * (1 - Math.abs(c - 0.5) * 0.6));
    out.push({ bucket: c, predicted: c, observed, count });
  }
  return out;
}

export interface AuditBundle {
  events: AuditEvent[];
  filters: typeof auditFilters;
}

export function buildAuditEvents(seed?: number): AuditBundle {
  if (seed === undefined) return { events: auditEvents, filters: auditFilters };
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const hexLocal = (n: number) =>
    Math.floor(r() * 16 ** n).toString(16).padStart(n, '0');
  const out: AuditEvent[] = [];
  let mins = 0;
  for (let i = 0; i < 12; i += 1) {
    mins += Math.round(btw(8, 55));
    const totalH = Math.floor(mins / 60);
    const hh = (9 - totalH + 24) % 24;
    const mm = (60 - (mins % 60)) % 60;
    const isOverride = r() < 0.18;
    out.push({
      id: `DEC-2026-04-28-${7341 - i}`,
      ts: `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
      date: '2026-04-28',
      actor: actors[Math.floor(r() * actors.length)],
      modelVer: ['v3.4.1', 'v3.4.0', 'v2.8.7', 'v5.1.2', 'v4.0.0'][Math.floor(r() * 5)],
      action: isOverride ? 'overrode reco' : actionPhrases[Math.floor(r() * actionPhrases.length)],
      override: isOverride || r() < 0.05,
      hash: `${hexLocal(8)}…${hexLocal(4)}`,
      app: apps[Math.floor(r() * apps.length)],
    });
  }
  const filters = [
    { id: 'all', label: 'All', count: out.length },
    { id: 'overrides', label: 'Overrides', count: out.filter((e) => e.override).length },
    { id: 'closed', label: 'Closed-loop', count: 5 },
    { id: 'replay', label: 'Replays', count: 2 },
    { id: 'retrain', label: 'Retrain reqs', count: 1 },
  ];
  return { events: out, filters };
}

export function buildDriftSeries(seed?: number): DriftSeries[] {
  if (seed === undefined) return driftSeries;
  const r = mulberry32(seed);
  return driftFeatures.map((f) => {
    const values: number[] = [];
    let v = f.base;
    let alertDay: number | undefined;
    for (let i = 0; i < 90; i += 1) {
      v += (r() - 0.5) * f.vol + f.drift;
      if (i > 60 && f.alert) v += 0.0035;
      v = Math.max(0.005, Math.min(0.4, v));
      values.push(v);
      if (alertDay === undefined && f.alert && v >= 0.2) alertDay = i;
    }
    return {
      feature: f.name,
      color: f.color,
      values,
      alertDay,
      current: values[values.length - 1],
    };
  });
}

export interface OverrideBundle {
  reasons: OverrideReason[];
  total: number;
}

export function buildOverrideReasons(seed?: number): OverrideBundle {
  if (seed === undefined) return { reasons: overrideReasons, total: overrideTotal };
  const r = mulberry32(seed);
  const btw = (a: number, b: number) => a + r() * (b - a);
  const reasons: OverrideReason[] = [
    { id: 'op', label: 'Operator disagreement', count: Math.round(btw(38, 62)), tone: 'warn' },
    { id: 'cons', label: 'Constraint violation', count: Math.round(btw(24, 40)), tone: 'danger' },
    { id: 'data', label: 'Data quality', count: Math.round(btw(18, 32)), tone: 'warn' },
    { id: 'sched', label: 'Scheduling conflict', count: Math.round(btw(12, 22)), tone: 'neutral' },
    { id: 'safe', label: 'Safety override', count: Math.round(btw(8, 16)), tone: 'danger' },
    { id: 'other', label: 'Other', count: Math.round(btw(4, 12)), tone: 'neutral' },
  ];
  reasons.sort((a, b) => b.count - a.count);
  return { reasons, total: reasons.reduce((s, x) => s + x.count, 0) };
}
