// =============================================================================
// Margin Monte Carlo & VaR  (formula catalog)
//
// vizId scheme: `margin-montecarlo:<viz-slug>`. Seven prototype sections:
//
//   1. kpi-strip          — top KPI tiles (mean, P10/50/90, VaR, CVaR…)
//   2. margin-histogram   — margin distribution histogram
//   3. cdf                — empirical CDF + VaR / CVaR markers
//   4. correlation-heatmap— price-input correlation matrix
//   5. tornado            — sensitivity tornado on inputs
//   6. percentile-cards   — percentile snapshot cards
//   7. convergence        — running-mean / running-VaR convergence plot
//
// Math grounded in SRD §3.D.26–30 (Monte Carlo + VaR / CVaR + stress) and the
// standard Glasserman / Hull risk-quantification references.
// =============================================================================
import type { VizFormulaSet } from '../types';

export const marginMonteCarloFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. KPI strip
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-montecarlo:kpi-strip',
    label: 'Monte Carlo KPI strip',
    appSlug: 'margin-montecarlo',
    appLabel: 'Margin Monte Carlo',
    formulas: [
      {
        id: 'expected-margin',
        label: 'Expected margin',
        latex: 'E[M] = \\frac{1}{N}\\sum_{i=1}^{N} M_i',
        plain: 'mean_margin = (1/N) Σ M_i',
        inputs: [
          { symbol: 'M_i', label: 'margin in path i', unit: '$/bbl', source: 'LP re-evaluation under price draw' },
          { symbol: 'N', label: 'path count', source: 'engine config (10k–100k)' },
        ],
        output: { symbol: 'E[M]', label: 'mean margin', unit: '$/bbl' },
        references: ['stochastic.md §3.D.26'],
      },
      {
        id: 'prob-loss',
        label: 'Probability of loss',
        plain: 'P(loss) = (1/N) Σ 1{ M_i < 0 }',
        inputs: [{ symbol: 'M_i', label: 'margin', unit: '$/bbl' }],
        output: { symbol: 'P_loss', label: 'P(margin < 0)', unit: '0–1' },
        notes: 'KPI tile tone: ok < 2%, warn 2–5%, danger > 5%.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Margin histogram
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-montecarlo:margin-histogram',
    label: 'Margin histogram',
    appSlug: 'margin-montecarlo',
    appLabel: 'Margin Monte Carlo',
    formulas: [
      {
        id: 'bin-assignment',
        label: 'Histogram bin assignment',
        plain: 'bin_i = ⌊ (M_i − M_min) / w ⌋    where w = (M_max − M_min) / B',
        inputs: [
          { symbol: 'M_i', label: 'sample margin', unit: '$/bbl' },
          { symbol: 'M_min, M_max', label: 'data range', unit: '$/bbl' },
          { symbol: 'B', label: 'bin count', source: 'render config (60 default)' },
        ],
        output: { symbol: 'bin_i', label: 'bin index', unit: 'int' },
      },
      {
        id: 'bin-density',
        label: 'Density per bin',
        plain: 'density_b = count_b / (N · w)',
        inputs: [
          { symbol: 'count_b', label: 'samples in bin', source: 'histogram' },
          { symbol: 'w', label: 'bin width', unit: '$/bbl' },
        ],
        output: { symbol: 'density_b', label: 'PDF estimate', unit: '1/($/bbl)' },
      },
      {
        id: 'mean-stddev',
        label: 'Sample mean / SD overlays',
        plain: 'μ = (1/N) Σ M_i;  σ = √( (1/(N−1)) Σ (M_i − μ)² )',
        inputs: [{ symbol: 'M_i', label: 'samples', unit: '$/bbl' }],
        output: { symbol: '(μ, σ)', label: 'sample statistics', unit: '$/bbl' },
        notes: 'Drawn as the headline μ marker plus ±σ shaded band.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. CDF
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-montecarlo:cdf',
    label: 'Cumulative distribution + VaR / CVaR',
    appSlug: 'margin-montecarlo',
    appLabel: 'Margin Monte Carlo',
    formulas: [
      {
        id: 'empirical-cdf',
        label: 'Empirical CDF',
        latex: '\\hat F(m) = \\frac{1}{N}\\sum_{i=1}^{N} \\mathbf{1}\\{M_i \\le m\\}',
        plain: 'F(m) = (1/N) · #{ i : M_i ≤ m }',
        inputs: [{ symbol: 'M_i', label: 'sorted samples', unit: '$/bbl' }],
        output: { symbol: 'F̂(m)', label: 'empirical CDF', unit: '0–1' },
      },
      {
        id: 'var',
        label: 'Value-at-Risk (loss convention)',
        plain: 'VaR_α = − F̂⁻¹(1 − α)    on the loss side (m below mean)',
        inputs: [
          { symbol: 'α', label: 'confidence level', unit: '0–1', source: 'risk policy (0.95 default)' },
        ],
        output: { symbol: 'VaR_α', label: 'value-at-risk', unit: '$/bbl' },
        references: ['stochastic.md §3.D.28'],
      },
      {
        id: 'cvar',
        label: 'Conditional VaR / Expected Shortfall',
        latex: 'CVaR_\\alpha = -\\frac{1}{1-\\alpha}\\int_0^{1-\\alpha} F^{-1}(u)\\,du',
        plain: 'CVaR_α = mean of the worst (1−α) fraction of outcomes',
        inputs: [
          { symbol: 'α', label: 'confidence', unit: '0–1' },
        ],
        output: { symbol: 'CVaR_α', label: 'tail-mean loss', unit: '$/bbl' },
        notes: 'CVaR is coherent (subadditive); preferred over VaR for capital allocation.',
        references: ['Rockafellar & Uryasev 2000; Hull 2018 §22'],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Correlation heatmap
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-montecarlo:correlation-heatmap',
    label: 'Input correlation heatmap',
    appSlug: 'margin-montecarlo',
    appLabel: 'Margin Monte Carlo',
    formulas: [
      {
        id: 'pearson',
        label: 'Pearson correlation',
        latex: '\\rho_{ij} = \\frac{\\mathrm{Cov}(X_i,X_j)}{\\sigma_i\\sigma_j}',
        plain: 'ρ = Cov(X,Y) / (σ_X · σ_Y)',
        inputs: [
          { symbol: 'X_i', label: 'price series i', unit: '$/bbl', source: 'Argus / Platts history' },
        ],
        output: { symbol: 'ρ_{ij}', label: 'correlation', unit: '−1…1' },
      },
      {
        id: 'rank-correlation',
        label: 'Spearman rank correlation (copula input)',
        plain: 'ρ_S = ρ_Pearson( rank(X), rank(Y) )',
        inputs: [{ symbol: 'X, Y', label: 'price series' }],
        output: { symbol: 'ρ_S', label: 'rank correlation' },
        notes:
          'Rank correlation drives the Gaussian copula in the scenario generator (see crude-stochastic price-distributions).',
      },
      {
        id: 'cell-color',
        label: 'Diverging colour scale',
        plain: 'tint = lerp(rose, slate, cyan, (ρ + 1) / 2)',
        inputs: [{ symbol: 'ρ', label: 'correlation', unit: '−1…1' }],
        output: { symbol: 'rgb', label: 'cell tint' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Tornado
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-montecarlo:tornado',
    label: 'Sensitivity tornado',
    appSlug: 'margin-montecarlo',
    appLabel: 'Margin Monte Carlo',
    formulas: [
      {
        id: 'one-at-a-time-sensitivity',
        label: 'One-at-a-time price sensitivity',
        plain: 'Δ_k = E[M | X_k = μ_k + σ_k] − E[M | X_k = μ_k − σ_k]',
        inputs: [
          { symbol: 'X_k', label: 'input variable k', source: 'Argus / Platts feed or distribution' },
          { symbol: 'μ_k, σ_k', label: 'mean / SD of input', source: 'fitted distribution' },
        ],
        output: { symbol: 'Δ_k', label: 'tornado swing', unit: '$/bbl' },
        notes:
          'Implemented by re-running the LP with X_k held at its ±1σ values while everything else is held at the mean. Approximation since LP recourse is not strictly linear.',
      },
      {
        id: 'sobol-index',
        label: 'Sobol total-effect index (alternative)',
        plain: 'S_T_k = E[ Var(M | X_{−k}) ] / Var(M)',
        inputs: [
          { symbol: 'M', label: 'output margin', unit: '$/bbl' },
          { symbol: 'X_{−k}', label: 'all inputs except k', source: 'simulator' },
        ],
        output: { symbol: 'S_T_k', label: 'total-effect Sobol', unit: '0–1' },
        notes: 'Available as an alternative ranking when the engine sample budget allows ~50k Sobol-pair runs.',
        references: ['Saltelli et al. 2008'],
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Percentile cards
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-montecarlo:percentile-cards',
    label: 'Percentile cards',
    appSlug: 'margin-montecarlo',
    appLabel: 'Margin Monte Carlo',
    formulas: [
      {
        id: 'percentile',
        label: 'Sample percentile',
        plain: 'P_q = M_(⌈qN⌉)   from sorted samples (linear-interp variant available)',
        inputs: [
          { symbol: 'q', label: 'quantile level', unit: '0–1' },
          { symbol: 'M_(k)', label: 'k-th order statistic', unit: '$/bbl' },
        ],
        output: { symbol: 'P_q', label: 'q-quantile', unit: '$/bbl' },
        notes: 'Cards show P10 / P50 / P90 by default plus VaR / CVaR for governance review.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Convergence plot
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'margin-montecarlo:convergence',
    label: 'Convergence plot',
    appSlug: 'margin-montecarlo',
    appLabel: 'Margin Monte Carlo',
    formulas: [
      {
        id: 'running-mean',
        label: 'Running sample mean',
        latex: '\\bar M_n = \\frac{1}{n}\\sum_{i=1}^{n} M_i',
        plain: 'mean_n = (1/n) Σ_{i≤n} M_i',
        inputs: [{ symbol: 'M_i', label: 'sample', unit: '$/bbl' }],
        output: { symbol: 'mean_n', label: 'running mean', unit: '$/bbl' },
      },
      {
        id: 'mc-stderr',
        label: 'Monte Carlo standard error',
        plain: 'SE_n = σ_n / √n',
        inputs: [
          { symbol: 'σ_n', label: 'running SD', unit: '$/bbl' },
        ],
        output: { symbol: 'SE_n', label: 'standard error', unit: '$/bbl' },
        notes:
          'Drawn as the shaded band around the running mean; the band shrinks as 1/√n. Stop criterion: SE_n < 0.5% of mean.',
        references: ['Glasserman 2004 §1.2'],
      },
      {
        id: 'variance-explained',
        label: 'Scenario-coverage variance explained',
        plain: 'EV(N) = Var( mean_N ) / Var( mean_∞ )    (relative to 100k-path reference)',
        inputs: [{ symbol: 'mean_N', label: 'running mean at N', source: 'simulator' }],
        output: { symbol: 'EV', label: 'variance explained', unit: '0–1' },
        references: ['stochastic.md §6 (scenario coverage KPI)'],
      },
    ],
  },
];
