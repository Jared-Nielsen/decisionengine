// Deterministic synthetic data for the Margin Intelligence prototype.
// Pure functions, no React, no external deps. Mulberry32 PRNG keeps every render stable.

// ------------------------------- PRNG ---------------------------------------

/** Mulberry32 — deterministic, fast, good enough for visuals. */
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
const pick = <T>(rng: () => number, arr: T[]): T => arr[Math.floor(rng() * arr.length)];

// ------------------------------- TYPES --------------------------------------

export type Status = 'ok' | 'warn' | 'danger' | 'neutral';

export interface KpiSpark {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;
  deltaUnit?: string;
  status: Status;
  spark: number[];
}

export interface GaugeState {
  realized: number;
  plan: number;
  theoretical: number;
  min: number;
  max: number;
}

export interface WaterfallStep {
  label: string;
  value: number;
  kind: 'total' | 'positive' | 'negative';
}

export interface StreamPoint {
  t: number; // minutes from now (negative)
  realized: number;
  plan: number;
  bandLow: number;
  bandHigh: number;
  anomaly?: 'high' | 'low';
}

export type Aperture = '24h' | 'week' | 'month' | 'year';

export interface ApertureConfig {
  count: number;
  stepMinutes: number; // minutes per bucket
  sigma: number;
  anomalyCount: number;
}

export const APERTURE_CONFIG: Record<Aperture, ApertureConfig> = {
  '24h': { count: 288, stepMinutes: 5, sigma: 0.4, anomalyCount: 6 },
  week: { count: 168, stepMinutes: 60, sigma: 0.6, anomalyCount: 5 },
  month: { count: 90, stepMinutes: 60 * 8, sigma: 0.8, anomalyCount: 4 },
  year: { count: 365, stepMinutes: 60 * 24, sigma: 1.2, anomalyCount: 3 },
};

export interface PrescriptiveAction {
  id: string;
  title: string;
  upliftUsdPerDay: number;
  confidencePct: number;
  lever: string;
  optimizer: 'Yield' | 'Stochastic' | 'RL Setpoint' | 'Blending' | 'Logistics' | 'Hedge';
  unit: string;
  site: string;
  rationale: string;
  expiresInMin: number;
  severity: Status;
}

export interface HeatmapModel {
  products: string[]; // 6
  days: string[]; // 14 day labels (oldest -> today)
  cells: number[][]; // [productIdx][dayIdx] = $/bbl margin contribution
  todayMix: { product: string; pct: number; color: string }[];
}

export interface SiteScorecard {
  id: string;
  name: string;
  shortName: string;
  state: string;
  capacityKbpd: number;
  realized: number;
  plan: number;
  delta: number;
  capturePct: number;
  topDriver: string;
  status: Status;
}

export interface SpreadSpark {
  key: string;
  label: string;
  current: number;
  band30Low: number;
  band30High: number;
  trailing30Mean: number;
  series: number[];
  unit: string;
  tone: Status;
}

export interface ReconciliationStep {
  label: string;
  value: number; // $ millions; first is gross, last is certified
  kind: 'total' | 'positive' | 'negative';
}

export interface ReconciliationModel {
  steps: ReconciliationStep[];
  status: Status;
  asOf: string;
  custodyPct: number;
  unaccountedPct: number;
}

// ------------------------------- COLORS -------------------------------------

export const PRODUCT_COLORS: Record<string, string> = {
  Gasoline: '#fbbf24', // amber
  Distillate: '#22d3ee', // cyan
  Jet: '#a78bfa', // violet
  Asphalt: '#94a3b8', // slate
  Coke: '#475569', // dark slate
  'Fuel Gas': '#34d399', // emerald
};

export const STATUS_COLOR: Record<Status, string> = {
  ok: '#10b981',
  warn: '#f59e0b',
  danger: '#ef4444',
  neutral: '#94a3b8',
};

// ------------------------------- KPI STRIP ----------------------------------

