import type { MaintenanceTask } from '../types';

export interface OptimizationConstraints {
  /** Max simultaneously offline compressors (resource / SLA limit). */
  maxConcurrentOutages: number;
  /** Crew-hours available per day. */
  crewHoursPerDay: number;
  /** Total budget in USD. */
  budgetUsd: number;
  /** Days of horizon to schedule. */
  horizonDays: number;
}

export interface ScheduledTask {
  taskId: string;
  compressorId: string;
  startDay: number;
  durationDays: number;
}

export interface OptimizationResult {
  schedule: ScheduledTask[];
  totalCost: number;
  totalHours: number;
  /** True if HiGHS WASM produced the result; false if greedy fallback used. */
  solverUsed: 'highs' | 'greedy';
  notes: string[];
}

/** Convert task hours to whole days at the given crew capacity. */
function durationDays(task: MaintenanceTask, crewHoursPerDay: number): number {
  return Math.max(1, Math.ceil(task.estimatedHours / crewHoursPerDay));
}

/**
 * Greedy fallback: schedule tasks earliest-failure-first under capacity and
 * budget constraints. Used when HiGHS WASM is unavailable.
 */
export function greedySchedule(
  tasks: MaintenanceTask[],
  c: OptimizationConstraints
): OptimizationResult {
  const sorted = [...tasks].sort((a, b) => a.failureWindowDays - b.failureWindowDays);
  const dayLoad = new Array<number>(c.horizonDays).fill(0);
  const dayBusy = new Array<Set<string>>(c.horizonDays);
  for (let i = 0; i < c.horizonDays; i++) dayBusy[i] = new Set();

  const schedule: ScheduledTask[] = [];
  let totalCost = 0;
  let totalHours = 0;
  const notes: string[] = [];

  for (const t of sorted) {
    const d = durationDays(t, c.crewHoursPerDay);
    if (totalCost + t.estimatedCostUsd > c.budgetUsd) {
      notes.push(`Skipped ${t.action} on ${t.compressorId} — over budget`);
      continue;
    }
    let startDay = -1;
    const latestStart = Math.min(c.horizonDays - d, Math.max(0, t.failureWindowDays - d));
    const earliestStart = Math.max(0, t.recommendedInDays - 3);

    for (let s = earliestStart; s <= latestStart; s++) {
      let ok = true;
      for (let k = 0; k < d; k++) {
        if (dayLoad[s + k] + 1 > c.maxConcurrentOutages) { ok = false; break; }
        if (dayBusy[s + k].has(t.compressorId)) { ok = false; break; }
      }
      if (ok) { startDay = s; break; }
    }
    if (startDay < 0) {
      notes.push(`Could not place ${t.action} on ${t.compressorId} within capacity`);
      continue;
    }
    for (let k = 0; k < d; k++) {
      dayLoad[startDay + k]++;
      dayBusy[startDay + k].add(t.compressorId);
    }
    schedule.push({ taskId: t.id, compressorId: t.compressorId, startDay, durationDays: d });
    totalCost += t.estimatedCostUsd;
    totalHours += t.estimatedHours;
  }
  return { schedule, totalCost, totalHours, solverUsed: 'greedy', notes };
}

/**
 * MIP optimization: pick which tasks to schedule and at what start day to
 * maximize value (weighted by failure-window urgency) under capacity and
 * budget constraints. Falls back to greedy if HiGHS WASM fails to load.
 */
export async function optimizeSchedule(
  tasks: MaintenanceTask[],
  c: OptimizationConstraints
): Promise<OptimizationResult> {
  if (tasks.length === 0) {
    return { schedule: [], totalCost: 0, totalHours: 0, solverUsed: 'greedy', notes: [] };
  }
  try {
    const highsLoader = (await import('highs')).default;
    const highs = await highsLoader({
      // Loader expects to find the .wasm next to the JS — Vite resolves it from node_modules.
      locateFile: (file: string) => `/node_modules/highs/build/${file}`,
    });

    const model = buildLpModel(tasks, c);
    const solution = highs.solve(model);
    if (solution.Status !== 'Optimal' && solution.Status !== 'Feasible') {
      return greedySchedule(tasks, c);
    }
    return parseSolution(solution, tasks, c);
  } catch {
    const fallback = greedySchedule(tasks, c);
    fallback.notes.unshift('HiGHS WASM unavailable; using greedy fallback');
    return fallback;
  }
}

