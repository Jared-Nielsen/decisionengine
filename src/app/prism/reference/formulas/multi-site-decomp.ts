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