export function buildKpis(seed = 4201): KpiSpark[] {
  const rng = makeRng(seed);
  const trend = (start: number, drift: number, vol: number, n = 24) => {
    const out: number[] = [];
    let v = start;
    for (let i = 0; i < n; i++) {
      v += drift + (rng() - 0.5) * vol;
      out.push(+v.toFixed(3));
    }
    return out;
  };

  return [
    {
      key: 'realized',
      label: 'Realized margin',
      value: '$12.46',
      unit: '/bbl',
      delta: +0.84,
      deltaUnit: '$/bbl',
      status: 'ok',
      spark: trend(11.4, 0.04, 0.18),
    },
    {
      key: 'plan',
      label: 'Plan margin',
      value: '$11.62',
      unit: '/bbl',
      delta: +0.12,
      deltaUnit: '$/bbl',
      status: 'neutral',
      spark: trend(11.5, 0.005, 0.08),
    },
    {
      key: 'capture',
      label: 'Capture rate',
      value: '87.4',
      unit: '%',
      delta: +1.9,
      deltaUnit: 'pp',
      status: 'ok',
      spark: trend(82, 0.2, 1.4),
    },
    {
      key: 'alerts',
      label: 'Live alerts open',
      value: '11',
      delta: +3,
      deltaUnit: 'count',
      status: 'warn',
      spark: trend(7, 0.15, 0.7),
    },
    {
      key: 'top-opp',
      label: 'Top opportunity',
      value: '$1.18M',
      unit: '/d',
      delta: +12.4,
      deltaUnit: '%',
      status: 'ok',
      spark: trend(0.8, 0.018, 0.08),
    },
    {
      key: 'gap',
      label: 'Crack-to-realised gap',
      value: '$2.84',
      unit: '/bbl',
      delta: -0.32,
      deltaUnit: '$/bbl',
      status: 'warn',
      spark: trend(3.4, -0.02, 0.14),
    },
  ];
}

// ------------------------------- GAUGE --------------------------------------

export function buildGauge(): GaugeState {
  return {
    realized: 12.46,
    plan: 11.62,
    theoretical: 14.10,
    min: 6.0,
    max: 16.0,
  };
}

// ------------------------------- WATERFALL ----------------------------------

export function buildWaterfall(): WaterfallStep[] {
  return [
    { label: 'Plan baseline', value: 11.62, kind: 'total' },
    { label: 'Crude basis', value: +0.46, kind: 'positive' },
    { label: 'Yield uplift', value: +0.71, kind: 'positive' },
    { label: 'Slate switch', value: -0.18, kind: 'negative' },
    { label: 'Energy intensity', value: -0.22, kind: 'negative' },
    { label: 'Demurrage drag', value: -0.34, kind: 'negative' },
    { label: 'Hedge roll', value: +0.14, kind: 'positive' },
    { label: 'Blending uplift', value: +0.27, kind: 'positive' },
    { label: 'Realized today', value: 12.46, kind: 'total' },
  ];
}

// ----------------------------- STREAMING CHART ------------------------------

function generateStream(aperture: Aperture, seed: number): StreamPoint[] {
  const cfg = APERTURE_CONFIG[aperture];
  const rng = makeRng(seed);
  const N = cfg.count;
  const sigma = cfg.sigma;
  const points: StreamPoint[] = [];

  // Drift cadence scales by point count so the curve breathes similarly
  // across apertures (a few "waves" over the window).
  const wavePeriod = N / 11;
  const driftScale = 0.004 * (cfg.stepMinutes / 5);

  let realized = 11.4;
  let plan = 11.6;

  // Pre-pick deterministic anomaly indices spread across the series
  const anomalyIndices = new Set<number>();
  // simple jittered uniform spacing using rng so it's deterministic per seed
  const anomalyPlacementRng = makeRng(seed + 17);
  for (let k = 0; k < cfg.anomalyCount; k++) {
    const slotStart = Math.floor((k / cfg.anomalyCount) * N);
    const slotEnd = Math.floor(((k + 1) / cfg.anomalyCount) * N);
    const span = Math.max(1, slotEnd - slotStart - 2);
    anomalyIndices.add(slotStart + 1 + Math.floor(anomalyPlacementRng() * span));
  }

  for (let i = 0; i < N; i++) {
    const t = -((N - 1 - i) * cfg.stepMinutes);
    const drift = driftScale + Math.sin(i / wavePeriod) * driftScale * 4;
    realized += drift + (rng() - 0.5) * sigma * 0.45;
    plan += driftScale * 0.4 + (rng() - 0.5) * sigma * 0.1;

    // Mean-reversion to keep both series roughly within the realistic band
    realized += (11.8 - realized) * 0.02;
    plan += (11.6 - plan) * 0.02;

    // Hard clamp to the $9–14/bbl band the prompt specifies
    realized = Math.max(9.0, Math.min(14.0, realized));
    plan = Math.max(10.4, Math.min(13.0, plan));

    let anomaly: StreamPoint['anomaly'] | undefined;
    if (anomalyIndices.has(i)) {
      const dir = rng() > 0.5 ? 1 : -1;
      realized += dir * Math.max(0.8, sigma * 1.6);
      realized = Math.max(9.0, Math.min(14.0, realized));
      anomaly = dir > 0 ? 'high' : 'low';
    }

    const bandHalf = sigma * 1.1 + Math.abs(Math.sin(i / Math.max(6, wavePeriod * 0.7))) * sigma * 0.5;
    points.push({
      t,
      realized: +realized.toFixed(3),
      plan: +plan.toFixed(3),
      bandLow: +(plan - bandHalf).toFixed(3),
      bandHigh: +(plan + bandHalf).toFixed(3),
      anomaly,
    });
  }
  return points;
}

