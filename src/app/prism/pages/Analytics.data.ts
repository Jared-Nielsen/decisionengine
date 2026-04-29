// Deterministic synthetic data for the Analytics & KPIs prototype.
// Pure functions, seeded mulberry32 PRNG, no React, no external deps.

// ---------------------------------------------------------------------------
// PRNG
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// TYPES
// ---------------------------------------------------------------------------

export type Tone = 'ok' | 'warn' | 'danger' | 'neutral';

export type KpiGroup =
  | 'margin'
  | 'yield'
  | 'energy'
  | 'reliability'
  | 'safety'
  | 'accounting'
  | 'inventory'
  | 'capture';

export interface SiteValue {
  /** site id from facilities.data */
  id: string;
  /** short label */
  label: string;
  /** site KPI value */
  value: number;
}

export interface Driver {
  label: string;
  /** signed contribution in the KPI's unit (positive = adds, negative = drag) */
  contribution: number;
  unit: string;
}

export interface Kpi {
  id: string;
  label: string;
  group: KpiGroup;
  /** numeric current value */
  value: number;
  /** display unit suffix */
  unit: string;
  /** target / limit (optional) */
  target?: number;
  /** higher better (default true) — flips tone logic */
  higherBetter: boolean;
  /** warn threshold expressed as fraction off target (default 0.05) */
  warnFrac?: number;
  /** danger threshold expressed as fraction off target (default 0.10) */
  dangerFrac?: number;
  /** explicit tone override */
  tone: Tone;
  /** 90-day daily series */
  spark: number[];
  /** signed % delta vs 30 days ago */
  delta30: number;
  /** primary driver explanation */
  primaryDriver: string;
  /** linked deep-link target (eg "Margin Intelligence") */
  crossLinks: string[];
  /** per-site breakdown across the 7 active refineries */
  sites: SiteValue[];
  /** ranked attribution drivers */
  drivers: Driver[];
  /** dollar/day uplift if gap closed (used for Pareto + alerts) */
  upliftPerDay?: number;
  /** decimals for value formatting */
  decimals?: number;
}

export interface KpiGroupMeta {
  id: KpiGroup;
  label: string;
  short: string;
  iconKey:
    | 'Activity'
    | 'Layers'
    | 'Zap'
    | 'Wrench'
    | 'ShieldAlert'
    | 'ScrollText'
    | 'Gauge'
    | 'BarChart3';
}

export const KPI_GROUPS: KpiGroupMeta[] = [
  { id: 'margin', label: 'Margin & Profitability', short: 'Margin', iconKey: 'BarChart3' },
  { id: 'yield', label: 'Yield & Slate', short: 'Yield', iconKey: 'Layers' },
  { id: 'energy', label: 'Energy & Carbon', short: 'Energy', iconKey: 'Zap' },
  { id: 'reliability', label: 'Reliability & Asset Health', short: 'Reliability', iconKey: 'Wrench' },
  { id: 'safety', label: 'Process Safety', short: 'Safety', iconKey: 'ShieldAlert' },
  { id: 'accounting', label: 'Production Accounting', short: 'Accounting', iconKey: 'ScrollText' },
  { id: 'inventory', label: 'Logistics & Inventory', short: 'Inventory', iconKey: 'Gauge' },
  { id: 'capture', label: 'Optimization Capture', short: 'Capture', iconKey: 'Activity' },
];

export const STATUS_COLOR: Record<Tone, string> = {
  ok: '#10b981',
  warn: '#f59e0b',
  danger: '#ef4444',
  neutral: '#94a3b8',
};

// ---------------------------------------------------------------------------
// SITE ROSTER  — re-uses the seven anchor refineries from facilities.data
// (kept as a flat constant so this file has zero React/state imports).
// ---------------------------------------------------------------------------

export interface SiteMeta {
  id: string;
  short: string;
  full: string;
}

export const SITES: SiteMeta[] = [
  { id: 'refinery-galveston-bay',  short: 'GB',  full: 'Galveston Bay' },
  { id: 'refinery-garyville',      short: 'GVL', full: 'Garyville' },
  { id: 'refinery-catlettsburg',   short: 'CAT', full: 'Catlettsburg' },
  { id: 'refinery-robinson',       short: 'ROB', full: 'Robinson' },
  { id: 'refinery-detroit',        short: 'DET', full: 'Detroit' },
  { id: 'refinery-canton',         short: 'CAN', full: 'Canton' },
  { id: 'refinery-st-paul-park',   short: 'SPP', full: 'St. Paul Park' },
  { id: 'refinery-mandan',         short: 'MAN', full: 'Mandan' },
  { id: 'refinery-los-angeles',    short: 'LAR', full: 'Los Angeles' },
  { id: 'refinery-anacortes',      short: 'ANA', full: 'Anacortes' },
  { id: 'refinery-martinez',       short: 'MTZ', full: 'Martinez RFF' },
  { id: 'refinery-salt-lake-city', short: 'SLC', full: 'Salt Lake City' },
  { id: 'refinery-el-paso',        short: 'ELP', full: 'El Paso' },
];

// ---------------------------------------------------------------------------
// SHARED SERIES BUILDER
// ---------------------------------------------------------------------------

interface SeriesOpts {
  start: number;
  drift?: number;
  vol?: number;
  /** clamp min/max to keep the synthesized walk plausible */
  min?: number;
  max?: number;
  n?: number;
}

function walk(rng: () => number, opts: SeriesOpts): number[] {
  const { start, drift = 0, vol = 0, min = -Infinity, max = Infinity, n = 90 } = opts;
  const out: number[] = [];
  let v = start;
  for (let i = 0; i < n; i++) {
    v += drift + (rng() - 0.5) * vol;
    if (v < min) v = min;
    if (v > max) v = max;
    out.push(v);
  }
  return out;
}

function pctDelta(series: number[], lookback = 30): number {
  if (series.length < lookback + 1) return 0;
  const now = series[series.length - 1];
  const prev = series[series.length - 1 - lookback];
  if (Math.abs(prev) < 1e-9) return 0;
  return ((now - prev) / prev) * 100;
}

function classifyTone(
  value: number,
  target: number | undefined,
  higherBetter: boolean,
  warnFrac = 0.04,
  dangerFrac = 0.09,
): Tone {
  if (target === undefined || target === 0) return 'neutral';
  const gap = (value - target) / Math.abs(target);
  const norm = higherBetter ? -gap : gap;
  if (norm <= -dangerFrac) return 'danger';
  if (norm <= -warnFrac) return 'warn';
  return 'ok';
}

