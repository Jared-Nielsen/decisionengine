// Deterministic synthetic data for the 2-Stage Stochastic Crude Purchase prototype.
// Pure functions, no React, no external deps. Mulberry32 keeps every render stable.

export type CrudeGrade = 'WTI' | 'WCS' | 'Bakken' | 'Mars' | 'ANS' | 'Saharan';

// =============================================================================
// PRNG
// =============================================================================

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
const pick = <T>(rng: () => number, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

// Box-Muller standard normal
const gauss = (rng: () => number) => {
  const u1 = Math.max(1e-9, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
};

// =============================================================================
// COLORS
// =============================================================================

export const GRADE_COLORS: Record<CrudeGrade, string> = {
  WTI: '#22d3ee',
  WCS: '#a78bfa',
  Bakken: '#34d399',
  Mars: '#f59e0b',
  ANS: '#f472b6',
  Saharan: '#fb7185',
};

export const GRADES: CrudeGrade[] = ['WTI', 'WCS', 'Bakken', 'Mars', 'ANS', 'Saharan'];

// extended grades for distribution panel (8 grades)
export type DistGrade = CrudeGrade;
// (we use the 6 above + 2 synthetic blends for "8" coverage in dist; spec mentions 8)
export const DIST_GRADES: { name: string; mean: number; sigma: number }[] = [
  { name: 'WTI', mean: 78.4, sigma: 3.1 },
  { name: 'WCS', mean: 64.2, sigma: 4.8 },
  { name: 'Bakken', mean: 77.6, sigma: 3.4 },
  { name: 'Mars', mean: 79.1, sigma: 2.9 },
  { name: 'ANS', mean: 80.8, sigma: 3.6 },
  { name: 'Saharan', mean: 82.4, sigma: 3.0 },
  { name: 'LLS', mean: 80.2, sigma: 2.8 },
  { name: 'Brent', mean: 81.1, sigma: 2.6 },
];

// =============================================================================
// 1. KPI strip
// =============================================================================

export interface StochKpi {
  key: string;
  label: string;
  value: string;
  unit?: string;
  hint: string;
  tone: 'amber' | 'accent' | 'emerald' | 'rose' | 'slate';
  spark: number[];
}

export function buildKpis(seed = 11): StochKpi[] {
  const rng = makeRng(seed);
  const trend = (start: number, drift: number, vol: number, n = 24) => {
    const out: number[] = [];
    let v = start;
    for (let i = 0; i < n; i++) {
      v += drift + (rng() - 0.5) * vol;
      out.push(v);
    }
    return out;
  };

  return [
    {
      key: 'scenarios',
      label: 'Scenarios',
      value: '50',
      unit: 'atoms',
      hint: 'reduced from 10k Monte Carlo paths',
      tone: 'accent',
      spark: trend(20, 1.2, 1),
    },
    {
      key: 'ev',
      label: 'Expected value',
      value: '$48.6M',
      hint: 'E[π] across scenario tree',
      tone: 'amber',
      spark: trend(40, 0.4, 0.8),
    },
    {
      key: 'cvar',
      label: 'CVaR₁95',
      value: '$31.2M',
      hint: 'mean of worst 5% margin tail',
      tone: 'rose',
      spark: trend(28, 0.18, 0.6),
    },
    {
      key: 'vss',
      label: 'VSS',
      value: '$3.8M',
      hint: 'value of stochastic solution vs. EEV',
      tone: 'emerald',
      spark: trend(2.6, 0.06, 0.15),
    },
    {
      key: 'evpi',
      label: 'EVPI',
      value: '$5.4M',
      hint: 'expected value of perfect information',
      tone: 'amber',
      spark: trend(4.1, 0.06, 0.2),
    },
    {
      key: 'first-stage',
      label: 'First-stage cargoes',
      value: '8',
      unit: 'committed',
      hint: 'locked nominations across all scenarios',
      tone: 'slate',
      spark: trend(7, 0.04, 0.4),
    },
  ];
}

// =============================================================================
// 2. Scenario tree
// =============================================================================

export interface ScenarioLeaf {
  id: number;
  prob: number; // probability mass (sums to ~1.0)
  margin: number; // realized margin in $M
  /** discrete realisations packed for tooltip */
  priceShock: number; // $/bbl
  assayDelta: number; // sulfur pp
  outage: 'none' | 'pipeline' | 'dock' | 'cdu';
  /** y position pre-laid in [0, 1], used by SVG renderer */
  y01: number;
}

export interface ScenarioTree {
  rootLabel: string;
  leaves: ScenarioLeaf[];
  marginMin: number;
  marginMax: number;
  marginP05: number;
  marginP95: number;
  expected: number;
  cvar95: number;
}

export function buildScenarioTree(seed = 23, n = 50): ScenarioTree {
  const rng = makeRng(seed);
  const outages: ScenarioLeaf['outage'][] = ['none', 'none', 'none', 'none', 'pipeline', 'dock', 'cdu'];

  // generate raw probabilities & margins
  const raw = Array.from({ length: n }, (_, i) => {
    const priceShock = +(gauss(rng) * 4.6).toFixed(2);
    const assayDelta = +(gauss(rng) * 0.18).toFixed(2);
    const outage = pick(rng, outages);
    // base margin ~$48M with shock & outage drag
    let margin = 48.6 + priceShock * 0.9 - Math.abs(assayDelta) * 4.0;
    if (outage === 'pipeline') margin -= between(rng, 4, 9);
    if (outage === 'dock') margin -= between(rng, 6, 14);
    if (outage === 'cdu') margin -= between(rng, 8, 18);
    margin += (rng() - 0.5) * 2.4;
    const w = Math.exp(-Math.pow((priceShock) / 6, 2)) + 0.05; // probability weight
    return { i, priceShock, assayDelta, outage, margin, w };
  });

  const wSum = raw.reduce((s, r) => s + r.w, 0);
  const leaves: ScenarioLeaf[] = raw
    .map((r) => ({
      id: r.i,
      prob: r.w / wSum,
      margin: +r.margin.toFixed(2),
      priceShock: r.priceShock,
      assayDelta: r.assayDelta,
      outage: r.outage,
      y01: 0,
    }))
    .sort((a, b) => a.margin - b.margin);

  leaves.forEach((l, i) => {
    l.y01 = (i + 0.5) / leaves.length;
  });

  const marginMin = leaves[0].margin;
  const marginMax = leaves[leaves.length - 1].margin;
  const expected = leaves.reduce((s, l) => s + l.margin * l.prob, 0);

  // CVaR at 95%: average of worst 5% by probability mass
  let cumP = 0;
  let cvarSum = 0;
  let cvarMass = 0;
  for (const l of leaves) {
    if (cumP >= 0.05) break;
    const take = Math.min(l.prob, 0.05 - cumP);
    cvarSum += take * l.margin;
    cvarMass += take;
    cumP += take;
  }
  const cvar95 = cvarMass > 0 ? cvarSum / cvarMass : leaves[0].margin;

  // p05 / p95
  const sorted = [...leaves];
  let acc = 0;
  let marginP05 = sorted[0].margin;
  let marginP95 = sorted[sorted.length - 1].margin;
  for (const l of sorted) {
    acc += l.prob;
    if (acc >= 0.05 && marginP05 === sorted[0].margin) marginP05 = l.margin;
    if (acc >= 0.95) {
      marginP95 = l.margin;
      break;
    }
  }

  return {
    rootLabel: 'First-stage cargo nominations',
    leaves,
    marginMin,
    marginMax,
    expected: +expected.toFixed(2),
    cvar95: +cvar95.toFixed(2),
    marginP05,
    marginP95,
  };
}

// =============================================================================
// 3. CVaR vs cost frontier
// =============================================================================

export interface FrontierPoint {
  alpha: number; // CVaR alpha
  cost: number; // expected slate cost ($M)
  cvar: number; // CVaR margin ($M)
  isChosen: boolean;
}

export function buildFrontier(seed = 41): FrontierPoint[] {
  const rng = makeRng(seed);
  const points: FrontierPoint[] = [];
  // alphas from 0.50 to 0.99
  const alphas = [0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.92, 0.95, 0.97, 0.99];
  alphas.forEach((a) => {
    // higher alpha = more conservative -> higher cost, higher CVaR (less negative tail)
    const cost = 71.4 + (a - 0.5) * 6.4 + (rng() - 0.5) * 0.4;
    const cvar = 18 + (a - 0.5) * 38 + (rng() - 0.5) * 1.2;
    points.push({ alpha: a, cost: +cost.toFixed(2), cvar: +cvar.toFixed(2), isChosen: Math.abs(a - 0.95) < 1e-6 });
  });
  return points;
}

// =============================================================================
// 4. Cargo decisions per scenario
// =============================================================================

export interface CargoDecision {
  id: string;
  grade: CrudeGrade;
  parcelKbbl: number;
  dock: 'Dock A' | 'Dock B' | 'Dock C' | 'Lightering';
  etaDay: number;
  lockedInPrice: number; // $/bbl
  /** percentage of scenarios that USE the cargo (rest offload/sell-back) */
  useFrac: number;
  /** percentage offloaded under stress */
  offloadFrac: number;
  /** percentage swapped to alternate grade */
  swapFrac: number;
  /** fixed $M committed value of this cargo */
  commitMUsd: number;
}

export function buildCargoDecisions(seed = 59): CargoDecision[] {
  const rng = makeRng(seed);
  const docks: CargoDecision['dock'][] = ['Dock A', 'Dock B', 'Dock C', 'Lightering'];
  const presets: { grade: CrudeGrade; midPx: number }[] = [
    { grade: 'WTI', midPx: 78.4 },
    { grade: 'WCS', midPx: 64.2 },
    { grade: 'Bakken', midPx: 77.6 },
    { grade: 'Mars', midPx: 79.1 },
    { grade: 'ANS', midPx: 80.8 },
    { grade: 'Saharan', midPx: 82.4 },
    { grade: 'WTI', midPx: 78.6 },
    { grade: 'WCS', midPx: 63.8 },
  ];
  return presets.map((p, i) => {
    const parcel = Math.round(between(rng, 350, 1100) / 25) * 25;
    const lockedIn = +(p.midPx + (rng() - 0.5) * 1.6).toFixed(2);
    // first-stage cargoes are mostly used; some optional
    const useFrac = +between(rng, 0.62, 0.98).toFixed(2);
    const offloadFrac = +between(rng, 0.02, 0.18).toFixed(2);
    const swapFrac = Math.max(0, +(1 - useFrac - offloadFrac).toFixed(2));
    const commitMUsd = +((parcel * lockedIn) / 1000).toFixed(2);
    return {
      id: `C-${(i + 1).toString().padStart(2, '0')}`,
      grade: p.grade,
      parcelKbbl: parcel,
      dock: docks[i % docks.length],
      etaDay: +between(rng, 0.5, 13.4).toFixed(1),
      lockedInPrice: lockedIn,
      useFrac,
      offloadFrac,
      swapFrac,
      commitMUsd,
    };
  });
}

// =============================================================================
// 5. Price distribution per crude grade
// =============================================================================

export interface PriceDist {
  grade: string;
  mean: number;
  sigma: number;
  current: number;
  bins: number[]; // histogram density (sum ~1.0)
  binEdges: number[]; // bin boundaries
}

export function buildPriceDistributions(seed = 67): PriceDist[] {
  const rng = makeRng(seed);
  return DIST_GRADES.map((g, gi) => {
    const draws: number[] = [];
    for (let i = 0; i < 600; i++) {
      draws.push(g.mean + gauss(rng) * g.sigma);
    }
    const lo = g.mean - 3 * g.sigma;
    const hi = g.mean + 3 * g.sigma;
    const nb = 14;
    const edges: number[] = [];
    for (let i = 0; i <= nb; i++) edges.push(lo + (i / nb) * (hi - lo));
    const bins = new Array(nb).fill(0);
    draws.forEach((v) => {
      const idx = Math.min(nb - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * nb)));
      bins[idx] += 1;
    });
    const sum = bins.reduce((s, x) => s + x, 0);
    const norm = bins.map((b) => b / sum);
    const current = +(g.mean + gauss(rng) * g.sigma * 0.9).toFixed(2);
    // unused gi - keep deterministic
    void gi;
    return {
      grade: g.name,
      mean: g.mean,
      sigma: g.sigma,
      current,
      bins: norm,
      binEdges: edges,
    };
  });
}

