// =============================================================================
// Solution Roadmap content — capability waves, milestones, value markers.
//
// Time scale: each PI = 13 weeks ≈ 91 days. PIs span 1–8.
//
// Aligned with the canonical LBC wave plan (lowest-execution-risk first):
//   Wave 1 (PI 1–2)  CAT + CAN — pilot
//   Wave 2 (PI 3–4)  DET + ROB + SPP + MAN — Midwest expansion
//   Wave 3 (PI 5–6)  GB + GVL — Gulf giants
//   Wave 4 (PI 7–8)  LAR + ANA + MTZ + SLC + ELP — West Coast + Mid-Con tail
//
// Decarbonization scope removed (per ADR-008) — no decarb capability wave or
// CO₂ value marker.
// =============================================================================

export interface CapabilityWave {
  id: string;
  /** Human-friendly label e.g. "Stochastic core" */
  capability: string;
  /** Phase id from POA. Drives the swimlane stripe colour. */
  phaseId: 'p1' | 'p2' | 'p3' | 'p4' | 'p5';
  /** PI start (1..8). */
  startPi: number;
  /** PI end (1..8). */
  endPi: number;
  description: string;
}

export interface RoadmapMilestone {
  id: string;
  label: string;
  pi: number;
  /** Position 0..1 within the PI (e.g. 0.5 = mid-PI). */
  pos: number;
  kind: 'go-live' | 'first-value' | 'rollout' | 'governance';
  /** LBC wave the milestone belongs to, if any. */
  wave?: 1 | 2 | 3 | 4;
}

export interface ValueMarker {
  id: string;
  pi: number;
  pos: number;
  label: string;
  detail: string;
  /** Lens slug to drill through to. */
  lens: string;
}

export interface ScenarioMixer {
  id: 'optimistic' | 'base' | 'pessimistic';
  label: string;
  /** μ scaling on task durations applied across the MC. */
  scenarioMu: number;
}

// ────────────────────────── Content ──────────────────────────────────────────
export const PI_COUNT = 8;

export const ROADMAP_CAPABILITY_WAVES: CapabilityWave[] = [
  // Foundational platform tracks (run alongside the LBC waves)
  { id: 'cw1', capability: 'Data Foundation',           phaseId: 'p1', startPi: 1, endPi: 2,
    description: 'Cognite tenant, PI AF map, reference catalog v1' },
  { id: 'cw2', capability: 'Stochastic Core',           phaseId: 'p2', startPi: 1, endPi: 3,
    description: 'LP / MILP / MINLP / Monte Carlo / RL — 22 calculators' },
  { id: 'cw3', capability: 'Margin · Yield · Energy',   phaseId: 'p3', startPi: 2, endPi: 5,
    description: 'Margin Intelligence + Yield Slate + Energy & Carbon lenses' },
  { id: 'cw4', capability: 'Reliability · Safety',      phaseId: 'p3', startPi: 3, endPi: 6,
    description: 'PdM + Process Safety + Cybersecurity OT lenses' },
  { id: 'cw5', capability: 'Crude · Logistics · WC',    phaseId: 'p3', startPi: 3, endPi: 6,
    description: 'Crude Scheduling + Logistics MPLX + Working-Capital lens' },

  // LBC wave-aligned rollout swimlanes (one swimlane per LBC wave)
  { id: 'cw6', capability: 'Wave 1 — CAT + CAN pilot',   phaseId: 'p4', startPi: 1, endPi: 2,
    description: 'Lowest-execution-risk pilot · methodology proven before fleet ramp' },
  { id: 'cw7', capability: 'Wave 2 — Midwest fleet',     phaseId: 'p4', startPi: 3, endPi: 4,
    description: 'DET + ROB + SPP + MAN ingest → closed-loop' },
  { id: 'cw8', capability: 'Wave 3 — Gulf giants',       phaseId: 'p4', startPi: 5, endPi: 6,
    description: 'GB + GVL — only after solver SLA + CDF tenant scale validated' },
  { id: 'cw9', capability: 'Wave 4 — West / Mid-Con tail', phaseId: 'p4', startPi: 7, endPi: 8,
    description: 'LAR + ANA + MTZ RFF + SLC + ELP · CARB / LCFS compliance gates' },

  // Sustain
  { id: 'cw10', capability: 'Sustain & Retrain',         phaseId: 'p5', startPi: 7, endPi: 8,
    description: 'Drift-trigger retraining + governance hardening' },
];