function siteSpread(
  rng: () => number,
  base: number,
  spreadAbs: number,
  decimals = 2,
): SiteValue[] {
  return SITES.map((s) => {
    const v = base + (rng() - 0.5) * 2 * spreadAbs;
    return { id: s.id, label: s.short, value: +v.toFixed(decimals) };
  });
}

// ---------------------------------------------------------------------------
// KPI LIBRARY  (28 KPIs across 8 groups)
// ---------------------------------------------------------------------------

const SEED = 0xa11774;

interface KpiSeed {
  id: string;
  label: string;
  group: KpiGroup;
  unit: string;
  /** numeric value range used for both the current value and the spark walk */
  start: number;
  drift: number;
  vol: number;
  min: number;
  max: number;
  target?: number;
  higherBetter: boolean;
  warnFrac?: number;
  dangerFrac?: number;
  decimals?: number;
  spreadAbs: number;
  primaryDriver: string;
  crossLinks: string[];
  drivers: Driver[];
  /** $/d opportunity if closed */
  upliftPerDay?: number;
}

const KPI_SEEDS: KpiSeed[] = [
  // ---------------------------- 1. MARGIN -----------------------------------
  {
    id: 'margin-realized',
    label: 'Net realized margin',
    group: 'margin',
    unit: '$/bbl',
    start: 11.4, drift: 0.005, vol: 0.32, min: 9.2, max: 14.5,
    target: 12.5, higherBetter: true, decimals: 2, spreadAbs: 1.4,
    primaryDriver: 'Crack spreads firmed; LLS-to-Brent narrowed.',
    crossLinks: ['Margin Intelligence'],
    drivers: [
      { label: 'Distillate crack', contribution: +0.42, unit: '$/bbl' },
      { label: 'Crude differentials', contribution: +0.18, unit: '$/bbl' },
      { label: 'Octane giveaway', contribution: -0.12, unit: '$/bbl' },
    ],
    upliftPerDay: 158_000,
  },
  {
    id: 'margin-gross',
    label: 'Gross margin',
    group: 'margin',
    unit: '$/bbl',
    start: 13.6, drift: 0.004, vol: 0.30, min: 11.0, max: 16.5,
    target: 14.5, higherBetter: true, decimals: 2, spreadAbs: 1.6,
    primaryDriver: 'Cleaner gasoline blendstock economics.',
    crossLinks: ['Margin Intelligence'],
    drivers: [
      { label: 'Gasoline crack', contribution: +0.31, unit: '$/bbl' },
      { label: 'Asphalt premium', contribution: +0.09, unit: '$/bbl' },
      { label: 'LPG netback', contribution: -0.05, unit: '$/bbl' },
    ],
    upliftPerDay: 92_000,
  },
  {
    id: 'margin-crack-gap',
    label: 'Crack-to-realised gap',
    group: 'margin',
    unit: '$/bbl',
    start: 1.18, drift: -0.003, vol: 0.10, min: 0.4, max: 2.4,
    target: 0.8, higherBetter: false, decimals: 2, spreadAbs: 0.4,
    primaryDriver: 'Crude diff capture lagging vs. paper.',
    crossLinks: ['Margin Intelligence', 'Crude Scheduling'],
    drivers: [
      { label: 'Crude diff slip', contribution: +0.22, unit: '$/bbl' },
      { label: 'Logistics drag', contribution: +0.11, unit: '$/bbl' },
      { label: 'Lab cycle latency', contribution: +0.06, unit: '$/bbl' },
    ],
    upliftPerDay: 220_000,
  },
  {
    id: 'margin-321-capture',
    label: '3-2-1 crack capture',
    group: 'margin',
    unit: '%',
    start: 86.4, drift: 0.02, vol: 0.6, min: 78, max: 96,
    target: 92, higherBetter: true, decimals: 1, spreadAbs: 3,
    primaryDriver: 'Distillate-light cycle imbalance at FCC.',
    crossLinks: ['Margin Intelligence', 'Yield & Slate'],
    drivers: [
      { label: 'FCC severity', contribution: -1.4, unit: '%' },
      { label: 'Reformer octane', contribution: -0.6, unit: '%' },
      { label: 'Hydrocracker yield', contribution: +0.7, unit: '%' },
    ],
    upliftPerDay: 184_000,
  },
  {
    id: 'margin-gas-giveaway',
    label: 'Gasoline blend giveaway',
    group: 'margin',
    unit: '$/d',
    start: 84_000, drift: -120, vol: 6_500, min: 30_000, max: 180_000,
    target: 50_000, higherBetter: false, decimals: 0, spreadAbs: 18_000,
    primaryDriver: 'RBOB octane held above spec by 0.4 R+M.',
    crossLinks: ['Blending & Offsites'],
    drivers: [
      { label: 'Octane bias', contribution: +44_000, unit: '$/d' },
      { label: 'RVP cushion', contribution: +18_000, unit: '$/d' },
      { label: 'Sulfur giveaway', contribution: +12_000, unit: '$/d' },
    ],
    upliftPerDay: 84_000,
  },
  {
    id: 'margin-distillate-giveaway',
    label: 'Distillate giveaway',
    group: 'margin',
    unit: '$/d',
    start: 62_000, drift: -90, vol: 5_200, min: 18_000, max: 140_000,
    target: 35_000, higherBetter: false, decimals: 0, spreadAbs: 14_000,
    primaryDriver: 'ULSD cetane long; flash held tight.',
    crossLinks: ['Blending & Offsites'],
    drivers: [
      { label: 'Cetane bias', contribution: +29_000, unit: '$/d' },
      { label: 'Cloud point', contribution: +14_000, unit: '$/d' },
      { label: 'Sulfur giveaway', contribution: +9_000, unit: '$/d' },
    ],
    upliftPerDay: 62_000,
  },
  {
    id: 'margin-slate-gap',
    label: 'Slate optimization gap',
    group: 'margin',
    unit: '$/bbl',
    start: 0.42, drift: -0.001, vol: 0.06, min: 0.05, max: 1.1,
    target: 0.20, higherBetter: false, decimals: 2, spreadAbs: 0.18,
    primaryDriver: 'Coker not at metallurgical limit; medium-sour underweight.',
    crossLinks: ['Yield & Slate', 'Crude Scheduling'],
    drivers: [
      { label: 'Coker severity', contribution: +0.18, unit: '$/bbl' },
      { label: 'Heavy sour mix', contribution: +0.12, unit: '$/bbl' },
      { label: 'Hydrogen balance', contribution: +0.07, unit: '$/bbl' },
    ],
    upliftPerDay: 168_000,
  },

  // ---------------------------- 2. YIELD ------------------------------------
  {
    id: 'yield-volume-gain',
    label: 'Volume gain',
    group: 'yield',
    unit: '%',
    start: 4.3, drift: 0.001, vol: 0.05, min: 3.6, max: 5.2,
    target: 4.6, higherBetter: true, decimals: 2, spreadAbs: 0.18,
    primaryDriver: 'Hydrocracker conversion above plan.',
    crossLinks: ['Yield & Slate'],
    drivers: [
      { label: 'HCU conversion', contribution: +0.08, unit: '%' },
      { label: 'FCC C3+ recovery', contribution: +0.04, unit: '%' },
      { label: 'Coker LCO bypass', contribution: -0.03, unit: '%' },
    ],
    upliftPerDay: 38_000,
  },
  {
    id: 'yield-light-products',
    label: 'Light-products yield',
    group: 'yield',
    unit: '%',
    start: 56.2, drift: 0.005, vol: 0.18, min: 52, max: 62,
    target: 58.5, higherBetter: true, decimals: 1, spreadAbs: 1.2,
    primaryDriver: 'FCC reaction temp below optimum.',
    crossLinks: ['Yield & Slate'],
    drivers: [
      { label: 'FCC severity', contribution: -0.6, unit: '%' },
      { label: 'Reformer octane bias', contribution: +0.3, unit: '%' },
      { label: 'CDU draws', contribution: +0.1, unit: '%' },
    ],
    upliftPerDay: 96_000,
  },
  {
    id: 'yield-distillate-ratio',
    label: 'Distillate / gasoline ratio',
    group: 'yield',
    unit: '',
    start: 1.18, drift: 0.001, vol: 0.012, min: 0.9, max: 1.4,
    target: 1.20, higherBetter: true, decimals: 2, spreadAbs: 0.06,
    primaryDriver: 'LCO recycle vs. gasoline blend trade-off.',
    crossLinks: ['Yield & Slate', 'Margin Intelligence'],
    drivers: [
      { label: 'LCO recycle', contribution: +0.02, unit: '' },
      { label: 'Hydrotreating capacity', contribution: -0.01, unit: '' },
      { label: 'Pool RVP', contribution: +0.01, unit: '' },
    ],
    upliftPerDay: 41_000,
  },
  {
    id: 'yield-coke',
    label: 'Coke yield',
    group: 'yield',
    unit: '% wt',
    start: 5.4, drift: -0.002, vol: 0.06, min: 4.2, max: 6.8,
    target: 5.0, higherBetter: false, decimals: 2, spreadAbs: 0.4,
    primaryDriver: 'CCR creep on heavier slate.',
    crossLinks: ['Yield & Slate', 'Asset Reliability'],
    drivers: [
      { label: 'Slate CCR', contribution: +0.18, unit: '% wt' },
      { label: 'Coker drum cycle', contribution: +0.06, unit: '% wt' },
      { label: 'FCC catalyst', contribution: +0.04, unit: '% wt' },
    ],
    upliftPerDay: 28_000,
  },
  {
    id: 'yield-conversion',
    label: 'Conversion (cracked)',
    group: 'yield',
    unit: '%',
    start: 78.4, drift: 0.008, vol: 0.22, min: 72, max: 86,
    target: 80, higherBetter: true, decimals: 1, spreadAbs: 1.6,
    primaryDriver: 'FCC + HCU conversion combined.',
    crossLinks: ['Yield & Slate'],
    drivers: [
      { label: 'FCC severity', contribution: +0.4, unit: '%' },
      { label: 'HCU H2 partial pressure', contribution: +0.2, unit: '%' },
      { label: 'Slate residue cut', contribution: -0.1, unit: '%' },
    ],
    upliftPerDay: 64_000,
  },
  {
    id: 'yield-octane-giveaway',
    label: 'Octane giveaway',
    group: 'yield',
    unit: '$/bbl',
    start: 0.18, drift: -0.0003, vol: 0.014, min: 0.04, max: 0.42,
    target: 0.10, higherBetter: false, decimals: 2, spreadAbs: 0.06,
    primaryDriver: 'RBOB octane biased + 0.4 vs spec.',
    crossLinks: ['Blending & Offsites', 'Yield & Slate'],
    drivers: [
      { label: 'Octane bias', contribution: +0.07, unit: '$/bbl' },
      { label: 'Reformer severity', contribution: -0.02, unit: '$/bbl' },
      { label: 'Alky throughput', contribution: +0.01, unit: '$/bbl' },
    ],
    upliftPerDay: 31_000,
  },

  // ---------------------------- 3. ENERGY -----------------------------------
  {
    id: 'energy-intensity',
    label: 'Energy intensity',
    group: 'energy',
    unit: 'kBTU/bbl',
    start: 80.4, drift: -0.018, vol: 0.6, min: 72, max: 92,
    target: 78, higherBetter: false, decimals: 1, spreadAbs: 2.4,
    primaryDriver: 'Furnace excess O2 above target on 4 heaters.',
    crossLinks: ['Energy & Carbon'],
    drivers: [
      { label: 'Excess O2', contribution: +1.4, unit: 'kBTU/bbl' },
      { label: 'Stack T', contribution: +0.6, unit: 'kBTU/bbl' },
      { label: 'Steam venting', contribution: +0.3, unit: 'kBTU/bbl' },
    ],
    upliftPerDay: 72_000,
  },
  {
    id: 'energy-eii',
    label: 'Solomon EII',
    group: 'energy',
    unit: '',
    start: 102.4, drift: -0.02, vol: 0.6, min: 90, max: 110,
    target: 100, higherBetter: false, decimals: 1, spreadAbs: 3,
    primaryDriver: 'Above world-class benchmark by 2.4 pts.',
    crossLinks: ['Energy & Carbon', 'Decarbonization'],
    drivers: [
      { label: 'Heater airside', contribution: +1.6, unit: '' },
      { label: 'Steam imbalance', contribution: +0.5, unit: '' },
      { label: 'Power factor', contribution: +0.3, unit: '' },
    ],
    upliftPerDay: 110_000,
  },
  {
    id: 'energy-scope12',
    label: 'Scope 1+2 emissions',
    group: 'energy',
    unit: 't CO2e/d',
    start: 11_300, drift: -8, vol: 220, min: 8_500, max: 14_500,
    target: 10_500, higherBetter: false, decimals: 0, spreadAbs: 900,
    primaryDriver: 'Heater duty above plan; grid carbon firmer.',
    crossLinks: ['Energy & Carbon', 'Decarbonization'],
    drivers: [
      { label: 'Heater firing', contribution: +480, unit: 't/d' },
      { label: 'Grid power factor', contribution: +210, unit: 't/d' },
      { label: 'Flare events', contribution: +110, unit: 't/d' },
    ],
    upliftPerDay: 64_000,
  },
  {
    id: 'energy-excess-o2',
    label: 'Excess O2 (heaters)',
    group: 'energy',
    unit: '%',
    start: 3.4, drift: -0.002, vol: 0.06, min: 2.0, max: 5.5,
    target: 2.5, higherBetter: false, decimals: 2, spreadAbs: 0.5,
    primaryDriver: '4 of 12 heaters in airside excess.',
    crossLinks: ['Energy & Carbon'],
    drivers: [
      { label: 'F-301 (FCC)', contribution: +0.4, unit: '%' },
      { label: 'F-501 (Ref A)', contribution: +0.3, unit: '%' },
      { label: 'F-101 (CDU)', contribution: +0.2, unit: '%' },
    ],
    upliftPerDay: 41_000,
  },
  {
    id: 'energy-furnace-eff',
    label: 'Furnace efficiency',
    group: 'energy',
    unit: '%',
    start: 84.2, drift: 0.003, vol: 0.18, min: 78, max: 91,
    target: 86, higherBetter: true, decimals: 1, spreadAbs: 1.8,
    primaryDriver: 'Reformer + Coker pulling fleet down.',
    crossLinks: ['Energy & Carbon'],
    drivers: [
      { label: 'Coker firing', contribution: -0.5, unit: '%' },
      { label: 'Reformer airside', contribution: -0.4, unit: '%' },
      { label: 'CDU stack T', contribution: -0.2, unit: '%' },
    ],
    upliftPerDay: 33_000,
  },
  {
    id: 'energy-steam-imbalance',
    label: 'Steam balance imbalance',
    group: 'energy',
    unit: 'kpph',
    start: 14.2, drift: -0.012, vol: 0.6, min: 4, max: 32,
    target: 8, higherBetter: false, decimals: 1, spreadAbs: 4,
    primaryDriver: 'HP venting on shoulder shifts.',
    crossLinks: ['Energy & Carbon', 'Asset Reliability'],
    drivers: [
      { label: 'HP venting', contribution: +6, unit: 'kpph' },
      { label: 'MP letdown', contribution: +3, unit: 'kpph' },
      { label: 'Boiler swing', contribution: +1, unit: 'kpph' },
    ],
    upliftPerDay: 22_000,
  },

  // ---------------------------- 4. RELIABILITY ------------------------------
  {
    id: 'rel-mtbf',
    label: 'MTBF (critical assets)',
    group: 'reliability',
    unit: 'h',
    start: 4_120, drift: 1.8, vol: 32, min: 3_400, max: 5_400,
    target: 4_500, higherBetter: true, decimals: 0, spreadAbs: 320,
    primaryDriver: 'Compressor fleet running clean; 2 motors in alert.',
    crossLinks: ['Asset Reliability'],
    drivers: [
      { label: 'Compressor uptime', contribution: +120, unit: 'h' },
      { label: 'Pump seal failures', contribution: -60, unit: 'h' },
      { label: 'Heat-exchanger fouling', contribution: -40, unit: 'h' },
    ],
    upliftPerDay: 38_000,
  },
  {
    id: 'rel-mttr',
    label: 'MTTR',
    group: 'reliability',
    unit: 'h',
    start: 14.8, drift: -0.01, vol: 0.6, min: 8, max: 28,
    target: 12, higherBetter: false, decimals: 1, spreadAbs: 2.4,
    primaryDriver: 'Spare-parts wait time on 2 work orders.',
    crossLinks: ['Asset Reliability'],
    drivers: [
      { label: 'Parts wait', contribution: +1.4, unit: 'h' },
      { label: 'Permit cycle', contribution: +0.8, unit: 'h' },
      { label: 'Crew schedule', contribution: +0.5, unit: 'h' },
    ],
    upliftPerDay: 16_000,
  },
  {
    id: 'rel-mech-avail',
    label: 'Mechanical availability',
    group: 'reliability',
    unit: '%',
    start: 96.4, drift: 0.005, vol: 0.18, min: 92.5, max: 98.7,
    target: 97.0, higherBetter: true, decimals: 1, spreadAbs: 0.9,
    primaryDriver: 'Slow-roll on K-301; expected back in 36h.',
    crossLinks: ['Asset Reliability'],
    drivers: [
      { label: 'K-301 slow-roll', contribution: -0.3, unit: '%' },
      { label: 'P-204 seal', contribution: -0.2, unit: '%' },
      { label: 'E-501 fouling', contribution: -0.1, unit: '%' },
    ],
    upliftPerDay: 84_000,
  },
  {
    id: 'rel-critical-health',
    label: 'Critical-asset health',
    group: 'reliability',
    unit: '%',
    start: 88.4, drift: 0.01, vol: 0.5, min: 78, max: 96,
    target: 92, higherBetter: true, decimals: 1, spreadAbs: 2.6,
    primaryDriver: '3 assets in yellow band.',
    crossLinks: ['Asset Reliability'],
    drivers: [
      { label: 'C-101A vibration', contribution: -1.2, unit: '%' },
      { label: 'P-302 thrust', contribution: -0.6, unit: '%' },
      { label: 'E-401 ΔP', contribution: -0.4, unit: '%' },
    ],
    upliftPerDay: 28_000,
  },
  {
    id: 'rel-bypass-active',
    label: 'Bypass-active count',
    group: 'reliability',
    unit: 'count',
    start: 3, drift: -0.002, vol: 0.4, min: 0, max: 12,
    target: 1, higherBetter: false, decimals: 0, spreadAbs: 1,
    primaryDriver: '2 SIF bypasses standing on FCC.',
    crossLinks: ['Process Safety', 'Asset Reliability'],
    drivers: [
      { label: 'FCC SIF bypass', contribution: +1, unit: 'count' },
      { label: 'CDU vibration MOC', contribution: +1, unit: 'count' },
      { label: 'Reformer interlock', contribution: +1, unit: 'count' },
    ],
    upliftPerDay: 8_000,
  },
  {
    id: 'rel-oee',
    label: 'OEE (overall effectiveness)',
    group: 'reliability',
    unit: '%',
    start: 84.2, drift: 0.012, vol: 0.4, min: 76, max: 92,
    target: 88, higherBetter: true, decimals: 1, spreadAbs: 1.8,
    primaryDriver: 'Performance pillar pulling OEE down.',
    crossLinks: ['Asset Reliability', 'Yield & Slate'],
    drivers: [
      { label: 'Performance', contribution: -1.6, unit: '%' },
      { label: 'Quality', contribution: -0.4, unit: '%' },
      { label: 'Availability', contribution: -0.2, unit: '%' },
    ],
    upliftPerDay: 52_000,
  },

  // ---------------------------- 5. SAFETY -----------------------------------
  {
    id: 'safety-tier1',
    label: 'Tier-1 PSE rate',
    group: 'safety',
    unit: '/200k hrs',
    start: 0.08, drift: -0.0003, vol: 0.012, min: 0, max: 0.4,
    target: 0.05, higherBetter: false, decimals: 2, spreadAbs: 0.04,
    primaryDriver: 'Two T1 events YTD across fleet.',
    crossLinks: ['Process Safety'],
    drivers: [
      { label: 'CDU LOC event', contribution: +0.04, unit: '/200k' },
      { label: 'Ops alarm flood', contribution: +0.02, unit: '/200k' },
      { label: 'Marine over-fill', contribution: +0.02, unit: '/200k' },
    ],
    upliftPerDay: 12_000,
  },
  {
    id: 'safety-tier2',
    label: 'Tier-2 PSE rate',
    group: 'safety',
    unit: '/200k hrs',
    start: 0.42, drift: -0.001, vol: 0.04, min: 0, max: 1.4,
    target: 0.30, higherBetter: false, decimals: 2, spreadAbs: 0.10,
    primaryDriver: '5 T2 events trailing 12 months.',
    crossLinks: ['Process Safety'],
    drivers: [
      { label: 'Pump seal LOPC', contribution: +0.08, unit: '/200k' },
      { label: 'PRV leakby', contribution: +0.05, unit: '/200k' },
      { label: 'Tank vent', contribution: +0.03, unit: '/200k' },
    ],
    upliftPerDay: 6_000,
  },
  {
    id: 'safety-near-miss',
    label: 'Near-miss count (30d)',
    group: 'safety',
    unit: '',
    start: 22, drift: -0.02, vol: 1.2, min: 6, max: 60,
    target: 18, higherBetter: false, decimals: 0, spreadAbs: 4,
    primaryDriver: 'Reporting culture stable; no escalations.',
    crossLinks: ['Process Safety'],
    drivers: [
      { label: 'Operator reports', contribution: +6, unit: '' },
      { label: 'Maintenance LOTO', contribution: +4, unit: '' },
      { label: 'Contractor JSA', contribution: +2, unit: '' },
    ],
  },
  {
    id: 'safety-loop-gaps',
    label: 'Layer-of-protection gaps',
    group: 'safety',
    unit: '',
    start: 6, drift: -0.004, vol: 0.4, min: 0, max: 20,
    target: 2, higherBetter: false, decimals: 0, spreadAbs: 2,
    primaryDriver: 'PHA action items overdue at 2 sites.',
    crossLinks: ['Process Safety', 'Asset Reliability'],
    drivers: [
      { label: 'Overdue PHA actions', contribution: +3, unit: '' },
      { label: 'SIF proof tests', contribution: +2, unit: '' },
      { label: 'Alarm prioritization', contribution: +1, unit: '' },
    ],
    upliftPerDay: 4_000,
  },

  // ---------------------------- 6. ACCOUNTING -------------------------------
  {
    id: 'pa-mass-balance',
    label: 'Mass-balance closure',
    group: 'accounting',
    unit: '%',
    start: 99.4, drift: 0.001, vol: 0.06, min: 97.0, max: 100.0,
    target: 99.5, higherBetter: true, decimals: 2, spreadAbs: 0.4,
    primaryDriver: '2 streams under custody dispute.',
    crossLinks: ['Production Accounting'],
    drivers: [
      { label: 'Custody disputes', contribution: -0.06, unit: '%' },
      { label: 'Lab cycle gap', contribution: -0.03, unit: '%' },
      { label: 'Allocation rules', contribution: -0.01, unit: '%' },
    ],
    upliftPerDay: 18_000,
  },
  {
    id: 'pa-allocation-gap',
    label: 'Allocation gap',
    group: 'accounting',
    unit: 'bbl/d',
    start: 1_840, drift: -1.4, vol: 90, min: 200, max: 4_500,
    target: 800, higherBetter: false, decimals: 0, spreadAbs: 320,
    primaryDriver: 'Crude allocation drift on shared pipeline tickets.',
    crossLinks: ['Production Accounting', 'Crude Scheduling'],
    drivers: [
      { label: 'Pipeline allocation', contribution: +620, unit: 'bbl/d' },
      { label: 'Tank measurement', contribution: +280, unit: 'bbl/d' },
      { label: 'Movement timing', contribution: +140, unit: 'bbl/d' },
    ],
    upliftPerDay: 24_000,
  },
  {
    id: 'pa-custody-mismatches',
    label: 'Custody mismatches',
    group: 'accounting',
    unit: 'open',
    start: 4, drift: -0.003, vol: 0.4, min: 0, max: 18,
    target: 1, higherBetter: false, decimals: 0, spreadAbs: 2,
    primaryDriver: '4 open with carrier — investigations in progress.',
    crossLinks: ['Production Accounting'],
    drivers: [
      { label: 'Pipeline carrier', contribution: +2, unit: 'open' },
      { label: 'Marine BOL', contribution: +1, unit: 'open' },
      { label: 'Truck rack', contribution: +1, unit: 'open' },
    ],
  },
  {
    id: 'pa-days-to-close',
    label: 'Days to close (monthly)',
    group: 'accounting',
    unit: 'd',
    start: 6.4, drift: -0.003, vol: 0.18, min: 3, max: 12,
    target: 5, higherBetter: false, decimals: 1, spreadAbs: 0.6,
    primaryDriver: 'Lab cycle + custody disputes extending close.',
    crossLinks: ['Production Accounting'],
    drivers: [
      { label: 'Lab cycle', contribution: +0.8, unit: 'd' },
      { label: 'Custody disputes', contribution: +0.4, unit: 'd' },
      { label: 'Allocation rerun', contribution: +0.2, unit: 'd' },
    ],
  },

  // ---------------------------- 7. INVENTORY --------------------------------
  {
    id: 'inv-tank-util',
    label: 'Tank utilization',
    group: 'inventory',
    unit: '%',
    start: 71.2, drift: 0.01, vol: 0.4, min: 55, max: 92,
    target: 75, higherBetter: true, decimals: 1, spreadAbs: 4,
    primaryDriver: 'Crude tankage tight on Gulf Coast.',
    crossLinks: ['Inventory & Capital', 'Crude Scheduling'],
    drivers: [
      { label: 'Crude tankage', contribution: +2.4, unit: '%' },
      { label: 'Gasoline blending', contribution: +1.2, unit: '%' },
      { label: 'Distillate', contribution: +0.6, unit: '%' },
    ],
    upliftPerDay: 14_000,
  },
  {
    id: 'inv-doi',
    label: 'Days of inventory',
    group: 'inventory',
    unit: 'd',
    start: 11.4, drift: -0.012, vol: 0.18, min: 4, max: 18,
    target: 9, higherBetter: false, decimals: 1, spreadAbs: 1.6,
    primaryDriver: 'Distillate length carrying through shoulder season.',
    crossLinks: ['Inventory & Capital'],
    drivers: [
      { label: 'Distillate length', contribution: +1.4, unit: 'd' },
      { label: 'Crude length', contribution: +0.6, unit: 'd' },
      { label: 'Asphalt seasonal', contribution: -0.2, unit: 'd' },
    ],
    upliftPerDay: 22_000,
  },
  {
    id: 'inv-demurrage',
    label: 'Demurrage exposure',
    group: 'inventory',
    unit: '$/d',
    start: 92_000, drift: -120, vol: 6_000, min: 0, max: 180_000,
    target: 40_000, higherBetter: false, decimals: 0, spreadAbs: 22_000,
    primaryDriver: '3 vessels waiting on St. James.',
    crossLinks: ['Crude Scheduling', 'Logistics MPLX'],
    drivers: [
      { label: 'St. James queue', contribution: +38_000, unit: '$/d' },
      { label: 'Wood River barge', contribution: +12_000, unit: '$/d' },
      { label: 'Anacortes marine', contribution: +6_000, unit: '$/d' },
    ],
    upliftPerDay: 56_000,
  },
  {
    id: 'inv-on-time',
    label: 'On-time deliveries',
    group: 'inventory',
    unit: '%',
    start: 93.4, drift: 0.005, vol: 0.18, min: 84, max: 99,
    target: 96, higherBetter: true, decimals: 1, spreadAbs: 1.6,
    primaryDriver: 'Truck rack delays at Hammond + Findlay.',
    crossLinks: ['Logistics MPLX'],
    drivers: [
      { label: 'Hammond rack', contribution: -0.8, unit: '%' },
      { label: 'Findlay rack', contribution: -0.4, unit: '%' },
      { label: 'Cincinnati barge', contribution: -0.2, unit: '%' },
    ],
    upliftPerDay: 18_000,
  },

  // ---------------------------- 8. CAPTURE ----------------------------------
  {
    id: 'cap-rate',
    label: 'Capture rate (realized/optimal)',
    group: 'capture',
    unit: '%',
    start: 84.2, drift: 0.012, vol: 0.5, min: 72, max: 94,
    target: 90, higherBetter: true, decimals: 1, spreadAbs: 3.2,
    primaryDriver: 'Crude diff slip + octane bias drag capture.',
    crossLinks: ['Margin Intelligence', 'Stochastic Optimizer'],
    drivers: [
      { label: 'Crude diff capture', contribution: -1.8, unit: '%' },
      { label: 'Octane giveaway', contribution: -1.0, unit: '%' },
      { label: 'Slate optimization', contribution: -0.6, unit: '%' },
    ],
    upliftPerDay: 280_000,
  },
  {
    id: 'cap-acceptance',
    label: 'Decision acceptance',
    group: 'capture',
    unit: '%',
    start: 74.6, drift: 0.018, vol: 0.5, min: 60, max: 88,
    target: 80, higherBetter: true, decimals: 1, spreadAbs: 4,
    primaryDriver: 'Lower acceptance on FCC severity moves.',
    crossLinks: ['Stochastic Optimizer', 'Model Explainability'],
    drivers: [
      { label: 'FCC severity', contribution: -2.4, unit: '%' },
      { label: 'Reformer octane', contribution: -1.6, unit: '%' },
      { label: 'Crude swap', contribution: -0.8, unit: '%' },
    ],
    upliftPerDay: 64_000,
  },
  {
    id: 'cap-latency',
    label: 'Recommendation latency',
    group: 'capture',
    unit: 's',
    start: 4.8, drift: -0.004, vol: 0.18, min: 1.4, max: 12,
    target: 3.0, higherBetter: false, decimals: 1, spreadAbs: 0.8,
    primaryDriver: 'Solver warm-start cache miss on slate flips.',
    crossLinks: ['Stochastic Optimizer'],
    drivers: [
      { label: 'Warm-start miss', contribution: +0.8, unit: 's' },
      { label: 'Constraint reload', contribution: +0.4, unit: 's' },
      { label: 'Network', contribution: +0.2, unit: 's' },
    ],
  },
  {
    id: 'cap-solver-sla',
    label: 'Solver SLA (p95)',
    group: 'capture',
    unit: 's',
    start: 14.6, drift: -0.012, vol: 0.4, min: 4, max: 28,
    target: 10, higherBetter: false, decimals: 1, spreadAbs: 2,
    primaryDriver: 'p95 above SLA on multi-site solves.',
    crossLinks: ['Stochastic Optimizer'],
    drivers: [
      { label: 'Multi-site solves', contribution: +2.4, unit: 's' },
      { label: 'Scenario count', contribution: +1.2, unit: 's' },
      { label: 'Solver presolve', contribution: +0.6, unit: 's' },
    ],
    upliftPerDay: 8_000,
  },
];