// =============================================================================
// 6. Recourse decisions heatmap
// =============================================================================

export type RecourseAction =
  | 'none'
  | 'sell-back'
  | 'swap-grade'
  | 'divert-terminal'
  | 'rate-cut'
  | 'spot-buy';

export const RECOURSE_LABELS: Record<RecourseAction, string> = {
  none: 'No-op',
  'sell-back': 'Sell-back cargo',
  'swap-grade': 'Swap grade',
  'divert-terminal': 'Divert to terminal',
  'rate-cut': 'Cut CDU rate',
  'spot-buy': 'Spot buy',
};

export const RECOURSE_COLORS: Record<RecourseAction, string> = {
  none: '#1a2542',
  'sell-back': '#fb7185',
  'swap-grade': '#a78bfa',
  'divert-terminal': '#22d3ee',
  'rate-cut': '#f59e0b',
  'spot-buy': '#34d399',
};

export interface HeatRow {
  scenarioId: number;
  label: string;
  margin: number;
  deviation: number; // |margin - expected|
  actions: RecourseAction[]; // length = COLS
}

export const RECOURSE_COLS: { key: string; label: string }[] = [
  { key: 'cargo-1', label: 'C-01' },
  { key: 'cargo-2', label: 'C-02' },
  { key: 'cargo-3', label: 'C-03' },
  { key: 'cargo-4', label: 'C-04' },
  { key: 'cargo-5', label: 'C-05' },
  { key: 'cargo-6', label: 'C-06' },
  { key: 'cargo-7', label: 'C-07' },
  { key: 'cargo-8', label: 'C-08' },
];

