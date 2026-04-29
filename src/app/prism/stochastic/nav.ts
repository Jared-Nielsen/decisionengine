import {
  Beaker,
  Box,
  CalendarDays,
  Cpu,
  Flame,
  GitBranch,
  type LucideIcon,
  Network,
  Sigma,
  Sparkles,
  Thermometer,
} from 'lucide-react';

export type FormulationClass =
  | 'lp-milp'
  | 'minlp'
  | 'stochastic'
  | 'monte-carlo'
  | 'rl'
  | 'hybrid';

export interface StochasticUseCase {
  slug: string;
  title: string;
  formulation: FormulationClass;
  formulationLabel: string;
  icon: LucideIcon;
  /** Short tagline for the hub card. */
  blurb: string;
  /** Rough scale figure to set expectations. */
  scale: string;
  /** Solve-time SLA per the SRD. */
  sla: string;
  /**
   * Tier flag — keeps a "Tier-1" pill on the small set of solvers that pencil
   * out as the top ROI band. NOT a winner badge; the actual #1 is computed
   * from `roiUsdPerYear` at render time.
   */
  highlight?: boolean;
  /**
   * Synthesized expected steady-state ROI in USD/year for the marathon
   * footprint. Sourced from the SRD's worked-example economics + the
   * historical-payback ranges in §6 (multi-site decomposition section).
   * These are estimates, not commitments — used for ranking on this hub.
   */
  roiUsdPerYear: number;
  /** Confidence in the ROI estimate (0–1). */
  roiConfidence: number;
  /** Months to payback (capex+integration) at the modeled run rate. */
  paybackMonths: number;
  /**
   * Short list of scenario archetypes this solver dominates in. Surfaced to
   * the AI Query Bar so it can match user questions to solvers by fit.
   */
  scenarioFit: string[];
}