// ---------------------------------------------------------------------------
// MATERIALIZE KPIs (with sparkline + per-site values + tone)
// ---------------------------------------------------------------------------

export interface AnalyticsModel {
  kpis: Kpi[];
  benchmark: BenchmarkRow[];
  alerts: Kpi[];
  pareto: Kpi[];
  freshness: FreshnessRow[];
}

export interface BenchmarkRow {
  siteId: string;
  siteShort: string;
  siteFull: string;
  /** Z-score per group vs fleet average, clamped to [-3,3] */
  cells: { group: KpiGroup; z: number; tone: Tone }[];
}

export interface FreshnessRow {
  source: string;
  detail: string;
  ago: string;
  tone: Tone;
}

// ---------------------------------------------------------------------------
// PER-REFINERY PROFILE MODIFIERS
// Shape synthetic KPI starting values to reflect each refinery's character.
// Values are multipliers applied to the KPI_SEED start before walking.
// ---------------------------------------------------------------------------

const REFINERY_PROFILES: Partial<Record<string, Partial<Record<KpiGroup, number>>>> = {
  'refinery-galveston-bay':  { margin: 1.10, yield: 1.05, energy: 0.96, reliability: 1.04, capture: 1.08 },
  'refinery-garyville':      { margin: 1.12, yield: 1.08, energy: 0.97, reliability: 1.02, capture: 1.09 },
  'refinery-catlettsburg':   { margin: 1.03, yield: 0.99, energy: 1.01, reliability: 0.97 },
  'refinery-robinson':       { margin: 0.96, energy: 1.01, capture: 0.97 },
  'refinery-detroit':        { margin: 0.94, energy: 1.05, reliability: 0.95, capture: 0.95 },
  'refinery-canton':         { margin: 0.87, yield: 0.94, reliability: 1.04, capture: 0.88 },
  'refinery-st-paul-park':   { margin: 0.91, yield: 0.96, energy: 1.02, capture: 0.91 },
  'refinery-mandan':         { margin: 0.84, yield: 0.93, energy: 1.03, reliability: 1.03, capture: 0.86 },
  'refinery-los-angeles':    { margin: 1.04, yield: 1.06, energy: 1.07, reliability: 0.99, capture: 1.03 },
  'refinery-anacortes':      { margin: 0.93, energy: 1.05, reliability: 1.04 },
  'refinery-martinez':       { margin: 0.76, yield: 0.88, energy: 0.90, capture: 0.80 },
  'refinery-salt-lake-city': { margin: 0.86, yield: 0.94, energy: 1.04, capture: 0.88 },
  'refinery-el-paso':        { margin: 0.89, yield: 0.96, reliability: 0.95, capture: 0.90 },
};

