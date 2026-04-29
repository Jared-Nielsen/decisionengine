// Deterministic synthetic data for the Refinery LP -- Slate & Cut-point
// Optimizer prototype. Pure functions, no React. mulberry32 PRNG keeps the
// output stable across renders so screenshots are reproducible.

// ---------------------------------------------------------------------------
// PRNG
// ---------------------------------------------------------------------------

/** Mulberry32 PRNG -- deterministic seeded uniform random. */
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

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

export type SolveStatus = 'optimal' | 'near-optimal' | 'infeasible' | 'time-limit';

export interface SolveSummary {
  objectiveUsdPerDay: number;     // $/d, ~4-8M
  gapPct: number;                  // 0.5 - 1.0
  solveTimeSec: number;            // ~30-60
  numVars: number;                 // 8k-15k
  numConstraints: number;          // 6k-12k
  numBasicVars: number;
  numBindingConstraints: number;
  status: SolveStatus;
  formulationHash: string;
  objectiveDeltaPctVsPrior: number;
}

export interface ContourCell {
  ix: number;
  iy: number;
  x: number;        // crude WCS bbl/d
  y: number;        // CDU heavy-naphtha cut °F
  z: number;        // objective $/d
}

export interface ContourModel {
  xLabel: string;
  yLabel: string;
  zLabel: string;
  xBins: number[];
  yBins: number[];
  cells: ContourCell[];
  isolines: number[];
  optimum: { x: number; y: number; z: number };
  /** A few neighbouring extreme points (alternate basic feasible vertices). */
  extremes: Array<{ x: number; y: number; z: number; label: string }>;
  current: { x: number; y: number; z: number };
}

export interface DecisionVar {
  name: string;
  unit: string;
  current: number;
  lower: number;
  upper: number;
  reducedCost: number;
  basic: boolean;
  group: 'crude' | 'unit' | 'cut' | 'blend' | 'utility';
}

export interface ConstraintRow {
  group: string;
  current: number;
  limit: number;
  unit: string;
  /** signed slack% positive = headroom, 0 = binding. */
  slackPct: number;
  binding: boolean;
  side: 'upper' | 'lower';
}

export interface ParetoPoint {
  throughput: number;     // bbl/d
  margin: number;         // $/bbl
  label: string;
  kind: 'frontier' | 'current' | 'whatif';
}

export interface ParetoModel {
  points: ParetoPoint[];
  current: ParetoPoint;
  whatIf: ParetoPoint;
  whatIfNote: string;
}

export interface RecursiveIteration {
  iter: number;
  octaneRes: number;   // residual on octane recursion
  rvpRes: number;      // residual on RVP recursion
  sulfurRes: number;   // residual on sulfur recursion
}

export interface DualPrice {
  name: string;
  value: number;       // $/unit relaxation, signed
  unit: string;
  category: 'capacity' | 'quality' | 'balance' | 'permit';
}

// ---------------------------------------------------------------------------
// 1. Solve summary banner
// ---------------------------------------------------------------------------

export function buildSolveSummary(seed = 0xa10b): SolveSummary {
  const rng = mulberry32(seed);
  const objective = 6_240_000 + Math.floor(rng() * 900_000);   // ~6.2-7.1M
  const gap = 0.55 + rng() * 0.35;                              // 0.55-0.9%
  const solveTime = 38 + rng() * 18;                            // 38-56s
  const numVars = 11_400 + Math.floor(rng() * 2200);            // 11.4k-13.6k
  const numConstraints = 7_900 + Math.floor(rng() * 1800);
  const numBasicVars = numConstraints - 60 + Math.floor(rng() * 40);
  const numBinding = 38 + Math.floor(rng() * 18);
  return {
    objectiveUsdPerDay: objective,
    gapPct: +gap.toFixed(2),
    solveTimeSec: +solveTime.toFixed(1),
    numVars,
    numConstraints,
    numBasicVars,
    numBindingConstraints: numBinding,
    status: 'optimal',
    formulationHash: 'lp::slate-v4.2.1@a91c3f',
    objectiveDeltaPctVsPrior: +(0.4 + rng() * 1.6).toFixed(2),
  };
}

// ---------------------------------------------------------------------------
// 2. Objective contour 2D
// ---------------------------------------------------------------------------

