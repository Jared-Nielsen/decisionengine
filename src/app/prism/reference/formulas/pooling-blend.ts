// =============================================================================
// Pooling Problem — Recursive Blending  (formula catalog)
//
// vizId scheme: `pooling-blend:<viz-slug>`. Seven sections in the prototype
// map to:
//
//   1. kpi-strip            — top KPI tiles
//   2. flow-network         — Source → Pool → Product Sankey/network
//   3. quality-propagation  — quality-mass propagation through pools
//   4. recipe-stack         — per-product blend recipe stacked bars
//   5. recursion-convergence— quality recursion residual decay
//   6. bilinear-residual    — bilinear (q · v) constraint slack
//   7. spec-compliance      — product spec scorecard
//
// Math grounded in Haverly's pooling problem and the standard recursive-LP
// approach (Aspen PIMS, Honeywell BlendOpt). SRD §3.A.5 names this app.
// =============================================================================
import type { VizFormulaSet } from '../types';

export const poolingBlendFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'pooling-blend:kpi-strip',
    label: 'Pooling KPI strip',
    appSlug: 'pooling-blend',
    appLabel: 'Pooling Blend',
    formulas: [
      {
        id: 'giveaway',
        label: 'Quality give-away',
        latex: 'GA_q = \\sum_p (Q_{p,q} - \\overline Q_{p,q})\\cdot V_p',
        plain: 'giveaway = Σ (achieved_quality − spec_min) · product_volume   (per quality)',
        inputs: [
          { symbol: 'Q_{p,q}', label: 'product quality', unit: 'RON / RVP / ppm', source: 'lab analyzer + recursion' },
          { symbol: 'overline Q', label: 'spec floor', unit: 'native', source: 'product spec table' },
          { symbol: 'V_p', label: 'product volume', unit: 'bbl/d', source: 'LP solution' },
        ],
        output: { symbol: 'GA_q', label: 'give-away', unit: '$/d' },
        notes:
          'Multiplied by quality-marginal price to convert to $/d. Used as the headline KPI: zero give-away ⇒ recipe is exactly on spec.',
      },
      {
        id: 'objective',
        label: 'Pooling objective',
        latex: 'max\\; \\sum_p \\pi_p V_p - \\sum_s c_s S_s',
        plain: 'max  Σ price·product − Σ cost·source',
        inputs: [
          { symbol: 'π_p', label: 'product realisation', unit: '$/bbl', source: 'Argus / Platts' },
          { symbol: 'S_s', label: 'source draw', unit: 'bbl/d', source: 'LP decision' },
          { symbol: 'c_s', label: 'source landed cost', unit: '$/bbl', source: 'crude scheduler' },
        ],
        output: { symbol: 'Z*', label: 'pooling profit', unit: '$/d' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Source → Pool → Product flow network
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'pooling-blend:flow-network',
    label: 'Source → Pool → Product network',
    appSlug: 'pooling-blend',
    appLabel: 'Pooling Blend',
    formulas: [
      {
        id: 'mass-balance',
        label: 'Pool mass balance',
        latex: '\\sum_s f_{s,k} = \\sum_p g_{k,p} \\;\\;\\forall k',
        plain: 'Σ inflow_to_pool = Σ outflow_from_pool   (per pool k)',
        inputs: [
          { symbol: 'f_{s,k}', label: 'flow source→pool', unit: 'bbl/d', source: 'LP decision' },
          { symbol: 'g_{k,p}', label: 'flow pool→product', unit: 'bbl/d', source: 'LP decision' },
        ],
        output: { symbol: 'M_k', label: 'pool throughput', unit: 'bbl/d' },
        notes: 'Standard Haverly P-formulation balance.',
        references: ['Haverly 1978, "Studies of the behavior of recursion for the pooling problem"'],
      },
      {
        id: 'arc-width',
        label: 'Sankey arc width',
        plain: 'width_arc = max(2, scale · |flow|)',
        inputs: [
          { symbol: 'flow', label: 'arc throughput', unit: 'bbl/d', source: 'LP solution' },
          { symbol: 'scale', label: 'pixel-per-bbl factor', source: 'render config' },
        ],
        output: { symbol: 'width_arc', label: 'rendered width', unit: 'px' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Quality propagation
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'pooling-blend:quality-propagation',
    label: 'Quality propagation',
    appSlug: 'pooling-blend',
    appLabel: 'Pooling Blend',
    formulas: [
      {
        id: 'pool-quality',
        label: 'Mass-weighted pool quality (P-form)',
        latex: 'Q_{k,q} = \\frac{\\sum_s q_{s,q}\\, f_{s,k}}{\\sum_s f_{s,k}}',
        plain: 'pool_quality_q = Σ source_q · flow / Σ flow',
        inputs: [
          { symbol: 'q_{s,q}', label: 'source quality', unit: 'RON / RVP / ppm', source: 'lab LIMS' },
          { symbol: 'f_{s,k}', label: 'source→pool flow', unit: 'bbl/d', source: 'LP decision' },
        ],
        output: { symbol: 'Q_{k,q}', label: 'pool quality', unit: 'RON / RVP / ppm' },
        notes:
          'Linear blending in mass fraction is a simplification — for octane and RVP we use blending indices (e.g. RVP^1.25 then de-index after pooling).',
        references: ['stochastic.md §3.A.5', 'Audet et al. 2004 §2'],
      },
      {
        id: 'product-quality',
        label: 'Product quality from pools',
        latex: 'Q_{p,q} = \\frac{\\sum_k Q_{k,q}\\, g_{k,p}}{\\sum_k g_{k,p}}',
        plain: 'product_quality_q = Σ pool_quality · pool→product / Σ pool→product',
        inputs: [
          { symbol: 'Q_{k,q}', label: 'pool quality', unit: 'native' },
          { symbol: 'g_{k,p}', label: 'pool→product flow', unit: 'bbl/d', source: 'LP decision' },
        ],
        output: { symbol: 'Q_{p,q}', label: 'product quality', unit: 'native' },
      },
      {
        id: 'spec-constraint',
        label: 'Product spec constraint',
        plain: 'underline Q_{p,q} ≤ Q_{p,q} ≤ overline Q_{p,q}',
        inputs: [
          { symbol: 'underline Q', label: 'spec floor', source: 'product spec table' },
          { symbol: 'overline Q', label: 'spec ceiling', source: 'product spec table' },
        ],
        output: { symbol: 'feasible', label: 'within spec', unit: 'bool' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Recipe stack
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'pooling-blend:recipe-stack',
    label: 'Recipe stack (100% per product)',
    appSlug: 'pooling-blend',
    appLabel: 'Pooling Blend',
    formulas: [
      {
        id: 'recipe-fraction',
        label: 'Recipe component fraction',
        latex: 'r_{c,p} = \\frac{f_{c,p}}{\\sum_{c\'} f_{c\',p}}',
        plain: 'recipe% = component_flow / total_flow_to_product',
        inputs: [
          { symbol: 'f_{c,p}', label: 'component → product', unit: 'bbl/d', source: 'LP decision' },
        ],
        output: { symbol: 'r_{c,p}', label: 'recipe fraction', unit: '0–1' },
        notes: 'Stacked bars sum to 100%. Component = direct source or pool feed.',
      },
      {
        id: 'recipe-cost',
        label: 'Recipe-blended cost',
        plain: 'cost_p = Σ r_{c,p} · c_c',
        inputs: [
          { symbol: 'c_c', label: 'component cost', unit: '$/bbl', source: 'cost roll-up' },
        ],
        output: { symbol: 'cost_p', label: 'product blend cost', unit: '$/bbl' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Recursion convergence
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'pooling-blend:recursion-convergence',
    label: 'Recursion convergence',
    appSlug: 'pooling-blend',
    appLabel: 'Pooling Blend',
    formulas: [
      {
        id: 'recursion-step',
        label: 'Quality-recursion update (P-form linearisation)',
        latex: 'Q_{k,q}^{(t+1)} = \\frac{\\sum_s q_{s,q} f_{s,k}^{(t)}}{\\sum_s f_{s,k}^{(t)}}',
        plain: 'Q^(t+1) = recompute_pool_quality( flows^(t) )',
        inputs: [
          { symbol: 'f^{(t)}', label: 'flows from LP at iter t', unit: 'bbl/d', source: 'iterated LP' },
        ],
        output: { symbol: 'Q^(t+1)', label: 'next-iter pool quality', unit: 'native' },
        notes:
          'After each pass the LP is re-solved with Q^(t+1) substituted into the pool-quality coefficients. 3–8 passes is typical (SRD §3.A.5).',
        references: ['Haverly 1978; Audet 2004'],
      },
      {
        id: 'residual',
        label: 'Iteration residual',
        latex: 'r^{(t)} = \\max_{k,q}|Q^{(t+1)}_{k,q} - Q^{(t)}_{k,q}|',
        plain: 'residual = max | Q^(t+1) − Q^(t) |',
        inputs: [
          { symbol: 'Q^{(t)}', label: 'pool quality at iter t', source: 'recursion state' },
        ],
        output: { symbol: 'r^{(t)}', label: 'recursion residual', unit: 'native' },
      },
      {
        id: 'tolerance',
        label: 'Recursion stop test',
        plain: 'stop ⇔ r^(t) < tol  (tol = 1e-3 default)',
        inputs: [{ symbol: 'tol', label: 'recursion tolerance', source: 'engine config' }],
        output: { symbol: 'converged', label: 'is-converged', unit: 'bool' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Bilinear residual
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'pooling-blend:bilinear-residual',
    label: 'Bilinear residual',
    appSlug: 'pooling-blend',
    appLabel: 'Pooling Blend',
    formulas: [
      {
        id: 'bilinear-row',
        label: 'Bilinear pool-quality row (Q-form truth)',
        latex: '\\sum_s q_{s,q} f_{s,k} = Q_{k,q} \\sum_p g_{k,p}',
        plain: 'Σ source_q · in_flow = pool_quality · Σ out_flow',
        inputs: [
          { symbol: 'q_{s,q}', label: 'source quality', unit: 'native' },
          { symbol: 'f_{s,k}', label: 'in-flow', unit: 'bbl/d' },
          { symbol: 'Q_{k,q}', label: 'pool quality (var)', unit: 'native' },
          { symbol: 'g_{k,p}', label: 'out-flow', unit: 'bbl/d' },
        ],
        output: { symbol: 'res_q', label: 'bilinear LHS−RHS', unit: 'native·bbl/d' },
        notes:
          'In the recursive LP the right-hand-side Q is fixed at last iteration\'s value; the residual is non-zero until convergence.',
        references: ['Tawarmalani & Sahinidis 2002 §10.3'],
      },
      {
        id: 'mccormick-envelope',
        label: 'McCormick envelope (alternative tightening)',
        plain: 'Q·g ≥ Q^L g + Q g^L − Q^L g^L;  Q·g ≤ Q^U g + Q g^L − Q^U g^L  (and 2 mirrors)',
        inputs: [
          { symbol: 'Q^L, Q^U', label: 'quality bounds', unit: 'native' },
          { symbol: 'g^L', label: 'flow lower bound', unit: 'bbl/d' },
        ],
        output: { symbol: 'Qg', label: 'bilinear product (relaxed)', unit: 'native·bbl/d' },
        notes: 'Used when the recursive LP fails to converge; gives a global LP underestimator.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Spec compliance scorecard
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'pooling-blend:spec-compliance',
    label: 'Spec compliance scorecard',
    appSlug: 'pooling-blend',
    appLabel: 'Pooling Blend',
    formulas: [
      {
        id: 'compliance-margin',
        label: 'Compliance margin (per quality)',
        plain: 'margin_q = (Q_{p,q} − spec_min) / (spec_max − spec_min)',
        inputs: [
          { symbol: 'Q_{p,q}', label: 'achieved quality', unit: 'native' },
          { symbol: 'spec_min/max', label: 'spec window', unit: 'native', source: 'product spec table' },
        ],
        output: { symbol: 'margin_q', label: 'normalized margin', unit: '0–1' },
        notes: 'Negative margin ⇒ off-spec. Plotted as a green / amber / red traffic light.',
      },
      {
        id: 'reblend-prob',
        label: 'Reblend probability (analyzer noise)',
        latex: 'P_{reblend} = \\Pr(\\hat Q_{p,q} < \\overline Q_{p,q})',
        plain: 'P(reblend) = Φ((spec_min − Q) / σ_analyzer)',
        inputs: [
          { symbol: 'σ_analyzer', label: 'analyzer 1σ noise', unit: 'native', source: 'PI analyzer SD over 24h' },
          { symbol: 'Q_{p,q}', label: 'mean quality', unit: 'native' },
        ],
        output: { symbol: 'P_reblend', label: 'reblend prob.', unit: '0–1' },
        notes:
          'Drives the reblend-risk simulation listed in SRD §3.D.31; consumed by Blending & Offsites for tank-certification go/no-go.',
        references: ['stochastic.md §3.D.31'],
      },
    ],
  },
];
