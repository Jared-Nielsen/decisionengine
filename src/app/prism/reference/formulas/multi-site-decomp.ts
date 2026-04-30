// =============================================================================
// Multi-Site Lagrangian Decomposition  (formula catalog)
//
// vizId scheme: `multi-site-decomp:<viz-slug>`. Seven prototype sections:
//
//   1. kpi-strip            — top KPI tiles (gap, iterations, total margin…)
//   2. site-footprint       — CONUS map of seven sites
//   3. master-sub-schematic — master ↔ subproblem hub-and-spoke schematic
//   4. coordination-iterates— upper / lower bound trail across iterations
//   5. site-solution-table  — per-site decision summary table
//   6. multiplier-evolution — Lagrangian multipliers over iterations
//   7. allocation-sankey    — site → pool → site allocation Sankey
//
// Math grounded in SRD §3.F.38 (Lagrangian relaxation for multi-site coord)
// and the Bertsekas / Wolsey duality references.
// =============================================================================
import type { VizFormulaSet } from '../types';

export const multiSiteDecompFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-site-decomp:kpi-strip',
    label: 'Decomposition KPI strip',
    appSlug: 'multi-site-decomp',
    appLabel: 'Multi-Site Decomp',
    explanation:
      "These six tiles summarise where the coordinator stands right now across the seven-refinery footprint. The headline is footprint margin in dollars per day — the sum of every site's contribution under the current allocation. Next to it the duality gap shows how close the master upper bound and Lagrangian lower bound have converged; once it falls under one percent the solve is considered closed. The iteration counter and step-size tile let you see how aggressively multipliers are still moving. Each card carries a small sparkline so you can read the trajectory at a glance, with a status pip that turns green when the metric is healthy and amber or red when it is not.",
    formulas: [
      {
        id: 'duality-gap',
        label: 'Duality gap',
        plain: 'gap = (UB − LB) / |UB|',
        inputs: [
          { symbol: 'UB', label: 'best primal feasible', unit: '$/d', source: 'master / heuristic recovery' },
          { symbol: 'LB', label: 'Lagrangian dual bound', unit: '$/d', source: 'subproblems' },
        ],
        output: { symbol: 'gap', label: 'duality gap', unit: '%' },
        notes: 'Closes monotonically as multipliers stabilise; target 1% per SRD §6.',
      },
      {
        id: 'total-margin',
        label: 'Footprint margin',
        plain: 'Π_total = Σ_s Π_s    where Π_s is the per-site contribution',
        inputs: [
          { symbol: 'Π_s', label: 'site contribution', unit: '$/d', source: 'subproblem solution' },
        ],
        output: { symbol: 'Π_total', label: 'footprint margin', unit: '$/d' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Site footprint
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-site-decomp:site-footprint',
    label: 'Site footprint map',
    appSlug: 'multi-site-decomp',
    appLabel: 'Multi-Site Decomp',
    explanation:
      "This is the geographic view of the seven-refinery network. Each site is plotted on a CONUS map at its real latitude and longitude, with two concentric rings: the outer purple ring is constrained capacity and the inner amber ring is the current flow being assigned by the master. The curved arcs between sites are the inter-site exchanges of crude, hydrogen, products, and jet, with thicker arcs carrying more barrels per day. Colour on the arcs encodes which resource is moving so you can scan the picture and see, for example, where crude is being swapped versus where finished product is being shuttled. It is the spatial counterpart to the schematic — same coupling, drawn on the map.",
    formulas: [
      {
        id: 'equirectangular-projection',
        label: 'Equirectangular pixel projection',
        plain: 'x_px = (lon − lon_min) / (lon_max − lon_min) · W;  y_px = (lat_max − lat) / (lat_max − lat_min) · H',
        inputs: [
          { symbol: 'lon, lat', label: 'site coordinates', unit: 'deg', source: 'asset registry' },
        ],
        output: { symbol: '(x_px, y_px)', label: 'pixel position' },
        notes:
          'Coarse projection adequate for a continental-scale map; not a true geodesic projection.',
      },
      {
        id: 'site-margin-tint',
        label: 'Site margin tint',
        plain: 'tint = lerp(slate, amber, rose, (Π_s − Π_min) / (Π_max − Π_min))',
        inputs: [
          { symbol: 'Π_s', label: 'site $/d', unit: '$/d' },
        ],
        output: { symbol: 'rgb', label: 'marker fill' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Master ↔ subproblem schematic
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-site-decomp:master-sub-schematic',
    label: 'Master ↔ subproblem schematic',
    appSlug: 'multi-site-decomp',
    appLabel: 'Multi-Site Decomp',
    explanation:
      "This hub-and-spoke diagram is the architecture of the decomposition. The amber master sits in the centre and each spoke is one of the seven site subproblems. Two arrows run along every spoke: an amber arrow carrying transfer prices down from the master and a cyan arrow carrying dual responses — proposed exchange volumes — back up. The numbers on each arrow are the live values being passed in the current iteration. A small green pip on a site node means that site's subproblem has converged at the present multipliers; an amber outline means it is still updating. Together this shows the conversation that produces a globally consistent allocation without a single monolithic solve.",
    formulas: [
      {
        id: 'lagrangian',
        label: 'Lagrangian relaxation',
        latex: 'L(x,\\lambda) = \\sum_s f_s(x_s) + \\lambda^\\top \\Big(\\sum_s A_s x_s - b\\Big)',
        plain: 'L(x, λ) = Σ_s f_s(x_s) + λᵀ ( Σ_s A_s · x_s − b )',
        inputs: [
          { symbol: 'f_s', label: 'site objective', unit: '$/d', source: 'site model' },
          { symbol: 'A_s, b', label: 'inter-site coupling rows / RHS', source: 'central model' },
          { symbol: 'λ', label: 'Lagrange multipliers', unit: '$/(unit · d)', source: 'master update' },
        ],
        output: { symbol: 'L', label: 'Lagrangian', unit: '$/d' },
        references: ['stochastic.md §3.F.38', 'Bertsekas 1999 §6.1'],
      },
      {
        id: 'subproblem',
        label: 'Site subproblem',
        plain: 'φ_s(λ) = max_{x_s ∈ X_s} { f_s(x_s) − λᵀ A_s x_s }',
        inputs: [
          { symbol: 'X_s', label: 'site-local feasible set', source: 'site LP/MILP' },
        ],
        output: { symbol: 'φ_s(λ)', label: 'subproblem value', unit: '$/d' },
        notes: 'Solved in parallel across sites for each λ iterate.',
      },
      {
        id: 'master-bound',
        label: 'Master dual bound',
        plain: 'ψ(λ) = Σ_s φ_s(λ) + λᵀ b      (≥ primal optimum for relaxed coupling)',
        inputs: [{ symbol: 'φ_s, λ, b', label: 'subproblem returns + dual + RHS' }],
        output: { symbol: 'ψ(λ)', label: 'dual bound', unit: '$/d' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Coordination iterates
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-site-decomp:coordination-iterates',
    label: 'Coordination iterates — bound chart',
    appSlug: 'multi-site-decomp',
    appLabel: 'Multi-Site Decomp',
    explanation:
      "This chart traces the convergence of the decomposition iteration by iteration. The amber line is the master's relaxed upper bound — it can only come down as the multipliers tighten. The cyan line is the best feasible primal solution recovered so far — it can only go up. The shaded amber strip between them is the duality gap; you watch it pinch closed across iterations until the stop tolerance is hit. The end-cap labels show the final dollar values both lines settled at, and the badge in the corner reports the closed gap. If the lines fail to pinch, the run was terminated by the iteration cap rather than by convergence.",
    formulas: [
      {
        id: 'subgradient-update',
        label: 'Subgradient multiplier update',
        latex: '\\lambda^{k+1} = \\big[\\lambda^k + \\alpha_k \\big(\\sum_s A_s x_s^k - b\\big)\\big]_+',
        plain: 'λ^(k+1) = max(0, λ^k + α_k · (Σ A x^k − b))   (sign per inequality)',
        inputs: [
          { symbol: 'α_k', label: 'step size', source: 'engine config (1/k or Polyak)' },
          { symbol: 'x_s^k', label: 'subproblem solution at iter k', source: 'subproblems' },
        ],
        output: { symbol: 'λ^(k+1)', label: 'next-iter multipliers', unit: '$/(unit · d)' },
        references: ['Bertsekas 1999 §6.3'],
      },
      {
        id: 'best-bound-trail',
        label: 'Best-bound trail',
        plain: 'LB_k = max_{j ≤ k} ψ(λ^j);  UB_k = min_{j ≤ k} primal feasible value',
        inputs: [
          { symbol: 'ψ(λ^j)', label: 'dual values', unit: '$/d' },
        ],
        output: { symbol: '(LB_k, UB_k)', label: 'monotone bounds', unit: '$/d' },
      },
      {
        id: 'stop-criterion',
        label: 'Stop criterion',
        plain: 'stop ⇔ (UB_k − LB_k)/|UB_k| < gap_tol  OR  k ≥ K_max',
        inputs: [
          { symbol: 'gap_tol', label: 'gap tolerance', source: 'engine config (1% default)' },
          { symbol: 'K_max', label: 'iteration cap', source: 'engine config' },
        ],
        output: { symbol: 'stop_k', label: 'termination flag', unit: 'bool' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Site solution table
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-site-decomp:site-solution-table',
    label: 'Per-site solution table',
    appSlug: 'multi-site-decomp',
    appLabel: 'Multi-Site Decomp',
    explanation:
      "This table is the per-site readout from the converged decomposition. Each row is one of the seven refineries, with its slate dollars per barrel, its throughput in thousand barrels per day, the volume it is sending out and receiving in across the inter-site links, the dual price it is seeing on the shared resources, and the iteration at which its subproblem stabilised. Inline mini-bars give you a quick visual scale on throughput and dual price so the largest movers stand out. Reading sent versus received tells you which sites are net suppliers and which are net consumers under the global solution. Sites that converged earlier are typically the easier subproblems with tight local feasibility.",
    formulas: [
      {
        id: 'site-throughput',
        label: 'Site charge / throughput',
        plain: 'Q_s = Σ_u q_{u,s}',
        inputs: [
          { symbol: 'q_{u,s}', label: 'unit charge at site s', unit: 'bbl/d', source: 'subproblem solution' },
        ],
        output: { symbol: 'Q_s', label: 'site throughput', unit: 'bbl/d' },
      },
      {
        id: 'inter-site-flow',
        label: 'Inter-site exchange',
        plain: 'F_{s→s′} = pipeline / barge flow s → s′    (coupling variable)',
        inputs: [
          { symbol: 'F_{s→s′}', label: 'arc flow', unit: 'bbl/d', source: 'master coupling row' },
        ],
        output: { symbol: 'F_{s→s′}', label: 'exchange', unit: 'bbl/d' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Multiplier evolution
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-site-decomp:multiplier-evolution',
    label: 'Lagrangian-multiplier evolution',
    appSlug: 'multi-site-decomp',
    appLabel: 'Multi-Site Decomp',
    explanation:
      "Each line on this chart is one Lagrangian multiplier — the implicit transfer price the master is proposing for a shared resource — plotted against iteration. There is a series for crude, hydrogen, products, and jet, in the same colour palette used everywhere else in the page. Early on the lines swing as the master searches for prices that clear the cross-site coupling; as iterations progress they settle into stable values, which is the economic signal that the per-site solutions are mutually consistent. The legend shows the final dollar value each multiplier converged to. Stable lines are good news — moving lines mean the network is still rebalancing.",
    formulas: [
      {
        id: 'multiplier-trajectory',
        label: 'Multiplier trajectory per coupling',
        plain: 'λ_i(k)    plotted vs iteration k for each coupling i',
        inputs: [
          { symbol: 'λ_i', label: 'multiplier on coupling row i', unit: '$/(unit · d)', source: 'master subgradient' },
        ],
        output: { symbol: 'series_i(k)', label: 'plotted line' },
      },
      {
        id: 'multiplier-economic-meaning',
        label: 'Economic interpretation',
        plain: 'λ_i = implicit transfer price for inter-site exchange row i (e.g. crude swap, product trade)',
        inputs: [{ symbol: 'λ_i', label: 'multiplier', unit: '$/bbl' }],
        output: { symbol: 'transfer_price_i', label: 'shadow exchange rate', unit: '$/bbl' },
        notes:
          'When λ_i stabilises, the per-site solutions are mutually consistent at that transfer price — the economic meaning of dual convergence.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Allocation sankey
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'multi-site-decomp:allocation-sankey',
    label: 'Allocation flow Sankey',
    appSlug: 'multi-site-decomp',
    appLabel: 'Multi-Site Decomp',
    explanation:
      "The Sankey shows how barrels flow from source refineries through shared pools to receiving refineries under the coordinated solution. The left column is the sites that are net suppliers, the middle column is the shared resource pools — crude, hydrogen, products, jet — and the right column is the sites that are net consumers. Strip width is barrels per day, and strip colour is the resource being moved, so a fat amber band is a big crude swap and a thin cyan band is a small product trade. The header tiles report the total volume reallocated and the cross-site margin uplift in dollars per barrel against the siloed solve. This is the pay-off picture: the dollars that only show up because the sites coordinated.",
    formulas: [
      {
        id: 'three-column-flow',
        label: 'Source-pool-sink decomposition',
        plain: 'flow_{s→k→s′} = decomposed inter-site allocation through hub pool k',
        inputs: [
          { symbol: 'flow_{s→k}', label: 'site-out to pool', unit: 'bbl/d', source: 'master solution' },
          { symbol: 'flow_{k→s′}', label: 'pool to site-in', unit: 'bbl/d', source: 'master solution' },
        ],
        output: { symbol: 'flow_{s→k→s′}', label: 'three-column arc', unit: 'bbl/d' },
      },
      {
        id: 'arc-conservation',
        label: 'Pool-conservation invariant',
        plain: 'Σ_s flow_{s→k} = Σ_{s′} flow_{k→s′}    ∀ pool k',
        inputs: [],
        output: { symbol: 'res_k', label: 'pool imbalance', unit: 'bbl/d' },
        notes: 'Sankey is rendered only if invariant holds within numerical tolerance (1e-3 bbl/d).',
      },
    ],
  },
];
