// =============================================================================
// PERT / CPM helpers — forward & backward pass, slack, critical path.
//
// Inputs are POA tasks; outputs are computed deterministically from estimate
// + dependency graph. No I/O; safe for memoisation in callers.
// =============================================================================
import type { PoaTask } from '../data/poaProject.data';

export interface PertNode {
  id: string;
  duration: number;
  /** PERT mean: (O + 4M + P) / 6 */
  mu: number;
  /** PERT variance: ((P − O) / 6)^2 */
  sigma2: number;
  earliestStart: number;
  earliestFinish: number;
  latestStart: number;
  latestFinish: number;
  totalSlack: number;
  critical: boolean;
}

/** PERT mean for a 3-point estimate. */
export function pertMu(o: number, m: number, p: number): number {
  return (o + 4 * m + p) / 6;
}

/** PERT variance (Beta approximation). */
export function pertSigma2(o: number, p: number): number {
  return ((p - o) / 6) ** 2;
}

/**
 * CPM forward + backward pass on a finish-to-start DAG.
 *
 * Returns one node per task with ES/EF/LS/LF/slack and a critical flag set
 * when totalSlack ≤ ε. Does not mutate input tasks.
 */
export function computeCpm(tasks: PoaTask[]): Map<string, PertNode> {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const nodes = new Map<string, PertNode>();

  // Topological order (Kahn) — POA data is a DAG; we trust the dependency list.
  const indeg = new Map<string, number>();
  const succ = new Map<string, string[]>();
  for (const t of tasks) {
    indeg.set(t.id, (indeg.get(t.id) ?? 0));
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

  // Forward pass
  for (const id of order) {
    const t = byId.get(id)!;
    const mu = pertMu(t.estimate.o, t.estimate.m, t.estimate.p);
    const sigma2 = pertSigma2(t.estimate.o, t.estimate.p);
    const predES = t.predecessors.map((p) => nodes.get(p)?.earliestFinish ?? 0);
    const ES = Math.max(t.startDay, ...predES, 0);
    const EF = ES + t.durationDays;
    nodes.set(id, {
      id,
      duration: t.durationDays,
      mu,
      sigma2,
      earliestStart: ES,
      earliestFinish: EF,
      latestStart: 0,
      latestFinish: 0,
      totalSlack: 0,
      critical: false,
    });
  }

  // Project finish = max EF
  let projectFinish = 0;
  for (const n of nodes.values()) projectFinish = Math.max(projectFinish, n.earliestFinish);

  // Backward pass
  for (let i = order.length - 1; i >= 0; i--) {
    const id = order[i]!;
    const n = nodes.get(id)!;
    const succs = succ.get(id) ?? [];
    const succLS = succs.map((s) => nodes.get(s)?.latestStart ?? projectFinish);
    const LF = succs.length === 0 ? projectFinish : Math.min(...succLS);
    const LS = LF - n.duration;
    n.latestFinish = LF;
    n.latestStart = LS;
    n.totalSlack = LS - n.earliestStart;
    n.critical = n.totalSlack <= 0.5; // half-day tolerance
  }

  return nodes;
}

/** Project finish day (max EF) given the CPM map. */
export function projectFinishDay(nodes: Map<string, PertNode>): number {
  let f = 0;
  for (const n of nodes.values()) f = Math.max(f, n.earliestFinish);
  return f;
}

/**
 * Sum of variances along the critical path — used for normal-approximation
 * confidence bands when a full Monte Carlo run is overkill.
 */
export function criticalPathVariance(nodes: Map<string, PertNode>): number {
  let v = 0;
  for (const n of nodes.values()) if (n.critical) v += n.sigma2;
  return v;
}