export function buildContour(seed = 0xc070): ContourModel {
  const rng = mulberry32(seed);
  // X: WCS feed (heavy sour) bbl/d, Y: CDU heavy-naphtha cut point °F.
  const xBins: number[] = [];
  for (let i = 0; i < 11; i++) xBins.push(40_000 + i * 8_000);   // 40k -> 120k
  const yBins: number[] = [];
  for (let i = 0; i < 9; i++) yBins.push(290 + i * 12);          // 290 -> 386°F

  // Quasi-Gaussian objective surface peaking near (90k, 348°F).
  const xPeak = 92_000;
  const yPeak = 348;
  const peakObj = 7_080_000;
  const cells: ContourCell[] = [];
  for (let iy = 0; iy < yBins.length; iy++) {
    for (let ix = 0; ix < xBins.length; ix++) {
      const x = xBins[ix];
      const y = yBins[iy];
      const dx = (x - xPeak) / 35_000;
      const dy = (y - yPeak) / 32;
      // Asymmetric: heavy-tail penalty as you over-charge sour.
      const heavyPenalty = x > 100_000 ? ((x - 100_000) / 18_000) ** 2 * 0.4 : 0;
      const z = peakObj * Math.exp(-(dx * dx * 1.05 + dy * dy * 0.85)) -
                heavyPenalty * 1_000_000 +
                (rng() - 0.5) * 38_000;
      cells.push({ ix, iy, x, y, z: Math.max(2_400_000, Math.round(z)) });
    }
  }

  const optimum = cells.reduce((best, c) => (c.z > best.z ? c : best));
  const optimumPt = { x: optimum.x, y: optimum.y, z: optimum.z };

  // Neighbouring extreme points (alternate vertices of feasible region).
  const extremes = [
    { x: 64_000, y: 312, z: cells.find((c) => c.x === 64_000 && c.y === 314) ? cells.find((c) => c.x === 64_000 && c.y === 314)!.z : 5_900_000, label: 'Low-WCS / low-cut' },
    { x: 112_000, y: 360, z: cells.find((c) => c.x === 112_000 && c.y === 362) ? cells.find((c) => c.x === 112_000 && c.y === 362)!.z : 5_700_000, label: 'High-WCS / high-cut' },
    { x: 80_000, y: 386, z: cells.find((c) => c.x === 80_000 && c.y === 386)?.z ?? 5_800_000, label: 'Tall heavy-naphtha' },
    { x: 96_000, y: 314, z: cells.find((c) => c.x === 96_000 && c.y === 314)?.z ?? 6_300_000, label: 'Tight gasoline RVP' },
  ].map((e) => ({ ...e, z: Math.round(e.z) }));

  // Pre-compute isoline levels evenly through observed range.
  const zMin = Math.min(...cells.map((c) => c.z));
  const zMax = Math.max(...cells.map((c) => c.z));
  const isolines: number[] = [];
  for (let i = 1; i <= 6; i++) {
    isolines.push(Math.round(zMin + ((zMax - zMin) * i) / 7));
  }

  // Current operating point: a bit off the peak.
  const curX = 72_000;
  const curY = 326;
  const cur = cells.find((c) => c.x === curX && c.y === curY);
  const current = { x: curX, y: curY, z: cur ? cur.z : 5_900_000 };

  return {
    xLabel: 'Crude WCS feed bbl/d',
    yLabel: 'CDU heavy-naphtha cut °F',
    zLabel: 'Objective $/d',
    xBins,
    yBins,
    cells,
    isolines,
    optimum: optimumPt,
    extremes,
    current,
  };
}

// ---------------------------------------------------------------------------
// 3. Decision-variable solution table
// ---------------------------------------------------------------------------

