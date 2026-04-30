// =============================================================================
// Refinery LP — Slate & Cut-point Optimizer  (formula catalog)
//
// vizId scheme: `refinery-lp:<viz-slug>`. The seven visualizations on the
// prototype map to the following stable slugs (mirrored by the icon-wiring
// agent):
//
//   1. solve-summary          — top KPI strip (objective, gap, solve-time, …)
//   2. objective-contour      — 2-D objective slice with isolines
//   3. decision-vars          — saturation / reduced-cost / basic table
//   4. constraint-heatmap     — slack-% per constraint group
//   5. pareto-frontier        — margin vs throughput frontier
//   6. recursive-convergence  — quality-recursion residual decay
//   7. dual-prices            — top-|value| dual / shadow prices
//
// Math is grounded in the SRD (`stochastic.md` §3A.1–3, 5) and the standard
// refinery-LP literature (Aspen PIMS, Honeywell RPMS, AIChE refinery-LP track).
// =============================================================================
import type { VizFormulaSet } from '../types';

export const refineryLpFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. Solve summary banner
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'refinery-lp:solve-summary',
    label: 'LP solve summary',
    appSlug: 'refinery-lp',
    appLabel: 'Refinery LP',
    explanation:
      "This banner is the headline scoreboard for the LP solve. The big amber number on the left is the optimum daily contribution in dollars per day, and the badge on the top-right tells you whether the solver hit optimal, near-optimal, or ran out of time. The optimality gap shows how close to provably optimal the solution is — under one percent is what we promise. Solve time confirms we came in under the sixty-second SLA. The two count tiles tell you the size of the problem and how many constraints are pinned tight at the optimum, which is your first hint at where the value is locked up.",
    formulas: [
      {
        id: 'objective',
        label: 'Refinery LP objective',
        latex: 'max\\; \\sum_p p_p y_p - \\sum_c c_c x_c - \\sum_u e_u q_u - L - K',
        plain: 'max  Σ price·sales − Σ cost·crude − Σ energy·throughput − logistics − carry',
        inputs: [
          { symbol: 'p_p', label: 'product realization', unit: '$/bbl', source: 'Argus / Platts EOD' },
          { symbol: 'y_p', label: 'product disposition', unit: 'bbl/d', source: 'LP decision var' },
          { symbol: 'c_c', label: 'crude landed cost', unit: '$/bbl', source: 'SAP MM + crude scheduler' },
          { symbol: 'x_c', label: 'crude lift', unit: 'bbl/d', source: 'LP decision var' },
          { symbol: 'e_u', label: 'unit energy intensity', unit: 'MMBtu/bbl', source: 'PI: U:*:ENERGY_PER_BBL' },
          { symbol: 'q_u', label: 'unit charge', unit: 'bbl/d', source: 'LP decision var' },
          { symbol: 'L', label: 'logistics expense', unit: '$/d', source: 'MPLX tariff table' },
          { symbol: 'K', label: 'inventory carry', unit: '$/d', source: 'Treasury WACC × tank value' },
        ],
        output: { symbol: 'Z*', label: 'optimum daily contribution', unit: '$/d' },
        notes:
          'Z* is reported as the headline objective. The "Δ% vs prior" badge compares to the most recent committed plan.',
        references: ['stochastic.md §3.A.1', 'Aspen PIMS reference §2 (Objective Function)'],
      },
      {
        id: 'mip-gap',
        label: 'Optimality (MIP) gap',
        latex: 'gap = \\frac{|Z^* - \\bar Z|}{|Z^*|}',
        plain: 'gap = | best_integer − best_bound | / | best_integer |',
        inputs: [
          { symbol: 'Z*', label: 'incumbent objective', unit: '$/d', source: 'Gurobi log' },
          { symbol: 'bar Z', label: 'best LP bound', unit: '$/d', source: 'Gurobi log' },
        ],
        output: { symbol: 'gap', label: 'relative gap', unit: '%' },
        notes:
          'Production target is 1% (per SRD §6). Pure LPs report ≈0%; the field is non-zero only when MILP discrete crude / blend selectors are active.',
        references: ['stochastic.md §6 (KPIs)'],
      },
      {
        id: 'binding-count',
        label: 'Binding-constraint count',
        plain: 'binding = #{ i : |slack_i| ≤ ε_b }',
        inputs: [
          { symbol: 'slack_i', label: 'constraint slack', unit: 'native', source: 'solver post-solve' },
          { symbol: 'ε_b', label: 'binding tolerance', unit: 'native', source: 'engine config (1e-6 default)' },
        ],
        output: { symbol: '#bind', label: 'binding rows', unit: 'count' },
        notes:
          'Tolerance follows Gurobi `FeasibilityTol`. A row counts as binding if its primal slack is below ε_b regardless of sign.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Objective contour 2-D
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'refinery-lp:objective-contour',
    label: 'Objective contour (2D slice)',
    appSlug: 'refinery-lp',
    appLabel: 'Refinery LP',
    explanation:
      "This is a heatmap of the daily margin landscape across two key levers — typically CDU charge rate on the horizontal and a kerosene cut-point on the vertical. Cool blue cells are low-margin combinations, amber is mid, and warm rose is the rich corner of the operating envelope. The amber diamond marks where the LP wants to be — the global optimum on this slice. The cyan crosshair is where we actually are right now, and the small grey dots are neighbouring vertices the simplex could pivot to. Dashed isolines connect equal-margin points so you can see how flat or steep the surface is around the optimum.",
    formulas: [
      {
        id: 'sliced-objective',
        label: 'Two-variable objective slice',
        latex: '\\hat Z(x_1,x_2) = \\max_{x_{-12}} Z(x_1,x_2,x_{-12})\\;\\;\\text{s.t. }Ax \\le b',
        plain: 'Ẑ(x1,x2) = solve LP with (x1,x2) fixed; project optimum onto chosen axes',
        inputs: [
          { symbol: 'x1', label: 'CDU charge axis', unit: 'kbbl/d', source: 'PI: U:CDU1:CHARGE' },
          { symbol: 'x2', label: 'cut-point axis (HK kerosene)', unit: '°F', source: 'PI: U:CDU1:KERO_CUT' },
          { symbol: 'A,b', label: 'remaining LP rows', source: 'Pyomo model' },
        ],
        output: { symbol: 'Ẑ', label: 'projected objective', unit: '$/d' },
        notes:
          'Cells are evaluated by re-solving the LP with x1, x2 fixed at each grid centroid (warm-started from the previous neighbour).',
        references: ['stochastic.md §3.A.2 (CDU-charge tuning)'],
      },
      {
        id: 'isoline-extraction',
        label: 'Isoline extraction (linear interp)',
        plain: 'for level ℓ on column ix: y* = y_a + (ℓ − z_a)/(z_b − z_a) · (y_b − y_a)  where z_a · z_b ≤ 0',
        inputs: [
          { symbol: 'ℓ', label: 'isoline level', unit: '$/d' },
          { symbol: '(y_a,z_a),(y_b,z_b)', label: 'adjacent grid samples', source: 'contour grid' },
        ],
        output: { symbol: 'y*', label: 'isoline ordinate', unit: '°F' },
        notes:
          'Drawn as dashed polylines. Resolution is the contour-grid resolution; not a true marching-squares contour.',
      },
      {
        id: 'cell-color',
        label: 'Cell color map',
        plain: 't = (z − zmin) / (zmax − zmin); rgb = lerp(coolInk, amber, warmRose, t)',
        inputs: [
          { symbol: 'z', label: 'cell objective', unit: '$/d', source: 'sliced LP' },
          { symbol: 'zmin / zmax', label: 'colour-scale anchors', unit: '$/d', source: 'min/max over grid' },
        ],
        output: { symbol: 'rgb', label: 'cell fill colour' },
        notes: 'Diverging palette: cool = low margin, amber = mid, rose = high margin.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Decision-variable table
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'refinery-lp:decision-vars',
    label: 'Active decision variables',
    appSlug: 'refinery-lp',
    appLabel: 'Refinery LP',
    explanation:
      "This table lists the levers the LP is actually pulling — crude lifts, unit charges, cut-points, blend recipes, and utilities. Each row shows the optimum value alongside its lower and upper bounds, with a saturation bar that tells you how close to a bound the optimiser parked it. Amber bars are pinned at a bound (the binding case operators most want to know about) and cyan bars are operating in the interior. Reduced cost shows what the objective would lose if you forced the variable off its bound by one unit; near-zero values are slack, amber values cost margin to move, and rose values would actually help. The B and N pills tell you whether each variable is in the simplex basis, which matters for sensitivity work downstream.",
    formulas: [
      {
        id: 'saturation',
        label: 'Saturation (variable utilization)',
        latex: 'sat_j = \\frac{x_j - \\underline{x}_j}{\\overline{x}_j - \\underline{x}_j}',
        plain: 'sat = (x − lower) / (upper − lower)',
        inputs: [
          { symbol: 'x_j', label: 'optimum value', unit: 'native', source: 'Pyomo solution' },
          { symbol: 'underline x', label: 'lower bound', unit: 'native', source: 'engine model' },
          { symbol: 'overline x', label: 'upper bound', unit: 'native', source: 'engine model' },
        ],
        output: { symbol: 'sat_j', label: 'saturation', unit: '0–1' },
        notes:
          'Values within 1e-3 of either bound are flagged as at-bound (amber bar); interior values render as cyan.',
      },
      {
        id: 'reduced-cost',
        label: 'Reduced cost',
        latex: '\\bar c_j = c_j - y^\\top A_{\\cdot j}',
        plain: 'rc_j = c_j − Σ y_i · A_ij     (sign-convention: positive ⇒ pay-to-improve at lower bound)',
        inputs: [
          { symbol: 'c_j', label: 'objective coefficient on x_j', unit: '$/(unit · d)', source: 'engine model' },
          { symbol: 'A_ij', label: 'constraint matrix entry', source: 'engine model' },
          { symbol: 'y_i', label: 'dual on row i', unit: '$/(unit · d)', source: 'solver' },
        ],
        output: { symbol: 'bar c_j', label: 'reduced cost', unit: '$/(unit · d)' },
        notes:
          'For a non-basic variable at its lower bound, bar c_j ≥ 0 at optimum (maximization). The table colours positive amber, negative rose, near-zero slate.',
        references: ['Bertsimas & Tsitsiklis 1997, §3.3'],
      },
      {
        id: 'basic-flag',
        label: 'Basis status',
        plain: 'B = { j : x_j is in current simplex basis }   (Gurobi VBasis = 0)',
        inputs: [{ symbol: 'VBasis_j', label: 'simplex basis attribute', source: 'Gurobi `Var.VBasis`' }],
        output: { symbol: 'basic_j', label: 'is-basic', unit: 'bool' },
        notes: 'Surfaces as B/N pill in the table. Useful for sensitivity-range interpretation downstream.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Constraint heatmap
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'refinery-lp:constraint-heatmap',
    label: 'Constraint pressure heatmap',
    appSlug: 'refinery-lp',
    appLabel: 'Refinery LP',
    explanation:
      "Every refinery LP runs into limits — unit capacity, product specs, mass balances, permits — and this list ranks them by how tight they are right now. Rows are sorted with binding constraints first, then by smallest slack. The colour pip on the left shifts from rose for binding through amber and emerald to cyan as the headroom grows. The mini-bar in the middle visualises current value against limit, and the slack column gives you the percentage cushion. The binding rows at the top of the list are the most valuable to relax — they are where margin is being left on the table.",
    formulas: [
      {
        id: 'slack-pct',
        label: 'Slack percentage',
        latex: 'slack\\%_i = 100 \\cdot \\frac{b_i - a_i^\\top x}{|b_i|}',
        plain: 'slack% = 100 · (limit − current) / |limit|',
        inputs: [
          { symbol: 'a_i^T x', label: 'LHS evaluated at optimum', unit: 'native', source: 'solver' },
          { symbol: 'b_i', label: 'RHS / capacity / spec limit', unit: 'native', source: 'engine model' },
        ],
        output: { symbol: 'slack%', label: 'slack', unit: '%' },
        notes:
          'For two-sided rows the smaller of the two sides is reported. Negative would indicate infeasibility; the UI clamps to zero.',
      },
      {
        id: 'binding-detection',
        label: 'Binding-row detection',
        plain: 'binding ⇔ slack% ≤ ε_bind     (ε_bind = 1e-3 by default)',
        inputs: [
          { symbol: 'ε_bind', label: 'binding tolerance', unit: '%', source: 'engine config' },
        ],
        output: { symbol: 'binding_i', label: 'binding flag', unit: 'bool' },
        notes:
          'Distinct from solver feasibility tolerance — this is a UI threshold tuned to highlight rows planners can move.',
      },
      {
        id: 'pressure-color',
        label: 'Pressure colour ramp',
        plain: 'binding → rose; <1% → deep-amber; <4% → light-amber; <10% → emerald; else → cyan',
        inputs: [{ symbol: 'slack%', label: 'slack', unit: '%' }],
        output: { symbol: 'rgb', label: 'row swatch' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Pareto frontier
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'refinery-lp:pareto-frontier',
    label: 'Pareto frontier — margin vs throughput',
    appSlug: 'refinery-lp',
    appLabel: 'Refinery LP',
    explanation:
      "This chart shows the trade-off between barrels processed and dollars of margin per barrel. The amber curve is the Pareto frontier — the best margin you can earn at every throughput level the LP can feasibly achieve. The cyan ring marks where we are right now, and the green diamond marks a what-if move the optimiser is suggesting. The dashed green line connects the two so you can see the proposed displacement at a glance. If the green diamond sits up and to the right of the cyan ring you are gaining on both dimensions; if the trade is a slide along the frontier, the chart makes the give-and-take explicit.",
    formulas: [
      {
        id: 'epsilon-constraint',
        label: 'ε-constraint frontier sweep',
        latex: 'F(\\tau) = \\max\\; m(x)\\;\\;\\text{s.t. } \\sum_p y_p \\ge \\tau,\\; Ax \\le b',
        plain: 'F(τ) = max margin/bbl  subject to  Σ sales ≥ τ  and remaining LP rows',
        inputs: [
          { symbol: 'τ', label: 'throughput target', unit: 'bbl/d' },
          { symbol: 'm(x)', label: 'margin objective', unit: '$/bbl' },
        ],
        output: { symbol: 'F(τ)', label: 'frontier value', unit: '$/bbl' },
        notes:
          'Sweep τ across [τ_min, τ_max] in 12–20 steps to trace the frontier. Non-dominated points are kept; dominated ones are pruned.',
        references: ['Ehrgott 2005, Multicriteria Optimization §4'],
      },
      {
        id: 'whatif-projection',
        label: 'What-if projection vector',
        plain: '(Δthr, Δm) = (x_whatIf.thr − x_curr.thr, x_whatIf.m − x_curr.m)',
        inputs: [
          { symbol: 'x_curr', label: 'current operating point', unit: '(bbl/d, $/bbl)', source: 'PI roll-up' },
          { symbol: 'x_whatIf', label: 'projected point', unit: '(bbl/d, $/bbl)', source: 'whatif solve' },
        ],
        output: { symbol: '(Δthr, Δm)', label: 'displacement', unit: '(bbl/d, $/bbl)' },
        notes: 'Drawn as a dashed arrow on the chart; sign of Δm decides emerald (gain) vs rose (loss) tint.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Recursive convergence
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'refinery-lp:recursive-convergence',
    label: 'Recursive quality convergence',
    appSlug: 'refinery-lp',
    appLabel: 'Refinery LP',
    explanation:
      "Pooling and blending qualities — octane, RVP, sulfur — are nonlinear in flow, so the LP iterates on them and re-solves until the qualities stop changing. This chart traces those residuals iteration by iteration. The amber line is octane, cyan is RVP, and emerald is sulfur. The dashed green horizontal is the convergence tolerance of one in a thousand; once all three lines drop below it the run is declared converged and a vertical green guideline marks the iteration where it happened. A clean geometric decay tells you the recursion is healthy; a flat or oscillating series flags a pooling problem worth investigating.",
    formulas: [
      {
        id: 'recursive-residual',
        label: 'Recursive quality residual',
        latex: 'r^{(k)}_q = \\| Q^{(k)}_q - Q^{(k-1)}_q \\|_\\infty',
        plain: 'r_q = max over blends | Q^(k)_q − Q^(k-1)_q |',
        inputs: [
          { symbol: 'Q^(k)_q', label: 'pool quality at iter k', unit: 'native (RON, RVP, ppm)', source: 'iterated LP' },
          { symbol: 'Q^(k-1)_q', label: 'previous-iter quality', unit: 'native', source: 'iterated LP' },
        ],
        output: { symbol: 'r_q', label: 'quality residual', unit: 'native' },
        notes:
          'One residual per quality dimension (octane, RVP, sulfur). Pooling LPs are recursive because qualities depend nonlinearly on flows but are linearised at pseudo-component points.',
        references: ['stochastic.md §3.A.5 (Pooling problem)'],
      },
      {
        id: 'convergence-tol',
        label: 'Convergence test',
        plain: 'converged ⇔ max_q r_q^(k) < tol     (tol = 1e-3 default)',
        inputs: [
          { symbol: 'tol', label: 'recursion tolerance', unit: 'native', source: 'engine config' },
        ],
        output: { symbol: 'converged_k', label: 'converged at iter k', unit: 'bool' },
        notes:
          'If no iteration meets tol within `max_iter` (typ. 8), the run is flagged "running…" and the final solve uses the last warm start.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Dual prices
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'refinery-lp:dual-prices',
    label: 'Dual prices — top 10 by |value|',
    appSlug: 'refinery-lp',
    appLabel: 'Refinery LP',
    explanation:
      "Dual prices tell you what one extra unit of relaxation on a constraint would be worth in dollars per day. This bar chart picks the ten most valuable constraints and ranks them by absolute value, with positive bars pointing right (pay-to-relax — revenue you would gain by loosening) and negative bars pointing left (revenue from tightening). The colour of each bar tells you the constraint family — amber for capacity, rose for product quality, cyan for mass balance, and violet for permits. Read it as a shopping list: the top bars are where dollars per day are sitting on the table, waiting for a debottleneck or a spec waiver.",
    formulas: [
      {
        id: 'dual-extraction',
        label: 'Dual / shadow price extraction',
        latex: 'y_i = \\partial Z^* / \\partial b_i',
        plain: 'y_i = marginal $/d gained per unit relaxation of constraint i',
        inputs: [
          { symbol: 'b_i', label: 'constraint RHS', unit: 'native', source: 'engine model' },
          { symbol: 'Z*', label: 'LP optimum', unit: '$/d', source: 'solver' },
        ],
        output: { symbol: 'y_i', label: 'dual price', unit: '$/(unit · d)' },
        notes:
          'In Gurobi this is `Constr.Pi`. Sign convention: positive y_i indicates pay-to-relax (revenue if relaxed); negative is revenue from tightening.',
        references: ['stochastic.md §5 (margin attribution)', 'Boyd & Vandenberghe §5.5'],
      },
      {
        id: 'topk-by-magnitude',
        label: 'Top-K filter by magnitude',
        plain: 'shown = sort_desc(|y|)[:K]    K = 10',
        inputs: [{ symbol: 'y_i', label: 'dual prices', unit: '$/(unit · d)' }],
        output: { symbol: 'shown', label: 'rendered subset' },
      },
      {
        id: 'category-tag',
        label: 'Constraint-class tag',
        plain: 'category ∈ { capacity, quality, balance, permit }   ← from constraint metadata',
        inputs: [{ symbol: 'tag(i)', label: 'metadata tag', source: 'engine knowledge graph' }],
        output: { symbol: 'category_i', label: 'class label' },
        notes: 'Drives the colour pill — the SRD lists capacity/metallurgy, product specs, balances, and permits as the four families.',
      },
    ],
  },
];
