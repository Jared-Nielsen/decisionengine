// =============================================================================
// MultiPeriod.data.ts
// Synthetic data builders for the Multi-Period S&OP Planning prototype.
// All randomness is seeded via mulberry32 for reproducibility.
// =============================================================================

export const HORIZON_WEEKS = 12;

// ---------------------------------------------------------------------------
// PRNG
// ---------------------------------------------------------------------------
function mulberry32(seed: number) {
  return function rand() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
export type KpiTone = 'ok' | 'warn' | 'danger' | 'neutral';

export interface KpiCard {
  id: string;
  label: string;
  value: string;
  unit?: string;
  delta: number; // signed % vs prior plan
  tone: KpiTone;
  hint: string;
  spark: number[];
}

export function buildKpis(): KpiCard[] {
  const r = mulberry32(0x101);
  const spark = (n: number, base: number, amp: number) =>
    Array.from({ length: n }, (_, i) => base + Math.sin(i / 2.4) * amp * 0.5 + (r() - 0.5) * amp);

  return [
    {
      id: 'horizon',
      label: 'Horizon',
      value: '12',
      unit: 'weeks',
      delta: 0,
      tone: 'neutral',
      hint: 'Rolling S&OP window · weekly buckets',
      spark: spark(12, 12, 0.2),
    },
    {
      id: 'margin',
      label: 'Plan margin · avg',
      value: '$28.6',
      unit: 'M/d',
      delta: 4.2,
      tone: 'ok',
      hint: '12-wk avg vs BAU baseline',
      spark: spark(12, 28.6, 4.5),
    },
    {
      id: 'turns',
      label: 'Inventory turns',
      value: '13.4',
      unit: 'x/yr',
      delta: 1.8,
      tone: 'ok',
      hint: 'Annualized at horizon-end position',
      spark: spark(12, 13.4, 0.6),
    },
    {
      id: 'demand',
      label: 'Demand met',
      value: '98.6',
      unit: '%',
      delta: 0.4,
      tone: 'ok',
      hint: '2 weeks marginal shortfall on jet',
      spark: spark(12, 98.6, 1.2),
    },
    {
      id: 'locked',
      label: 'Locked / flex',
      value: '4 / 8',
      unit: 'wk',
      delta: 0,
      tone: 'warn',
      hint: 'W1–W4 frozen · W5–W12 re-solvable',
      spark: spark(12, 6, 0.6),
    },
    {
      id: 'gap',
      label: 'Gap to BAU',
      value: '+$31.4',
      unit: 'M',
      delta: 6.7,
      tone: 'ok',
      hint: 'Cumulative margin uplift over BAU',
      spark: spark(12, 31, 5),
    },
  ];
}

// ---------------------------------------------------------------------------
// Period Gantt
// ---------------------------------------------------------------------------
export type ActivityKey =
  | 'cdu'
  | 'fcc'
  | 'blendG'
  | 'blendD'
  | 'turnaround'
  | 'marine'
  | 'sales';

export interface ActivityRow {
  key: ActivityKey;
  label: string;
  sub: string;
  color: string;
  // 12 weekly cells: 0 means inactive (no bar); >0 is intensity (0–1)
  cells: number[];
}

export const ACTIVITY_COLORS: Record<ActivityKey, string> = {
  cdu: '#fbbf24', // amber-400 primary
  fcc: '#f97316', // orange-500
  blendG: '#22d3ee', // accent-400
  blendD: '#a78bfa', // violet
  turnaround: '#ef4444', // rose
  marine: '#34d399', // emerald
  sales: '#facc15', // yellow-400
};

export function buildGantt(): ActivityRow[] {
  const r = mulberry32(0x202);
  const N = HORIZON_WEEKS;

  const cdu = Array.from({ length: N }, (_, i) => 0.78 + Math.sin(i / 2) * 0.08 + (r() - 0.5) * 0.05);
  // CDU drops during turnaround weeks
  cdu[5] = 0.32;
  cdu[6] = 0.18;

  const fcc = Array.from({ length: N }, (_, i) => 0.7 + Math.cos(i / 2.3) * 0.1 + (r() - 0.5) * 0.05);
  fcc[5] = 0; // FCC TA
  fcc[6] = 0;

  const blendG: number[] = Array(N).fill(0);
  [0, 1, 3, 4, 7, 8, 10, 11].forEach((w) => (blendG[w] = 0.55 + r() * 0.35));

  const blendD: number[] = Array(N).fill(0);
  [1, 2, 5, 6, 8, 9, 11].forEach((w) => (blendD[w] = 0.5 + r() * 0.4));

  const turnaround: number[] = Array(N).fill(0);
  turnaround[5] = 0.92;
  turnaround[6] = 1.0;

  const marine: number[] = Array(N).fill(0);
  [0, 2, 4, 7, 9, 11].forEach((w) => (marine[w] = 0.6 + r() * 0.35));

  const sales = Array.from({ length: N }, () => 0.65 + r() * 0.3);

  return [
    { key: 'cdu', label: 'CDU charge', sub: 'kbpd', color: ACTIVITY_COLORS.cdu, cells: cdu },
    { key: 'fcc', label: 'FCC charge', sub: 'kbpd', color: ACTIVITY_COLORS.fcc, cells: fcc },
    { key: 'blendG', label: 'Gasoline blend', sub: 'campaigns', color: ACTIVITY_COLORS.blendG, cells: blendG },
    { key: 'blendD', label: 'Distillate blend', sub: 'campaigns', color: ACTIVITY_COLORS.blendD, cells: blendD },
    { key: 'turnaround', label: 'Turnaround', sub: 'FCC + CDU-2', color: ACTIVITY_COLORS.turnaround, cells: turnaround },
    { key: 'marine', label: 'Marine arrivals', sub: 'cargo lifts', color: ACTIVITY_COLORS.marine, cells: marine },
    { key: 'sales', label: 'Sales lifts', sub: 'rack + pipeline', color: ACTIVITY_COLORS.sales, cells: sales },
  ];
}

// ---------------------------------------------------------------------------
// Inventory trajectory
// ---------------------------------------------------------------------------
export type InventoryKey = 'crude' | 'intermediate' | 'gasoline' | 'distillate' | 'jet' | 'asphalt';

export interface InventorySeries {
  key: InventoryKey;
  label: string;
  color: string;
  // days of cover, length = HORIZON_WEEKS + 1 (snapshot at end of each week + start)
  days: number[];
}

export const INVENTORY_COLORS: Record<InventoryKey, string> = {
  crude: '#fbbf24',
  intermediate: '#a78bfa',
  gasoline: '#22d3ee',
  distillate: '#34d399',
  jet: '#f472b6',
  asphalt: '#fb923c',
};

export interface InventoryTrajectory {
  series: InventorySeries[];
  targetLo: number;
  targetHi: number;
}

export function buildInventory(): InventoryTrajectory {
  const r = mulberry32(0x303);
  const N = HORIZON_WEEKS + 1;

  const make = (base: number, amp: number, phase: number): number[] =>
    Array.from({ length: N }, (_, i) => {
      const v = base + Math.sin(i / 2 + phase) * amp + (r() - 0.5) * amp * 0.4;
      return Math.max(4, Math.min(20, v));
    });

  return {
    series: [
      { key: 'crude', label: 'Crude', color: INVENTORY_COLORS.crude, days: make(13.5, 3.5, 0) },
      { key: 'intermediate', label: 'Intermediate', color: INVENTORY_COLORS.intermediate, days: make(9.5, 2.6, 1.2) },
      { key: 'gasoline', label: 'Gasoline', color: INVENTORY_COLORS.gasoline, days: make(11, 2.8, 0.6) },
      { key: 'distillate', label: 'Distillate', color: INVENTORY_COLORS.distillate, days: make(10, 2.2, 1.8) },
      { key: 'jet', label: 'Jet', color: INVENTORY_COLORS.jet, days: make(8.5, 2.6, 2.4) },
      { key: 'asphalt', label: 'Asphalt', color: INVENTORY_COLORS.asphalt, days: make(15, 2.8, 0.4) },
    ],
    targetLo: 7,
    targetHi: 14,
  };
}

// ---------------------------------------------------------------------------
// Demand vs production stacked area
// ---------------------------------------------------------------------------
export type ProductionKey = 'gasoline' | 'diesel' | 'jet' | 'asphalt' | 'other';

export interface ProductionWeek {
  week: number;
  // production by product, kbbl/wk
  gasoline: number;
  diesel: number;
  jet: number;
  asphalt: number;
  other: number;
  // demand line, kbbl/wk
  demand: number;
}

export const PRODUCTION_COLORS: Record<ProductionKey, string> = {
  gasoline: '#22d3ee',
  diesel: '#34d399',
  jet: '#f472b6',
  asphalt: '#fb923c',
  other: '#64748b',
};

export const PRODUCTION_LABEL: Record<ProductionKey, string> = {
  gasoline: 'Gasoline',
  diesel: 'Diesel',
  jet: 'Jet',
  asphalt: 'Asphalt',
  other: 'Other',
};

export function buildProduction(): ProductionWeek[] {
  const r = mulberry32(0x404);
  return Array.from({ length: HORIZON_WEEKS }, (_, i) => {
    const turnaroundDip = i === 5 || i === 6 ? 0.7 : 1.0;
    const gasoline = (1100 + Math.sin(i / 2.1) * 60 + (r() - 0.5) * 80) * turnaroundDip;
    const diesel = (820 + Math.cos(i / 2.5) * 50 + (r() - 0.5) * 70) * turnaroundDip;
    const jet = (380 + Math.sin(i / 1.8 + 0.4) * 30 + (r() - 0.5) * 40) * turnaroundDip;
    const asphalt = (140 + Math.cos(i / 3.1) * 20 + (r() - 0.5) * 25) * turnaroundDip;
    const other = (210 + (r() - 0.5) * 35) * turnaroundDip;
    const total = gasoline + diesel + jet + asphalt + other;
    // demand a touch above mean, occasionally creates shortfall
    const demand = total * (0.97 + (r() - 0.5) * 0.08) + (i === 6 ? 280 : 0);
    return {
      week: i,
      gasoline: Math.round(gasoline),
      diesel: Math.round(diesel),
      jet: Math.round(jet),
      asphalt: Math.round(asphalt),
      other: Math.round(other),
      demand: Math.round(demand),
    };
  });
}

// ---------------------------------------------------------------------------
// Dual-price heatmap
// ---------------------------------------------------------------------------
export type ConstraintKey = 'cduCap' | 'fccCap' | 'tankCap' | 'demand' | 'crudeAvail';

export interface DualRow {
  key: ConstraintKey;
  label: string;
  // 12 weekly $/relaxation; 0 = slack; >0 = positive shadow price
  dual: number[];
  // binding cell mask (true = binding)
  binding: boolean[];
}

export function buildDuals(): DualRow[] {
  const r = mulberry32(0x505);
  const N = HORIZON_WEEKS;

  const mk = (base: number, amp: number, bindWeeks: number[]): DualRow['dual'] =>
    Array.from({ length: N }, (_, i) => {
      if (bindWeeks.includes(i)) return base + amp * (0.7 + r() * 0.4);
      return Math.max(0, base * 0.3 + (r() - 0.5) * amp * 0.4);
    });

  const mkBind = (weeks: number[]) =>
    Array.from({ length: N }, (_, i) => weeks.includes(i));

  return [
    { key: 'cduCap', label: 'CDU capacity', dual: mk(2.4, 1.8, [2, 3, 7, 8]), binding: mkBind([2, 3, 7, 8]) },
    { key: 'fccCap', label: 'FCC capacity', dual: mk(3.2, 2.1, [1, 4, 9, 10]), binding: mkBind([1, 4, 9, 10]) },
    { key: 'tankCap', label: 'Tank capacity', dual: mk(1.4, 1.1, [0, 6]), binding: mkBind([0, 6]) },
    { key: 'demand', label: 'Demand floor', dual: mk(2.8, 2.0, [5, 6, 11]), binding: mkBind([5, 6, 11]) },
    { key: 'crudeAvail', label: 'Crude availability', dual: mk(1.9, 1.4, [3, 8]), binding: mkBind([3, 8]) },
  ];
}

// ---------------------------------------------------------------------------
// Cash-flow waterfall (12 weekly bars + running line; capex bumps)
// ---------------------------------------------------------------------------
export interface CashFlowWeek {
  week: number;
  margin: number; // $M weekly gross margin
  capex: number; // $M weekly capex (negative bump)
  cumulative: number; // running total $M
}

export function buildCashFlow(): CashFlowWeek[] {
  const r = mulberry32(0x606);
  const N = HORIZON_WEEKS;

  const out: CashFlowWeek[] = [];
  let cum = 0;
  for (let i = 0; i < N; i++) {
    const dailyMargin = 28 + Math.sin(i / 2.2) * 6 + (r() - 0.5) * 5;
    let weekly = dailyMargin * 7;
    // Turnaround dip
    if (i === 5) weekly *= 0.55;
    if (i === 6) weekly *= 0.4;
    const capex = i === 4 ? 14 : i === 7 ? 9 : i === 10 ? 6 : 0;
    const net = weekly - capex;
    cum += net;
    out.push({
      week: i,
      margin: Math.round(weekly * 10) / 10,
      capex,
      cumulative: Math.round(cum * 10) / 10,
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Risk band — plan margin vs ±1σ Monte-Carlo overlay
// ---------------------------------------------------------------------------
export interface RiskWeek {
  week: number;
  plan: number; // $M/d
  lo: number; // -1σ
  hi: number; // +1σ
  samples: number[]; // a handful of MC overlay paths at this week
}

export function buildRisk(): RiskWeek[] {
  const r = mulberry32(0x707);
  const N = HORIZON_WEEKS;
  const PATHS = 7;

  // Pre-generate path drift offsets so each path has a distinctive shape.
  const pathOffsets: number[] = Array.from({ length: PATHS }, () => (r() - 0.5) * 6);

  return Array.from({ length: N }, (_, i) => {
    const plan = 28 + Math.sin(i / 2.1) * 5 + (r() - 0.5) * 1.6;
    const sigma = 3.2 + Math.sin(i / 3) * 0.8;
    const samples = pathOffsets.map((off, p) => {
      const noise = (mulberry32(0x800 + p * 17 + i)() - 0.5) * sigma * 1.4;
      return plan + off + noise;
    });
    return {
      week: i,
      plan: Math.round(plan * 10) / 10,
      lo: Math.round((plan - sigma) * 10) / 10,
      hi: Math.round((plan + sigma) * 10) / 10,
      samples,
    };
  });
}

// ---------------------------------------------------------------------------
// Locked / flex week metadata
// ---------------------------------------------------------------------------
export interface WeekMeta {
  week: number;
  locked: boolean;
}

export function buildWeekMeta(): WeekMeta[] {
  return Array.from({ length: HORIZON_WEEKS }, (_, i) => ({
    week: i,
    locked: i < 4,
  }));
}
