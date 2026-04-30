// =============================================================================
// 2-Stage Stochastic Crude Purchase  (formula catalog)
//
// vizId scheme: `crude-stochastic:<viz-slug>`. Seven prototype sections:
//
//   1. kpi-strip            — top KPI tiles (E[cost], CVaR, EVPI…)
//   2. scenario-tree        — atom tree with probabilities / branching vars
//   3. cvar-frontier        — CVaR vs cost Pareto frontier
//   4. cargo-decisions      — first-stage cargo commitments table
//   5. price-distributions  — per-grade price distributions
//   6. recourse-heatmap     — top-12 scenarios × cargo recourse heatmap
//   7. stress-callouts      — tail-risk stress scenarios
//
// Math grounded in SRD §3.C.19 (2-stage stochastic LP for crude) and the
// standard Birge–Louveaux reference (Introduction to Stochastic Programming).
// =============================================================================
import type { VizFormulaSet } from '../types';

export const crudeStochasticFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'crude-stochastic:kpi-strip',
    label: 'Stochastic KPI strip',
    appSlug: 'crude-stochastic',
    appLabel: 'Crude Stochastic',
    explanation:
      'These tiles summarise the stochastic optimisation in a handful of numbers you can scan in seconds. Expected cost is the probability-weighted average across every scenario in the tree, while CVaR shows the average loss in the worst five percent — your tail exposure. EVPI tells you how much margin you would unlock if you knew the future perfectly, and VSS quantifies what would be lost by ignoring uncertainty and planning to the mean. Sparklines trace each metric across recent solves so you can see whether the plan is drifting. Bands shift to amber or rose when a tile crosses its governance threshold.',
    formulas: [
      {
        id: 'two-stage-objective',
        label: '2-stage stochastic objective',
        latex: 'min\\; c^\\top x + \\mathbb{E}_\\xi\\big[ Q(x,\\xi) \\big],\\;\\;Q(x,\\xi) = \\min_y q(\\xi)^\\top y\\;\\text{s.t.}\\;W y = h(\\xi) - T(\\xi) x',
        plain: 'min  first_stage_cost + E[ recourse_cost(stage1, scenario) ]',
        inputs: [
          { symbol: 'x', label: 'first-stage cargo nominations', unit: 'kbbl', source: 'stochastic decision' },
          { symbol: 'ξ', label: 'scenario (price, assay, outage)', source: 'scenario tree' },
          { symbol: 'y(ξ)', label: 'second-stage recourse vars', source: 'stochastic decision' },
          { symbol: 'c, q', label: 'first / second-stage costs', unit: '$', source: 'price feeds' },
        ],
        output: { symbol: 'Z*', label: 'expected total cost', unit: '$' },
        references: ['stochastic.md §3.C.19', 'Birge & Louveaux 2011 §3.1'],
      },
      {
        id: 'evpi',
        label: 'Expected value of perfect information',
        plain: 'EVPI = Z* − E_ξ[ Z*(ξ) ]    (deterministic-with-perfect-foresight)',
        inputs: [
          { symbol: 'Z*', label: 'stochastic optimum', unit: '$' },
          { symbol: 'Z*(ξ)', label: 'wait-and-see optimum per scenario', unit: '$' },
        ],
        output: { symbol: 'EVPI', label: 'value of foresight', unit: '$' },
        notes: 'Quantifies the uplift available if the scenario were known up front.',
      },
      {
        id: 'vss',
        label: 'Value of stochastic solution',
        plain: 'VSS = Z_EEV − Z*    (vs. expected-value-of-mean solution)',
        inputs: [
          { symbol: 'Z_EEV', label: 'objective using mean-scenario solution evaluated stochastically', unit: '$' },
        ],
        output: { symbol: 'VSS', label: 'cost of ignoring uncertainty', unit: '$' },
        references: ['Birge & Louveaux §4.4'],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Scenario tree
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'crude-stochastic:scenario-tree',
    label: 'Scenario tree',
    appSlug: 'crude-stochastic',
    appLabel: 'Crude Stochastic',
    explanation:
      "This is the universe of futures the optimiser is planning against. The single root node on the left is today; the column of amber rectangles in the middle is the eight stage-one cargo decisions you actually commit to before the world reveals itself. From each cargo decision, edges fan out to the leaves on the right — each leaf is one realised combination of crude prices, assay quality, and unit outages. Bubble size is the probability weight of that scenario and colour grades from red tail-risk through amber to green upside on realised margin. The dashed amber tick marks the probability-weighted expected margin across the whole tree.",
    formulas: [
      {
        id: 'scenario-prob',
        label: 'Atom probability via scenario reduction',
        plain: 'p_n = w_n / Σ_m w_m   where w_n = number-of-MC-paths-mapped-to-atom-n',
        inputs: [
          { symbol: 'w_n', label: 'cluster weight', source: 'scenario reduction (Heitsch–Römisch)' },
        ],
        output: { symbol: 'p_n', label: 'atom probability', unit: '0–1' },
        notes:
          'Tree built by reducing 10k Monte-Carlo paths down to 50–500 atoms via fast forward selection on Wasserstein distance.',
        references: ['Heitsch & Römisch 2003', 'stochastic.md §3.C.19'],
      },
      {
        id: 'nonanticipativity',
        label: 'Non-anticipativity constraint',
        plain: 'x_n = x_{n′}    for atoms n, n′ sharing the same stage-1 history',
        inputs: [
          { symbol: 'x_n', label: 'first-stage decision in scenario n', source: 'stochastic decision' },
        ],
        output: { symbol: 'NAC', label: 'non-anticipativity row', unit: 'rows' },
        notes: 'Enforces that you cannot peek at future scenarios when making the stage-1 commitment.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. CVaR frontier
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'crude-stochastic:cvar-frontier',
    label: 'CVaR vs cost frontier',
    appSlug: 'crude-stochastic',
    appLabel: 'Crude Stochastic',
    explanation:
      "Each cyan dot on this curve is one possible plan, traded off between expected slate cost on the horizontal axis and tail risk — Conditional Value at Risk — on the vertical. Plans toward the lower left are aggressive and cheap on average but expose you to bigger losses in bad scenarios; plans toward the upper right pay a premium for less tail exposure. The amber dot is the plan we are recommending: a CVaR confidence level of ninety-five percent, the governance default. The dashed amber drop-line shows where that choice sits relative to the rest of the frontier. Moving along the curve in either direction is a real risk-policy decision, not a free lunch.",
    formulas: [
      {
        id: 'var',
        label: 'Value-at-Risk',
        latex: 'VaR_\\alpha(L) = \\inf\\{\\ell : \\Pr(L \\le \\ell) \\ge \\alpha\\}',
        plain: 'VaR_α = α-quantile of the loss distribution',
        inputs: [
          { symbol: 'L', label: 'loss / cost RV', unit: '$', source: 'scenario realisations' },
          { symbol: 'α', label: 'confidence level', unit: '0–1', source: 'governance config (0.95 default)' },
        ],
        output: { symbol: 'VaR_α', label: 'α-quantile', unit: '$' },
      },
      {
        id: 'cvar',
        label: 'Conditional VaR (Expected Shortfall)',
        latex: 'CVaR_\\alpha(L) = \\mathbb{E}[L \\mid L \\ge VaR_\\alpha]',
        plain: 'CVaR_α = E[ loss | loss ≥ VaR_α ]',
        inputs: [
          { symbol: 'VaR_α', label: 'value-at-risk', unit: '$' },
          { symbol: 'L', label: 'loss RV', unit: '$' },
        ],
        output: { symbol: 'CVaR_α', label: 'tail mean loss', unit: '$' },
        references: ['Rockafellar & Uryasev 2000', 'stochastic.md §3.D.28'],
      },
      {
        id: 'cvar-lp',
        label: 'CVaR-aware LP reformulation',
        latex: 'CVaR_\\alpha = \\min_\\eta \\{\\eta + \\frac{1}{1-\\alpha}\\mathbb{E}[(L-\\eta)^+]\\}',
        plain: 'CVaR = min_η { η + 1/(1−α) · E[ max(L − η, 0) ] }',
        inputs: [{ symbol: 'η', label: 'auxiliary VaR-level var' }],
        output: { symbol: 'CVaR_α', label: 'minimisable form' },
        notes:
          'Linearised by introducing scenario-indexed slack variables s_n ≥ L_n − η; embeds directly in the stage-2 LP.',
      },
      {
        id: 'pareto-tradeoff',
        label: 'CVaR–cost Pareto sweep',
        plain: 'min  E[L] + λ · CVaR_α(L)    parametric in λ',
        inputs: [{ symbol: 'λ', label: 'risk aversion', source: 'risk policy' }],
        output: { symbol: 'frontier', label: 'efficient set' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Cargo decisions
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'crude-stochastic:cargo-decisions',
    label: 'First-stage cargo commitments',
    appSlug: 'crude-stochastic',
    appLabel: 'Crude Stochastic',
    explanation:
      "These are the eight cargoes the optimiser is asking you to lock in today, before any uncertainty resolves. For each row you see the grade, parcel size, dock, ETA day, the locked-in price you would pay, and the dollar commitment in millions. The stacked bar on the right shows how that cargo is expected to be used across all the scenarios — green for actually running it through the slate, rose for selling it back into the market, and violet for swapping it with a peer refiner. A cargo with a heavy rose or violet share is one the optimiser is hedging on: it wants to secure the option, but only plans to use it under certain price or assay outcomes.",
    formulas: [
      {
        id: 'commit-fraction',
        label: 'Per-cargo commitment fraction',
        plain: 'commit_c = x_c / cargo_size_c    (1.0 = full lift, 0 = pass)',
        inputs: [
          { symbol: 'x_c', label: 'committed lift', unit: 'bbl', source: 'stochastic decision' },
          { symbol: 'cargo_size_c', label: 'offered cargo size', unit: 'bbl', source: 'crude scheduler' },
        ],
        output: { symbol: 'commit_c', label: 'cargo fraction', unit: '0–1' },
      },
      {
        id: 'usage-offload-swap',
        label: 'Recourse split per scenario',
        plain: 'usage + offload + swap = 1   (per cargo, per scenario)',
        inputs: [
          { symbol: 'usage_{c,ξ}', label: 'used in slate', unit: '0–1', source: 'recourse var' },
          { symbol: 'offload_{c,ξ}', label: 'sold/diverted', unit: '0–1', source: 'recourse var' },
          { symbol: 'swap_{c,ξ}', label: 'swapped to peer', unit: '0–1', source: 'recourse var' },
        ],
        output: { symbol: 'split_{c,ξ}', label: 'cargo disposition', unit: '0–1' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Price distributions
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'crude-stochastic:price-distributions',
    label: 'Price distribution per crude grade',
    appSlug: 'crude-stochastic',
    appLabel: 'Crude Stochastic',
    explanation:
      "Each tile is the scenario price distribution for one crude grade — the histogram is the spread of prices the tree is planning across. The amber line marks the probability-weighted mean and the two dashed grey lines are plus and minus one standard deviation, so the wider the gap, the more uncertainty in that grade. The cyan tick is the current spot mark and the small caption beneath tells you how far above or below the mean it is sitting today. Grades drawn from a Gaussian copula keep the cross-correlations realistic, so a heavy-sour shock will tend to drag medium-sour with it. Use these tiles to sanity-check whether the optimiser's recommendations are being driven by a single grade's tail or by a coordinated move.",
    formulas: [
      {
        id: 'copula-correlated-prices',
        label: 'Correlated price draws (Gaussian copula)',
        plain: 'u_g = Φ((r_g − μ_g)/σ_g);  z = Φ⁻¹(u);  Σ-correlate;  back-transform via marginal F_g⁻¹',
        inputs: [
          { symbol: 'r_g', label: 'historical return', unit: '$/bbl', source: 'Argus / Platts EOD' },
          { symbol: 'μ_g, σ_g', label: 'marginal mean/SD', source: 'EWMA on history' },
          { symbol: 'Σ', label: 'rank-correlation matrix', source: 'Spearman on residuals' },
        ],
        output: { symbol: 'price_{g,ξ}', label: 'scenario price', unit: '$/bbl' },
        references: ['stochastic.md §3.D.26'],
      },
      {
        id: 'sigma-band',
        label: '±1σ marker',
        plain: 'band = (μ − σ, μ + σ)   per grade',
        inputs: [
          { symbol: 'μ, σ', label: 'scenario mean / SD', unit: '$/bbl' },
        ],
        output: { symbol: 'band_g', label: 'spread band', unit: '$/bbl' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Recourse heatmap
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'crude-stochastic:recourse-heatmap',
    label: 'Recourse decisions heatmap',
    appSlug: 'crude-stochastic',
    appLabel: 'Crude Stochastic',
    explanation:
      "Once the world reveals itself, you still have moves left — these are the stage-two recourse decisions per cargo per scenario. Each row is one of the twelve scenarios that move the plan farthest from expectation, with the realised margin and its delta versus the expected on the right. Each column is a cargo, and each coloured cell is the recourse action the optimiser would take in that scenario for that cargo: hold, sell-back, swap grades, divert to terminal, cut rate, or spot-buy. Rows of mostly grey are scenarios where the original plan still works; rows full of bright cells are the ones where the optimiser is heavily reshuffling. Hover any cell to see the full context.",
    formulas: [
      {
        id: 'deviation-rank',
        label: 'Scenario deviation ranking',
        plain: 'dev_ξ = || y(ξ) − E[y] ||₂   sort desc, take top 12',
        inputs: [
          { symbol: 'y(ξ)', label: 'recourse vector in ξ', source: 'stochastic solution' },
          { symbol: 'E[y]', label: 'expected recourse', source: 'probability-weighted average' },
        ],
        output: { symbol: 'rank_ξ', label: 'deviation rank' },
        notes: 'Surfaces the scenarios that move the plan the most — typically tail-price + outage events.',
      },
      {
        id: 'cell-tint',
        label: 'Recourse intensity tint',
        plain: 'tint(c, ξ) = lerp(slate, amber, |Δy_{c,ξ}| / max|Δy|)',
        inputs: [{ symbol: 'Δy_{c,ξ}', label: 'recourse deviation', source: 'see above' }],
        output: { symbol: 'rgb', label: 'cell colour' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Stress callouts
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'crude-stochastic:stress-callouts',
    label: 'Stress scenario callouts',
    appSlug: 'crude-stochastic',
    appLabel: 'Crude Stochastic',
    explanation:
      "These three cards are the named tail-risk events from the risk-committee scenario library — discrete shocks like a price collapse, a major outage, or an assay surprise — applied as deterministic perturbations on top of the stochastic plan. Each card shows the realised margin under that shock, the delta versus the expected margin, and the probability tag. The bullet list is the actual recourse moves the plan calls for if that event lands: which cargoes get diverted, which units get throttled, and which spot purchases get triggered. Tone shifts to rose for the ugliest events and amber for moderate ones. Use these as the briefing you would walk into a morning ops meeting with — concrete plays for concrete bad days.",
    formulas: [
      {
        id: 'stress-shock',
        label: 'Stress-event shock specification',
        plain: 'shock_e: (Δprice, Δassay, Δavailability)   applied as deterministic perturbation',
        inputs: [
          { symbol: 'Δprice', label: 'price perturbation', unit: '$/bbl', source: 'risk-committee scenario library' },
          { symbol: 'Δavailability', label: 'unit availability shift', unit: '%', source: 'asset reliability' },
        ],
        output: { symbol: 'L_e', label: 'realised loss under stress e', unit: '$' },
        references: ['stochastic.md §3.D.30 (price-shock stress)'],
      },
      {
        id: 'tail-margin',
        label: 'Tail margin under stress',
        plain: 'tail_e = E[L | event_e] − E[L]',
        inputs: [
          { symbol: 'L', label: 'loss', unit: '$' },
          { symbol: 'event_e', label: 'discrete stress', source: 'risk library' },
        ],
        output: { symbol: 'tail_e', label: 'incremental tail loss', unit: '$' },
      },
    ],
  },
];
