// Deterministic synthetic data for the Yield & Product Slate Maximizer
// prototype. Pure functions, no React, no external deps. A seeded mulberry32
// PRNG keeps every render stable so tests / screenshots are reproducible.

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

export type Product =
  | 'lpg'
  | 'naphtha'
  | 'gasoline'
  | 'jet'
  | 'distillate'
  | 'vgo'
  | 'residue'
  | 'asphalt'
  | 'coke'
  | 'fuelGas';

export type Crude = 'WTI' | 'Bakken' | 'WCS' | 'Mars' | 'Saharan';

export interface KpiSpark {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number; // signed % vs prior period (or pp where flagged)
  unitIsPp?: boolean;
  status: 'ok' | 'warn' | 'danger' | 'neutral';
  spark: number[];
}

export interface SlateBar {
  /** Optimal vs actual stacked composition. Values must sum to ~1. */
  label: 'Optimal' | 'Actual';
  parts: Record<Product, number>;
}

export interface RadarCrude {
  crude: Crude;
  /** Yield % per radar axis: lpg, naphtha, distillate, vgo, residue. */
  yields: Record<'lpg' | 'naphtha' | 'distillate' | 'vgo' | 'residue', number>;
  apiGravity: number;
  sulfurPct: number;
  netbackPerBbl: number;
}

export interface ParetoBar {
  product: Product;
  contribution: number; // $/bbl signed contribution
  shareOfTotal: number; // share of positive contributions
}

export interface HeatmapCell {
  api: number;     // X axis: API gravity bin centre
  cutF: number;    // Y axis: CDU heavy-naphtha cut point (degF)
  margin: number;  // $/bbl margin at this operating point
}

export interface HeatmapModel {
  apiBins: number[];   // X labels
  cutBins: number[];   // Y labels
  cells: HeatmapCell[];
  current: { api: number; cutF: number; margin: number };
  optimal: { api: number; cutF: number; margin: number };
}

export interface SpreadSeries {
  pair: string;
  series: number[];     // 60 daily points, $/bbl
  current: number;
  mean60: number;
  color: string;
}

export interface ScenarioCol {
  key: string;
  label: string;
  tone: 'base' | 'optimized' | 'stress';
  parts: Record<Product, number>;
  marginPerBbl: number;
  gapPerBbl: number;
  switches: number;
  octaneGiveaway: number;
  notes: string[];
}

// ---------------------------------------------------------------------------
// PRNG
// ---------------------------------------------------------------------------

/** Mulberry32 PRNG — fast, deterministic, good enough for visuals. */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// (between() helper removed — KPI sparkline build uses inline drift+vol math.)

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

export const PRODUCT_COLORS: Record<Product, string> = {
  lpg: '#fb7185',       // rose
  naphtha: '#f59e0b',   // amber-400 (primary)
  gasoline: '#fbbf24',  // amber-300
  jet: '#22d3ee',       // accent-400
  distillate: '#34d399',// emerald
  vgo: '#a78bfa',       // violet
  residue: '#64748b',   // slate
  asphalt: '#475569',   // slate-600
  coke: '#1e293b',      // slate-800
  fuelGas: '#f472b6',   // pink
};

export const PRODUCT_LABELS: Record<Product, string> = {
  lpg: 'LPG',
  naphtha: 'Naphtha',
  gasoline: 'Gasoline',
  jet: 'Jet',
  distillate: 'Distillate',
  vgo: 'VGO',
  residue: 'Residue',
  asphalt: 'Asphalt',
  coke: 'Coke',
  fuelGas: 'Fuel Gas',
};

export const CRUDE_COLORS: Record<Crude, string> = {
  WTI: '#22d3ee',
  Bakken: '#34d399',
  WCS: '#a78bfa',
  Mars: '#f59e0b',
  Saharan: '#fb7185',
};

// ---------------------------------------------------------------------------
// 1. KPI strip
// ---------------------------------------------------------------------------

export function buildKpis(seed = 19): KpiSpark[] {
  const rng = mulberry32(seed);
  const trend = (start: number, drift: number, vol: number) => {
    const out: number[] = [];
    let v = start;
    for (let i = 0; i < 24; i++) {
      v += drift + (rng() - 0.5) * vol;
      out.push(v);
    }
    return out;
  };

  return [
    {
      key: 'realized-margin',
      label: 'Realized slate margin',
      value: '$12.40',
      unit: '/bbl',
      delta: +2.6,
      status: 'ok',
      spark: trend(11.4, 0.04, 0.35),
    },
    {
      key: 'gap-optimal',
      label: 'Gap to optimal',
      value: '$0.78',
      unit: '/bbl',
      delta: -8.4,
      status: 'warn',
      spark: trend(0.95, -0.012, 0.07),
    },
    {
      key: 'switches',
      label: 'Slate switches',
      value: '6',
      unit: '/mo',
      delta: +1,
      unitIsPp: true,
      status: 'neutral',
      spark: trend(4, 0.04, 0.6),
    },
    {
      key: 'd2g',
      label: 'Distillate / gasoline',
      value: '0.71',
      unit: '',
      delta: +3.1,
      status: 'ok',
      spark: trend(0.66, 0.0025, 0.018),
    },
    {
      key: 'vol-gain',
      label: 'Volumetric gain',
      value: '3.4',
      unit: '%',
      delta: +0.4,
      unitIsPp: true,
      status: 'ok',
      spark: trend(2.9, 0.012, 0.08),
    },
    {
      key: 'octane-give',
      label: 'Octane giveaway',
      value: '$0.21',
      unit: '/bbl',
      delta: -12.0,
      status: 'ok',
      spark: trend(0.32, -0.004, 0.025),
    },
  ];
}

