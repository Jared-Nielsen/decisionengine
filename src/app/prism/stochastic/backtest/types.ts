// =============================================================================
// Backtested-deployment dataset — types.
//
// One Deployment row = one historical run of a stochastic solver on a site,
// with the optimiser's ex-ante uplift claim and the ex-post realised uplift
// captured by production accounting.
//
// The dataset is synthesised on first load (see `synth.ts`) and persisted to
// IndexedDB via idb-keyval (see `store.ts`). Any page can read it through
// `BacktestContext` (see `BacktestContext.tsx`) and aggregate via the helpers
// in `aggregate.ts`.
// =============================================================================

export type DeploymentStatus =
  | 'shipped'             // accepted, ran to plan, realised uplift booked
  | 'accepted-no-impact'  // accepted but operator overrode mid-run
  | 'partial'             // ran for a portion of the planned window
  | 'rolled-back';        // pulled before steady-state, small negative uplift

export interface Deployment {
  /** Stable id, e.g. `dep-2025-q3-galv-refinery-lp-007`. */
  id: string;
  /** Matches `StochasticUseCase.slug`. */
  solverSlug: string;
  /** Refinery short id (`galveston`, `garyville`, etc). */
  siteId: string;
  /** Free-form scenario tags — matched against `scenarioFit` strings. */
  scenarioTags: string[];
  /** ISO timestamp the deployment started. */
  startedAt: string;
  /** ISO timestamp the deployment closed (success or roll-back). */
  endedAt: string;
  /** Effective duration in days (post any roll-back). */
  durationDays: number;
  /** Optimiser's ex-ante uplift claim, totalled over the deployment. */
  expectedUpliftUsd: number;
  /** Ex-post realised uplift, signed (negative on rolled-back / regretted runs). */
  realizedUpliftUsd: number;
  /** Did the operator accept the recommendation in-flight? */
  acceptedByOperator: boolean;
  /** Minutes between optimiser publish and operator action. */
  acceptanceLatencyMin: number;
  status: DeploymentStatus;
  notes?: string;
}

export interface BacktestMeta {
  /** Schema version — bumped to invalidate stored data. */
  version: number;
  /** ISO timestamp when the dataset was generated. */
  generatedAt: string;
  /** Lower bound of the deployment timeframe. */
  windowStartIso: string;
  /** Upper bound of the deployment timeframe. */
  windowEndIso: string;
  /** Total deployment count. */
  count: number;
}

export interface BacktestDataset {
  meta: BacktestMeta;
  deployments: Deployment[];
}
