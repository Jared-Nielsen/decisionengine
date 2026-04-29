// Deterministic synthetic data for the Nonlinear Yield Optimization (MINLP)
// prototype. Pure functions, mulberry32 PRNG, no React, no external deps.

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

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

export type KpiStatus = 'ok' | 'warn' | 'danger' | 'neutral';

export interface KpiSpark {
  key: string;
  label: string;
  value: string;
  unit?: string;
  delta: number;
  unitIsPp?: boolean;
  status: KpiStatus;
  spark: number[];
}

/** FCC severity-vs-yield surface cell. */
export interface SurfaceCell {
  severity: number;   // 0.60 – 0.85
  cTo: number;        // cat-to-oil 5 – 10
  margin: number;     // $/bbl
}

export interface SurfaceModel {
  severityBins: number[];     // X
  cToBins: number[];          // Y
  cells: SurfaceCell[];
  current: { severity: number; cTo: number; margin: number };
  optimal: { severity: number; cTo: number; margin: number };
  lpRelax: { severity: number; cTo: number; margin: number };
  /** Severity values where piecewise SQL polynomial pieces meet. */
  pieceBoundaries: number[];
}

/** Hydrocracker conversion vs hydrogen consumption scatter point. */
export interface HcrPoint {
  conversion: number;     // 60 – 80 %
  h2: number;             // 800 – 1500 scfb
  margin: number;         // $/bbl
  pareto: boolean;
  optimum?: boolean;
  current?: boolean;
}

/** Reformer ternary trade-off vertex. */
export interface ReformerPoint {
  severity: number;   // 0..1 weight on severity (high WAIT)
  octane: number;     // 0..1 weight on octane
  h2: number;         // 0..1 weight on H2 yield
  label: string;
  margin: number;
  current?: boolean;
  optimal?: boolean;
}

/** Branch-and-bound tree node. */
export interface BnbNode {
  id: string;
  parent?: string;
  /** Depth (root = 0). */
  depth: number;
  /** Horizontal slot at this depth (we lay out by depth + slot). */
  slot: number;
  /** Best lower bound at this node. */
  lower: number;
  /** Best upper bound (incumbent) reachable here. */
  upper: number;
  state: 'open' | 'fathomed' | 'incumbent' | 'pruned';
  /** Branched-on variable label, e.g. "y_riser=1". */
  branch: string;
}

export interface BnbBoundPoint {
  iter: number;
  upper: number;     // best feasible (incumbent) — descending
  lower: number;     // best bound — ascending
  gap: number;       // % gap
}

export interface BinaryDecision {
  key: string;
  label: string;
  unit: string;
  value: string;       // "ON", "OFF", "1", "2", "3"
  on: boolean;
  reason: string;
}

export interface TornadoVar {
  key: string;
  label: string;
  /** Signed coefficient/elasticity (positive = increases margin). */
  influence: number;
  unit: string;
}

// ---------------------------------------------------------------------------
// Theme
// ---------------------------------------------------------------------------

export const THEME = {
  primary: '#f59e0b',         // amber-400
  primarySoft: '#fbbf24',     // amber-300
  accent: '#22d3ee',          // accent-400
  accentSoft: '#7dd3fc',
  ok: '#10b981',
  warn: '#f59e0b',
  danger: '#ef4444',
  ink: '#0b1220',
  grid: '#1a2542',
  axis: '#243155',
  muted: '#64748b',
  text: '#cbd5e1',
};

// ---------------------------------------------------------------------------
// 1. KPI strip
// ---------------------------------------------------------------------------

export function buildKpis(seed = 71): KpiSpark[] {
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
      key: 'units',
      label: 'Units optimized',
      value: '3 / 3',
      unit: '',
      delta: 0,
      status: 'ok',
      spark: trend(2.6, 0.012, 0.18),
    },
    {
      key: 'gap',
      label: 'MINLP gap',
      value: '0.62',
      unit: '%',
      delta: -41.8,
      status: 'ok',
      spark: trend(3.4, -0.11, 0.18),
    },
    {
      key: 'solve',
      label: 'Solve time',
      value: '23m 14s',
      unit: '',
      delta: -7.4,
      status: 'ok',
      spark: trend(28, -0.18, 0.7),
    },
    {
      key: 'uplift',
      label: '$/bbl uplift',
      value: '$1.34',
      unit: '/bbl',
      delta: +18.2,
      status: 'ok',
      spark: trend(0.95, 0.018, 0.07),
    },
    {
      key: 'severity-drift',
      label: 'Severity drift',
      value: '+0.034',
      unit: '',
      delta: +2.4,
      unitIsPp: true,
      status: 'warn',
      spark: trend(0.022, 0.0008, 0.005),
    },
    {
      key: 'spread',
      label: 'Optimal − current',
      value: '+$0.91',
      unit: '/bbl',
      delta: +6.1,
      status: 'ok',
      spark: trend(0.62, 0.013, 0.06),
    },
  ];
}

