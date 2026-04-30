// =============================================================================
// WSJF — Weighted Shortest Job First (SAFe scoring).
//
//   wsjf = (BV + TC + RR) / JS
//
// where BV = business value, TC = time criticality, RR = risk reduction /
// opportunity enablement, JS = job size.  Each input is on a Fibonacci-like
// 1–13 scale per SAFe convention.
// =============================================================================

export interface WsjfInputs {
  businessValue: number;
  timeCriticality: number;
  riskReduction: number;
  jobSize: number;
}

export function wsjfScore(inputs: WsjfInputs): number {
  const num = inputs.businessValue + inputs.timeCriticality + inputs.riskReduction;
  return inputs.jobSize > 0 ? num / inputs.jobSize : 0;
}

/** SAFe-style Fibonacci-relevant sizes — used by sliders. */
export const WSJF_SCALE = [1, 2, 3, 5, 8, 13] as const;

/** Tone tier for a WSJF score — drives badge colour. */
export function wsjfTone(score: number): 'top' | 'high' | 'mid' | 'low' {
  if (score >= 6) return 'top';
  if (score >= 3.5) return 'high';
  if (score >= 2) return 'mid';
  return 'low';
}