// ---------------------------------------------------------------------------
// PER-REFINERY KPI BUILDER
// Generates a deterministic, refinery-specific Kpi[] using:
//   seed = hashString(refineryId) XOR quarterSeed
// Each refinery gets an independent random walk shaped by its profile.
// ---------------------------------------------------------------------------

const _refineryCache = new Map<string, Kpi[]>();

export function buildRefineryKpis(refineryId: string, quarterSeed: number): Kpi[] {
  const cacheKey = `${refineryId}:${quarterSeed}`;
  if (_refineryCache.has(cacheKey)) return _refineryCache.get(cacheKey)!;

  const profile = REFINERY_PROFILES[refineryId] ?? {};
  const refineryHash = hashString(refineryId);
  const seed = (refineryHash ^ quarterSeed) >>> 0;

  const kpis: Kpi[] = KPI_SEEDS.map((s, idx) => {
    const groupMod = profile[s.group] ?? 1.0;
    const adjustedStart = Math.max(s.min, Math.min(s.max, s.start * groupMod));
    const sub = makeRng(seed + idx * 7919 + 1);
    const spark = walk(sub, {
      start: adjustedStart,
      drift: s.drift,
      vol: s.vol,
      min: s.min,
      max: s.max,
      n: 90,
    });
    const value = +spark[spark.length - 1].toFixed(s.decimals ?? 2);
    const tone = classifyTone(value, s.target, s.higherBetter, s.warnFrac, s.dangerFrac);
    const sites = siteSpread(sub, value, s.spreadAbs, s.decimals ?? 2);
    const delta30 = +pctDelta(spark, 30).toFixed(2);
    return {
      id: s.id,
      label: s.label,
      group: s.group,
      value,
      unit: s.unit,
      target: s.target,
      higherBetter: s.higherBetter,
      warnFrac: s.warnFrac,
      dangerFrac: s.dangerFrac,
      tone,
      spark,
      delta30,
      primaryDriver: s.primaryDriver,
      crossLinks: s.crossLinks,
      sites,
      drivers: s.drivers,
      upliftPerDay: s.upliftPerDay,
      decimals: s.decimals,
    };
  });

  _refineryCache.set(cacheKey, kpis);
  return kpis;
}

