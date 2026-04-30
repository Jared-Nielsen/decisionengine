// =============================================================================
// Solution Roadmap — formula catalog.
// vizId scheme: `solution-roadmap:<panel-slug>`.
// =============================================================================
import type { VizFormulaSet } from '../../types';

export const solutionRoadmapFormulas: VizFormulaSet[] = [
  {
    vizId: 'solution-roadmap:timeline',
    label: 'Time-phased canvas',
    appSlug: 'solution-roadmap',
    appLabel: 'Solution Roadmap',
    explanation:
      "Capability waves, milestones, and value markers laid out across PI 1–8. Wave swimlane bars are tinted by phase (cyan foundation, amber stochastic core, orange lenses, violet rollout, emerald sustain). Milestones are amber diamonds; value markers are emerald flags.",
    formulas: [
      {
        id: 'pi-x-mapping',
        label: 'PI to x-axis mapping',
        plain: 'x = padLeft + (pi − 1 + pos) / PI_count × innerWidth',
        inputs: [
          { symbol: 'pi', label: 'program increment', unit: '1..8' },
          { symbol: 'pos', label: 'fractional position within PI', unit: '0..1' },
        ],
        output: { symbol: 'x', label: 'pixel x', unit: 'px' },
      },
    ],
  },
  {
    vizId: 'solution-roadmap:capability-waves',
    label: 'Capability waves',
    appSlug: 'solution-roadmap',
    appLabel: 'Solution Roadmap',
    explanation:
      "Grouped horizontal bars per major capability. Width = end-PI − start-PI + 1; tint by POA phase. Stack ordering follows phase precedence (foundation first).",
    formulas: [
      {
        id: 'wave-span',
        label: 'Wave span',
        plain: 'span_pis = endPi − startPi + 1',
        inputs: [
          { symbol: 'startPi', label: 'first PI of wave' },
          { symbol: 'endPi', label: 'last PI of wave' },
        ],
        output: { symbol: 'span_pis', label: 'wave length', unit: 'PIs' },
      },
    ],
  },
  {
    vizId: 'solution-roadmap:milestones',
    label: 'Milestones',
    appSlug: 'solution-roadmap',
    appLabel: 'Solution Roadmap',
    explanation:
      "Six milestones pinned to PI bands — go-live, first value, rollout, governance. Marker colour encodes kind: cyan go-live, emerald first-value, amber rollout, violet governance.",
    formulas: [
      {
        id: 'milestone-color',
        label: 'Milestone colour map',
        plain: 'color = { go-live: cyan, first-value: emerald, rollout: amber, governance: violet }',
        inputs: [{ symbol: 'kind', label: 'milestone kind' }],
        output: { symbol: 'color', label: 'rgb fill' },
      },
    ],
  },
  {
    vizId: 'solution-roadmap:value-curve',
    label: 'Cumulative value S-curve',
    appSlug: 'solution-roadmap',
    appLabel: 'Solution Roadmap',
    explanation:
      "Cumulative-value S-curve with shaded P50 / P70 / P90 bands across the eight-PI horizon. Re-renders when the scenario toggle flexes μ on task durations.",
    formulas: [
      {
        id: 'band-area',
        label: 'Band area polygon',
        plain: 'polygon = top(curve_hi) ∪ reverse(curve_lo); fill rgba(amber, α)',
        inputs: [
          { symbol: 'curve_hi', label: 'high-confidence curve (e.g. P50)' },
          { symbol: 'curve_lo', label: 'low-confidence curve (e.g. P70)' },
        ],
        output: { symbol: 'polygon', label: 'rendered band' },
      },
      {
        id: 'percentile-extraction',
        label: 'Percentile extraction',
        plain: 'P_q = sortedAsc[lerp(0..N-1, q)]',
        inputs: [
          { symbol: 'q', label: 'percentile', unit: '0..1' },
          { symbol: 'sortedAsc', label: 'sorted MC samples' },
        ],
        output: { symbol: 'P_q', label: 'percentile value' },
        notes: 'Linear-interpolated against the sorted ascending sample array.',
      },
    ],
  },
  {
    vizId: 'solution-roadmap:scenario-toggle',
    label: 'Scenario toggle',
    appSlug: 'solution-roadmap',
    appLabel: 'Solution Roadmap',
    explanation:
      "Optimistic / Base / Pessimistic toggle multiplies μ on each task's 3-point estimate before re-running the Monte Carlo (10k draws). Optimistic = 0.88×, Base = 1.00×, Pessimistic = 1.18×.",
    formulas: [
      {
        id: 'scenario-mu',
        label: 'Scenario μ multiplier',
        plain: 'μ_scaled = scenario_mu × μ_base',
        inputs: [
          { symbol: 'scenario_mu', label: 'scenario multiplier', unit: 'unitless' },
          { symbol: 'μ_base', label: 'base PERT mean', unit: 'days' },
        ],
        output: { symbol: 'μ_scaled', label: 'scenario PERT mean', unit: 'days' },
      },
    ],
  },
  {
    vizId: 'solution-roadmap:value-markers',
    label: 'Value markers',
    appSlug: 'solution-roadmap',
    appLabel: 'Solution Roadmap',
    explanation:
      "Six value markers — points where a specific KPI flips positive: margin uplift, EII improvement, PdM catch rate, demurrage reduction, CO₂ intensity, working capital. Each links to the lens that proves it.",
    formulas: [
      {
        id: 'marker-anchor',
        label: 'Marker anchor PI',
        plain: 'anchor_pi = first PI where realised KPI > target',
        inputs: [
          { symbol: 'realised', label: 'observed KPI value' },
          { symbol: 'target', label: 'success threshold' },
        ],
        output: { symbol: 'anchor_pi', label: 'PI when KPI flips' },
      },
    ],
  },
  {
    vizId: 'solution-roadmap:drill-down',
    label: 'Drill-down hover',
    appSlug: 'solution-roadmap',
    appLabel: 'Solution Roadmap',
    explanation:
      "Hovering any bar or band surfaces the underlying POA task, LBC metric, or Solution Intent panel. The drill-down table at the bottom of the page is the keyboard-accessible alternative.",
    formulas: [
      {
        id: 'drill-target',
        label: 'Drill target resolver',
        plain: 'target = lens_for_marker(marker.lens)  // jumps to /prism/intelligence/<lens>',
        inputs: [{ symbol: 'marker', label: 'value marker meta' }],
        output: { symbol: 'target', label: 'route' },
      },
    ],
  },
  {
    vizId: 'solution-roadmap:mc',
    label: 'Monte Carlo summary',
    appSlug: 'solution-roadmap',
    appLabel: 'Solution Roadmap',
    explanation:
      "Three KPI tiles plus an 8-bar tornado. The tornado is computed as Pearson correlation between each task's per-iteration duration draw and project completion day; positive correlations (amber) extend the schedule, negative (cyan) compress it.",
    formulas: [
      {
        id: 'mc-iter',
        label: 'Monte Carlo iteration',
        plain: 'for it in 1..N:  draw τ_i ~ Beta-PERT(O_i, M_i, P_i);  forward-pass DAG;  observe T = max EF',
        inputs: [
          { symbol: 'O_i / M_i / P_i', label: '3-point estimate per task', unit: 'days' },
          { symbol: 'N', label: 'iterations', unit: 'count', source: 'engine config (10k default)' },
        ],
        output: { symbol: 'T', label: 'project completion day', unit: 'days' },
        references: ['Vose 2008 — Risk Analysis: A Quantitative Guide'],
      },
      {
        id: 'normal-approx',
        label: 'Normal-approx draw',
        plain: 'τ ~ N(μ, σ²)  with μ = (O+4M+P)/6 and σ = (P−O)/6;  clamped to [0.6·O, 1.4·P]',
        inputs: [
          { symbol: 'μ', label: 'PERT mean', unit: 'days' },
          { symbol: 'σ', label: 'PERT std-dev', unit: 'days' },
        ],
        output: { symbol: 'τ', label: 'task duration draw', unit: 'days' },
      },
      {
        id: 'pearson-tornado',
        label: 'Tornado Pearson correlation',
        plain: 'ρ_i = Cov(d_i − μ_i, T) / (σ_d · σ_T)',
        inputs: [
          { symbol: 'd_i', label: 'task duration draws', unit: 'days' },
          { symbol: 'T', label: 'project completion (per iter)', unit: 'days' },
        ],
        output: { symbol: 'ρ_i', label: 'sensitivity', unit: '−1..1' },
      },
      {
        id: 'risk-realisation',
        label: 'Risk realisation',
        plain: 'fired_i = U(0,1) < probability_i',
        inputs: [
          { symbol: 'probability_i', label: 'risk probability', unit: '0..1', source: 'POA risk register' },
        ],
        output: { symbol: 'fired_i', label: 'whether risk fires this iter', unit: 'bool' },
      },
    ],
  },
];
