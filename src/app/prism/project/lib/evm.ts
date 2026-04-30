// =============================================================================
// Earned Value Management — CPI / SPI / EAC / TCPI helpers.
//
// PV (planned value)  = sum over tasks of plannedCost × planned-fraction-now
// EV (earned value)   = sum over tasks of plannedCost × percentComplete
// AC (actual cost)    = sum over tasks of actualCost
//
// EAC: industry-standard CPI-based forecast.
// =============================================================================
import type { PoaTask } from '../data/poaProject.data';

export interface EvmResult {
  pvUsd: number;
  evUsd: number;
  acUsd: number;
  bacUsd: number;
  /** Cost Performance Index = EV / AC */
  cpi: number;
  /** Schedule Performance Index = EV / PV */
  spi: number;
  /** Cost Variance = EV − AC */
  cvUsd: number;
  /** Schedule Variance = EV − PV */
  svUsd: number;
  /** Estimate at Completion (CPI-based) = AC + (BAC − EV) / CPI */
  eacUsd: number;
  /** To-Complete Performance Index — what CPI you'd need to hit BAC. */
  tcpi: number;
  /** Variance at Completion = BAC − EAC */
  vacUsd: number;
}

/**
 * Planned-value proportion for a task at the current "today" day.
 * Linear assumption: a task accrues value uniformly between start and finish.
 */
function plannedFractionAt(task: PoaTask, todayDay: number): number {
  const finish = task.startDay + task.durationDays;
  if (todayDay <= task.startDay) return 0;
  if (todayDay >= finish) return 1;
  return (todayDay - task.startDay) / Math.max(1, task.durationDays);
}

export function computeEvm(tasks: PoaTask[], todayDay: number): EvmResult {
  let pv = 0;
  let ev = 0;
  let ac = 0;
  let bac = 0;
  for (const t of tasks) {
    bac += t.plannedCostUsd;
    pv += t.plannedCostUsd * plannedFractionAt(t, todayDay);
    ev += t.plannedCostUsd * (t.percentComplete / 100);
    ac += t.actualCostUsd;
  }
  const cpi = ac > 0 ? ev / ac : 1;
  const spi = pv > 0 ? ev / pv : 1;
  const cv = ev - ac;
  const sv = ev - pv;
  const eac = cpi > 0 ? ac + (bac - ev) / cpi : bac;
  const tcpi = bac - ac > 0 ? (bac - ev) / (bac - ac) : 1;
  return {
    pvUsd: pv,
    evUsd: ev,
    acUsd: ac,
    bacUsd: bac,
    cpi,
    spi,
    cvUsd: cv,
    svUsd: sv,
    eacUsd: eac,
    tcpi,
    vacUsd: bac - eac,
  };
}