// ---------------------------------------------------------------------------
// FLEET MODEL (benchmark heatmap + fleet-wide reference)
// ---------------------------------------------------------------------------

const _cache = new Map<number, AnalyticsModel>();

export function buildAnalytics(seed = SEED): AnalyticsModel {
  if (_cache.has(seed)) return _cache.get(seed)!;
  const rng = makeRng(seed);

  const kpis: Kpi[] = KPI_SEEDS.map((s, idx) => {
    const sub = makeRng(seed + idx * 7919 + 1);
    const spark = walk(sub, {
      start: s.start,
      drift: s.drift,
      vol: s.vol,
      min: s.min,
      max: s.max,
      n: 90,
    });
    const value = +spark[spark.length - 1].toFixed(s.decimals ?? 2);
    const tone = classifyTone(value, s.target, s.higherBetter, s.warnFrac, s.dangerFrac);
    const sites = siteSpread(sub, value, s.spreadAbs, s.decimals ?? 2);
    const delta30 = +pctDelta(spark, 30).toFixed(2);
    return {
      id: s.id,
      label: s.label,
      group: s.group,
      value,
      unit: s.unit,
      target: s.target,
      higherBetter: s.higherBetter,
      warnFrac: s.warnFrac,
      dangerFrac: s.dangerFrac,
      tone,
      spark,
      delta30,
      primaryDriver: s.primaryDriver,
      crossLinks: s.crossLinks,
      sites,
      drivers: s.drivers,
      upliftPerDay: s.upliftPerDay,
      decimals: s.decimals,
    };
  });

  const benchmark = buildBenchmark(kpis, rng);
  const alerts = kpis.filter((k) => k.tone === 'warn' || k.tone === 'danger');
  const pareto = [...kpis]
    .filter((k) => (k.upliftPerDay ?? 0) > 0)
    .sort((a, b) => (b.upliftPerDay ?? 0) - (a.upliftPerDay ?? 0))
    .slice(0, 12);

  const freshness: FreshnessRow[] = [
    { source: 'PI AF',         detail: 'OSIsoft AF tags · 13 sites',    ago: '1.4 s ago',   tone: 'ok' },
    { source: 'Cognite CDF',   detail: 'Time-series + assets',           ago: '3.2 s ago',   tone: 'ok' },
    { source: 'SAP S/4HANA',   detail: 'Movements, inventory, pricing',  ago: '5 min ago',   tone: 'ok' },
    { source: 'Lab LIMS',      detail: 'Crude assays + product specs',   ago: '38 min ago',  tone: 'warn' },
    { source: 'Argus Media',   detail: 'Crack spreads + crude diffs',    ago: '12 min ago',  tone: 'ok' },
    { source: 'OSI Soft EDW',  detail: 'Reconciled data warehouse',      ago: '2 h ago',     tone: 'warn' },
    { source: 'Solver fleet',  detail: 'Stochastic optimizer (gpu-fleet)', ago: '8 s ago',  tone: 'ok' },
  ];

  const model = { kpis, benchmark, alerts, pareto, freshness };
  _cache.set(seed, model);
  return model;
}

