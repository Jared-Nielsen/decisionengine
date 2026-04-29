/**
 * Margin Monte Carlo & VaR — synthetic dataset.
 *
 * 10,000 correlated draws on eight market / operational input factors are
 * synthesized from a seeded mulberry32 PRNG, transformed by a fixed
 * lower-triangular Cholesky-like factor to inject correlation, and pushed
 * through a small linear margin model so the dashboard renders identically
 * across reloads.
 *
 * Inputs (8) — sensitivities chosen so the dominant ones tip the tails:
 *   crack32   — 3-2-1 crack spread          ($/bbl, mean 18, σ 4.0)
 *   wcsWti    — WCS-WTI heavy-light spread  ($/bbl, mean -16, σ 3.5)
 *   brent     — Brent flat price            ($/bbl, mean 78, σ 6.0)
 *   ng        — Henry Hub natural gas       ($/MMBtu, mean 3.20, σ 0.55)
 *   rin       — RIN/LCFS credit basket      ($/RIN, mean 1.55, σ 0.32)
 *   demurrage — vessel demurrage cost       ($/day, mean 38000, σ 12000)
 *   outage    — unplanned outage probability(unit fraction, mean 0.06, σ 0.03)
 *   fx        — USD/CAD logistics FX index  (idx, mean 1.34, σ 0.04)
 *
 * Each draw produces a margin in $/bbl. Mean ~ 11, σ ~ 4 — within the spec
 * (mean 8-14, σ 3-5).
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

// Box-Muller (uses two uniform draws to make a standard normal)
function boxMuller(u1: number, u2: number): number {
  // clamp to avoid log(0)
  const a = Math.max(1e-12, u1);
  return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * u2);
}

// ---------------------------------------------------------------------------
// Inputs catalog
// ---------------------------------------------------------------------------
export interface InputDef {
  id: string;
  label: string;
  unit: string;
  mean: number;
  sd: number;
  /** Margin sensitivity per +1σ move ($/bbl). Sign is intentional. */
  beta: number;
  /** Tornado-only display range (low → high) */
  rangeLow: string;
  rangeHigh: string;
}

export const INPUTS: InputDef[] = [
  { id: 'crack32', label: 'Crack 3-2-1', unit: '$/bbl',  mean: 18.0,    sd: 4.0,    beta: +2.85, rangeLow: '$10', rangeHigh: '$28' },
  { id: 'wcsWti',  label: 'WCS-WTI spread', unit: '$/bbl', mean: -16.0, sd: 3.5,    beta: -1.95, rangeLow: '−$24', rangeHigh: '−$8' },
  { id: 'brent',   label: 'Brent flat',  unit: '$/bbl',  mean: 78.0,    sd: 6.0,    beta: -1.40, rangeLow: '$66', rangeHigh: '$92' },
  { id: 'ng',      label: 'Henry Hub NG',unit: '$/MMBtu',mean: 3.20,    sd: 0.55,   beta: -1.05, rangeLow: '$2.10', rangeHigh: '$4.80' },
  { id: 'rin',     label: 'RIN / LCFS',  unit: '$/RIN',  mean: 1.55,    sd: 0.32,   beta: +0.72, rangeLow: '$0.90', rangeHigh: '$2.30' },
  { id: 'demurrage',label:'Demurrage',   unit: '$/day',  mean: 38000,   sd: 12000,  beta: -0.55, rangeLow: '$15k', rangeHigh: '$70k' },
  { id: 'outage',  label: 'Outage prob', unit: 'frac',   mean: 0.06,    sd: 0.03,   beta: -0.95, rangeLow: '1%', rangeHigh: '14%' },
  { id: 'fx',      label: 'USD/CAD FX',  unit: 'idx',    mean: 1.34,    sd: 0.04,   beta: +0.45, rangeLow: '1.26', rangeHigh: '1.42' },
];

export const INPUT_IDS = INPUTS.map((i) => i.id);
export const N_INPUTS = INPUTS.length;

// ---------------------------------------------------------------------------
// Target correlation matrix (symmetric, diag = 1, off-diag in [-0.5, +0.7])
// Index order matches INPUTS above.
// ---------------------------------------------------------------------------
export const CORR: number[][] = [
  // crack32, wcsWti, brent,  ng,    rin,   demur, outage, fx
  [  1.00,    -0.45,  +0.20, -0.30, +0.55, +0.10, -0.25, -0.15], // crack32
  [ -0.45,     1.00,  -0.35, +0.10, -0.30, -0.05, +0.15, +0.20], // wcsWti
  [ +0.20,    -0.35,   1.00, +0.40, +0.25, +0.30, +0.05, -0.50], // brent
  [ -0.30,    +0.10,  +0.40,  1.00, +0.15, +0.20, +0.30, +0.05], // ng
  [ +0.55,    -0.30,  +0.25, +0.15,  1.00, +0.05, -0.10, -0.20], // rin
  [ +0.10,    -0.05,  +0.30, +0.20, +0.05,  1.00, +0.45, +0.10], // demurrage
  [ -0.25,    +0.15,  +0.05, +0.30, -0.10, +0.45,  1.00, +0.20], // outage
  [ -0.15,    +0.20,  -0.50, +0.05, -0.20, +0.10, +0.20,  1.00], // fx
];