export const ROADMAP_MILESTONES: RoadmapMilestone[] = [
  { id: 'm1', label: 'Stochastic core SLA proof',           pi: 2, pos: 0.20, kind: 'governance' },
  { id: 'm2', label: 'Wave 1 first value · CAT + CAN',      pi: 2, pos: 0.45, kind: 'first-value', wave: 1 },
  { id: 'm3', label: 'Wave 1 closed-loop $0.30/bbl',         pi: 2, pos: 0.85, kind: 'go-live',    wave: 1 },
  { id: 'm4', label: 'Reference trio 100% coverage',        pi: 3, pos: 0.55, kind: 'governance' },
  { id: 'm5', label: 'Wave 2 first value · Midwest',        pi: 4, pos: 0.40, kind: 'first-value', wave: 2 },
  { id: 'm6', label: 'Wave 2 go-live · 4 sites',             pi: 4, pos: 0.85, kind: 'go-live',    wave: 2 },
  { id: 'm7', label: 'CDF tenant scale verified',            pi: 5, pos: 0.35, kind: 'governance' },
  { id: 'm8', label: 'Wave 3 first value · GB + GVL',        pi: 6, pos: 0.45, kind: 'first-value', wave: 3 },
  { id: 'm9', label: 'Wave 3 go-live · Gulf giants',          pi: 6, pos: 0.85, kind: 'go-live',    wave: 3 },
  { id: 'm10', label: 'Wave 4 first value · West Coast',     pi: 7, pos: 0.50, kind: 'first-value', wave: 4 },
  { id: 'm11', label: 'Fleet go-live · 13/13 sites',          pi: 8, pos: 0.50, kind: 'rollout',    wave: 4 },
  { id: 'm12', label: 'Sustain handoff',                       pi: 8, pos: 0.85, kind: 'governance' },
];

export const ROADMAP_VALUE_MARKERS: ValueMarker[] = [
  { id: 'v1', pi: 2, pos: 0.85, label: 'Margin uplift +$0.30/bbl',         detail: 'Wave 1 pilot 30-day proof (CAT + CAN)',     lens: 'margin-intelligence' },
  { id: 'v2', pi: 4, pos: 0.65, label: 'Solomon EII −2 pts',                 detail: 'Energy & carbon lens validated · Wave 2',   lens: 'energy-carbon' },
  { id: 'v3', pi: 5, pos: 0.75, label: 'PdM catch rate 75%',                  detail: 'Asset reliability lens · Wave 3 cutover',   lens: 'asset-reliability' },
  { id: 'v4', pi: 6, pos: 0.50, label: 'Demurrage −10% YoY',                  detail: 'Logistics MPLX lens · GB + GVL throughput', lens: 'logistics-mplx' },
  { id: 'v5', pi: 6, pos: 0.85, label: 'Tier 1+2 PSE = 0 fleet-wide',          detail: 'Process Safety veto path · 12-mo trailing', lens: 'process-safety' },
  { id: 'v6', pi: 7, pos: 0.30, label: 'Working capital −$110M',               detail: 'Working-capital lens · Wave 4',             lens: 'inventory-capital' },
];

export const ROADMAP_SCENARIOS: ScenarioMixer[] = [
  { id: 'optimistic',  label: 'Optimistic',  scenarioMu: 0.88 },
  { id: 'base',        label: 'Base',        scenarioMu: 1.00 },
  { id: 'pessimistic', label: 'Pessimistic', scenarioMu: 1.18 },
];

/**
 * Cumulative value bands (USD M) per PI for chart rendering.
 *
 * Ramp shape mirrors Solution Vision roadmap snapshot:
 *   PI 1–2 = Wave 1 pilot       → up to ~$38M
 *   PI 3–4 = Wave 2 Midwest      → up to ~$170M
 *   PI 5–6 = Wave 3 Gulf giants  → up to ~$330M
 *   PI 7–8 = Wave 4 + steady-state → up to ~$487M (matches LBC fleet annual benefit)
 */
export const VALUE_CURVE_BANDS = [
  { pi: 1, p50: 12,  p70: 9,   p90: 6   },
  { pi: 2, p50: 38,  p70: 32,  p90: 22  },
  { pi: 3, p50: 92,  p70: 78,  p90: 60  },
  { pi: 4, p50: 168, p70: 142, p90: 110 },
  { pi: 5, p50: 246, p70: 210, p90: 162 },
  { pi: 6, p50: 332, p70: 286, p90: 220 },
  { pi: 7, p50: 412, p70: 358, p90: 282 },
  { pi: 8, p50: 487, p70: 432, p90: 348 },
];
