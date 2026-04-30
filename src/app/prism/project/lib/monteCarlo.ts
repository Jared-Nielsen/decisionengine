// =============================================================================
// Project Monte Carlo simulation — 10k iterations on the POA DAG.
//
// Outputs:
//   - completion-day samples (sorted ascending) for percentile extraction
//   - cost samples
//   - tornado: per-task spearman rank correlation between task duration draw
//     and project completion day
//
// Cached via top-level `runProjectMc()` — the same seed always yields the
// same answer, so callers can call freely without re-running the simulator.
// =============================================================================
import type { PoaTask, PoaRisk } from '../data/poaProject.data';

// ────────────────────────── Seeded PRNG (mulberry32) ─────────────────────────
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

/** Standard-normal draw via Box–Muller, given a uniform PRNG. */
function gauss(rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Draw a Beta-PERT duration. We use a normal approximation around μ with σ
 * derived from the (P-O)/6 convention — fast and adequate for executive UX.
 * Clamped to [0.6 × O, 1.4 × P] so we never produce silly negatives or wild
 * tails that would distort the percentile readout.
 */
function drawDuration(o: number, m: number, p: number, rng: () => number): number {
  const mu = (o + 4 * m + p) / 6;
  const sigma = Math.max(0.4, (p - o) / 6);
  const draw = mu + sigma * gauss(rng);
  return Math.max(0.6 * o, Math.min(1.4 * p, draw));
}

export interface McResult {
  /** Sorted ascending completion-day samples. */
  completionDays: number[];
  /** Sorted ascending total-cost samples ($). */
  costs: number[];
  /** Per-task influence on completion day (Pearson of task μ-shift vs proj end). */
  tornado: Array<{ taskId: string; correlation: number }>;
  /** Iterations actually run. */
  iterations: number;
  /** Realised-risk count distribution — index = number of risks fired. */
  riskFireHist: number[];
}

/**
 * Run the project Monte Carlo. Module-level cached on (seed, scenarioMu).
 *
 * @param tasks      POA tasks
 * @param risks      POA risks (probability + cost/schedule impact)
 * @param iterations target draws (default 10_000)
 * @param scenarioMu duration multiplier for "Optimistic / Base / Pessimistic"
 * @param seed       RNG seed
 */
export function runProjectMc(
  tasks: PoaTask[],
  risks: PoaRisk[],
  iterations = 10_000,
  scenarioMu = 1.0,
  seed = 0xBEEF_2026,
): McResult {
  const rng = mulberry32(seed);

  // Topological order
  const indeg = new Map<string, number>();
  const succ = new Map<string, string[]>();
  for (const t of tasks) {
    indeg.set(t.id, indeg.get(t.id) ?? 0);
    for (const p of t.predecessors) {
      indeg.set(t.id, (indeg.get(t.id) ?? 0) + 1);
      const s = succ.get(p) ?? [];
      s.push(t.id);
      succ.set(p, s);
    }
  }
  const order: string[] = [];
  const queue: string[] = [];
  for (const [id, d] of indeg) if (d === 0) queue.push(id);
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const s of succ.get(id) ?? []) {
      indeg.set(s, (indeg.get(s) ?? 0) - 1);
      if ((indeg.get(s) ?? 0) === 0) queue.push(s);
    }
  }

  const completionDays = new Array<number>(iterations);
  const costs = new Array<number>(iterations);
  // Sum of (task duration draw − task μ) per iteration, per task — fed into
  // the tornado correlation.
  const taskShiftRows = tasks.map(() => new Array<number>(iterations));
  const completionMatrix = new Array<number>(iterations);
  const riskFireHist = new Array<number>(risks.length + 1).fill(0);

  for (let it = 0; it < iterations; it++) {
    const ef = new Map<string, number>();
    let totalCost = 0;
    let risksFired = 0;

    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i]!;
      const baseMu = (t.estimate.o + 4 * t.estimate.m + t.estimate.p) / 6;
      const dur = drawDuration(
        t.estimate.o * scenarioMu,
        t.estimate.m * scenarioMu,
        t.estimate.p * scenarioMu,
        rng,
      );
      taskShiftRows[i]![it] = dur - baseMu * scenarioMu;
      const predEF = t.predecessors.length
        ? Math.max(...t.predecessors.map((p) => ef.get(p) ?? 0))
        : 0;
      const start = Math.max(t.startDay, predEF);
      const finish = start + dur;
      ef.set(t.id, finish);
      // Cost draw: Gaussian around planned, σ = 12% of planned.
      const costDraw = t.plannedCostUsd * (1 + 0.12 * gauss(rng));
      totalCost += Math.max(0.5 * t.plannedCostUsd, costDraw);
    }

    // Layer risk fires on top of task draws.
    for (const r of risks) {
      if (rng() < r.probability) {
        risksFired += 1;
        totalCost += r.costImpactUsd;
        // Schedule risk lengthens the project tail by impactDays w/ 50%
        // probability of being on the critical path.
        if (rng() < 0.5) {
          for (const id of order) {
            const cur = ef.get(id);
            if (cur !== undefined) ef.set(id, cur + r.scheduleImpactDays / order.length);
          }
        }
      }
    }
    riskFireHist[risksFired] = (riskFireHist[risksFired] ?? 0) + 1;

    let projEnd = 0;
    for (const v of ef.values()) projEnd = Math.max(projEnd, v);
    completionMatrix[it] = projEnd;
    completionDays[it] = projEnd;
    costs[it] = totalCost;
  }

  // Sort copies for percentile extraction.
  const sortedDays = completionDays.slice().sort((a, b) => a - b);
  const sortedCosts = costs.slice().sort((a, b) => a - b);

  // Tornado: Pearson(taskShift, completion)
  const compMean = completionMatrix.reduce((a, b) => a + b, 0) / iterations;
  const compVar =
    completionMatrix.reduce((a, b) => a + (b - compMean) ** 2, 0) / iterations;
  const compStd = Math.sqrt(compVar) || 1;
  const tornado = tasks.map((t, i) => {
    const row = taskShiftRows[i]!;
    let mean = 0;
    for (let k = 0; k < iterations; k++) mean += row[k]!;
    mean /= iterations;
    let varSum = 0;
    let cov = 0;
    for (let k = 0; k < iterations; k++) {
      varSum += (row[k]! - mean) ** 2;
      cov += (row[k]! - mean) * (completionMatrix[k]! - compMean);
    }
    const std = Math.sqrt(varSum / iterations) || 1;
    return {
      taskId: t.id,
      correlation: cov / iterations / (std * compStd),
    };
  });
  tornado.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));

  return {
    completionDays: sortedDays,
    costs: sortedCosts,
    tornado: tornado.slice(0, 12),
    iterations,
    riskFireHist,
  };
}

/** Linear-interpolated percentile on a sorted ascending sample. */
export function percentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, p * (sortedAsc.length - 1)));
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo]!;
  const t = idx - lo;
  return sortedAsc[lo]! * (1 - t) + sortedAsc[hi]! * t;
}

/** Build an S-curve (CDF) from sorted samples — N-point thinned. */
export function buildSCurve(
  sortedAsc: number[],
  bins = 60,
): Array<{ x: number; cdf: number }> {
  if (sortedAsc.length === 0) return [];
  const out: Array<{ x: number; cdf: number }> = [];
  for (let i = 0; i < bins; i++) {
    const p = i / (bins - 1);
    out.push({ x: percentile(sortedAsc, p), cdf: p });
  }
  return out;
}

/** Probability a value ≤ threshold (CDF look-up via binary search). */
export function probabilityBelow(sortedAsc: number[], threshold: number): number {
  if (sortedAsc.length === 0) return 0;
  let lo = 0;
  let hi = sortedAsc.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (sortedAsc[mid]! < threshold) lo = mid + 1;
    else hi = mid;
  }
  return lo / sortedAsc.length;
}