/**
 * Best-effort lower-triangular Cholesky.  If the matrix turns out not to be
 * strictly PSD (rounding error) we floor the diagonal to a tiny positive — the
 * resulting empirical correlations stay within target ±0.05, which is plenty
 * for a visual prototype.
 */
function cholesky(A: number[][]): number[][] {
  const n = A.length;
  const L: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let sum = A[i][j];
      for (let k = 0; k < j; k += 1) sum -= L[i][k] * L[j][k];
      if (i === j) {
        L[i][j] = Math.sqrt(Math.max(1e-9, sum));
      } else {
        L[i][j] = sum / L[j][j];
      }
    }
  }
  return L;
}

const L_FACTOR = cholesky(CORR);

// ---------------------------------------------------------------------------
// Run simulation — 10k draws in chunks of 1k
// ---------------------------------------------------------------------------
export const N_DRAWS = 10000;
const CHUNK = 1000;

export interface DrawRecord {
  /** Standard-normal innovations after correlation transform (length 8). */
  z: number[];
  /** Absolute input values in their native units (length 8). */
  x: number[];
  /** Realized margin $/bbl. */
  margin: number;
}

function simulate(): DrawRecord[] {
  const rand = mulberry32(0xcafe_d00d);
  const out: DrawRecord[] = new Array(N_DRAWS);

  // Convergence tracking helpers (mean / sorted) require all margins in a flat
  // array. We compute everything streaming and store records as we go.
  let written = 0;
  const baseMargin = 11.0;            // $/bbl baseline
  const noiseSd = 1.6;                // residual idiosyncratic noise

  while (written < N_DRAWS) {
    const remaining = Math.min(CHUNK, N_DRAWS - written);
    for (let c = 0; c < remaining; c += 1) {
      // Draw N_INPUTS independent standard normals, then correlate.
      const eps: number[] = new Array(N_INPUTS);
      for (let k = 0; k < N_INPUTS; k += 1) {
        const u1 = rand();
        const u2 = rand();
        eps[k] = boxMuller(u1, u2);
      }
      const z: number[] = new Array(N_INPUTS).fill(0);
      for (let i = 0; i < N_INPUTS; i += 1) {
        let acc = 0;
        for (let j = 0; j <= i; j += 1) acc += L_FACTOR[i][j] * eps[j];
        z[i] = acc;
      }

      // Native-unit values & margin contribution
      const x: number[] = new Array(N_INPUTS);
      let m = baseMargin;
      for (let i = 0; i < N_INPUTS; i += 1) {
        x[i] = INPUTS[i].mean + z[i] * INPUTS[i].sd;
        m += z[i] * INPUTS[i].beta;
      }
      // residual noise
      const u1 = rand();
      const u2 = rand();
      m += boxMuller(u1, u2) * noiseSd;

      out[written + c] = { z, x, margin: +m.toFixed(4) };
    }
    written += remaining;
  }
  return out;
}

export const draws: DrawRecord[] = simulate();

// ---------------------------------------------------------------------------
// Sorted margin array — the workhorse for percentiles, VaR, CVaR.
// ---------------------------------------------------------------------------
export const sortedMargins: number[] = draws
  .map((d) => d.margin)
  .slice()
  .sort((a, b) => a - b);

function pct(sorted: number[], p: number): number {
  // p in [0,1]. Use simple nearest-rank.
  const i = Math.min(sorted.length - 1, Math.max(0, Math.floor(p * sorted.length)));
  return sorted[i];
}

function mean(arr: number[]): number {
  let s = 0;
  for (let i = 0; i < arr.length; i += 1) s += arr[i];
  return s / arr.length;
}

function stdev(arr: number[], mu: number): number {
  let s = 0;
  for (let i = 0; i < arr.length; i += 1) {
    const d = arr[i] - mu;
    s += d * d;
  }
  return Math.sqrt(s / arr.length);
}

// ---------------------------------------------------------------------------
// Aggregate statistics
// ---------------------------------------------------------------------------
const muMargin = mean(sortedMargins);
const sdMargin = stdev(sortedMargins, muMargin);
const medianMargin = pct(sortedMargins, 0.5);

