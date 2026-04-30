// =============================================================================
// Solution Vision — formula catalog.
// vizId scheme: `solution-vision:<panel-slug>`.
//
// Aligned with LBC: 13-refinery rollout, no decarbonization scope, KPIs match
// LBC business benefits (margin / downtime / EII / PSE / working capital).
// Every entry now carries `dataSourceIds` so the Data-Sources icon resolves.
// =============================================================================
import type { VizFormulaSet } from '../../types';

export const solutionVisionFormulas: VizFormulaSet[] = [
  {
    vizId: 'solution-vision:hero',
    label: 'Vision statement hero',
    appSlug: 'solution-vision',
    appLabel: 'Solution Vision',
    explanation:
      "The hero canvas leads with the single-sentence vision plus an executive meta strip — Epic Owner (J. Nielsen), sponsor, fleet annual benefit, NPV base, payback, capex envelope — all sourced live from the LBC. The right-side stat strip shows refineries, MMbpd, lens count, and calculator count.",
    dataSourceIds: ['rest-margin-svc', 'rest-optimizer-svc', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'fleet-capacity',
        label: 'Fleet capacity',
        plain: 'cap = Σ refinery_kbpd / 1000',
        inputs: [
          { symbol: 'refinery_kbpd', label: 'per-site capacity', unit: 'kbpd', source: 'SAP master data' },
        ],
        output: { symbol: 'cap', label: 'fleet capacity', unit: 'MMbpd' },
      },
      {
        id: 'fleet-annual-benefit',
        label: 'Fleet annual benefit',
        latex: 'B_{fleet} = \\sum_i \\Delta m_i \\cdot Q_i',
        plain: 'fleet_benefit = Σ uplift_i $/bbl × throughput_i bbl/yr',
        inputs: [
          { symbol: 'Δm_i', label: 'site realised margin uplift', unit: '$/bbl', source: 'Margin Intelligence' },
          { symbol: 'Q_i',  label: 'site throughput',              unit: 'bbl/yr', source: 'SAP S/4 + MES' },
        ],
        output: { symbol: 'B_fleet', label: 'fleet annual benefit', unit: 'USD/yr' },
      },
    ],
  },
  {
    vizId: 'solution-vision:strategic-alignment',
    label: 'Strategic alignment',
    appSlug: 'solution-vision',
    appLabel: 'Solution Vision',
    explanation:
      "Five rows pairing refinery goals with the PRISM contribution that delivers them — top-quartile margin → stochastic optimizer; safety → Process Safety lens; EII → Energy & Carbon; reliability → PdM; working-capital release → stochastic logistics mesh.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-margin-svc', 'edw-mpc', 'sap-s4'],
    formulas: [
      {
        id: 'goal-link',
        label: 'Goal–capability linkage',
        plain: 'pair = (goal, capability) where capability covers ≥1 OKR key result',
        inputs: [{ symbol: 'okrs', label: 'leading + lagging OKRs', source: 'LBC + POA EVM' }],
        output: { symbol: 'pair', label: 'goal–capability tuple' },
      },
    ],
  },
  {
    vizId: 'solution-vision:refinery-wave-strip',
    label: '13-refinery wave strip',
    appSlug: 'solution-vision',
    appLabel: 'Solution Vision',
    explanation:
      "All 13 Marathon refineries on a single strip, coloured by the LBC wave they belong to. Wave 1 green for the lowest-execution-risk pilot (Catlettsburg + Canton). Wave 2 cyan for Midwest expansion. Wave 3 amber for the Gulf giants. Wave 4 violet for the West Coast and Mid-Continent tail.",
    dataSourceIds: ['sap-s4', 'mes-mpc', 'edw-mpc', 'cognite-cdf', 'pi-galveston', 'pi-garyville', 'pi-robinson'],
    formulas: [
      {
        id: 'wave-cohort-uplift',
        label: 'Per-wave annual benefit',
        latex: 'B_w = \\sum_{i \\in w} \\Delta m_i \\cdot Q_i',
        plain: 'B_w = Σ over refineries in wave w (uplift × throughput)',
        inputs: [
          { symbol: 'Δm_i', label: 'site uplift', unit: '$/bbl' },
          { symbol: 'Q_i',  label: 'site throughput', unit: 'bbl/yr' },
        ],
        output: { symbol: 'B_w', label: 'wave annual benefit', unit: 'USD/yr' },
      },
      {
        id: 'wave-readiness',
        label: 'Wave readiness composite',
        plain: 'rs_w = mean over refineries × gates of pip-score (green=1, amber=0.5, red=0)',
        inputs: [{ symbol: 'pip', label: 'readiness gate pip' }],
        output: { symbol: 'rs_w', label: 'wave readiness 0..1' },
      },
    ],
  },
  {
    vizId: 'solution-vision:target-users',
    label: 'Personas grid',
    appSlug: 'solution-vision',
    appLabel: 'Solution Vision',
    explanation:
      "Five personas — planner, console operator, crude trader, reliability manager, executive sponsor — each with the pain they live with today and the PRISM moment they earn tomorrow. Each card links to the lens that becomes their default home.",
    dataSourceIds: ['rest-margin-svc', 'mes-mpc', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'persona-mapping',
        label: 'Persona-to-lens mapping',
        plain: 'home_lens = lens_with_max_value(persona)',
        inputs: [
          { symbol: 'persona', label: 'role definition' },
          { symbol: 'lens', label: 'PRISM lens slug' },
        ],
        output: { symbol: 'home_lens', label: 'default landing lens' },
      },
    ],
  },
  {
    vizId: 'solution-vision:capabilities',
    label: 'Capability tiles',
    appSlug: 'solution-vision',
    appLabel: 'Solution Vision',
    explanation:
      "Eight capability tiles map directly to PRISM lenses or stochastic calculators — stochastic core, closed-loop margin, predictive reliability, energy + EII, crude scheduling mesh, working-capital lens, process safety veto, executive cockpit.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-margin-svc', 'rest-model-registry', 'cognite-cdf', 'mes-mpc'],
    formulas: [
      {
        id: 'capability-source',
        label: 'Capability source',
        plain: 'capability = (lens | calculator) with shippable user-facing surface',
        inputs: [{ symbol: 'surface', label: 'lens slug or calculator id' }],
        output: { symbol: 'capability', label: 'capability tile' },
      },
    ],
  },
  {
    vizId: 'solution-vision:transformative-outcomes',
    label: 'Transformative outcomes',
    appSlug: 'solution-vision',
    appLabel: 'Solution Vision',
    explanation:
      "Five before/after rows — margin uplift, downtime reduction, Solomon EII, Tier 1+2 PSE, working capital. Each row's amber bar scales with relative improvement. Same KPI set as the LBC business-benefits panel.",
    dataSourceIds: ['rest-margin-svc', 'sap-s4', 'mes-mpc', 'edw-mpc', 'lab-galveston'],
    formulas: [
      {
        id: 'delta-bar',
        label: 'Delta-bar normalization',
        plain: 'bar_width = clamp((after − before) / max_possible_delta, 0, 1)',
        inputs: [
          { symbol: 'before',             label: 'baseline value' },
          { symbol: 'after',              label: 'post-PRISM value' },
          { symbol: 'max_possible_delta', label: 'theoretical max delta' },
        ],
        output: { symbol: 'bar_width', label: 'rendered fraction', unit: '0..1' },
      },
    ],
  },
  {
    vizId: 'solution-vision:okrs',
    label: 'OKRs',
    appSlug: 'solution-vision',
    appLabel: 'Solution Vision',
    explanation:
      "Four OKRs split into leading (operational behaviours we commit to) and lagging (board outcomes we will be measured on). Each Objective carries 3 Key Results.",
    dataSourceIds: ['rest-margin-svc', 'rest-optimizer-svc', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'okr-progress',
        label: 'OKR progress',
        plain: 'progress = mean(KR_completion_i)  i ∈ key results',
        inputs: [
          { symbol: 'KR_completion_i', label: 'KR % complete', unit: '0..1' },
        ],
        output: { symbol: 'progress', label: 'objective progress', unit: '0..1' },
      },
    ],
  },
  {
    vizId: 'solution-vision:roadmap-snapshot',
    label: 'Roadmap snapshot',
    appSlug: 'solution-vision',
    appLabel: 'Solution Vision',
    explanation:
      "An eight-PI strip showing cumulative MM USD value bands (P50 / P70 / P90), mapped one-for-one to LBC waves. PI 1–2 = Wave 1 pilot, PI 3–4 = Wave 2 Midwest, PI 5–6 = Wave 3 Gulf giants, PI 7–8 = Wave 4 West-Coast / Mid-Con tail.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-model-registry', 'edw-mpc', 'sap-s4'],
    formulas: [
      {
        id: 'cumulative-value',
        label: 'Cumulative value',
        plain: 'V_pi = Σ_(j ≤ pi)  expected_benefit_j',
        inputs: [
          { symbol: 'expected_benefit_j', label: 'PI j expected benefit', unit: 'USD' },
        ],
        output: { symbol: 'V_pi', label: 'cumulative value through PI', unit: 'USD' },
      },
      {
        id: 'wave-pi-mapping',
        label: 'Wave-to-PI mapping',
        plain: 'wave(pi) = floor((pi − 1) / 2) + 1   for pi ∈ 1..8',
        inputs: [{ symbol: 'pi', label: 'program increment 1..8' }],
        output: { symbol: 'wave', label: 'LBC wave 1..4' },
        notes: 'Each LBC wave spans 2 PIs; this is the same mapping used by the LBC Wave Plan canvas.',
      },
    ],
  },
  {
    vizId: 'solution-vision:competitive-edge',
    label: 'Competitive edge ribbon',
    appSlug: 'solution-vision',
    appLabel: 'Solution Vision',
    explanation:
      "Narrative + a 5-row table comparing peer-refiner toolchains against PRISM's stochastic mesh on stochastic core, closed-loop, reference / audit, working capital, and operator UX.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-margin-svc', 'edw-mpc'],
    formulas: [
      {
        id: 'edge-score',
        label: 'Edge score',
        plain: 'edge = #PRISM_wins / #dimensions',
        inputs: [
          { symbol: '#PRISM_wins', label: 'rows where PRISM > peer' },
          { symbol: '#dimensions', label: 'rows compared' },
        ],
        output: { symbol: 'edge', label: 'edge score', unit: '0–1' },
      },
    ],
  },
];
