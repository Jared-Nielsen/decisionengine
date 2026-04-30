// =============================================================================
// Multi-Period S&OP Planning  (formula catalog)
//
// vizId scheme: `multi-period:<viz-slug>`. The seven sections are:
//
//   1. kpi-strip            — top KPI tiles
//   2. period-gantt         — 12-week activity gantt
//   3. inventory-trajectory — stock trajectories vs floors/ceilings
//   4. demand-vs-production — stacked area, supply chasing demand
//   5. dual-heatmap         — period × constraint dual-price heatmap
//   6. cashflow-waterfall   — weekly $ bars + cumulative line
//   7. risk-band            — plan margin ±1σ band
//
// Math grounded in SRD §3.A.4 (multi-period planning LP) and standard S&OP
// modeling practice (Aspen MultiPlan, Honeywell PlanRPMS).
// =============================================================================
import type { VizFormulaSet } from '../types';

export const multiPeriodFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-period:kpi-strip',
    label: 'Multi-period KPI strip',
    appSlug: 'multi-period',
    appLabel: 'Multi-Period S&OP',
    explanation:
      "These six tiles are the headline read-out for the rolling 12-week plan. They roll the LP solution into a few numbers a planner can scan: total horizon contribution in dollars, average margin per day, demand service level, turnaround coverage, peak inventory utilisation, and the cumulative shortfall risk. Each tile carries a small sparkline showing how the metric has moved week over week and a delta percentage against the prior plan. The status pip turns green when the value clears its target, amber when it is grazing the threshold, and red when it is breaching. Read this strip first — if everything is green the plan is healthy and the panels below explain how it gets there.",
    formulas: [
      {
        id: 'horizon-margin',
        label: 'Total horizon contribution',
        latex: '\\Pi = \\sum_{t=1}^{T} \\big( r_t - c_t - h_t \\big)',
        plain: 'Π = Σ_t (revenue_t − operating_cost_t − carry_t)',
        inputs: [
          { symbol: 'r_t', label: 'period revenue', unit: '$', source: 'LP solution' },
          { symbol: 'c_t', label: 'period opex+crude', unit: '$', source: 'LP solution' },
          { symbol: 'h_t', label: 'period inventory carry', unit: '$', source: 'WACC × tank value' },
          { symbol: 'T', label: 'horizon length', unit: 'weeks', source: 'plan config (12 default)' },
        ],
        output: { symbol: 'Π', label: 'total contribution', unit: '$' },
        notes: 'Reported in the headline KPI as horizon $/horizon and as $/d average.',
      },
      {
        id: 'service-level',
        label: 'Demand service level',
        plain: 'SL = served / committed',
        inputs: [
          { symbol: 'served', label: 'demand met', unit: 'bbl', source: 'LP delivery vars' },
          { symbol: 'committed', label: 'contracted demand', unit: 'bbl', source: 'demand-contract table' },
        ],
        output: { symbol: 'SL', label: 'service level', unit: '%' },
        notes: 'Floors are typically encoded directly as constraints; SL only differs from 100% when a soft-relaxed slack triggers.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Period gantt
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-period:period-gantt',
    label: 'Period Gantt — 12-week plan',
    appSlug: 'multi-period',
    appLabel: 'Multi-Period S&OP',
    explanation:
      "The Gantt is a week-by-week activity grid for every major asset and campaign in the plan: CDU and FCC charge, blend campaigns, scheduled turnarounds, marine arrivals, and committed sales lifts. Each row is one activity stream and each column is one of the twelve weeks in the horizon. Bar opacity encodes intensity — solid blocks are high utilisation, faint bars are light weeks. Amber-tinted columns are locked weeks where the optimiser is no longer free to move things; everything past that band is still flexible. The numeric label inside each bar is the percent activity so you can quickly spot pinch weeks and turnaround conflicts.",
    formulas: [
      {
        id: 'activity-window',
        label: 'Activity window',
        plain: 'a_{i,t} = 1  ⇔  unit i is active in week t',
        inputs: [
          { symbol: 'a_{i,t}', label: 'active flag', unit: 'bool', source: 'MILP binary' },
        ],
        output: { symbol: 'bar_{i,t}', label: 'gantt bar', unit: 'segment' },
        notes:
          'Drawn as continuous bars for unit charges and as outage blocks for TA / cleaning windows. Bar tone = activity intensity.',
      },
      {
        id: 'turnaround-window',
        label: 'Turnaround window MILP family',
        latex: '\\sum_{t \\in W_i} z_{i,t} = 1\\;\\;\\forall i',
        plain: 'each unit has exactly one TA window in its eligible weeks',
        inputs: [
          { symbol: 'z_{i,t}', label: 'TA-start binary', unit: 'bool', source: 'MILP binary' },
          { symbol: 'W_i', label: 'eligible window set', source: 'turnaround scheduler' },
        ],
        output: { symbol: 'TA_i', label: 'scheduled TA week', unit: 'week index' },
        references: ['stochastic.md §3.A.8'],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Inventory trajectory
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-period:inventory-trajectory',
    label: 'Inventory trajectory',
    appSlug: 'multi-period',
    appLabel: 'Multi-Period S&OP',
    explanation:
      "Each line tracks days-of-cover for a tank class — crude, gasoline, distillate, jet, residual — across the twelve-week horizon. The amber dashed band is the operating target window every tank should stay inside; below it you risk running dry and above it you are tying up cash and tankage. Lines that dip toward the floor flag a build-up risk in earlier weeks, lines that pierce the ceiling flag draw weeks that need additional offtake. The terminal dot on each line is the end-of-horizon position. Read this together with the demand-vs-production panel: imbalances there flow directly into builds and draws here.",
    formulas: [
      {
        id: 'inventory-balance',
        label: 'Inventory carry-over balance',
        latex: 'I_{p,t} = I_{p,t-1} + R_{p,t} - S_{p,t}',
        plain: 'inventory_t = inventory_{t-1} + receipts_t − shipments_t',
        inputs: [
          { symbol: 'I_{p,t}', label: 'tank stock end-of-week', unit: 'bbl', source: 'LP decision' },
          { symbol: 'R_{p,t}', label: 'receipts (production)', unit: 'bbl', source: 'LP decision' },
          { symbol: 'S_{p,t}', label: 'shipments (sales)', unit: 'bbl', source: 'LP decision' },
        ],
        output: { symbol: 'I_{p,t}', label: 'EoW stock', unit: 'bbl' },
        notes:
          'Period-linking constraint that ties weeks together. SRD §3.A.4 calls this out as the carry-over family.',
        references: ['stochastic.md §3.A.4'],
      },
      {
        id: 'tank-bounds',
        label: 'Tank min/max bounds',
        plain: 'I_min_p ≤ I_{p,t} ≤ I_max_p',
        inputs: [
          { symbol: 'I_min_p', label: 'tank floor (ops min)', unit: 'bbl', source: 'tank registry' },
          { symbol: 'I_max_p', label: 'tank ceiling', unit: 'bbl', source: 'tank registry' },
        ],
        output: { symbol: 'feas_t', label: 'in-tank feasibility', unit: 'bool' },
      },
      {
        id: 'carry-cost',
        label: 'Inventory carry cost',
        latex: 'h_t = \\sum_p \\theta\\, v_p\\, I_{p,t}',
        plain: 'carry_t = WACC · Σ value · stock',
        inputs: [
          { symbol: 'θ', label: 'weekly WACC', unit: '%/wk', source: 'Treasury' },
          { symbol: 'v_p', label: 'product value', unit: '$/bbl', source: 'EoD mark' },
        ],
        output: { symbol: 'h_t', label: 'carry expense', unit: '$/wk' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Demand vs production
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-period:demand-vs-production',
    label: 'Demand vs production',
    appSlug: 'multi-period',
    appLabel: 'Multi-Period S&OP',
    explanation:
      "The stacked area is what we plan to make each week, broken down by product family — gasoline, diesel, jet, asphalt, and the other bottoms slate. The red line laid on top is the committed demand baseline: contracted offtake plus the spot forecast. When the red line sits above the stack you have a shortfall — those weeks are tinted with a faint red column and circled, telling you the LP cannot fully serve demand from in-period production and must either draw from inventory or release a soft slack. Reading the red line against the stack tells you whether the plan is supply-led or demand-led week by week.",
    formulas: [
      {
        id: 'production-stack',
        label: 'Production stack (per family)',
        plain: 'production_{f,t} = Σ_{u ∈ f} y_{u,t}',
        inputs: [
          { symbol: 'y_{u,t}', label: 'unit yield to family f', unit: 'bbl', source: 'LP solution' },
        ],
        output: { symbol: 'P_{f,t}', label: 'family production', unit: 'bbl/wk' },
        notes: 'Stacked area — each band is a product family (gasoline, distillate, jet, residual).',
      },
      {
        id: 'demand-line',
        label: 'Committed-demand reference',
        plain: 'D_{f,t} = D_contract_{f,t} + D_spot_forecast_{f,t}',
        inputs: [
          { symbol: 'D_contract', label: 'firm offtake', unit: 'bbl/wk', source: 'commercial contracts' },
          { symbol: 'D_spot_forecast', label: 'spot forecast', unit: 'bbl/wk', source: 'demand model' },
        ],
        output: { symbol: 'D_{f,t}', label: 'demand baseline', unit: 'bbl/wk' },
      },
      {
        id: 'imbalance',
        label: 'Period imbalance',
        plain: 'Δ_{f,t} = P_{f,t} − D_{f,t}',
        inputs: [
          { symbol: 'P', label: 'production', unit: 'bbl/wk' },
          { symbol: 'D', label: 'demand', unit: 'bbl/wk' },
        ],
        output: { symbol: 'Δ_{f,t}', label: 'over/under', unit: 'bbl/wk' },
        notes: 'Drives inventory build / draw — flows directly into the inventory-trajectory chart.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Dual-price heatmap
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-period:dual-heatmap',
    label: 'Dual-price heatmap',
    appSlug: 'multi-period',
    appLabel: 'Multi-Period S&OP',
    explanation:
      "Each row is a constraint in the planning LP — CDU charge, FCC severity, hydrogen, sulphur cap, marine berth, tank capacity — and each column is a week in the horizon. The cell colour is the shadow price: how many extra dollars the plan would gain if you relaxed that constraint by one unit in that week. Bright red cells with a rosy outline are binding — those are the bottlenecks the LP is paying real margin to respect. Cooler cells are slack and not currently limiting. Scanning across a row tells you when a constraint bites; scanning down a column tells you which lever matters most in a given week.",
    formulas: [
      {
        id: 'period-dual',
        label: 'Period × constraint dual',
        latex: 'y_{i,t} = \\partial \\Pi^* / \\partial b_{i,t}',
        plain: 'y_{i,t} = marginal $/wk gained per unit relaxation of constraint i in week t',
        inputs: [
          { symbol: 'b_{i,t}', label: 'period RHS', unit: 'native', source: 'engine model' },
          { symbol: 'Π*', label: 'horizon optimum', unit: '$', source: 'solver' },
        ],
        output: { symbol: 'y_{i,t}', label: 'period shadow', unit: '$/(unit · wk)' },
        notes:
          'Distinct from the static refinery-LP dual: here the period index t exposes how the bottleneck shifts week to week.',
      },
      {
        id: 'cell-color',
        label: 'Heatmap cell color',
        plain: 't = (y − y_min)/(y_max − y_min);  rgb = lerp(slate, amber, rose, t)',
        inputs: [
          { symbol: 'y', label: 'cell dual', unit: '$/(unit · wk)' },
        ],
        output: { symbol: 'rgb', label: 'cell tint' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Cash-flow waterfall
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-period:cashflow-waterfall',
    label: 'Cash-flow waterfall',
    appSlug: 'multi-period',
    appLabel: 'Multi-Period S&OP',
    explanation:
      "Amber bars are weekly margin contribution — revenue minus crude, energy, logistics, carry, and tax. Red bars below the zero line are CapEx draws scheduled in turnaround or project weeks. The cyan line and dots overlay the cumulative running total across the horizon, so you can see how the bank balance trends week by week. The label at the right edge is the closing horizon total in millions of dollars. Use this view to find the weeks that drive the plan's value and to confirm CapEx bumps don't push cumulative cash through an unacceptable trough.",
    formulas: [
      {
        id: 'weekly-cf',
        label: 'Weekly cash flow',
        plain: 'CF_t = revenue_t − crude_t − energy_t − logistics_t − carry_t − tax_t',
        inputs: [
          { symbol: 'revenue_t', label: 'sales receipts', unit: '$', source: 'LP solution × price' },
          { symbol: 'crude_t', label: 'crude payable', unit: '$', source: 'LP × landed cost' },
          { symbol: 'energy_t', label: 'utilities', unit: '$', source: 'LP × energy tariff' },
          { symbol: 'logistics_t', label: 'pipeline + freight', unit: '$', source: 'tariff table' },
          { symbol: 'carry_t', label: 'inventory carry', unit: '$', source: 'h_t' },
          { symbol: 'tax_t', label: 'taxes / royalties', unit: '$', source: 'finance config' },
        ],
        output: { symbol: 'CF_t', label: 'period cash', unit: '$/wk' },
      },
      {
        id: 'cumulative',
        label: 'Cumulative line',
        latex: '\\Sigma_t = \\sum_{s=1}^{t} CF_s',
        plain: 'cumulative_t = Σ_{s≤t} CF_s',
        inputs: [{ symbol: 'CF_s', label: 'weekly cash', unit: '$/wk' }],
        output: { symbol: 'Σ_t', label: 'running total', unit: '$' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Risk band
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-period:risk-band',
    label: 'Risk band — plan margin ±1σ',
    appSlug: 'multi-period',
    appLabel: 'Multi-Period S&OP',
    explanation:
      "The amber line is the deterministic plan margin week by week. The amber tinted envelope around it is the ±1σ band — the noise tolerance once price uncertainty propagates through the LP via first-order sensitivities. Faint cyan threads inside the band are individual Monte-Carlo sample paths drawn from the stochastic overlay, giving you a feel for what the realised margin curve might actually look like. Wide bands flag weeks where the plan is most exposed to price moves; narrow bands are weeks where the plan is robust. Read this as a tail-risk lens — the full distribution lives in the margin-montecarlo app.",
    formulas: [
      {
        id: 'price-shock-propagation',
        label: 'Price-shock propagation (LP-recourse approximation)',
        plain: 'σ_{m,t} ≈ √( Σ_p (∂m_t/∂π_p)² σ_{π_p}² )',
        inputs: [
          { symbol: '∂m/∂π', label: 'first-order sensitivity', unit: 'bbl', source: 'LP duals' },
          { symbol: 'σ_π', label: 'price 1σ', unit: '$/bbl', source: 'forecast curves' },
        ],
        output: { symbol: 'σ_{m,t}', label: 'margin SD', unit: '$/bbl' },
        notes:
          'Linearised band — adequate for the cockpit chart. Replaced by full Monte Carlo in the margin-montecarlo app.',
        references: ['stochastic.md §3.D.30'],
      },
      {
        id: 'band',
        label: 'Plotted ±1σ band',
        plain: 'lower_t = m_t − σ_{m,t};  upper_t = m_t + σ_{m,t}',
        inputs: [
          { symbol: 'm_t', label: 'plan margin', unit: '$/bbl' },
          { symbol: 'σ_{m,t}', label: 'margin SD', unit: '$/bbl' },
        ],
        output: { symbol: '(lower,upper)', label: '1σ envelope', unit: '$/bbl' },
      },
    ],
  },
];