export function buildDecisionVars(seed = 0xd01a): DecisionVar[] {
  const rng = mulberry32(seed);
  const between = (lo: number, hi: number) => lo + rng() * (hi - lo);

  const raw: Array<Omit<DecisionVar, 'reducedCost' | 'basic'> & { rcBias?: number; basic?: boolean }> = [
    { name: 'crude_lift_WCS',          unit: 'bbl/d', current: 92_500,   lower: 0,        upper: 130_000, group: 'crude' },
    { name: 'crude_lift_WTI',          unit: 'bbl/d', current: 88_000,   lower: 0,        upper: 120_000, group: 'crude' },
    { name: 'crude_lift_Bakken',       unit: 'bbl/d', current: 36_000,   lower: 0,        upper: 60_000,  group: 'crude' },
    { name: 'crude_lift_Mars',         unit: 'bbl/d', current: 24_000,   lower: 0,        upper: 50_000,  group: 'crude' },
    { name: 'CDU1_charge',             unit: 'bbl/d', current: 132_000,  lower: 80_000,   upper: 132_000, group: 'unit' },
    { name: 'CDU2_charge',             unit: 'bbl/d', current: 108_500,  lower: 60_000,   upper: 110_000, group: 'unit' },
    { name: 'FCC_charge',              unit: 'bbl/d', current: 78_300,   lower: 50_000,   upper: 82_000,  group: 'unit' },
    { name: 'HCK_charge',              unit: 'bbl/d', current: 44_900,   lower: 25_000,   upper: 48_000,  group: 'unit' },
    { name: 'reformer_charge',         unit: 'bbl/d', current: 36_400,   lower: 22_000,   upper: 40_000,  group: 'unit' },
    { name: 'cut_CDU1_heavy_naphtha',  unit: '°F',    current: 348,      lower: 290,      upper: 400,     group: 'cut' },
    { name: 'cut_CDU1_kerosene',       unit: '°F',    current: 482,      lower: 440,      upper: 540,     group: 'cut' },
    { name: 'cut_CDU2_diesel',         unit: '°F',    current: 642,      lower: 580,      upper: 680,     group: 'cut' },
    { name: 'blend_RUL_alkylate',      unit: 'kbbl/d',current: 12.4,     lower: 0,        upper: 18,      group: 'blend' },
    { name: 'blend_RUL_reformate',     unit: 'kbbl/d',current: 24.8,     lower: 5,        upper: 32,      group: 'blend' },
    { name: 'blend_ULSD_LCO',          unit: 'kbbl/d',current: 7.2,      lower: 0,        upper: 10,      group: 'blend' },
    { name: 'export_premium_unl',      unit: 'kbbl/d',current: 84.5,     lower: 40,       upper: 95,      group: 'blend' },
    { name: 'export_jet_a',            unit: 'kbbl/d',current: 22.0,     lower: 18,       upper: 28,      group: 'blend' },
    { name: 'utility_steam_HP',        unit: 'klb/h', current: 1_120,    lower: 800,      upper: 1_200,   group: 'utility' },
    { name: 'utility_h2_makeup',       unit: 'MMscfd',current: 38.4,     lower: 28,       upper: 44,      group: 'utility' },
    { name: 'utility_fuel_gas_purch',  unit: 'MMBtu', current: 0,        lower: 0,        upper: 8_000,   group: 'utility' },
  ];

  return raw.map((v) => {
    // Saturation-aware reduced cost: at a bound, RC is signed; otherwise ~0.
    const atUpper = v.current >= v.upper - 1e-3;
    const atLower = v.current <= v.lower + 1e-3;
    const basic = !atUpper && !atLower;
    let rc = 0;
    if (atUpper) rc = +between(0.4, 4.5).toFixed(2);
    else if (atLower) rc = -+between(0.6, 5.5).toFixed(2);
    else rc = +(between(-0.05, 0.05)).toFixed(3);
    return {
      ...v,
      reducedCost: rc,
      basic,
    };
  });
}

// ---------------------------------------------------------------------------
// 4. Constraint heatmap
// ---------------------------------------------------------------------------

export function buildConstraints(): ConstraintRow[] {
  return [
    { group: 'CDU1 charge cap',           current: 132_000, limit: 132_000, unit: 'bbl/d',  slackPct: 0.0,  binding: true,  side: 'upper' },
    { group: 'CDU2 charge cap',           current: 108_500, limit: 110_000, unit: 'bbl/d',  slackPct: 1.4,  binding: false, side: 'upper' },
    { group: 'FCC riser-temp / cat-oil',  current: 78_300,  limit: 82_000,  unit: 'bbl/d',  slackPct: 4.5,  binding: false, side: 'upper' },
    { group: 'HCK conversion ceiling',    current: 44_900,  limit: 48_000,  unit: 'bbl/d',  slackPct: 6.5,  binding: false, side: 'upper' },
    { group: 'Reformer severity',         current: 102.5,   limit: 103.5,   unit: 'RON',    slackPct: 0.97, binding: false, side: 'upper' },
    { group: 'Premium gasoline RVP',      current: 8.95,    limit: 9.00,    unit: 'psi',    slackPct: 0.55, binding: false, side: 'upper' },
    { group: 'Premium gasoline octane',   current: 92.0,    limit: 91.0,    unit: 'RON',    slackPct: 0.0,  binding: true,  side: 'lower' },
    { group: 'Distillate sulfur (ULSD)',  current: 9.2,     limit: 10.0,    unit: 'wppm',   slackPct: 8.0,  binding: false, side: 'upper' },
    { group: 'Jet smoke point',           current: 26.5,    limit: 25.0,    unit: 'mm',     slackPct: 6.0,  binding: false, side: 'lower' },
    { group: 'H2 plant balance',          current: 38.4,    limit: 38.4,    unit: 'MMscfd', slackPct: 0.0,  binding: true,  side: 'upper' },
    { group: 'Steam HP balance',          current: 1_120,   limit: 1_200,   unit: 'klb/h',  slackPct: 6.7,  binding: false, side: 'upper' },
    { group: 'Crude tankage WCS',         current: 482,     limit: 520,     unit: 'kbbl',   slackPct: 7.3,  binding: false, side: 'upper' },
    { group: 'Crude availability WCS',    current: 92_500,  limit: 93_000,  unit: 'bbl/d',  slackPct: 0.5,  binding: true,  side: 'upper' },
    { group: 'Crude availability Bakken', current: 36_000,  limit: 60_000,  unit: 'bbl/d',  slackPct: 40.0, binding: false, side: 'upper' },
    { group: 'CO2 permit (annualized)',   current: 4_812,   limit: 5_100,   unit: 'kt/yr',  slackPct: 5.6,  binding: false, side: 'upper' },
  ];
}

