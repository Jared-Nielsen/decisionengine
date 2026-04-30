// =============================================================================
// Nonlinear Yield Optimization (MINLP)  (formula catalog)
//
// vizId scheme: `yield-minlp:<viz-slug>`. The seven sections are:
//
//   1. kpi-strip         — top KPI tiles (margin, gap, MIP nodes…)
//   2. fcc-surface       — FCC severity × cat-to-oil margin surface
//   3. hcr-pareto        — HCR conversion vs H2 consumption pareto
//   4. reformer-ternary  — Reformer severity ↔ octane ↔ H2 ternary
//   5. branch-bound      — B&B node tree + bound trail
//   6. integer-decisions — active integer decisions table
//   7. tornado           — sensitivity tornado on nonlinear coefficients
//
// Math grounded in SRD §3.B.11–13 (FCC / HCR / Reformer MINLP) and the
// SQL-fitted yield-correlation framework standard in refinery yield models.
// =============================================================================
import type { VizFormulaSet } from '../types';

export const yieldMinlpFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'yield-minlp:kpi-strip',
    label: 'MINLP KPI strip',
    appSlug: 'yield-minlp',
    appLabel: 'Yield MINLP',
    explanation:
      "These six tiles summarise the state of the nonlinear yield optimiser at a glance. The headline is the MINLP margin objective in dollars per day, with the optimality gap that the solver has driven the problem down to sitting next to it. Other tiles track how many branch-and-bound nodes the solver has expanded, the wall-clock time it has spent, the count of active integer decisions, and the dollar uplift over the LP relaxation that the nonlinear math is buying you. Sparklines show the trend across the last few re-solves and the status pip on each tile flips amber or red when a target is being missed. Read together, the strip tells you whether the optimiser converged cleanly and how much margin the nonlinear treatment is unlocking on top of the linear plan.",
    formulas: [
      {
        id: 'minlp-objective',
        label: 'MINLP margin objective',
        latex: 'max\\; \\sum_p \\pi_p \\cdot Y_p(s)\\,F - C(s)',
        plain: 'max  Σ price · yield(severity) · feed − operating_cost(severity)',
        inputs: [
          { symbol: 'π_p', label: 'product realisation', unit: '$/bbl', source: 'Argus / Platts' },
          { symbol: 'Y_p(s)', label: 'yield as function of severity', unit: 'wt%', source: 'SQL polynomial fit' },
          { symbol: 'F', label: 'unit feed', unit: 'bbl/d', source: 'LP decision' },
          { symbol: 's', label: 'severity vector (Trx, C/O, recycle)', source: 'MINLP decision' },
          { symbol: 'C(s)', label: 'opex cost (energy, cat circ, H2)', unit: '$/d' },
        ],
        output: { symbol: 'Z*', label: 'unit margin', unit: '$/d' },
        references: ['stochastic.md §3.B.11'],
      },
      {
        id: 'mip-gap',
        label: 'MIP gap (BARON / SCIP)',
        latex: 'gap = (UB - LB) / |UB|',
        plain: 'gap = (upper − lower) / | upper |',
        inputs: [
          { symbol: 'UB', label: 'incumbent (best feasible)', unit: '$/d', source: 'solver log' },
          { symbol: 'LB', label: 'global lower bound', unit: '$/d', source: 'solver log' },
        ],
        output: { symbol: 'gap', label: 'optimality gap', unit: '%' },
        notes: 'Production target 1% per SRD §6 (MINLP); benchmark target 0.1%.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. FCC margin surface
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'yield-minlp:fcc-surface',
    label: 'FCC severity × cat-to-oil margin surface',
    appSlug: 'yield-minlp',
    appLabel: 'Yield MINLP',
    explanation:
      "This heatmap shows the dollars-per-barrel margin you would earn at every combination of FCC riser severity and cat-to-oil ratio, with greener cells worth more and redder cells worth less. Dashed amber verticals mark the boundaries between piecewise yield regimes — each region has its own polynomial fit, and the MINLP picks one with a binary disjunction. Three markers are overlaid on the surface: the cyan crosshair is where the unit is running right now, the violet dashed square is the linear-relaxation answer that ignores the nonlinear curvature, and the amber diamond is the true MINLP optimum. The gap between the cyan and amber markers is the margin lift the optimiser is offering. Reading the surface tells operators not just where to move, but how flat or steep the margin landscape is around the optimum.",
    formulas: [
      {
        id: 'fcc-yield-poly',
        label: 'FCC yield polynomial (per regime)',
        latex: 'Y_p = \\alpha_0 + \\alpha_1 T + \\alpha_2 (C/O) + \\alpha_3 T^2 + \\alpha_4 T(C/O) + \\alpha_5 (C/O)^2',
        plain: 'yield = α0 + α1·Trx + α2·CtoO + α3·Trx² + α4·Trx·CtoO + α5·CtoO²',
        inputs: [
          { symbol: 'Trx', label: 'riser temperature', unit: '°F', source: 'PI: U:FCC:RISER_T' },
          { symbol: 'C/O', label: 'cat-to-oil ratio', unit: 'kg/kg', source: 'PI: U:FCC:CAT_TO_OIL' },
          { symbol: 'α_k', label: 'regime polynomial coefficients', source: 'SQL fit on 90-day twin trace' },
        ],
        output: { symbol: 'Y_p', label: 'yield', unit: 'wt%' },
        notes:
          'Piecewise — separate (α) tuples per severity regime. Disjunction selected by binary regime indicators in the MINLP.',
        references: ['stochastic.md §3.B.11', 'Sadeghbeigi 2012 §6'],
      },
      {
        id: 'sigmoid-conversion',
        label: 'Conversion sigmoid (gasoline-to-coke breakpoint)',
        latex: 'X = 1 / (1 + e^{-k(T - T_0)})',
        plain: 'X = 1 / (1 + exp(−k·(Trx − T0)))',
        inputs: [
          { symbol: 'k', label: 'sigmoid slope', source: 'SQL fit' },
          { symbol: 'T0', label: 'half-conversion temperature', unit: '°F', source: 'SQL fit' },
        ],
        output: { symbol: 'X', label: 'conversion', unit: '0–1' },
        notes: 'Smooth nonlinearity — embeds nicely in BARON/SCIP via spatial branching.',
      },
      {
        id: 'cell-margin',
        label: 'Cell margin evaluation',
        plain: 'margin(T,C/O) = max over recycle  [ Σ price·Y_p(T,C/O,recycle) − cost ]',
        inputs: [
          { symbol: 'T, C/O', label: 'grid axes', source: 'plot grid' },
        ],
        output: { symbol: 'margin', label: '$/bbl on cell', unit: '$/bbl' },
        notes: 'Cells solved by fixing (T,C/O) and re-optimizing recycle. The MINLP optimum is overlayed.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. HCR pareto (conversion vs H2)
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'yield-minlp:hcr-pareto',
    label: 'HCR conversion vs hydrogen consumption',
    appSlug: 'yield-minlp',
    appLabel: 'Yield MINLP',
    explanation:
      "Hydrocracker conversion and hydrogen consumption pull against each other — pushing conversion lifts middle-distillate yield but burns more expensive hydrogen. This scatter places every operating sample in that trade-off space, with bubble size proportional to dollar margin so richer points read bigger. The dashed amber curve traces the Pareto frontier, the locus of operating points where you cannot get more conversion without paying more hydrogen. Cyan circles are non-frontier samples and amber-filled circles are Pareto-efficient ones. The cyan crosshair is the current operating point and the amber diamond is the MINLP optimum — typically sitting on the frontier where the marginal hydrogen cost equals the marginal product value.",
    formulas: [
      {
        id: 'hcr-h2-correlation',
        label: 'HCR hydrogen consumption correlation',
        latex: 'H_2 = \\beta_0 + \\beta_1 X + \\beta_2 X^2 + \\beta_3 \\rho_{feed}',
        plain: 'H2 = β0 + β1·conversion + β2·conversion² + β3·feed_density',
        inputs: [
          { symbol: 'X', label: 'unit conversion', unit: '0–1', source: 'MINLP decision' },
          { symbol: 'ρ_feed', label: 'feed API density', unit: '°API', source: 'lab LIMS' },
          { symbol: 'β_k', label: 'fit coefficients', source: 'twin-validated regression' },
        ],
        output: { symbol: 'H_2', label: 'hydrogen consumption', unit: 'scf/bbl' },
        references: ['stochastic.md §3.B.12'],
      },
      {
        id: 'pareto-front',
        label: 'Pareto frontier (margin × H2 cost)',
        plain: 'F(λ) = max  margin(s) − λ · H2_cost(s)     parametric in λ',
        inputs: [
          { symbol: 'λ', label: 'H2 cost weight', unit: '$/scf' },
        ],
        output: { symbol: '{(X*, H2*)}', label: 'frontier set' },
        notes:
          'Sweep λ across [0, 2·spot_H2_price]. Bubble size proportional to $/bbl margin at the point.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Reformer ternary
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'yield-minlp:reformer-ternary',
    label: 'Reformer ternary',
    appSlug: 'yield-minlp',
    appLabel: 'Yield MINLP',
    explanation:
      "The catalytic reformer trades three things off against each other: severity (how hard you push the catalyst, proxied by weighted-average inlet temperature), octane (RON of the C5+ reformate), and hydrogen yield. Higher severity buys more octane and more hydrogen but costs C5+ liquid yield. The ternary plots each candidate operating point inside a triangle whose corners represent extreme weights toward each axis, and bubble size shows the dollar-per-barrel margin at that point. The amber bubble is the MINLP optimum and the cyan one is the current operating point; the table beneath spells out the severity, octane, and hydrogen mix and the margin for each. The optimum typically sits where the marginal value of extra octane and hydrogen equals the marginal cost of lost C5+ liquid.",
    formulas: [
      {
        id: 'wait',
        label: 'Weighted-average inlet temperature (WAIT)',
        latex: 'WAIT = \\sum_b w_b T_b\\,\\Big/ \\sum_b w_b',
        plain: 'WAIT = Σ bed_weight·Tb / Σ bed_weight',
        inputs: [
          { symbol: 'T_b', label: 'bed inlet temperature', unit: '°F', source: 'PI: U:RFR:BED_T_b' },
          { symbol: 'w_b', label: 'bed catalyst weight', unit: 'lb', source: 'unit registry' },
        ],
        output: { symbol: 'WAIT', label: 'severity proxy', unit: '°F' },
      },
      {
        id: 'octane-tradeoff',
        label: 'RON-yield-H2 trade-off (semi-empirical)',
        plain: 'RON = γ0 + γ1·WAIT − γ2/LHSV;  yield_C5+ = δ0 − δ1·WAIT;  H2 = ε0 + ε1·WAIT',
        inputs: [
          { symbol: 'WAIT', label: 'severity', unit: '°F' },
          { symbol: 'LHSV', label: 'space velocity', unit: 'h⁻¹', source: 'PI: U:RFR:LHSV' },
        ],
        output: { symbol: '(RON, Y_C5+, H2)', label: 'three-axis tradeoff' },
        notes:
          'Plotted as a ternary; bubble size = $/bbl margin. The MINLP optimum lies on the highest-margin level set.',
        references: ['stochastic.md §3.B.13', 'Antos & Aitani 2004 §5'],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Branch & bound
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'yield-minlp:branch-bound',
    label: 'Branch-and-bound',
    appSlug: 'yield-minlp',
    appLabel: 'Yield MINLP',
    explanation:
      "This is a peek inside the solver itself. On the left is the branch-and-bound tree — every circle is a subproblem the solver opened by branching on a binary or a nonconvex term, and the colour tells you whether that node is still open, was fathomed because its bound was worse than the incumbent, was pruned as infeasible, or holds the current best feasible solution (the incumbent). On the right is the bound trail showing the upper bound (best feasible margin found, in amber) and the lower bound (best LP relaxation across open nodes, in cyan dashed) closing toward each other over wall-clock time. The shaded area between them is the optimality gap; when it shrinks under the target tolerance the solver stops. The header readout shows the current gap and incumbent.",
    formulas: [
      {
        id: 'spatial-branching',
        label: 'Spatial branching rule (BARON)',
        plain: 'split (x_L, x_U) at x_split = ½(x_L + x_U) if violation > ε on a nonconvex term',
        inputs: [
          { symbol: 'x_L, x_U', label: 'variable bounds at node', source: 'B&B node state' },
          { symbol: 'ε', label: 'violation tolerance', source: 'solver config' },
        ],
        output: { symbol: '(child_L, child_U)', label: 'two child nodes' },
        notes: 'Used for the bilinear / polynomial / sigmoid terms above.',
        references: ['Tawarmalani & Sahinidis 2004, BARON'],
      },
      {
        id: 'bound-progression',
        label: 'Lower / upper bound trail',
        plain: 'LB(t) = max LP-relax across open nodes;  UB(t) = best feasible found by t',
        inputs: [
          { symbol: 't', label: 'wall-clock', unit: 's' },
        ],
        output: { symbol: '(LB,UB)(t)', label: 'bound pair', unit: '$/d' },
      },
      {
        id: 'fathom',
        label: 'Node fathoming',
        plain: 'fathom node n if LB_n ≥ UB_global − tol',
        inputs: [
          { symbol: 'LB_n', label: 'node lower bound', unit: '$/d' },
          { symbol: 'UB_global', label: 'incumbent', unit: '$/d' },
        ],
        output: { symbol: 'pruned_n', label: 'fathomed flag', unit: 'bool' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Integer decisions
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'yield-minlp:integer-decisions',
    label: 'Active integer decisions',
    appSlug: 'yield-minlp',
    appLabel: 'Yield MINLP',
    explanation:
      "MINLPs differ from pure LPs because they include yes/no choices — which yield regime is active, whether a recycle pump is running, which catalyst grade is loaded — and the solver has to commit to one value of each. This panel lists every binary or categorical decision the optimum landed on, with green pills for the ones that came back on and grey pills for the ones it shut off. Each row also carries a one-line reason explaining why the solver picked that value, usually tied back to the dominant economic driver. Operators use this list as the executable summary of the run — it is the shortlist of discrete moves the rest of the optimisation is conditioned on.",
    formulas: [
      {
        id: 'regime-binary',
        label: 'Regime / mode binary',
        plain: 'z_r ∈ {0,1}, Σ_r z_r = 1   (exactly one yield regime active)',
        inputs: [
          { symbol: 'z_r', label: 'regime indicator', unit: 'bool', source: 'MINLP binary' },
        ],
        output: { symbol: 'mode*', label: 'selected regime' },
        notes: 'SOS1 in Pyomo. Disjunctive yield polynomials switch on this set.',
      },
      {
        id: 'recycle-on-off',
        label: 'Recycle on/off + minimum-flow logic',
        plain: 'F_recycle ≥ F_min · z_recycle;  F_recycle ≤ F_max · z_recycle',
        inputs: [
          { symbol: 'F_recycle', label: 'recycle flow', unit: 'bbl/d', source: 'continuous' },
          { symbol: 'z_recycle', label: 'recycle on flag', unit: 'bool', source: 'binary' },
          { symbol: 'F_min, F_max', label: 'pump turn-down / max', unit: 'bbl/d', source: 'unit registry' },
        ],
        output: { symbol: '(F_recycle, z_recycle)', label: 'recycle decision' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Tornado
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'yield-minlp:tornado',
    label: 'Sensitivity tornado',
    appSlug: 'yield-minlp',
    appLabel: 'Yield MINLP',
    explanation:
      "The yield polynomials behind the optimiser are fitted from twin data and every coefficient has confidence interval around it. This tornado answers the question: if any one coefficient drifts within its uncertainty band, how much does the optimal margin move? Each row is one re-solve of the full MINLP with that coefficient perturbed up and down, leaving everything else at base. Amber bars to the right are coefficients where the objective increases when they move up; cyan bars to the left are coefficients that pull margin down. Rows are sorted by the larger of the two swings, top eight only. The longer the bar, the more attention that fit deserves in the next model retraining cycle.",
    formulas: [
      {
        id: 'one-at-a-time',
        label: 'One-at-a-time sensitivity',
        plain: 'Δ_i = Z*(α_i + Δα_i) − Z*(α_i)   with all other α held at base',
        inputs: [
          { symbol: 'α_i', label: 'nonlinear coefficient', source: 'SQL fit catalog' },
          { symbol: 'Δα_i', label: 'perturbation (±1σ from CI)', source: 'fit covariance' },
        ],
        output: { symbol: 'Δ_i', label: 'objective swing', unit: '$/d' },
        notes:
          'Each row is a re-solve of the MINLP with one coefficient perturbed. Rendered as left/right bars from the baseline.',
      },
      {
        id: 'sort-rule',
        label: 'Tornado ordering',
        plain: 'sort by max(|Δ⁺|, |Δ⁻|) descending; show top 8',
        inputs: [{ symbol: 'Δ⁺, Δ⁻', label: 'positive / negative swing', unit: '$/d' }],
        output: { symbol: 'rows', label: 'rendered list' },
      },
    ],
  },
];