// ---------------------------------------------------------------------------
// BENCHMARK MATRIX  (per-site Z-score per group)
// ---------------------------------------------------------------------------

function buildBenchmark(kpis: Kpi[], rng: () => number): BenchmarkRow[] {
  // Per-group fleet mean is just the average of each KPI's site-mean.
  // We compute a per-site, per-group score in [-3, 3] derived from the KPI
  // site values, then translate to a tone for cell coloring.
  const groups = KPI_GROUPS.map((g) => g.id);
  const rows: BenchmarkRow[] = SITES.map((site) => {
    const cells = groups.map((g) => {
      const groupKpis = kpis.filter((k) => k.group === g);
      let acc = 0;
      let count = 0;
      groupKpis.forEach((k) => {
        const sv = k.sites.find((s) => s.id === site.id);
        if (!sv) return;
        const fleetAvg = k.sites.reduce((s, x) => s + x.value, 0) / k.sites.length;
        const fleetStd =
          Math.sqrt(
            k.sites.reduce((s, x) => s + (x.value - fleetAvg) ** 2, 0) / k.sites.length,
          ) || 1;
        const z = (sv.value - fleetAvg) / fleetStd;
        // Higher-better KPIs: positive z is "good" (emerald).
        // Lower-better: invert sign.
        const norm = k.higherBetter ? z : -z;
        acc += norm;
        count += 1;
      });
      const score = count > 0 ? acc / count : 0;
      // Add a tiny per-site jitter so visually-similar groups differentiate.
      const jitter = (rng() - 0.5) * 0.4;
      const final = Math.max(-3, Math.min(3, score + jitter));
      const tone: Tone =
        final >= 1.0 ? 'ok' : final >= 0.0 ? 'neutral' : final >= -1.0 ? 'warn' : 'danger';
      return { group: g, z: +final.toFixed(2), tone };
    });
    return { siteId: site.id, siteShort: site.short, siteFull: site.full, cells };
  });
  return rows;
}