export function buildHeatmap(tree: ScenarioTree, seed = 79): HeatRow[] {
  const rng = makeRng(seed);
  // pick top 12 by deviation from expectation
  const ranked = [...tree.leaves].sort(
    (a, b) => Math.abs(b.margin - tree.expected) - Math.abs(a.margin - tree.expected),
  );
  const top = ranked.slice(0, 12);

  const actionMix = (margin: number): RecourseAction[] => {
    const dev = margin - tree.expected;
    return RECOURSE_COLS.map(() => {
      const r = rng();
      if (dev < -10) {
        // bad scenarios: more sell-back, divert, rate-cut
        if (r < 0.32) return 'sell-back';
        if (r < 0.55) return 'rate-cut';
        if (r < 0.74) return 'divert-terminal';
        if (r < 0.86) return 'swap-grade';
        return 'none';
      }
      if (dev < -3) {
        if (r < 0.18) return 'sell-back';
        if (r < 0.35) return 'swap-grade';
        if (r < 0.5) return 'divert-terminal';
        if (r < 0.62) return 'rate-cut';
        return 'none';
      }
      if (dev > 6) {
        if (r < 0.22) return 'spot-buy';
        if (r < 0.4) return 'swap-grade';
        return 'none';
      }
      // mostly none
      if (r < 0.12) return 'swap-grade';
      if (r < 0.2) return 'divert-terminal';
      return 'none';
    });
  };

  return top.map((l) => ({
    scenarioId: l.id,
    label: `S-${l.id.toString().padStart(2, '0')}`,
    margin: l.margin,
    deviation: +(l.margin - tree.expected).toFixed(2),
    actions: actionMix(l.margin),
  }));
}