// ---------------------------------------------------------------------------
// 5. Pareto frontier (margin vs throughput)
// ---------------------------------------------------------------------------

export function buildPareto(seed = 0x9a5f): ParetoModel {
  const rng = mulberry32(seed);
  // Concave-down frontier: more bbl/d, slightly less margin per bbl.
  const points: ParetoPoint[] = [];
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const throughput = 180_000 + t * 110_000;             // 180k -> 290k
    // Margin tops near 13.4 then drops to ~10.5 as throughput rises.
    const margin = 13.5 - 4.0 * t * t + (rng() - 0.5) * 0.18;
    points.push({
      throughput: Math.round(throughput / 100) * 100,
      margin: +margin.toFixed(2),
      label: `pt-${i}`,
      kind: 'frontier',
    });
  }
  const current: ParetoPoint = {
    throughput: 232_000,
    margin: 11.85,
    label: 'current',
    kind: 'current',
  };
  const whatIf: ParetoPoint = {
    throughput: 247_500,
    margin: 12.65,
    label: 'relax CDU1 cap +3%',
    kind: 'whatif',
  };
  return {
    points,
    current,
    whatIf,
    whatIfNote: 'Relax CDU1 charge cap +3% -> +$0.80/bbl & +15.5 kbbl/d',
  };
}

// ---------------------------------------------------------------------------
// 6. Recursive convergence (octane / RVP / sulfur recursion).
// ---------------------------------------------------------------------------

export function buildRecursive(seed = 0xc014): RecursiveIteration[] {
  const rng = mulberry32(seed);
  const out: RecursiveIteration[] = [];
  let oct = 0.92;
  let rvp = 0.66;
  let sul = 0.78;
  for (let i = 0; i < 9; i++) {
    out.push({
      iter: i + 1,
      octaneRes: +oct.toFixed(4),
      rvpRes: +rvp.toFixed(4),
      sulfurRes: +sul.toFixed(4),
    });
    // Geometric decay with tiny noise.
    oct = oct * (0.34 + (rng() - 0.5) * 0.04);
    rvp = rvp * (0.40 + (rng() - 0.5) * 0.04);
    sul = sul * (0.46 + (rng() - 0.5) * 0.04);
  }
  return out;
}

// ---------------------------------------------------------------------------
// 7. Dual prices
// ---------------------------------------------------------------------------

export function buildDualPrices(): DualPrice[] {
  // 12-15 candidates; chart shows top 10 by |value|.
  const raw: DualPrice[] = [
    { name: 'CDU1 charge cap',          value: 14.8, unit: '$/bbl/d',  category: 'capacity' },
    { name: 'WCS availability',         value: 11.2, unit: '$/bbl/d',  category: 'capacity' },
    { name: 'Premium octane spec',      value:  9.4, unit: '$/RON',    category: 'quality'  },
    { name: 'H2 plant balance',         value:  8.6, unit: '$/MMscfd', category: 'balance'  },
    { name: 'Reformer severity',        value:  7.2, unit: '$/RON',    category: 'quality'  },
    { name: 'FCC charge cap',           value:  5.1, unit: '$/bbl/d',  category: 'capacity' },
    { name: 'Steam HP balance',         value:  3.4, unit: '$/klb/h',  category: 'balance'  },
    { name: 'Distillate sulfur',        value:  2.6, unit: '$/wppm',   category: 'quality'  },
    { name: 'Jet smoke point',          value:  1.4, unit: '$/mm',     category: 'quality'  },
    { name: 'CO2 permit',               value:  0.9, unit: '$/t',      category: 'permit'   },
    { name: 'CDU2 charge cap',          value:  0.6, unit: '$/bbl/d',  category: 'capacity' },
    { name: 'Gasoline RVP',             value: -1.8, unit: '$/psi',    category: 'quality'  },
    { name: 'Asphalt min run',          value: -3.2, unit: '$/bbl/d',  category: 'capacity' },
    { name: 'Min reformer charge',      value: -4.3, unit: '$/bbl/d',  category: 'capacity' },
  ];
  return raw
    .slice()
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, 10);
}