export function buildStream(aperture: Aperture = '24h', seed = 1109): StreamPoint[] {
  return generateStream(aperture, seed);
}

/**
 * Same shape as buildStream() but for the immediately-prior period.
 * Different deterministic seed offset and no anomaly markers (overlay only).
 */
export function buildStreamPrevious(aperture: Aperture = '24h', seed = 1109): StreamPoint[] {
  const points = generateStream(aperture, seed + 4242);
  // strip anomaly markers — only the current period gets markers
  return points.map((p) => ({ ...p, anomaly: undefined }));
}

// ------------------------ PRESCRIPTIVE ACTION QUEUE -------------------------

export function buildActions(seed = 3307): PrescriptiveAction[] {
  const rng = makeRng(seed);
  const presets: Array<Omit<PrescriptiveAction, 'upliftUsdPerDay' | 'confidencePct' | 'expiresInMin' | 'severity' | 'id'>> = [
    {
      title: 'Reduce CDU-1 heater pass duty 1.4%',
      lever: 'CDU heater',
      optimizer: 'RL Setpoint',
      unit: 'CDU-1',
      site: 'Galveston Bay',
      rationale: 'Heater near energy ceiling vs current naphtha/kero cut economics',
    },
    {
      title: 'Swap WCS cargo to Bakken (D+5)',
      lever: 'Slate swap',
      optimizer: 'Yield',
      unit: 'Crude blend',
      site: 'Garyville',
      rationale: 'Bakken-WTI spread tightening; light end uplift > demurrage cost',
    },
    {
      title: 'Lift gasoline RVP blend ratio +0.4 psi',
      lever: 'Blend ratio',
      optimizer: 'Blending',
      unit: 'Blender BL-2',
      site: 'Catlettsburg',
      rationale: 'Within spec headroom; butane premium vs gasoline crack',
    },
    {
      title: 'Roll Q3 jet hedge 1 week early',
      lever: 'Hedge roll',
      optimizer: 'Hedge',
      unit: 'Trading desk',
      site: 'Robinson',
      rationale: 'Backwardation steepening; capture roll yield before expiry',
    },
    {
      title: 'Push FCC riser temp +6F',
      lever: 'FCC severity',
      optimizer: 'RL Setpoint',
      unit: 'FCC-1',
      site: 'Detroit',
      rationale: 'Gasoline crack > diesel; LCO penalty acceptable',
    },
    {
      title: 'Defer asphalt run 36h',
      lever: 'Slate swap',
      optimizer: 'Yield',
      unit: 'Vacuum tower',
      site: 'Salt Lake City',
      rationale: 'Asphalt margin negative; coker uplift available',
    },
    {
      title: 'Reroute jet barge to LA terminal',
      lever: 'Logistics',
      optimizer: 'Logistics',
      unit: 'Barge fleet',
      site: 'Los Angeles',
      rationale: 'West coast jet basis +$1.20/bbl over Gulf',
    },
    {
      title: 'Reduce hydrogen import 4 MMscf',
      lever: 'Energy',
      optimizer: 'Stochastic',
      unit: 'H2 plant',
      site: 'Galveston Bay',
      rationale: 'H2 cost spike; recycle slack available without ULSD spec hit',
    },
    {
      title: 'Increase coker drum cycle by 4h',
      lever: 'Coker severity',
      optimizer: 'RL Setpoint',
      unit: 'Coker A',
      site: 'Garyville',
      rationale: 'Coke premium soft; cut cycle to push residual conversion',
    },
    {
      title: 'Tighten distillate pour-point spec',
      lever: 'Blend ratio',
      optimizer: 'Blending',
      unit: 'Blender BL-1',
      site: 'Catlettsburg',
      rationale: 'Customer giveaway >0.4 deg C; tighten without rework risk',
    },
    {
      title: 'Pre-position WTI inventory at Wood River',
      lever: 'Logistics',
      optimizer: 'Logistics',
      unit: 'Pipeline',
      site: 'Robinson',
      rationale: 'Mid-Continent demand pull next cycle',
    },
    {
      title: 'Ramp reformer severity +2 RON',
      lever: 'Reformer',
      optimizer: 'RL Setpoint',
      unit: 'CCR-2',
      site: 'Los Angeles',
      rationale: 'CARBOB premium widening; H2 byproduct uplift',
    },
  ];

  const optimizerSeverity: Record<PrescriptiveAction['optimizer'], Status> = {
    'RL Setpoint': 'ok',
    Yield: 'ok',
    Blending: 'warn',
    Hedge: 'warn',
    Logistics: 'warn',
    Stochastic: 'danger',
  };

  const out: PrescriptiveAction[] = presets.map((p, i) => ({
    id: `act-${i}`,
    ...p,
    upliftUsdPerDay: Math.round(between(rng, 30_000, 1_400_000) / 1000) * 1000,
    confidencePct: Math.round(between(rng, 55, 95)),
    expiresInMin: Math.round(between(rng, 15, 240)),
    severity: optimizerSeverity[p.optimizer],
  }));

  return out.sort((a, b) => b.upliftUsdPerDay - a.upliftUsdPerDay);
}