// ---------------------------------------------------------------------------
// 2. FCC severity-vs-yield surface
// ---------------------------------------------------------------------------

/**
 * Severity range 0.60 – 0.85, cat/oil 5 – 10, with two piecewise SQL
 * polynomial regimes meeting at severity = 0.72 and 0.79 (dashed boundaries).
 */
export function buildSurface(seed = 113): SurfaceModel {
  const rng = mulberry32(seed);
  const severityBins = [0.60, 0.65, 0.70, 0.72, 0.75, 0.79, 0.82, 0.85];
  const cToBins = [5, 6, 7, 8, 9, 10];

  const sevPeak = 0.78;
  const ctoPeak = 8.2;

  const cells: SurfaceCell[] = [];
  for (let yi = 0; yi < cToBins.length; yi++) {
    for (let xi = 0; xi < severityBins.length; xi++) {
      const severity = severityBins[xi];
      const cTo = cToBins[yi];
      // Polynomial-ish surface: peaks at sweet spot, with knife-edge falloff
      // past 0.82 severity (overcracking penalty) and under-conversion below 0.66.
      const ds = (severity - sevPeak) / 0.10;
      const dc = (cTo - ctoPeak) / 2.4;
      let margin = 1.6 - 1.05 * ds * ds - 0.42 * dc * dc - 0.18 * ds * dc;
      // Penalty for severity > 0.82 (coke / dry gas blow-by)
      if (severity > 0.82) margin -= 0.55 * (severity - 0.82) * 18;
      // Penalty for severity < 0.66 (low conversion, gasoline shortfall)
      if (severity < 0.66) margin -= 0.30 * (0.66 - severity) * 12;
      margin += (rng() - 0.5) * 0.06;
      // Clamp to 0.4–1.8 uplift band per spec.
      margin = Math.max(0.40, Math.min(1.80, margin));
      cells.push({ severity, cTo, margin: +margin.toFixed(3) });
    }
  }
  // Pick distinguished points on bin centres.
  const current = (() => {
    const c = cells.find((c) => c.severity === 0.70 && c.cTo === 7)!;
    return { severity: c.severity, cTo: c.cTo, margin: c.margin };
  })();
  const opt = cells.reduce((best, c) => (c.margin > best.margin ? c : best));
  const optimal = { severity: opt.severity, cTo: opt.cTo, margin: opt.margin };
  // LP relaxation point — same severity column as optimal but stretches C/O
  // outside the integer-feasible recycle-cooler activation band, so margin
  // looks higher than MIP optimum (typical relaxation overestimate).
  const lpRelax = {
    severity: 0.79,
    cTo: 9,
    margin: +(opt.margin + 0.18).toFixed(3),
  };
  return {
    severityBins,
    cToBins,
    cells,
    current,
    optimal,
    lpRelax,
    pieceBoundaries: [0.72, 0.79],
  };
}

// ---------------------------------------------------------------------------
// 3. HCR conversion vs H2 consumption Pareto scatter
// ---------------------------------------------------------------------------