// ---------------------------------------------------------------------------
// 2. Optimal vs Actual stacked bars
// ---------------------------------------------------------------------------

export function buildSlateBars(): SlateBar[] {
  // Scales: gasoline 40-55%, distillate 25-40%, octane giveaway elsewhere.
  const optimal: Record<Product, number> = {
    lpg: 0.030,
    naphtha: 0.075,
    gasoline: 0.470,
    jet: 0.080,
    distillate: 0.305,
    vgo: 0.000,
    residue: 0.020,
    asphalt: 0.000,
    coke: 0.000,
    fuelGas: 0.020,
    // padding to balance to 1.000
  };
  const actual: Record<Product, number> = {
    lpg: 0.034,
    naphtha: 0.092,
    gasoline: 0.510,
    jet: 0.063,
    distillate: 0.252,
    vgo: 0.000,
    residue: 0.029,
    asphalt: 0.000,
    coke: 0.000,
    fuelGas: 0.020,
  };
  const norm = (r: Record<Product, number>): Record<Product, number> => {
    const keys = Object.keys(r) as Product[];
    const sum = keys.reduce((s, k) => s + r[k], 0);
    const out = { ...r };
    keys.forEach((k) => (out[k] = r[k] / sum));
    return out;
  };
  return [
    { label: 'Optimal', parts: norm(optimal) },
    { label: 'Actual', parts: norm(actual) },
  ];
}

/** Stacking order for the slate bars (left-to-right / bottom-to-top). */
export const SLATE_PRODUCT_ORDER: Product[] = [
  'lpg',
  'naphtha',
  'gasoline',
  'jet',
  'distillate',
  'residue',
  'fuelGas',
];

// ---------------------------------------------------------------------------
// 3. Yield-by-crude radar
// ---------------------------------------------------------------------------

export function buildRadarCrudes(): RadarCrude[] {
  return [
    {
      crude: 'WTI',
      yields: { lpg: 4, naphtha: 22, distillate: 30, vgo: 28, residue: 16 },
      apiGravity: 39.6,
      sulfurPct: 0.24,
      netbackPerBbl: 71.4,
    },
    {
      crude: 'Bakken',
      yields: { lpg: 6, naphtha: 28, distillate: 32, vgo: 22, residue: 12 },
      apiGravity: 42.1,
      sulfurPct: 0.18,
      netbackPerBbl: 70.2,
    },
    {
      crude: 'WCS',
      yields: { lpg: 2, naphtha: 12, distillate: 22, vgo: 30, residue: 34 },
      apiGravity: 20.5,
      sulfurPct: 3.50,
      netbackPerBbl: 56.9,
    },
    {
      crude: 'Mars',
      yields: { lpg: 3, naphtha: 18, distillate: 28, vgo: 29, residue: 22 },
      apiGravity: 28.4,
      sulfurPct: 1.95,
      netbackPerBbl: 67.8,
    },
  ];
}

export const RADAR_AXES: Array<keyof RadarCrude['yields']> = [
  'lpg',
  'naphtha',
  'distillate',
  'vgo',
  'residue',
];

// ---------------------------------------------------------------------------
// 4. Margin Pareto
// ---------------------------------------------------------------------------

export function buildPareto(): ParetoBar[] {
  const raw: Array<{ product: Product; contribution: number }> = [
    { product: 'gasoline', contribution: 5.85 },
    { product: 'distillate', contribution: 4.60 },
    { product: 'jet', contribution: 1.70 },
    { product: 'asphalt', contribution: 0.55 },
    { product: 'fuelGas', contribution: 0.18 },
    { product: 'coke', contribution: -0.46 },
  ];
  const positiveTotal = raw.filter((r) => r.contribution > 0).reduce((s, r) => s + r.contribution, 0) || 1;
  return raw
    .map((r) => ({
      product: r.product,
      contribution: r.contribution,
      shareOfTotal: r.contribution > 0 ? r.contribution / positiveTotal : 0,
    }))
    .sort((a, b) => b.contribution - a.contribution);
}

// ---------------------------------------------------------------------------
// 5. Yield-surface heatmap
// ---------------------------------------------------------------------------

