// MarginCapture — real-time margin attribution.
// Synthesizes a current realized $/bbl, the optimal target, and the
// top contributing/dragging levers as a stacked bar.

import { makeRng } from './prng';

export interface MarginLever {
  key: string;
  label: string;
  /** Signed $/bbl contribution */
  contribution: number;
  /** 'lift' or 'drag' relative to target */
  kind: 'lift' | 'drag';
  /** Plain-language driver */
  driver: string;
}

export interface MarginCaptureData {
  realized: number;
  target: number;
  prior: number;
  // Cents-per-barrel attribution that should add up roughly to (realized - target)
  levers: MarginLever[];
  /** 24h trail of realized $/bbl, used for the inset sparkline */
  history: number[];
}

export function buildMarginCapture(seed = 91): MarginCaptureData {
  const rng = makeRng(seed);

  const target = 16.4;
  const realized = 14.62;
  const prior = 13.95;

  const levers: MarginLever[] = [
    { key: 'crude-slate', label: 'Crude slate optimization', contribution: +0.62, kind: 'lift', driver: 'Heavier WCS share +4 pts' },
    { key: 'yield-mix',   label: 'Yield/distillate mix',     contribution: +0.41, kind: 'lift', driver: 'Diesel pull from Mid-Con' },
    { key: 'energy-cost', label: 'Energy & utilities',       contribution: -0.58, kind: 'drag', driver: 'NG basis blowout, +18% vs plan' },
    { key: 'turnaround',  label: 'Unit availability',        contribution: -0.94, kind: 'drag', driver: 'FCC #2 derate (catalyst)' },
    { key: 'logistics',   label: 'Logistics & demurrage',    contribution: -0.31, kind: 'drag', driver: 'St. James berth queue' },
    { key: 'blend-opt',   label: 'Blend optimization',       contribution: +0.22, kind: 'lift', driver: 'Premium gasoline give-back -0.4 RVP' },
  ];

  // 24h walk: drift from prior toward realized, with mild noise.
  const history: number[] = [];
  let v = prior;
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    v = prior + (realized - prior) * t + (rng() - 0.5) * 0.45;
    history.push(v);
  }

  return { realized, target, prior, levers, history };
}