// ---------------------------------------------------------------------------
// FORMATTERS
// ---------------------------------------------------------------------------

export function formatKpiValue(k: Pick<Kpi, 'value' | 'unit' | 'decimals'>): string {
  const dec = k.decimals ?? 2;
  if (Math.abs(k.value) >= 1_000_000) {
    return `${(k.value / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(k.value) >= 10_000) {
    return Math.round(k.value).toLocaleString();
  }
  if (Math.abs(k.value) >= 1_000) {
    return k.value.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: dec,
    });
  }
  return k.value.toFixed(dec);
}

export function formatUsdPerDay(v: number): string {
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M/d`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}k/d`;
  return `$${Math.round(v)}/d`;
}

// ---------------------------------------------------------------------------
// CUSTOM-KPI SYNTHESIS (used by the in-page Custom KPI Builder)
// ---------------------------------------------------------------------------

export type SynthDirection = 'uptrend' | 'flat' | 'downtrend' | 'volatile';
export type SynthVolatility = 'low' | 'medium' | 'high';

export interface SynthesizeKpiOpts {
  /** Anchoring start value (defaults to a sensible value derived from target). */
  start?: number;
  /** Optional target — used to derive default start, sigma, and series clamps. */
  target?: number;
  /** Higher is better (affects clamp bias only — tone is computed by caller). */
  higherBetter?: boolean;
  /** Direction bias for drift. */
  direction?: SynthDirection;
  /** Volatility bucket controlling per-step sigma. */
  volatility?: SynthVolatility;
  /** Series length in days. */
  n?: number;
}

/**
 * Synthesize a 90-day daily time series biased by `direction` and `volatility`.
 * Deterministic given `seed` (uses `mulberry32`).
 *
 * - `direction` controls the drift term.  `volatile` adds a swinging cosine
 *   component for visual variation while keeping mean roughly flat.
 * - `volatility` scales the per-step uniform noise sigma.
 * - When a target is provided we soft-clamp the walk inside ±35% of target so
 *   the series stays plausible against the dashed target line.
 */
export function synthesizeKpiSeries(
  seed: number,
  opts: SynthesizeKpiOpts = {},
): number[] {
  const {
    target,
    direction = 'flat',
    volatility = 'medium',
    n = 90,
  } = opts;
  const rng = makeRng(seed >>> 0);

  // Anchor start near target if provided, otherwise default to 100.
  const anchor = target !== undefined ? target : 100;
  const startBase = opts.start !== undefined ? opts.start : anchor;

  // Volatility -> per-step uniform noise width (proportional to anchor).
  const volScale =
    volatility === 'low' ? 0.005 : volatility === 'high' ? 0.025 : 0.012;
  const vol = Math.max(0.01, Math.abs(anchor) * volScale * 2);

  // Direction -> drift per step (proportional to anchor).
  const driftScale =
    direction === 'uptrend' ? +0.0018 :
    direction === 'downtrend' ? -0.0018 :
    direction === 'volatile' ? 0 :
    0; // flat
  const drift = anchor * driftScale;

  // Soft clamp range relative to anchor.
  const clampSpan = Math.abs(anchor) * 0.35 || 1;
  const min = anchor - clampSpan;
  const max = anchor + clampSpan;

  // For 'volatile' direction we add a swinging cosine for extra visual swing.
  const swingAmp = direction === 'volatile' ? Math.abs(anchor) * 0.06 : 0;
  const swingFreq = 2 * Math.PI / 18; // ~18-day cycle

  const out: number[] = [];
  let v = startBase;
  for (let i = 0; i < n; i++) {
    v += drift + (rng() - 0.5) * vol;
    if (swingAmp !== 0) {
      v += Math.cos(i * swingFreq) * swingAmp * 0.08;
    }
    if (v < min) v = min;
    if (v > max) v = max;
    out.push(v);
  }
  return out;
}

/** Stable 32-bit hash of a string — used to seed the PRNG from a label. */
export function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Compute % delta over a lookback window — exported for custom-kpi callers. */
export function pctDelta30(series: number[], lookback = 30): number {
  if (series.length < lookback + 1) return 0;
  const now = series[series.length - 1];
  const prev = series[series.length - 1 - lookback];
  if (Math.abs(prev) < 1e-9) return 0;
  return ((now - prev) / prev) * 100;
}

/** Re-export of the internal tone classifier for custom KPIs. */
export function classifyKpiTone(
  value: number,
  target: number | undefined,
  higherBetter: boolean,
  warnFrac = 0.04,
  dangerFrac = 0.09,
): Tone {
  return classifyTone(value, target, higherBetter, warnFrac, dangerFrac);
}