export function buildHcr(seed = 211): HcrPoint[] {
  const rng = mulberry32(seed);
  const points: HcrPoint[] = [];
  // Sample a point cloud where margin rises with conversion but H2 rises
  // nonlinearly (^1.6) — so a Pareto frontier exists.
  for (let i = 0; i < 64; i++) {
    const conversion = 60 + rng() * 20;            // 60–80%
    const h2Floor = 800 + Math.pow((conversion - 60) / 20, 1.6) * 540;
    const h2 = h2Floor + rng() * 90 - 30;          // 800-1500 scfb-ish
    // Margin: rewards conversion, penalises H2 cost.
    const margin = 0.6 + (conversion - 60) * 0.058 - Math.max(0, h2 - 950) * 0.0014 + (rng() - 0.5) * 0.08;
    points.push({
      conversion: +conversion.toFixed(2),
      h2: +h2.toFixed(0),
      margin: +Math.max(0.4, Math.min(1.8, margin)).toFixed(3),
      pareto: false,
    });
  }
  // Compute lower-frontier (min H2 per conversion bin, but only keep Pareto-
  // efficient points where increasing conversion strictly increases margin).
  // Simpler: sort by conversion ascending, retain points whose margin is
  // a running max — those are Pareto in (conversion, margin) space.
  const sorted = [...points].sort((a, b) => a.conversion - b.conversion);
  let bestMargin = -Infinity;
  for (const p of sorted) {
    if (p.margin > bestMargin) {
      p.pareto = true;
      bestMargin = p.margin;
    }
  }
  // Tag the optimum (max margin Pareto point).
  const opt = sorted.filter((p) => p.pareto).reduce((b, p) => (p.margin > b.margin ? p : b));
  opt.optimum = true;
  // Tag a current operating point (mid-conversion, lower margin).
  const cur = sorted.find((p) => p.conversion > 68 && p.conversion < 73 && !p.pareto) ?? sorted[20];
  cur.current = true;
  return sorted;
}

// ---------------------------------------------------------------------------
// 4. Reformer ternary trade-off (severity / octane / H2)
// ---------------------------------------------------------------------------

export function buildReformer(): ReformerPoint[] {
  // Each point lies inside the (severity, octane, h2) simplex (sums to 1).
  // We'll show four candidate operating modes plus the optimum.
  const norm = (s: number, o: number, h: number, label: string, margin: number, flags: Partial<ReformerPoint> = {}): ReformerPoint => {
    const sum = s + o + h;
    return { severity: s / sum, octane: o / sum, h2: h / sum, label, margin, ...flags };
  };
  return [
    norm(0.55, 0.30, 0.15, 'High WAIT (max severity)', 0.92),
    norm(0.30, 0.55, 0.15, 'Octane mode', 1.18, { current: true }),
    norm(0.20, 0.40, 0.40, 'Hydrogen mode', 1.04),
    norm(0.30, 0.45, 0.25, 'Balanced (LP relax)', 1.27),
    norm(0.28, 0.48, 0.24, 'MINLP optimum', 1.41, { optimal: true }),
  ];
}

// ---------------------------------------------------------------------------
// 5. Branch-and-bound tree + bound trail
// ---------------------------------------------------------------------------

export function buildBnbTree(): BnbNode[] {
  // Hand-laid small tree, 4 levels, 11 nodes.
  // Lower bound rises (max), upper bound falls (min) toward the incumbent.
  return [
    { id: 'n0', depth: 0, slot: 0,                              lower: 12.84, upper: 14.52, state: 'open',     branch: 'root' },
    { id: 'n1', parent: 'n0', depth: 1, slot: 0,                lower: 13.06, upper: 14.39, state: 'open',     branch: 'y_cool=0' },
    { id: 'n2', parent: 'n0', depth: 1, slot: 1,                lower: 13.21, upper: 14.18, state: 'open',     branch: 'y_cool=1' },
    { id: 'n3', parent: 'n1', depth: 2, slot: 0,                lower: 13.04, upper: 13.62, state: 'fathomed', branch: 'sv=1' },
    { id: 'n4', parent: 'n1', depth: 2, slot: 1,                lower: 13.18, upper: 14.10, state: 'open',     branch: 'sv=2' },
    { id: 'n5', parent: 'n2', depth: 2, slot: 2,                lower: 13.31, upper: 14.05, state: 'open',     branch: 'sv=2' },
    { id: 'n6', parent: 'n2', depth: 2, slot: 3,                lower: 13.27, upper: 13.94, state: 'pruned',   branch: 'sv=3' },
    { id: 'n7', parent: 'n4', depth: 3, slot: 0,                lower: 13.22, upper: 13.82, state: 'pruned',   branch: 'y_psa=0' },
    { id: 'n8', parent: 'n4', depth: 3, slot: 1,                lower: 13.40, upper: 13.78, state: 'open',     branch: 'y_psa=1' },
    { id: 'n9', parent: 'n5', depth: 3, slot: 2,                lower: 13.46, upper: 13.71, state: 'incumbent',branch: 'y_psa=1' },
    { id: 'n10', parent: 'n5', depth: 3, slot: 3,               lower: 13.39, upper: 13.69, state: 'fathomed', branch: 'y_psa=0' },
  ];
}