export const STOCHASTIC_USE_CASES: StochasticUseCase[] = [
  {
    slug: 'refinery-lp',
    title: 'Refinery LP — Slate & Cut-point Optimizer',
    formulation: 'lp-milp',
    formulationLabel: 'LP / MILP',
    icon: Sigma,
    blurb:
      'Daily slate, charge tuning, and cut-point economics. The classical refinery LP — the workhorse every other lens negotiates with.',
    scale: '~12k vars · ~9k constraints',
    sla: '< 60 s',
    highlight: true,
    roiUsdPerYear: 92_000_000,
    roiConfidence: 0.82,
    paybackMonths: 6,
    scenarioFit: [
      'daily slate selection',
      'cut-point trade-off',
      'fast turnaround between commercial deck updates',
    ],
  },
  {
    slug: 'pooling-blend',
    title: 'Pooling Problem — Recursive Blending',
    formulation: 'lp-milp',
    formulationLabel: 'Recursive LP',
    icon: Beaker,
    blurb:
      'Source-pool-product pooling with recursion on quality. Squeezes octane / RVP / sulfur giveaway out of every blend.',
    scale: '~3k vars · ~2k constraints',
    sla: '< 15 s',
    roiUsdPerYear: 28_000_000,
    roiConfidence: 0.78,
    paybackMonths: 8,
    scenarioFit: [
      'gasoline / diesel blend giveaway',
      'octane / RVP / sulfur near spec',
      'campaign blending',
    ],
  },
  {
    slug: 'multi-period',
    title: 'Multi-Period S&OP Planning',
    formulation: 'lp-milp',
    formulationLabel: 'Multi-period LP',
    icon: CalendarDays,
    blurb:
      'Eight-to-twelve-week rolling plan across crude, units, blends, sales, and tankage with carry-over inventories.',
    scale: '~50k vars · ~40k constraints',
    sla: '< 5 min',
    roiUsdPerYear: 54_000_000,
    roiConfidence: 0.7,
    paybackMonths: 11,
    scenarioFit: [
      'rolling 8–12 week S&OP plan',
      'tankage carry-over decisions',
      'turnaround scheduling overlap',
    ],
  },
  {
    slug: 'yield-minlp',
    title: 'Nonlinear Yield Optimization',
    formulation: 'minlp',
    formulationLabel: 'MINLP',
    icon: Flame,
    blurb:
      'FCC / HCR / Reformer yields as nonlinear functions of severity, recycle, and feed quality — solved against margin.',
    scale: '~2k vars · piecewise + bilinear',
    sla: '< 20 min',
    highlight: true,
    roiUsdPerYear: 71_000_000,
    roiConfidence: 0.72,
    paybackMonths: 9,
    scenarioFit: [
      'FCC severity tuning',
      'reformer cycle stretch',
      'HCR conversion vs hydrogen trade-off',
    ],
  },
  {
    slug: 'hydrogen-network',
    title: 'Hydrogen Network Optimization',
    formulation: 'minlp',
    formulationLabel: 'MINLP',
    icon: Network,
    blurb:
      'Pinch-style hydrogen allocation with purity / pressure constraints across SMR, PSA, recycle, and consumers.',
    scale: '~1.2k vars · ~900 constraints',
    sla: '< 10 min',
    roiUsdPerYear: 18_000_000,
    roiConfidence: 0.75,
    paybackMonths: 10,
    scenarioFit: [
      'SMR / PSA load balancing',
      'high-purity H₂ shortage',
      'hydroprocessing campaign planning',
    ],
  },
  {
    slug: 'hen-cleaning',
    title: 'HEN Cleaning Scheduler',
    formulation: 'minlp',
    formulationLabel: 'MINLP',
    icon: Thermometer,
    blurb:
      'Heat-exchanger fouling + cleaning trade-off across the preheat train. Schedule cleans for max $/yr recovered.',
    scale: '~600 vars · time-indexed',
    sla: '< 8 min',
    roiUsdPerYear: 12_000_000,
    roiConfidence: 0.68,
    paybackMonths: 14,
    scenarioFit: [
      'fouling-driven heater firing',
      'preheat-train cleaning windows',
      'seasonal energy intensity drift',
    ],
  },
  {
    slug: 'crude-stochastic',
    title: '2-Stage Stochastic Crude Purchase',
    formulation: 'stochastic',
    formulationLabel: 'Stochastic LP',
    icon: GitBranch,
    blurb:
      'First-stage cargo nominations, second-stage adjustments under price + assay + outage scenarios. CVaR-aware.',
    scale: '~80k vars · 50 scenarios',
    sla: '< 30 min',
    highlight: true,
    roiUsdPerYear: 64_000_000,
    roiConfidence: 0.66,
    paybackMonths: 12,
    scenarioFit: [
      'price-spike hedging',
      'assay uncertainty',
      'unplanned crude-grade outage',
    ],
  },
  {
    slug: 'margin-montecarlo',
    title: 'Margin Monte Carlo & VaR',
    formulation: 'monte-carlo',
    formulationLabel: 'Monte Carlo',
    icon: Sparkles,
    blurb:
      'Correlated price + outage simulation against the LP plan to produce VaR / CVaR and tornado for risk reviews.',
    scale: '10k draws · multi-asset',
    sla: '< 2 min',
    roiUsdPerYear: 9_500_000,
    roiConfidence: 0.85,
    paybackMonths: 5,
    scenarioFit: [
      'risk envelope on the plan',
      'capital-allocation risk review',
      'VaR / CVaR for governance',
    ],
  },
  {
    slug: 'rl-setpoint',
    title: 'RL Setpoint Policy (Closed-Loop)',
    formulation: 'rl',
    formulationLabel: 'Reinforcement Learning',
    icon: Cpu,
    blurb:
      'Twin-trained policy that converts optimizer targets into APC-safe setpoint moves. Validates against backcasts.',
    scale: '~1M training steps',
    sla: 'inference < 200 ms',
    highlight: true,
    roiUsdPerYear: 38_000_000,
    roiConfidence: 0.6,
    paybackMonths: 18,
    scenarioFit: [
      'closed-loop APC handoff',
      'continuous setpoint correction',
      'sub-second response horizon',
    ],
  },
  {
    slug: 'multi-site-decomp',
    title: 'Multi-Site Lagrangian Decomposition',
    formulation: 'hybrid',
    formulationLabel: 'Decomposition',
    icon: Box,
    blurb:
      'Coordinate the seven-refinery footprint as one master with site-level subproblems. Closes the duality gap iteratively.',
    scale: '7 sites · master+sub',
    sla: '< 25 min',
    roiUsdPerYear: 47_000_000,
    roiConfidence: 0.7,
    paybackMonths: 13,
    scenarioFit: [
      'cross-site crude / H₂ / product reallocation',
      'multi-site capacity rebalancing',
      'fleet-level coordination',
    ],
  },
];

/**
 * Convenience: returns the slug of the use case with the largest
 * `roiUsdPerYear`. The hub uses this to award the singular "Highest ROI"
 * badge, replacing the old static `highlight: true` proxy that fired on
 * multiple cards at once.
 */
export const topRoiSlug: string = (() => {
  let best = STOCHASTIC_USE_CASES[0];
  for (const u of STOCHASTIC_USE_CASES) {
    if (u.roiUsdPerYear > best.roiUsdPerYear) best = u;
  }
  return best.slug;
})();

export function formatRoi(usdPerYear: number): string {
  if (usdPerYear >= 1_000_000_000) return `$${(usdPerYear / 1_000_000_000).toFixed(1)}B/yr`;
  if (usdPerYear >= 1_000_000) return `$${(usdPerYear / 1_000_000).toFixed(0)}M/yr`;
  return `$${(usdPerYear / 1_000).toFixed(0)}k/yr`;
}

export const stochasticByPath = (slug: string) =>
  STOCHASTIC_USE_CASES.find((u) => u.slug === slug);