// =============================================================================
// 7. Stress callouts
// =============================================================================

export interface StressCard {
  key: 'hurricane' | 'refinery-outage' | 'crude-spike';
  title: string;
  prob: number;
  margin: number; // $M under this scenario
  marginDelta: number; // delta vs expected ($M)
  decisions: string[];
  tone: 'rose' | 'amber' | 'accent';
}

export function buildStressCallouts(): StressCard[] {
  return [
    {
      key: 'hurricane',
      title: 'Hurricane — Gulf shut-in 72h',
      prob: 0.04,
      margin: 28.4,
      marginDelta: -20.2,
      decisions: [
        'Sell-back C-04 (Mars VLCC) to Aframax counterparty',
        'Divert C-06 (ANS) to Galveston terminal storage',
        'Cut CDU-2 rate to 142 kbpd, defer turnaround prep',
      ],
      tone: 'rose',
    },
    {
      key: 'refinery-outage',
      title: 'CDU-1 unplanned outage 48h',
      prob: 0.06,
      margin: 34.7,
      marginDelta: -13.9,
      decisions: [
        'Swap C-02 (WCS) to lighter grade (Bakken) via swap counter',
        'Divert C-08 (WCS) to terminal, draw against tank inventory',
        'Spot-buy 220 kbbl LLS at +$1.10/bbl basis',
      ],
      tone: 'amber',
    },
    {
      key: 'crude-spike',
      title: 'Crude spike — WTI +$10/bbl',
      prob: 0.05,
      margin: 56.1,
      marginDelta: +7.5,
      decisions: [
        'Lift C-01 / C-07 (WTI) at locked-in $78.40 — captured uplift',
        'Defer C-05 (ANS) lifting; sell hedge through cycle close',
        'Increase blend to maximize gasoline pool through crack rally',
      ],
      tone: 'accent',
    },
  ];
}