// ------------------------------- HEATMAP ------------------------------------

export function buildHeatmap(seed = 5821): HeatmapModel {
  const rng = makeRng(seed);
  const products = ['Gasoline', 'Distillate', 'Jet', 'Asphalt', 'Coke', 'Fuel Gas'];

  // Per-product baseline $/bbl margin contribution (today)
  const baselines: Record<string, number> = {
    Gasoline: 4.6,
    Distillate: 3.8,
    Jet: 2.4,
    Asphalt: -0.6,
    Coke: 0.8,
    'Fuel Gas': 0.4,
  };

  const cells: number[][] = products.map((p) => {
    const base = baselines[p];
    const row: number[] = [];
    let v = base - 1.2; // start slightly below today
    for (let d = 0; d < 14; d++) {
      v += 0.08 + (rng() - 0.5) * 0.55;
      row.push(+v.toFixed(2));
    }
    // anchor today (last) to baseline
    row[row.length - 1] = +(base + (rng() - 0.5) * 0.2).toFixed(2);
    return row;
  });

  const days: string[] = [];
  for (let i = 13; i >= 0; i--) days.push(i === 0 ? 'Today' : `D-${i}`);

  // Today's product mix (volumetric %, sums to 100)
  const rawMix = [42, 30, 11, 6, 7, 4]; // gasoline, distillate, jet, asphalt, coke, fuel gas
  const todayMix = products.map((p, i) => ({
    product: p,
    pct: rawMix[i],
    color: PRODUCT_COLORS[p],
  }));

  return { products, days, cells, todayMix };
}

// --------------------------- SITE SCORECARD ---------------------------------