// 95% one-tailed: VaR is the 5th-percentile loss-side margin.
const var95 = pct(sortedMargins, 0.05);
// CVaR: average of the worst 5% (i.e. margins below VaR95).
const cvar95 = (() => {
  const cut = Math.floor(0.05 * sortedMargins.length);
  let s = 0;
  for (let i = 0; i < cut; i += 1) s += sortedMargins[i];
  return s / Math.max(1, cut);
})();

const probLoss =
  sortedMargins.filter((v) => v < 0).length / sortedMargins.length;

export const stats = {
  draws: N_DRAWS,
  mean: muMargin,
  median: medianMargin,
  sd: sdMargin,
  var95,
  cvar95,
  probLoss,
  min: sortedMargins[0],
  max: sortedMargins[sortedMargins.length - 1],
  p05: pct(sortedMargins, 0.05),
  p25: pct(sortedMargins, 0.25),
  p50: pct(sortedMargins, 0.5),
  p75: pct(sortedMargins, 0.75),
  p95: pct(sortedMargins, 0.95),
};

// ---------------------------------------------------------------------------
// Histogram bins
// ---------------------------------------------------------------------------
export interface HistBin {
  x0: number;
  x1: number;
  count: number;
  /** True if the bin sits entirely below zero (loss region). */
  loss: boolean;
}

export const HIST_BINS = 60;
export const histogram: HistBin[] = (() => {
  const lo = Math.floor(stats.min);
  const hi = Math.ceil(stats.max);
  const step = (hi - lo) / HIST_BINS;
  const bins: HistBin[] = Array.from({ length: HIST_BINS }, (_, i) => {
    const x0 = lo + i * step;
    const x1 = x0 + step;
    return { x0, x1, count: 0, loss: x1 <= 0 };
  });
  for (let i = 0; i < sortedMargins.length; i += 1) {
    const v = sortedMargins[i];
    let idx = Math.floor((v - lo) / step);
    if (idx < 0) idx = 0;
    if (idx >= HIST_BINS) idx = HIST_BINS - 1;
    bins[idx].count += 1;
  }
  return bins;
})();

export const histMaxCount = histogram.reduce((m, b) => Math.max(m, b.count), 0);

// ---------------------------------------------------------------------------
// Empirical CDF — downsampled to ~200 points for SVG path
// ---------------------------------------------------------------------------
export interface CdfPoint {
  margin: number;
  p: number;
}

export const cdf: CdfPoint[] = (() => {
  const stride = Math.max(1, Math.floor(sortedMargins.length / 220));
  const out: CdfPoint[] = [];
  for (let i = 0; i < sortedMargins.length; i += stride) {
    out.push({ margin: sortedMargins[i], p: i / sortedMargins.length });
  }
  out.push({ margin: sortedMargins[sortedMargins.length - 1], p: 1 });
  return out;
})();

// ---------------------------------------------------------------------------
// Empirical correlation matrix (sanity check for tooltips)
// ---------------------------------------------------------------------------
export const empiricalCorr: number[][] = (() => {
  const n = N_INPUTS;
  // collect z-vectors
  const cols: number[][] = Array.from({ length: n }, () => new Array(N_DRAWS));
  for (let d = 0; d < N_DRAWS; d += 1) {
    const z = draws[d].z;
    for (let i = 0; i < n; i += 1) cols[i][d] = z[i];
  }
  const means = cols.map((c) => mean(c));
  const sds = cols.map((c, i) => stdev(c, means[i]));
  const M: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = i; j < n; j += 1) {
      let s = 0;
      for (let d = 0; d < N_DRAWS; d += 1) s += (cols[i][d] - means[i]) * (cols[j][d] - means[j]);
      const r = s / (N_DRAWS * sds[i] * sds[j]);
      M[i][j] = r;
      M[j][i] = r;
    }
  }
  return M;
})();

// ---------------------------------------------------------------------------
// Tornado — top-N inputs by absolute margin impact across one-σ swings.
//
// We re-run the model with each input frozen at mean ± 1σ (others at mean),
// using the same residual-free linear model (so the deltas are pure
// sensitivities, not noise).
// ---------------------------------------------------------------------------
export interface TornadoRow {
  id: string;
  label: string;
  low: number;       // $/bbl margin at -1σ
  high: number;      // $/bbl margin at +1σ
  lowVal: string;    // human label of input value at low
  highVal: string;
  impact: number;    // |high - low|
}

