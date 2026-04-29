import {
  Beaker,
  Box,
  CalendarDays,
  Cpu,
  Flame,
  Fuel,
  GitBranch,
  type LucideIcon,
  Layers,
  LineChart,
  Map,
  Network,
  PackageSearch,
  Sigma,
  Sparkles,
  Ship,
  ShieldAlert,
  Thermometer,
  TrendingUp,
  Wind,
  Zap,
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
  /** Synthesized expected steady-state ROI in USD/year (SRD §6 estimates). */
  roiUsdPerYear: number;
  roiConfidence: number;
  paybackMonths: number;
  scenarioFit: string[];
  /** "Layer 1" = original 10. "Layer 2" = the impact-pack tier added on top. */
  layer?: 1 | 2;
}

export const STOCHASTIC_USE_CASES: StochasticUseCase[] = [
  // ─── Layer 1 — original 10 ────────────────────────────────────────────────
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
    scenarioFit: ['daily slate selection', 'cut-point trade-off', 'fast turnaround between commercial deck updates'],
    layer: 1,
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
    scenarioFit: ['gasoline / diesel blend giveaway', 'octane / RVP / sulfur near spec', 'campaign blending'],
    layer: 1,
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
    scenarioFit: ['rolling 8–12 week S&OP plan', 'tankage carry-over decisions', 'turnaround scheduling overlap'],
    layer: 1,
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
    scenarioFit: ['FCC severity tuning', 'reformer cycle stretch', 'HCR conversion vs hydrogen trade-off'],
    layer: 1,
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
    scenarioFit: ['SMR / PSA load balancing', 'high-purity H₂ shortage', 'hydroprocessing campaign planning'],
    layer: 1,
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
    scenarioFit: ['fouling-driven heater firing', 'preheat-train cleaning windows', 'seasonal energy intensity drift'],
    layer: 1,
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
    scenarioFit: ['price-spike hedging', 'assay uncertainty', 'unplanned crude-grade outage'],
    layer: 1,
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
    scenarioFit: ['risk envelope on the plan', 'capital-allocation risk review', 'VaR / CVaR for governance'],
    layer: 1,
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
    scenarioFit: ['closed-loop APC handoff', 'continuous setpoint correction', 'sub-second response horizon'],
    layer: 1,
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
    scenarioFit: ['cross-site crude / H₂ / product reallocation', 'multi-site capacity rebalancing', 'fleet-level coordination'],
    layer: 1,
  },

  // ─── Layer 2 — impact-pack additions ──────────────────────────────────────
  {
    slug: 'crude-transport-network',
    title: 'Crude Transport Network — Pipeline + Marine + Rail Co-Optimization',
    formulation: 'lp-milp',
    formulationLabel: 'Network MILP',
    icon: Map,
    blurb:
      'Co-optimises pipeline tariffs, marine demurrage, and rail fleet across the 13-refinery footprint. Reroutes crude when a basin or dock goes off.',
    scale: '~24k vars · 13 sites · 8 supply nodes',
    sla: '< 4 min',
    highlight: true,
    roiUsdPerYear: 58_000_000,
    roiConfidence: 0.74,
    paybackMonths: 9,
    scenarioFit: [
      'cross-refinery crude rerouting',
      'pipeline outage response',
      'marine demurrage avoidance',
      'rail-vs-pipe arbitrage',
    ],
    layer: 2,
  },
  {
    slug: 'steam-balance',
    title: 'Steam & Utility Balance LP',
    formulation: 'lp-milp',
    formulationLabel: 'Utility LP',
    icon: Wind,
    blurb:
      'Co-optimises HP/MP/LP steam, cogen turbines, and let-down stations against power-grid pricing. Dispatches the cheapest steam path each hour.',
    scale: '~1.8k vars · ~1.2k constraints',
    sla: '< 30 s',
    roiUsdPerYear: 22_000_000,
    roiConfidence: 0.76,
    paybackMonths: 8,
    scenarioFit: ['high natural-gas price windows', 'cogen export economics', 'steam-deficit periods'],
    layer: 2,
  },
  {
    slug: 'fuel-gas-balance',
    title: 'Fuel Gas Balance & Flare Avoidance',
    formulation: 'lp-milp',
    formulationLabel: 'LP / MILP',
    icon: Fuel,
    blurb:
      'Balances refinery fuel-gas supply (off-gas + purchased NG) against heater demand. Minimises flaring and natural-gas spend simultaneously.',
    scale: '~1.1k vars · ~700 constraints',
    sla: '< 20 s',
    roiUsdPerYear: 16_500_000,
    roiConfidence: 0.78,
    paybackMonths: 7,
    scenarioFit: ['flare event reduction', 'natural-gas import minimisation', 'off-gas swings during T&I'],
    layer: 2,
  },
  {
    slug: 'catalyst-cycle',
    title: 'Catalyst Renewal MDP',
    formulation: 'rl',
    formulationLabel: 'MDP / Renewal Theory',
    icon: Layers,
    blurb:
      'When to swap FCC E-cat, hydrocracker bed, reformer cat. Trades current activity loss vs replacement capex on a Markov decision process.',
    scale: '~120 states · 4 actions',
    sla: '< 15 s',
    roiUsdPerYear: 14_000_000,
    roiConfidence: 0.7,
    paybackMonths: 12,
    scenarioFit: ['catalyst end-of-cycle decision', 'severity stretch vs swap economics', 'turnaround alignment'],
    layer: 2,
  },
  {
    slug: 'outage-mc',
    title: 'Outage Monte Carlo & Spare-Parts MDP',
    formulation: 'monte-carlo',
    formulationLabel: 'MC + MDP',
    icon: ShieldAlert,
    blurb:
      'Combines failure-distribution sampling with a spare-parts inventory MDP. Sets s,S policies for critical-path equipment across the fleet.',
    scale: '50k draws · 4-echelon MDP',
    sla: '< 3 min',
    roiUsdPerYear: 19_000_000,
    roiConfidence: 0.68,
    paybackMonths: 11,
    scenarioFit: ['critical pump / compressor reliability', 'spare-parts pool sharing', 'unplanned outage mitigation'],
    layer: 2,
  },
  {
    slug: 'hedging-portfolio',
    title: 'Hedging Portfolio CVaR',
    formulation: 'stochastic',
    formulationLabel: 'CVaR Stochastic',
    icon: TrendingUp,
    blurb:
      'Picks futures + options + swaps on cracks and crude differentials to clip CVaR while preserving expected margin.',
    scale: '~6k vars · 25 scenarios',
    sla: '< 90 s',
    roiUsdPerYear: 31_000_000,
    roiConfidence: 0.62,
    paybackMonths: 14,
    scenarioFit: ['crack-spread hedging', 'crude-differential exposure', 'governance VaR limits'],
    layer: 2,
  },
  {
    slug: 'inventory-rl',
    title: 'Inventory RL Policy (Multi-Echelon)',
    formulation: 'rl',
    formulationLabel: 'Reinforcement Learning',
    icon: PackageSearch,
    blurb:
      'Multi-echelon (terminal → tank-farm → unit charge) inventory policy that learns from realised demand + lead-time variance.',
    scale: '~600k training steps',
    sla: 'inference < 100 ms',
    roiUsdPerYear: 17_500_000,
    roiConfidence: 0.6,
    paybackMonths: 16,
    scenarioFit: ['working-capital reduction', 'stockout avoidance', 'shared-terminal allocation'],
    layer: 2,
  },
  {
    slug: 'decarbonization-portfolio',
    title: 'Decarbonization Portfolio MILP',
    formulation: 'lp-milp',
    formulationLabel: 'Capital MILP',
    icon: Zap,
    blurb:
      'Selects a portfolio of CCS, hydrogen, RD/SAF, and electrification projects under NPV, CI-target, and capex-rationing constraints.',
    scale: '~900 vars · 60 projects',
    sla: '< 60 s',
    roiUsdPerYear: 25_000_000,
    roiConfidence: 0.55,
    paybackMonths: 24,
    scenarioFit: ['Scope 1+2 trajectory commitments', 'capex rationing under decarb budget', 'CI / LCFS optimisation'],
    layer: 2,
  },
  {
    slug: 'column-generation',
    title: 'Column-Generation Blending',
    formulation: 'lp-milp',
    formulationLabel: 'Column Generation',
    icon: LineChart,
    blurb:
      'Generates blend recipes on demand instead of enumerating them up front. Scales to thousands of components without losing optimality.',
    scale: 'master + N pricing subproblems',
    sla: '< 45 s',
    roiUsdPerYear: 11_000_000,
    roiConfidence: 0.72,
    paybackMonths: 10,
    scenarioFit: ['large-component blend pools', 'specialty-product campaign reformulation', 'master/sub recipe generation'],
    layer: 2,
  },
  {
    slug: 'demurrage-mc',
    title: 'Marine Demurrage Monte Carlo',
    formulation: 'monte-carlo',
    formulationLabel: 'Monte Carlo',
    icon: Ship,
    blurb:
      'Simulates dock-queue, weather, lighter availability, and laytime to put a $/yr number on demurrage exposure and pre-emptive routing.',
    scale: '20k draws · 8 docks',
    sla: '< 60 s',
    roiUsdPerYear: 9_500_000,
    roiConfidence: 0.74,
    paybackMonths: 9,
    scenarioFit: ['weather-driven berthing delays', 'lighter / Aframax queueing', 'demurrage clause negotiation'],
    layer: 2,
  },
];

export const stochasticByPath = (slug: string) =>
  STOCHASTIC_USE_CASES.find((u) => u.slug === slug);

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