export function buildHeatmap(seed = 41): HeatmapModel {
  const rng = mulberry32(seed);
  const apiBins = [22, 26, 30, 34, 38, 42];     // X — light to heavy
  const cutBins = [310, 330, 350, 370, 390];    // Y — heavy-naphtha cut point degF
  // Margin sweet-spot is medium-light (~api 36) at moderate cut (~360).
  const apiCenter = 36;
  const cutCenter = 358;
  const cells: HeatmapCell[] = [];
  for (let yi = 0; yi < cutBins.length; yi++) {
    for (let xi = 0; xi < apiBins.length; xi++) {
      const api = apiBins[xi];
      const cutF = cutBins[yi];
      // 2D quasi-Gaussian + small noise to look like a real surface.
      const dx = (api - apiCenter) / 14;
      const dy = (cutF - cutCenter) / 60;
      const peak = 17.5;
      const margin = peak * Math.exp(-(dx * dx + dy * dy) * 1.4) + (rng() - 0.5) * 0.7;
      cells.push({ api, cutF, margin: +Math.max(4.5, Math.min(18, margin)).toFixed(2) });
    }
  }
  // Pick current near suboptimal, optimal at peak.
  const current = { api: 30, cutF: 330, margin: cells.find((c) => c.api === 30 && c.cutF === 330)!.margin };
  // Optimal = max-margin cell.
  const opt = cells.reduce((best, c) => (c.margin > best.margin ? c : best));
  return {
    apiBins,
    cutBins,
    cells,
    current,
    optimal: { api: opt.api, cutF: opt.cutF, margin: opt.margin },
  };
}

// ---------------------------------------------------------------------------
// 6. Spread to market — multi-line of crack spreads / product premia.
// ---------------------------------------------------------------------------

export function buildSpreads(seed = 73): SpreadSeries[] {
  const rng = mulberry32(seed);
  const make = (pair: string, mid: number, vol: number, drift: number, color: string): SpreadSeries => {
    const series: number[] = [];
    let v = mid;
    for (let i = 0; i < 60; i++) {
      v += drift + (rng() - 0.5) * vol;
      series.push(+v.toFixed(2));
    }
    const mean60 = series.reduce((s, x) => s + x, 0) / series.length;
    return { pair, series, current: series[series.length - 1], mean60: +mean60.toFixed(2), color };
  };
  return [
    make('3-2-1 crack', 26.4, 0.55, 0.030, '#f59e0b'),
    make('Gasoline–WTI', 17.2, 0.42, 0.015, '#fbbf24'),
    make('Diesel–WTI', 22.6, 0.50, 0.022, '#34d399'),
    make('Jet–WTI', 19.4, 0.40, 0.012, '#22d3ee'),
  ];
}

// ---------------------------------------------------------------------------
// 7. Slate scenario comparison
// ---------------------------------------------------------------------------

export function buildScenarios(): ScenarioCol[] {
  const norm = (r: Record<Product, number>): Record<Product, number> => {
    const keys = Object.keys(r) as Product[];
    const sum = keys.reduce((s, k) => s + r[k], 0) || 1;
    const out = { ...r };
    keys.forEach((k) => (out[k] = r[k] / sum));
    return out;
  };
  return [
    {
      key: 'current',
      label: 'Current',
      tone: 'base',
      parts: norm({
        lpg: 0.034, naphtha: 0.092, gasoline: 0.510, jet: 0.063, distillate: 0.252,
        vgo: 0, residue: 0.029, asphalt: 0, coke: 0, fuelGas: 0.020,
      }),
      marginPerBbl: 12.40,
      gapPerBbl: 0.78,
      switches: 6,
      octaneGiveaway: 0.21,
      notes: [
        'Slate frozen at last LP commit',
        'No SOC adoption since 06:00 shift',
        'Octane giveaway above target',
      ],
    },
    {
      key: 'optimized',
      label: 'Optimized',
      tone: 'optimized',
      parts: norm({
        lpg: 0.030, naphtha: 0.075, gasoline: 0.470, jet: 0.080, distillate: 0.305,
        vgo: 0, residue: 0.020, asphalt: 0, coke: 0, fuelGas: 0.020,
      }),
      marginPerBbl: 13.18,
      gapPerBbl: 0.00,
      switches: 4,
      octaneGiveaway: 0.09,
      notes: [
        'Lower CDU naphtha cut point 12 °F',
        'Increase HCU diesel mode by 3.0 kbpd',
        'Re-route excess naphtha → reformer feed',
      ],
    },
    {
      key: 'stress',
      label: 'Stress (winter distillate)',
      tone: 'stress',
      parts: norm({
        lpg: 0.025, naphtha: 0.060, gasoline: 0.400, jet: 0.105, distillate: 0.380,
        vgo: 0, residue: 0.012, asphalt: 0, coke: 0, fuelGas: 0.018,
      }),
      marginPerBbl: 14.05,
      gapPerBbl: -0.87,
      switches: 9,
      octaneGiveaway: 0.06,
      notes: [
        'Heating-oil premium +$4.10/bbl',
        'FCC swing → max distillate mode',
        'Deeper hydrocracker conversion',
      ],
    },
  ];
}