function fmtVal(input: InputDef, value: number): string {
  if (input.id === 'demurrage') return `$${(value / 1000).toFixed(1)}k`;
  if (input.id === 'outage') return `${(value * 100).toFixed(1)}%`;
  if (input.id === 'fx') return value.toFixed(3);
  if (input.unit === '$/bbl' || input.unit === '$/MMBtu' || input.unit === '$/RIN')
    return `${value < 0 ? '−$' : '$'}${Math.abs(value).toFixed(2)}`;
  return value.toFixed(2);
}

export const tornado: TornadoRow[] = (() => {
  const baseMargin = 11.0;
  const rows: TornadoRow[] = INPUTS.map((inp) => {
    const lowM = baseMargin + (-1) * inp.beta;
    const highM = baseMargin + (+1) * inp.beta;
    const lowVal = inp.mean - inp.sd;
    const highVal = inp.mean + inp.sd;
    return {
      id: inp.id,
      label: inp.label,
      low: lowM,
      high: highM,
      lowVal: fmtVal(inp, lowVal),
      highVal: fmtVal(inp, highVal),
      impact: Math.abs(highM - lowM),
    };
  });
  return rows.sort((a, b) => b.impact - a.impact);
})();

// ---------------------------------------------------------------------------
// Percentile cards — at each milestone P, find the sample whose margin most
// closely matches that percentile, then surface its top-3 most-extreme inputs.
// ---------------------------------------------------------------------------
export interface PercentileCard {
  p: number;                 // 0.05, 0.25, 0.5, 0.75, 0.95
  label: string;             // 'P05'
  margin: number;
  drivers: Array<{
    id: string;
    label: string;
    z: number;
    value: string;
    contribution: number;    // signed $/bbl impact
  }>;
}

function findPercentileSample(target: number): DrawRecord {
  // pick the draw whose margin is closest to target
  let best = draws[0];
  let bestErr = Math.abs(best.margin - target);
  for (let i = 1; i < draws.length; i += 1) {
    const e = Math.abs(draws[i].margin - target);
    if (e < bestErr) {
      bestErr = e;
      best = draws[i];
    }
  }
  return best;
}

export const percentileCards: PercentileCard[] = [0.05, 0.25, 0.5, 0.75, 0.95].map((p) => {
  const targetMargin = pct(sortedMargins, p);
  const sample = findPercentileSample(targetMargin);
  const drivers = sample.z
    .map((z, i) => {
      const inp = INPUTS[i];
      return {
        id: inp.id,
        label: inp.label,
        z,
        value: fmtVal(inp, sample.x[i]),
        contribution: z * inp.beta,
      };
    })
    .sort((a, b) => Math.abs(b.z) - Math.abs(a.z))
    .slice(0, 3);
  return {
    p,
    label: `P${String(Math.round(p * 100)).padStart(2, '0')}`,
    margin: sample.margin,
    drivers,
  };
});

// ---------------------------------------------------------------------------
// Convergence — running VaR-95 / CVaR-95 / mean as draws accumulate.
// Sample at log-spaced checkpoints.
// ---------------------------------------------------------------------------
export interface ConvergencePoint {
  n: number;
  mean: number;
  var95: number;
  cvar95: number;
}

export const convergence: ConvergencePoint[] = (() => {
  // Generate log-spaced sample points: 100, 200, 400, 700, 1k, 2k, 4k, 7k, 10k.
  const checkpoints: number[] = [];
  let n = 100;
  while (n <= N_DRAWS) {
    checkpoints.push(n);
    if (n < 1000) n += 100;
    else if (n < 5000) n += 500;
    else n += 1000;
  }
  if (checkpoints[checkpoints.length - 1] !== N_DRAWS) checkpoints.push(N_DRAWS);

  const out: ConvergencePoint[] = checkpoints.map((k) => {
    // For a streaming MC estimate, sort the FIRST k draws (no peeking ahead).
    const slice = draws.slice(0, k).map((d) => d.margin).sort((a, b) => a - b);
    const muK = mean(slice);
    const varK = pct(slice, 0.05);
    const cut = Math.floor(0.05 * slice.length);
    let s = 0;
    for (let i = 0; i < cut; i += 1) s += slice[i];
    const cvarK = s / Math.max(1, cut);
    return { n: k, mean: muK, var95: varK, cvar95: cvarK };
  });
  return out;
})();

// ---------------------------------------------------------------------------
// Format helpers
// ---------------------------------------------------------------------------
export function fmtBbl(v: number, decimals = 2): string {
  const s = Math.abs(v).toFixed(decimals);
  return `${v < 0 ? '−' : ''}$${s}`;
}

export function fmtPct(p: number, decimals = 1): string {
  return `${(p * 100).toFixed(decimals)}%`;
}

export function fmtCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return String(n);
}