const ACTIVE_REFINERIES: Array<{ id: string; name: string; shortName: string; state: string; capacityKbpd: number }> = [
  { id: 'galveston-bay', name: 'Galveston Bay', shortName: 'GBR', state: 'TX', capacityKbpd: 593 },
  { id: 'garyville', name: 'Garyville', shortName: 'GVR', state: 'LA', capacityKbpd: 596 },
  { id: 'catlettsburg', name: 'Catlettsburg', shortName: 'CAT', state: 'KY', capacityKbpd: 291 },
  { id: 'robinson', name: 'Robinson', shortName: 'ROB', state: 'IL', capacityKbpd: 253 },
  { id: 'detroit', name: 'Detroit', shortName: 'DET', state: 'MI', capacityKbpd: 140 },
  { id: 'los-angeles', name: 'Los Angeles', shortName: 'LAR', state: 'CA', capacityKbpd: 365 },
  { id: 'salt-lake-city', name: 'Salt Lake City', shortName: 'SLC', state: 'UT', capacityKbpd: 63 },
];

export function buildSites(seed = 6011): SiteScorecard[] {
  const rng = makeRng(seed);
  const drivers = [
    'CDU heater optimization',
    'WCS basis tailwind',
    'Diesel crack tailwind',
    'Demurrage drag',
    'FCC severity push',
    'Reformer uplift',
    'Asphalt margin drag',
    'Jet basis uplift',
  ];
  const sites: SiteScorecard[] = ACTIVE_REFINERIES.map((r) => {
    const plan = +between(rng, 10.4, 12.6).toFixed(2);
    const delta = +between(rng, -1.6, 2.1).toFixed(2);
    const realized = +(plan + delta).toFixed(2);
    const capturePct = Math.round(between(rng, 70, 95));
    const status: Status = delta > 0.6 ? 'ok' : delta > -0.4 ? 'warn' : 'danger';
    return {
      id: r.id,
      name: r.name,
      shortName: r.shortName,
      state: r.state,
      capacityKbpd: r.capacityKbpd,
      realized,
      plan,
      delta,
      capturePct,
      topDriver: pick(rng, drivers),
      status,
    };
  });
  return sites;
}

// ----------------------------- SPREAD MONITOR -------------------------------

export function buildSpreads(seed = 7311): SpreadSpark[] {
  const rng = makeRng(seed);
  const make = (key: string, label: string, mid: number, vol: number, drift: number, unit: string): SpreadSpark => {
    const series: number[] = [];
    let v = mid;
    for (let i = 0; i < 30; i++) {
      v += drift + (rng() - 0.5) * vol;
      series.push(+v.toFixed(2));
    }
    const sorted = [...series].sort((a, b) => a - b);
    const band30Low = sorted[2];
    const band30High = sorted[sorted.length - 3];
    const mean = series.reduce((s, x) => s + x, 0) / series.length;
    const current = series[series.length - 1];
    const tone: Status =
      current > mean + vol * 0.6 ? 'ok' : current < mean - vol * 0.6 ? 'danger' : 'neutral';
    return {
      key,
      label,
      current,
      band30Low,
      band30High,
      trailing30Mean: +mean.toFixed(2),
      series,
      unit,
      tone,
    };
  };

  return [
    make('crack-321', '3-2-1 crack', 28.4, 1.6, 0.04, '$/bbl'),
    make('gasoline-crack', 'Gasoline crack', 22.1, 1.2, 0.05, '$/bbl'),
    make('diesel-crack', 'Diesel crack', 31.7, 1.4, -0.03, '$/bbl'),
    make('jet-crack', 'Jet crack', 24.6, 1.1, 0.06, '$/bbl'),
    make('wti-brent', 'WTI–Brent', -3.4, 0.3, -0.005, '$/bbl'),
    make('wcs-wti', 'WCS–WTI', -14.2, 0.6, -0.02, '$/bbl'),
  ];
}

// ----------------------------- RECONCILIATION ------------------------------

export function buildReconciliation(): ReconciliationModel {
  const steps: ReconciliationStep[] = [
    { label: 'Gross margin', value: 38.42, kind: 'total' },
    { label: 'Custody adj', value: -0.84, kind: 'negative' },
    { label: 'Quality giveaway', value: -0.36, kind: 'negative' },
    { label: 'Linefill move', value: +0.18, kind: 'positive' },
    { label: 'Unaccounted loss', value: -0.62, kind: 'negative' },
    { label: 'Certified net', value: 36.78, kind: 'total' },
  ];
  return {
    steps,
    status: 'warn',
    asOf: 'Closed 06:00 CT',
    custodyPct: 2.18,
    unaccountedPct: 1.62,
  };
}
