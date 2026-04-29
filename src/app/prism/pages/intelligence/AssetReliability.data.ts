/**
 * Deterministic synthetic data for the Asset Reliability & Predictive
 * Maintenance prototype. Everything is generated from a seeded mulberry32
 * PRNG so values stay consistent across reloads.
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

const rand = mulberry32(0xa55e7);
const rng = () => rand();
const between = (a: number, b: number) => a + rng() * (b - a);
const choice = <T,>(arr: readonly T[]) => arr[Math.floor(rng() * arr.length)];

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
export interface KpiCard {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;          // % change vs previous period
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];        // 24 sparkline points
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
    id: 'mtbf',
    label: 'MTBF',
    value: '3,840',
    unit: 'hrs',
    delta: 4.8,
    tone: 'ok',
    spark: makeSpark(3700, 60, 6),
  },
  {
    id: 'mttr',
    label: 'MTTR',
    value: '6.4',
    unit: 'hrs',
    delta: -3.1,
    tone: 'ok',
    spark: makeSpark(7.2, 0.4, -0.04),
  },
  {
    id: 'oee',
    label: 'OEE',
    value: '87.2',
    unit: '%',
    delta: 1.6,
    tone: 'ok',
    spark: makeSpark(85, 0.6, 0.1),
  },
  {
    id: 'critGreen',
    label: 'Critical assets in green',
    value: '78',
    unit: '%',
    delta: -2.4,
    tone: 'warn',
    spark: makeSpark(80, 1.2, -0.1),
  },
  {
    id: 'rul',
    label: 'RUL alerts open',
    value: '14',
    delta: 16.7,
    tone: 'danger',
    spark: makeSpark(10, 1.4, 0.2),
  },
  {
    id: 'planRatio',
    label: 'Planned : Unplanned',
    value: '4.6 : 1',
    delta: 8.0,
    tone: 'ok',
    spark: makeSpark(3.8, 0.25, 0.03),
  },
];

// ---------------------------------------------------------------------------
// Criticality matrix (5x5)
// ---------------------------------------------------------------------------
export interface CritCell {
  l: number;            // likelihood 1..5
  c: number;            // consequence 1..5
  count: number;
  level: 'low' | 'med' | 'high';
}

export const critMatrix: CritCell[] = (() => {
  const cells: CritCell[] = [];
  for (let l = 1; l <= 5; l += 1) {
    for (let c = 1; c <= 5; c += 1) {
      const score = l * c;
      // bias counts toward lower-risk cells
      const peak = 6 - Math.abs(score - 6) * 0.6;
      const count = Math.max(0, Math.round(peak + (rng() - 0.4) * 6));
      const level: CritCell['level'] =
        score >= 15 ? 'high' : score >= 8 ? 'med' : 'low';
      cells.push({ l, c, count, level });
    }
  }
  return cells;
})();

// ---------------------------------------------------------------------------
// Equipment health heatmap
// ---------------------------------------------------------------------------
export const heatmapUnits = ['CDU', 'FCC', 'HCU', 'Reformer', 'Coker'] as const;
export const heatmapClasses = [
  'Compressors',
  'Pumps',
  'Exchangers',
  'Columns',
  'Fired Heaters',
] as const;

export type HeatmapUnit = (typeof heatmapUnits)[number];
export type HeatmapClass = (typeof heatmapClasses)[number];

export interface HeatCell {
  unit: HeatmapUnit;
  klass: HeatmapClass;
  health: number;       // 0..100, higher = better
  assets: number;
  topIssue: string;
}

const issuePool = [
  'bearing wear trend',
  'tube fouling',
  'seal leak',
  'tray flooding',
  'high skin temp',
  'corrosion rate up',
  'lube oil contamination',
  'process upset history',
  'unbalance signature',
  'misalignment 2× spike',
];

export const healthHeatmap: HeatCell[] = heatmapUnits.flatMap((unit) =>
  heatmapClasses.map((klass) => ({
    unit,
    klass,
    health: Math.round(between(38, 96)),
    assets: Math.round(between(3, 22)),
    topIssue: choice(issuePool),
  })),
);

// ---------------------------------------------------------------------------
// RUL distribution (histogram)
// ---------------------------------------------------------------------------
export interface RulBin {
  label: string;
  min: number;
  max: number;
  count: number;
  band: 'act' | 'schedule' | 'monitor';
}

export const rulBins: RulBin[] = (() => {
  const edges = [0, 30, 60, 90, 120, 180, 240, 320, 420, 540, 680, 800];
  const out: RulBin[] = [];
  for (let i = 0; i < edges.length - 1; i += 1) {
    const min = edges[i];
    const max = edges[i + 1];
    // skewed distribution: more assets in the middle bins
    const center = (min + max) / 2;
    const weight = Math.exp(-Math.pow((center - 280) / 200, 2));
    const count = Math.max(2, Math.round(weight * 70 + rng() * 6));
    const band: RulBin['band'] =
      max <= 60 ? 'act' : max <= 180 ? 'schedule' : 'monitor';
    out.push({ label: `${min}-${max}`, min, max, count, band });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Vibration RMS time series + FFT spectrum
// ---------------------------------------------------------------------------
export interface VibPoint {
  t: number;     // ms epoch
  rms: number;   // mm/s
}

export const vibTrend: VibPoint[] = (() => {
  const N = 180;
  const start = Date.now() - N * 6 * 3600 * 1000; // 6h cadence over 45 days
  const out: VibPoint[] = [];
  let v = 2.4;
  for (let i = 0; i < N; i += 1) {
    // gentle drift then a "trend break" around 70%
    const phase = i / N;
    const breakBoost = phase > 0.72 ? (phase - 0.72) * 18 : 0;
    v += (rng() - 0.5) * 0.18 + 0.004 + breakBoost * 0.04;
    v = Math.max(0.5, Math.min(8, v));
    out.push({ t: start + i * 6 * 3600 * 1000, rms: v });
  }
  return out;
})();

export const trendBreakIdx = Math.round(vibTrend.length * 0.72);

// FFT spectrum: 1×, 2×, 3× orders for a 60 Hz running speed
export interface FftBin {
  hz: number;
  mag: number;
}

export const fftSpec: FftBin[] = (() => {
  const out: FftBin[] = [];
  const runningHz = 59.6;
  const N = 96;
  const fmax = 480;
  for (let i = 0; i < N; i += 1) {
    const hz = (i / N) * fmax;
    let mag = 0.05 + rng() * 0.08;
    // peaks at 1×, 2×, 3×
    [1, 2, 3].forEach((k) => {
      const center = runningHz * k;
      const sigma = 4;
      mag += [3.6, 1.4, 0.55][k - 1] * Math.exp(-Math.pow((hz - center) / sigma, 2));
    });
    out.push({ hz, mag });
  }
  return out;
})();

export const fftRunningHz = 59.6;

// ---------------------------------------------------------------------------
// P-F curve detection technologies
// ---------------------------------------------------------------------------
export interface PfTech {
  name: string;
  // x position 0..1 along the P-F curve (0 = potential failure detected,
  // 1 = functional failure occurs)
  x: number;
  color: string;
}

export const pfTechs: PfTech[] = [
  { name: 'Vibration', x: 0.08, color: '#22d3ee' },
  { name: 'Ultrasonic', x: 0.18, color: '#a78bfa' },
  { name: 'Oil analysis', x: 0.32, color: '#34d399' },
  { name: 'Temperature', x: 0.5, color: '#f59e0b' },
  { name: 'Audible', x: 0.72, color: '#f472b6' },
  { name: 'Operational', x: 0.9, color: '#ef4444' },
];

// Featured asset's current position on the curve
export const pfAssetPosition = 0.21;

// ---------------------------------------------------------------------------
// Failure-mode Pareto
// ---------------------------------------------------------------------------
export interface FailureMode {
  name: string;
  costMm: number;     // $ MM impact YTD
  count: number;
}

export const failureModes: FailureMode[] = (() => {
  const labels = [
    'Bearing wear',
    'Seal leak',
    'Fouling',
    'Corrosion',
    'Electrical fault',
    'Lubrication',
    'Unbalance',
    'Misalignment',
    'Cavitation',
  ];
  const base = [4.2, 3.1, 2.6, 2.1, 1.7, 1.3, 1.05, 0.85, 0.55];
  return labels
    .map((name, i) => ({
      name,
      costMm: +(base[i] + (rng() - 0.5) * 0.3).toFixed(2),
      count: Math.round(between(6, 28) + (9 - i) * 2),
    }))
    .sort((a, b) => b.costMm - a.costMm);
})();

// ---------------------------------------------------------------------------
// Top 10 at-risk assets table
// ---------------------------------------------------------------------------
export interface AtRiskAsset {
  id: string;
  description: string;
  unit: HeatmapUnit;
  klass: HeatmapClass;
  riskScore: number;     // 0..100, higher = riskier
  rulDays: number;
  action: string;
  impactMm: number;      // $MM exposure
}

const actions = [
  'Schedule lube change',
  'Replace mech seal',
  'Order spare bearing',
  'Inspect impeller',
  'Reduce speed setpoint',
  'Plan tube cleaning',
  'Coupling alignment',
  'Vibration retest 24h',
  'Tighten foundation bolts',
  'Open work order — bearing',
];

export const atRisk: AtRiskAsset[] = (() => {
  const ids = ['K-101A', 'P-204B', 'E-321', 'C-402', 'H-501', 'P-118A', 'K-225', 'E-650', 'P-309', 'C-705'];
  return ids.map((id, i) => {
    const klass = i % 3 === 0 ? 'Compressors' : i % 3 === 1 ? 'Pumps' : 'Exchangers';
    return {
      id,
      description: `${klass.slice(0, -1)} skid ${id}`,
      unit: heatmapUnits[i % heatmapUnits.length],
      klass: klass as HeatmapClass,
      riskScore: Math.round(95 - i * 4 - rng() * 3),
      rulDays: Math.round(between(8, 5 + i * 18)),
      action: actions[i],
      impactMm: +(between(0.4, 4.2) + (10 - i) * 0.18).toFixed(2),
    };
  });
})();

// ---------------------------------------------------------------------------
// Maintenance window optimizer (Gantt)
// ---------------------------------------------------------------------------
export interface MaintWindow {
  assetId: string;
  scheduledStart: number;     // day offset 0..90
  scheduledLen: number;
  recommendedStart: number;
  recommendedLen: number;
  priority: 'high' | 'med' | 'low';
}

export const maintWindows: MaintWindow[] = atRisk.map((a, i) => {
  const scheduledStart = Math.round(between(10, 80));
  const scheduledLen = Math.round(between(2, 6));
  const drift = Math.round(between(-14, -2));
  const recommendedStart = Math.max(1, scheduledStart + drift);
  const priority: MaintWindow['priority'] =
    a.riskScore >= 85 ? 'high' : a.riskScore >= 70 ? 'med' : 'low';
  return {
    assetId: a.id,
    scheduledStart,
    scheduledLen,
    recommendedStart,
    recommendedLen: scheduledLen + (i % 3 === 0 ? 1 : 0),
    priority,
  };
});

// ---------------------------------------------------------------------------
// Helpers exported for the page
// ---------------------------------------------------------------------------
export function healthColor(h: number): string {
  // green > yellow > red
  if (h >= 80) return '#10b981';
  if (h >= 65) return '#84cc16';
  if (h >= 50) return '#f59e0b';
  if (h >= 35) return '#f97316';
  return '#ef4444';
}

export function critColor(level: CritCell['level']): string {
  if (level === 'high') return '#ef4444';
  if (level === 'med') return '#f59e0b';
  return '#10b981';
}

export function bandColor(band: RulBin['band']): string {
  if (band === 'act') return '#ef4444';
  if (band === 'schedule') return '#f59e0b';
  return '#10b981';
}

export function priorityColor(p: MaintWindow['priority']): string {
  if (p === 'high') return '#ef4444';
  if (p === 'med') return '#f59e0b';
  return '#10b981';
}

// ---------------------------------------------------------------------------
// Seedable builders
// ---------------------------------------------------------------------------
function makeRngBundle(seed: number) {
  const r = mulberry32(seed);
  const rngLocal = () => r();
  const betweenLocal = (a: number, b: number) => a + rngLocal() * (b - a);
  const choiceLocal = <T,>(arr: readonly T[]) => arr[Math.floor(rngLocal() * arr.length)];
  return { rng: rngLocal, between: betweenLocal, choice: choiceLocal };
}

function buildSparkWith(rngLocal: () => number, base: number, vol: number, drift: number): number[] {
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < 24; i += 1) {
    v += (rngLocal() - 0.5) * vol + drift;
    out.push(v);
  }
  return out;
}

export function buildKpis(seed?: number): KpiCard[] {
  if (seed === undefined) return kpis;
  const { rng: r } = makeRngBundle(seed);
  return [
    { id: 'mtbf', label: 'MTBF', value: '3,840', unit: 'hrs', delta: 4.8, tone: 'ok', spark: buildSparkWith(r, 3700, 60, 6) },
    { id: 'mttr', label: 'MTTR', value: '6.4', unit: 'hrs', delta: -3.1, tone: 'ok', spark: buildSparkWith(r, 7.2, 0.4, -0.04) },
    { id: 'oee', label: 'OEE', value: '87.2', unit: '%', delta: 1.6, tone: 'ok', spark: buildSparkWith(r, 85, 0.6, 0.1) },
    { id: 'critGreen', label: 'Critical assets in green', value: '78', unit: '%', delta: -2.4, tone: 'warn', spark: buildSparkWith(r, 80, 1.2, -0.1) },
    { id: 'rul', label: 'RUL alerts open', value: '14', delta: 16.7, tone: 'danger', spark: buildSparkWith(r, 10, 1.4, 0.2) },
    { id: 'planRatio', label: 'Planned : Unplanned', value: '4.6 : 1', delta: 8.0, tone: 'ok', spark: buildSparkWith(r, 3.8, 0.25, 0.03) },
  ];
}

export function buildCritMatrix(seed?: number): CritCell[] {
  if (seed === undefined) return critMatrix;
  const { rng: r } = makeRngBundle(seed);
  const cells: CritCell[] = [];
  for (let l = 1; l <= 5; l += 1) {
    for (let c = 1; c <= 5; c += 1) {
      const score = l * c;
      const peak = 6 - Math.abs(score - 6) * 0.6;
      const count = Math.max(0, Math.round(peak + (r() - 0.4) * 6));
      const level: CritCell['level'] =
        score >= 15 ? 'high' : score >= 8 ? 'med' : 'low';
      cells.push({ l, c, count, level });
    }
  }
  return cells;
}

export function buildHealthHeatmap(seed?: number): HeatCell[] {
  if (seed === undefined) return healthHeatmap;
  const { between: btw, choice: ch } = makeRngBundle(seed);
  return heatmapUnits.flatMap((unit) =>
    heatmapClasses.map((klass) => ({
      unit,
      klass,
      health: Math.round(btw(38, 96)),
      assets: Math.round(btw(3, 22)),
      topIssue: ch(issuePool),
    })),
  );
}

export function buildRulBins(seed?: number): RulBin[] {
  if (seed === undefined) return rulBins;
  const { rng: r } = makeRngBundle(seed);
  const edges = [0, 30, 60, 90, 120, 180, 240, 320, 420, 540, 680, 800];
  const out: RulBin[] = [];
  for (let i = 0; i < edges.length - 1; i += 1) {
    const min = edges[i];
    const max = edges[i + 1];
    const center = (min + max) / 2;
    const weight = Math.exp(-Math.pow((center - 280) / 200, 2));
    const count = Math.max(2, Math.round(weight * 70 + r() * 6));
    const band: RulBin['band'] =
      max <= 60 ? 'act' : max <= 180 ? 'schedule' : 'monitor';
    out.push({ label: `${min}-${max}`, min, max, count, band });
  }
  return out;
}

export interface VibBuild {
  vibTrend: VibPoint[];
  trendBreakIdx: number;
}

export function buildVibTrend(seed?: number): VibBuild {
  if (seed === undefined) {
    return { vibTrend, trendBreakIdx };
  }
  const { rng: r } = makeRngBundle(seed);
  const N = 180;
  const start = Date.now() - N * 6 * 3600 * 1000;
  const out: VibPoint[] = [];
  let v = 2.4;
  for (let i = 0; i < N; i += 1) {
    const phase = i / N;
    const breakBoost = phase > 0.72 ? (phase - 0.72) * 18 : 0;
    v += (r() - 0.5) * 0.18 + 0.004 + breakBoost * 0.04;
    v = Math.max(0.5, Math.min(8, v));
    out.push({ t: start + i * 6 * 3600 * 1000, rms: v });
  }
  return { vibTrend: out, trendBreakIdx: Math.round(out.length * 0.72) };
}

export function buildFftSpec(seed?: number): FftBin[] {
  if (seed === undefined) return fftSpec;
  const { rng: r } = makeRngBundle(seed);
  const out: FftBin[] = [];
  const runningHz = 59.6;
  const N = 96;
  const fmax = 480;
  for (let i = 0; i < N; i += 1) {
    const hz = (i / N) * fmax;
    let mag = 0.05 + r() * 0.08;
    [1, 2, 3].forEach((k) => {
      const center = runningHz * k;
      const sigma = 4;
      mag += [3.6, 1.4, 0.55][k - 1] * Math.exp(-Math.pow((hz - center) / sigma, 2));
    });
    out.push({ hz, mag });
  }
  return out;
}

export function buildFailureModes(seed?: number): FailureMode[] {
  if (seed === undefined) return failureModes;
  const { rng: r, between: btw } = makeRngBundle(seed);
  const labels = [
    'Bearing wear', 'Seal leak', 'Fouling', 'Corrosion', 'Electrical fault',
    'Lubrication', 'Unbalance', 'Misalignment', 'Cavitation',
  ];
  const base = [4.2, 3.1, 2.6, 2.1, 1.7, 1.3, 1.05, 0.85, 0.55];
  return labels
    .map((name, i) => ({
      name,
      costMm: +(base[i] + (r() - 0.5) * 0.3).toFixed(2),
      count: Math.round(btw(6, 28) + (9 - i) * 2),
    }))
    .sort((a, b) => b.costMm - a.costMm);
}

export interface AtRiskBuild {
  atRisk: AtRiskAsset[];
  maintWindows: MaintWindow[];
}

export function buildAtRisk(seed?: number): AtRiskBuild {
  if (seed === undefined) return { atRisk, maintWindows };
  const { rng: r, between: btw } = makeRngBundle(seed);
  const ids = ['K-101A', 'P-204B', 'E-321', 'C-402', 'H-501', 'P-118A', 'K-225', 'E-650', 'P-309', 'C-705'];
  const newAtRisk: AtRiskAsset[] = ids.map((id, i) => {
    const klass = i % 3 === 0 ? 'Compressors' : i % 3 === 1 ? 'Pumps' : 'Exchangers';
    return {
      id,
      description: `${klass.slice(0, -1)} skid ${id}`,
      unit: heatmapUnits[i % heatmapUnits.length],
      klass: klass as HeatmapClass,
      riskScore: Math.round(95 - i * 4 - r() * 3),
      rulDays: Math.round(btw(8, 5 + i * 18)),
      action: actions[i],
      impactMm: +(btw(0.4, 4.2) + (10 - i) * 0.18).toFixed(2),
    };
  });
  const newWindows: MaintWindow[] = newAtRisk.map((a, i) => {
    const scheduledStart = Math.round(btw(10, 80));
    const scheduledLen = Math.round(btw(2, 6));
    const drift = Math.round(btw(-14, -2));
    const recommendedStart = Math.max(1, scheduledStart + drift);
    const priority: MaintWindow['priority'] =
      a.riskScore >= 85 ? 'high' : a.riskScore >= 70 ? 'med' : 'low';
    return {
      assetId: a.id,
      scheduledStart,
      scheduledLen,
      recommendedStart,
      recommendedLen: scheduledLen + (i % 3 === 0 ? 1 : 0),
      priority,
    };
  });
  return { atRisk: newAtRisk, maintWindows: newWindows };
}
