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
  /** Highlight the very-highest ROI items. */
  highlight?: boolean;
}

export const STOCHASTIC_USE_CASES: StochasticUseCase[] = [
  {
    slug: 'refinery-lp',
    title: 'Refinery LP — Slate &amp; Cut-point Optimizer',
    formulation: 'lp-milp',
    formulationLabel: 'LP / MILP',
    icon: Sigma,
    blurb:
      'Daily slate, charge tuning, and cut-point economics. The classical refinery LP — the workhorse every other lens negotiates with.',
    scale: '~12k vars · ~9k constraints',
    sla: '< 60 s',
    highlight: true,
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
  },
  {
    slug: 'multi-period',
    title: 'Multi-Period S&amp;OP Planning',
    formulation: 'lp-milp',
    formulationLabel: 'Multi-period LP',
    icon: CalendarDays,
    blurb:
      'Eight-to-twelve-week rolling plan across crude, units, blends, sales, and tankage with carry-over inventories.',
    scale: '~50k vars · ~40k constraints',
    sla: '< 5 min',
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
  },
  {
    slug: 'margin-montecarlo',
    title: 'Margin Monte Carlo &amp; VaR',
    formulation: 'monte-carlo',
    formulationLabel: 'Monte Carlo',
    icon: Sparkles,
    blurb:
      'Correlated price + outage simulation against the LP plan to produce VaR / CVaR and tornado for risk reviews.',
    scale: '10k draws · multi-asset',
    sla: '< 2 min',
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
  },
];

export const stochasticByPath = (slug: string) =>
  STOCHASTIC_USE_CASES.find((u) => u.slug === slug);
