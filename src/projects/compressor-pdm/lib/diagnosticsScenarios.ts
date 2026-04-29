/**
 * Looped diagnostic scenarios for the Diagnostics page.
 *
 * Each diagnostic type has a 24-second cycle that vacillates the unit through
 * four phases: nominal → warn → critical → recovery. The scenario function
 * for each diagnostic uses the cycle position (0..1) to deterministically
 * morph the rendered shape so the operator can see how the diagram behaves
 * as the machine drifts in and out of nominal.
 */

export type Phase = 'nominal' | 'warn' | 'critical' | 'recovery';
export type Severity = 'healthy' | 'watch' | 'degraded' | 'critical';

export const CYCLE_MS = 24_000;

export interface PhaseInfo {
  phase: Phase;
  /** 0..1 within the current phase. */
  phaseProgress: number;
  /** 0..1 across the full cycle. */
  cycleProgress: number;
  /** Smooth severity factor 0..1 used to morph the diagram. */
  stress: number;
}

const PHASE_BOUNDARIES: { phase: Phase; until: number }[] = [
  { phase: 'nominal',  until: 0.25 },
  { phase: 'warn',     until: 0.50 },
  { phase: 'critical', until: 0.75 },
  { phase: 'recovery', until: 1.00 },
];

/**
 * Map a ms timestamp to the current phase + a continuous "stress" factor that
 * eases up at the start/end of warn and critical phases.
 */
export function phaseFor(elapsedMs: number): PhaseInfo {
  const cycleProgress = ((elapsedMs % CYCLE_MS) + CYCLE_MS) % CYCLE_MS / CYCLE_MS;
  let phase: Phase = 'nominal';
  let phaseStart = 0;
  let phaseEnd = 1;
  for (let i = 0; i < PHASE_BOUNDARIES.length; i++) {
    const b = PHASE_BOUNDARIES[i];
    if (cycleProgress < b.until) {
      phase = b.phase;
      phaseStart = i === 0 ? 0 : PHASE_BOUNDARIES[i - 1].until;
      phaseEnd = b.until;
      break;
    }
  }
  const phaseProgress = (cycleProgress - phaseStart) / (phaseEnd - phaseStart || 1);

  // Stress curve: 0 in nominal, ramps to 0.5 across warn, peaks at 1 mid-critical, decays in recovery.
  let stress = 0;
  switch (phase) {
    case 'nominal':  stress = 0; break;
    case 'warn':     stress = 0.5 * smoothstep(phaseProgress); break;
    case 'critical': stress = 0.5 + 0.5 * Math.sin(phaseProgress * Math.PI); break;
    case 'recovery': stress = 0.5 * (1 - smoothstep(phaseProgress)); break;
  }
  return { phase, phaseProgress, cycleProgress, stress };
}

/** Hermite smoothstep — soft transitions between phases. */
function smoothstep(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

export function severityForStress(stress: number): Severity {
  if (stress >= 0.75) return 'critical';
  if (stress >= 0.4) return 'degraded';
  if (stress >= 0.15) return 'watch';
  return 'healthy';
}

export const SEVERITY_COLOR: Record<Severity, string> = {
  healthy:  '#10b981',
  watch:    '#22d3ee',
  degraded: '#f59e0b',
  critical: '#ef4444',
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  healthy:  'Nominal',
  watch:    'Watch',
  degraded: 'Warning',
  critical: 'Critical',
};