/**
 * Build CPLEX LP format model. Decision variables are binary x_{t,d}: task t
 * starts on day d. Objective = sum of urgency-weighted selection.
 */
function buildLpModel(tasks: MaintenanceTask[], c: OptimizationConstraints): string {
  const vars: { name: string; taskIdx: number; day: number }[] = [];
  tasks.forEach((t, i) => {
    const d = durationDays(t, c.crewHoursPerDay);
    const earliest = Math.max(0, t.recommendedInDays - 3);
    const latest = Math.min(c.horizonDays - d, Math.max(0, t.failureWindowDays - d));
    for (let day = earliest; day <= latest; day++) {
      vars.push({ name: `x_${i}_${day}`, taskIdx: i, day });
    }
  });

  const obj = vars
    .map((v) => {
      const t = tasks[v.taskIdx];
      const urgency = 1 / Math.max(1, t.failureWindowDays);
      const slack = Math.max(1, t.failureWindowDays - v.day);
      const weight = urgency * 100 + 1 / slack;
      return `${weight.toFixed(4)} ${v.name}`;
    })
    .join(' + ');

  const oneStartConstraints = tasks
    .map((_, i) => {
      const taskVars = vars.filter((v) => v.taskIdx === i).map((v) => v.name);
      if (taskVars.length === 0) return '';
      return ` task_once_${i}: ${taskVars.join(' + ')} <= 1`;
    })
    .filter(Boolean)
    .join('\n');

  const capacityConstraints: string[] = [];
  for (let day = 0; day < c.horizonDays; day++) {
    const occupying: string[] = [];
    for (const v of vars) {
      const dur = durationDays(tasks[v.taskIdx], c.crewHoursPerDay);
      if (day >= v.day && day < v.day + dur) occupying.push(v.name);
    }
    if (occupying.length > 0) {
      capacityConstraints.push(` cap_${day}: ${occupying.join(' + ')} <= ${c.maxConcurrentOutages}`);
    }
  }

  const budgetTerms = vars.map((v) => `${tasks[v.taskIdx].estimatedCostUsd} ${v.name}`).join(' + ');
  const budgetConstraint = budgetTerms ? ` budget: ${budgetTerms} <= ${c.budgetUsd}` : '';

  const binarySection = vars.map((v) => v.name).join('\n');

  return [
    'Maximize',
    ` obj: ${obj || '0'}`,
    'Subject To',
    oneStartConstraints,
    capacityConstraints.join('\n'),
    budgetConstraint,
    'Binary',
    binarySection,
    'End',
  ].join('\n');
}

interface HighsSolution {
  Status: string;
  Columns?: Record<string, { Primal: number }>;
}

function parseSolution(
  solution: HighsSolution,
  tasks: MaintenanceTask[],
  c: OptimizationConstraints
): OptimizationResult {
  const schedule: ScheduledTask[] = [];
  let totalCost = 0;
  let totalHours = 0;

  for (const [name, col] of Object.entries(solution.Columns ?? {})) {
    if (col.Primal < 0.5) continue;
    const m = name.match(/^x_(\d+)_(\d+)$/);
    if (!m) continue;
    const taskIdx = Number(m[1]);
    const day = Number(m[2]);
    const t = tasks[taskIdx];
    schedule.push({
      taskId: t.id,
      compressorId: t.compressorId,
      startDay: day,
      durationDays: durationDays(t, c.crewHoursPerDay),
    });
    totalCost += t.estimatedCostUsd;
    totalHours += t.estimatedHours;
  }
  return { schedule, totalCost, totalHours, solverUsed: 'highs', notes: [] };
}