export function buildBnbBoundTrail(seed = 313): BnbBoundPoint[] {
  const rng = mulberry32(seed);
  const out: BnbBoundPoint[] = [];
  let lower = 12.84;
  let upper = 14.52;
  const N = 28;
  for (let i = 0; i < N; i++) {
    // Lower walks up (with occasional flat), upper walks down toward incumbent.
    if (rng() > 0.35) lower += (14.46 - lower) * 0.06 + rng() * 0.01;
    if (rng() > 0.30) upper -= (upper - 13.50) * 0.07 - rng() * 0.005;
    const gap = ((upper - lower) / Math.max(1e-6, upper)) * 100;
    out.push({ iter: i, upper: +upper.toFixed(3), lower: +lower.toFixed(3), gap: +gap.toFixed(2) });
  }
  // Force final convergence near incumbent gap = 0.62%.
  const last = out[out.length - 1];
  last.upper = 13.71;
  last.lower = 13.62;
  last.gap = 0.62;
  return out;
}

// ---------------------------------------------------------------------------
// 6. Active integer decisions
// ---------------------------------------------------------------------------

export function buildBinaries(): BinaryDecision[] {
  return [
    {
      key: 'fcc-cool',
      label: 'FCC riser cooler',
      unit: 'FCC',
      value: 'ON',
      on: true,
      reason: 'Caps regen ΔT, allows +0.04 severity without metallurgy violation.',
    },
    {
      key: 'sv-cycle',
      label: 'Slide-valve cycle',
      unit: 'FCC',
      value: '2',
      on: true,
      reason: 'Cycle 2 minimises catalyst attrition vs. cycle 1 at chosen severity.',
    },
    {
      key: 'hcr-recycle',
      label: 'HCR recycle gas booster',
      unit: 'HCR',
      value: 'ON',
      on: true,
      reason: 'Lifts purity at 1180 scfb consumption; stays inside H2 envelope.',
    },
    {
      key: 'psa-3',
      label: 'PSA train 3',
      unit: 'H2 net',
      value: 'ON',
      on: true,
      reason: 'Required to clear reformer hydrogen at chosen octane mode.',
    },
    {
      key: 'reformer-cell',
      label: 'Reformer cell C swing',
      unit: 'CRU',
      value: 'OFF',
      on: false,
      reason: 'WAIT high enough on cells A+B; cell C off saves 4.1 GJ/h fired duty.',
    },
    {
      key: 'fcc-feed-pre',
      label: 'FCC feed preheat exchanger E-208',
      unit: 'FCC',
      value: 'BYPASS',
      on: false,
      reason: 'Foul side; bypass keeps riser inlet temp inside polynomial regime.',
    },
    {
      key: 'naphtha-route',
      label: 'Naphtha → reformer route A',
      unit: 'CRU',
      value: 'ON',
      on: true,
      reason: 'Beats route B by $0.07/bbl after H2 credit at chosen severity.',
    },
    {
      key: 'fcc-mode',
      label: 'FCC mode',
      unit: 'FCC',
      value: 'MAX-GASOLINE',
      on: true,
      reason: 'Max-gasoline beats max-distillate by $0.41/bbl at current crack.',
    },
  ];
}

// ---------------------------------------------------------------------------
// 7. Sensitivity tornado
// ---------------------------------------------------------------------------

export function buildTornado(): TornadoVar[] {
  // Top 8 nonlinear coefficients, sorted by absolute influence on objective.
  const raw: TornadoVar[] = [
    { key: 'fcc-sev2',     label: 'FCC severity² (sigmoid k₂)',     influence: +0.71, unit: '$/bbl' },
    { key: 'hcr-conv',     label: 'HCR conversion polynomial a₃',   influence: +0.58, unit: '$/bbl' },
    { key: 'h2-purity',    label: 'H₂ purity nonlinearity',         influence: -0.46, unit: '$/bbl' },
    { key: 'cto',          label: 'Cat-to-oil ratio (cubic)',       influence: +0.39, unit: '$/bbl' },
    { key: 'reformer-WAIT',label: 'Reformer WAIT exponent',         influence: +0.33, unit: '$/bbl' },
    { key: 'coke',         label: 'FCC coke yield (sigmoid)',       influence: -0.28, unit: '$/bbl' },
    { key: 'recycle',      label: 'HCR recycle gas pressure²',      influence: +0.21, unit: '$/bbl' },
    { key: 'octane-h2',    label: 'Reformer octane×H₂ coupling',    influence: -0.18, unit: '$/bbl' },
  ];
  return raw.sort((a, b) => Math.abs(b.influence) - Math.abs(a.influence));
}
