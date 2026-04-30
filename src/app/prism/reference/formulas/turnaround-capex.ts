// =============================================================================
// Turnaround & Capex Scheduler  (formula catalog)
//
// vizId scheme: `turnaround-capex:<viz-slug>`. Seven prototype sections:
//
//   1. gantt      — multi-year master Gantt (7 sites × 36 months, lane-packed
//                   stacking, P10/P90 slip halos, blackout adjacency bands)
//   2. portfolio  — capex portfolio scatter (NPV vs CapEx, bubble = uplift,
//                   dashed Pareto frontier curve)
//   3. resources  — six-trade stacked-area resource leveling with cap line
//                   and over-allocation overlay
//   4. dag        — 12-node TAR critical-path DAG (forward / backward pass,
//                   slack, edge saturation)
//   5. oppcost    — opportunity-cost overlay: twin-axis $/d gap, capex bars,
//                   dashed unmet-backlog line
//   6. calendar   — 7×36 permit & constraint heatmap with blackout adjacency
//                   indicators and agency / contract bindings
//   7. scenarios  — Current / Optimized / Stress side-by-side scenario cards
//
// The math is the standard CPM + beta-PERT + WACC-discounted-NPV stack used
// in refinery TAR planning, plus the lane-packing constraint the master
// Gantt enforces and the resource-leveling integral the area chart shades.
// =============================================================================
import type { VizFormulaSet } from '../types';

export const turnaroundCapexFormulas: VizFormulaSet[] = [
  // ───────────────────────────────────────────────────────────────────────────
  // 1. Multi-year master Gantt
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'turnaround-capex:gantt',
    label: 'Multi-year master Gantt',
    appSlug: 'turnaround-capex',
    appLabel: 'Turnaround & Capex Scheduler',
    explanation:
      "This is the master plan — every refinery is a row, every month for the next three years is a column. Amber bars are turnarounds and cyan bars are capital projects. Within a row events are lane-packed so two pieces of work that overlap in time stack vertically rather than colliding. Each bar carries a dashed rose halo showing the P-ten to P-ninety slip envelope from the duration model, so you can see at a glance how confident we are in the start and end dates. Pink bands are adjacency blackouts the planner cannot stack into, and the vertical 'now' line shows where the cursor sits in the horizon.",
    dataSourceIds: [
      'sap-s4',
      'sirion-clm',
      'cognite-cdf',
      'rest-optimizer-svc',
      'edw-mpc',
      'rest-model-registry',
    ],
    formulas: [
      {
        id: 'lane-packing',
        label: 'Lane-packing constraint',
        latex: '\\forall (e_i, e_j) \\in row_s,\\ lane(e_i) = lane(e_j) \\Rightarrow [s_i, f_i] \\cap [s_j, f_j] = \\varnothing',
        plain: 'For events i,j in the same site row, if lane(i)=lane(j) then their [start,finish] windows must not overlap',
        inputs: [
          { symbol: 'e_i, e_j', label: 'turnaround / capex events at site s', source: 'SAP PS project plans + optimizer publish' },
          { symbol: 's_i, f_i', label: 'event start, finish month', unit: 'month', source: 'SAP PS scheduled dates' },
          { symbol: 'lane(e)', label: 'packed lane index within the row', source: 'greedy first-fit lane assignment' },
        ],
        output: { symbol: 'lane(e)', label: 'packed lane row', unit: 'integer ≥ 0' },
        notes: 'Lane index is assigned greedily by ascending start month: each event takes the lowest lane whose previous event finishes before it starts. The Gantt row height grows to the max lane in use.',
      },
      {
        id: 'slip-envelope',
        label: 'Slip envelope (P10 / P90)',
        latex: 'D \\sim \\text{Beta-PERT}(D_{min}, D_{ml}, D_{max});\\ P10 = F^{-1}(0.10),\\ P90 = F^{-1}(0.90)',
        plain: 'duration ~ Beta-PERT(min, mostLikely, max);  P10 = 10th percentile, P90 = 90th percentile',
        inputs: [
          { symbol: 'D_min, D_ml, D_max', label: 'three-point duration estimate', unit: 'days', source: 'TAR planner three-point estimate' },
          { symbol: 'F(d)', label: 'Beta-PERT CDF of duration', source: 'closed-form Beta(α,β) with α = 1+4(D_ml−D_min)/(D_max−D_min), β = 1+4(D_max−D_ml)/(D_max−D_min)' },
        ],
        output: { symbol: '[P10, P90]', label: '80% slip envelope', unit: 'days' },
        notes: 'Rendered as a dashed rose halo around each amber/cyan bar. Wide halos flag estimating risk and trigger the planner to re-three-point.',
        references: ['multi-period formula set §duration-uncertainty'],
      },
      {
        id: 'blackout-adjacency',
        label: 'Blackout adjacency rule',
        plain: 'event e admissible at site s iff [s_e − Δ_buf, f_e + Δ_buf] ∩ blackouts(s) = ∅',
        inputs: [
          { symbol: 'blackouts(s)', label: 'permit/seasonal/regulatory blackouts at site s', source: 'SIRION CLM permit windows + FERC noms calendar' },
          { symbol: 'Δ_buf', label: 'safety buffer either side of event', unit: 'days', source: 'planner config (default 5 days)' },
        ],
        output: { symbol: 'admissible', label: 'pass / fail', unit: 'boolean' },
        notes: 'Failing events are pushed by the optimizer to the next clear slot; the pink band on the Gantt row marks the blackout window itself.',
      },
      {
        id: 'capacity-impact',
        label: 'Capacity impact during event',
        plain: 'cap_loss(t) = Σ_{e ∈ active(t)} (capacity_unit_e × derate_e × dur_e_overlap(t))',
        inputs: [
          { symbol: 'capacity_unit_e', label: 'unit nameplate capacity', unit: 'kbpd', source: 'asset registry (Cognite CDF)' },
          { symbol: 'derate_e', label: 'derate fraction during event', unit: '0..1', source: 'TAR scope-of-work + MoC bypass declaration' },
          { symbol: 'dur_e_overlap(t)', label: 'event/month overlap fraction', unit: '0..1' },
        ],
        output: { symbol: 'cap_loss(t)', label: 'monthly capacity reduction', unit: 'kbpd-mo' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 2. Capex portfolio scatter (NPV vs CapEx, Pareto frontier)
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'turnaround-capex:portfolio',
    label: 'Capex portfolio scatter',
    appSlug: 'turnaround-capex',
    appLabel: 'Turnaround & Capex Scheduler',
    explanation:
      "Each bubble on this chart is a capital project. The horizontal axis is total capital cost; the vertical axis is the project's net present value over its evaluation horizon. Bubble size scales with expected daily margin uplift after start-up, and the colour codes the lever — yield, energy, reliability, environmental, or capacity. The dashed amber curve is the Pareto frontier: the set of projects that maximise NPV for any given capital budget. Anything well below the frontier is a candidate for descope, deferral, or stage-gating; anything on the frontier is what the optimizer wants to fund first.",
    dataSourceIds: [
      'sap-s4',
      'rest-optimizer-svc',
      'rest-margin-svc',
      'edw-mpc',
      'rest-model-registry',
    ],
    formulas: [
      {
        id: 'project-npv',
        label: 'Project NPV',
        latex: 'NPV_p = \\sum_{t=0}^{T} \\frac{CF_{p,t}}{(1+r)^t} - C_{p,0}',
        plain: 'NPV_p = Σ_{t=0..T} CF_p,t / (1+r)^t  −  C_p,0',
        inputs: [
          { symbol: 'CF_p,t', label: 'project p free cash flow in year t', unit: '$', source: 'finance pro-forma + optimizer uplift forecast' },
          { symbol: 'C_p,0', label: 'capital outlay at t=0', unit: '$', source: 'SAP IM/PS capex budget' },
          { symbol: 'r', label: 'WACC discount rate', unit: '%', source: 'corporate finance (~8% nominal)' },
          { symbol: 'T', label: 'evaluation horizon', unit: 'years', source: 'project type (typ. 10–15 yrs)' },
        ],
        output: { symbol: 'NPV_p', label: 'project NPV', unit: '$' },
        notes: 'Plotted on the y-axis; projects with NPV ≤ 0 are coloured rose and pushed to the descope review.',
      },
      {
        id: 'expected-uplift',
        label: 'Expected daily uplift (bubble size)',
        plain: 'U_p = Δm_p · Q_p · η_p',
        inputs: [
          { symbol: 'Δm_p', label: 'incremental margin from project p', unit: '$/bbl', source: 'optimizer shadow-price delta' },
          { symbol: 'Q_p', label: 'affected throughput', unit: 'bbl/d', source: 'PI FQI baseline' },
          { symbol: 'η_p', label: 'capture-rate adjustment factor', unit: '0..1', source: 'reliability + ramp model' },
        ],
        output: { symbol: 'U_p', label: 'daily uplift', unit: '$/d' },
        notes: 'Bubble radius is sqrt(U_p) so visual area scales linearly with uplift dollars.',
      },
      {
        id: 'pareto-frontier',
        label: 'Pareto efficiency criterion',
        plain: 'p ∈ Pareto* iff ∄ q : (C_q ≤ C_p AND NPV_q ≥ NPV_p) with at least one strict',
        inputs: [
          { symbol: 'C_p, NPV_p', label: 'capex, NPV of project p', unit: '$' },
        ],
        output: { symbol: 'Pareto*', label: 'efficient frontier set' },
        notes: 'Frontier is the upper-left envelope of the cloud, drawn as a dashed amber curve.',
      },
      {
        id: 'capital-efficiency',
        label: 'Capital efficiency ratio',
        latex: 'CER_p = \\frac{NPV_p}{C_{p,0}}',
        plain: 'CER_p = NPV_p / C_p,0',
        inputs: [
          { symbol: 'NPV_p, C_p,0', label: 'NPV and capex', unit: '$' },
        ],
        output: { symbol: 'CER_p', label: 'capital efficiency ratio', unit: '$/$' },
        notes: 'Tooltip metric — ranks "bang per capex buck" independent of project size; used as the tie-breaker when two projects sit on the frontier.',
      },
      {
        id: 'lever-color',
        label: 'Lever colour mapping',
        plain: 'colour(p) = LEVER_COLORS[ lever(p) ]   where lever ∈ {yield, energy, reliability, environmental, capacity}',
        inputs: [
          { symbol: 'lever(p)', label: 'project benefit lever', source: 'project charter taxonomy' },
        ],
        output: { symbol: 'colour(p)', label: 'bubble fill colour' },
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 3. Resource leveling — six-trade stacked area
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'turnaround-capex:resources',
    label: 'Resource leveling',
    appSlug: 'turnaround-capex',
    appLabel: 'Turnaround & Capex Scheduler',
    explanation:
      "Six craft trades — mechanical, electrical, instrumentation, scaffolding, insulation, and inspection — are stacked over the next eighteen months. The stack height at any month is the total head-count demand summed across every concurrent turnaround and capex project. The thick amber line is the available labour cap, including approved overtime and contracted MSAs. Wherever the stack pierces the cap we shade the rose 'over-allocation' area — that's the integral of how many crew-months we are short. Persistent over-allocation triggers the optimizer to flatten the schedule by sliding events into trough months.",
    dataSourceIds: [
      'sap-s4',
      'sirion-clm',
      'cognite-cdf',
      'mes-mpc',
      'edw-mpc',
    ],
    formulas: [
      {
        id: 'trade-demand',
        label: 'Trade demand at month t',
        latex: 'D_{c,t} = \\sum_{e \\in active(t)} h_{c,e} \\cdot share(e, t)',
        plain: 'D_c,t = Σ_{e ∈ active(t)} h_c,e · share(e, t)',
        inputs: [
          { symbol: 'h_c,e', label: 'head-count requirement of trade c on event e', unit: 'crew-month', source: 'SAP PS work-package + contractor MSA loadings' },
          { symbol: 'share(e, t)', label: 'fraction of event e overlapping month t', unit: '0..1' },
          { symbol: 'active(t)', label: 'events with [start, finish] overlapping t', source: 'master Gantt' },
        ],
        output: { symbol: 'D_c,t', label: 'monthly demand for trade c', unit: 'crew' },
      },
      {
        id: 'stacked-total',
        label: 'Total demand at month t',
        plain: 'D_t = Σ_c D_c,t',
        inputs: [
          { symbol: 'D_c,t', label: 'per-trade demand', unit: 'crew' },
        ],
        output: { symbol: 'D_t', label: 'stack height', unit: 'crew' },
      },
      {
        id: 'cap-utilisation',
        label: 'Cap utilisation %',
        plain: 'util_t = 100 · D_t / Cap_t',
        inputs: [
          { symbol: 'Cap_t', label: 'available labour cap', unit: 'crew', source: 'HR roster + SIRION contractor MSAs (incl. approved OT)' },
        ],
        output: { symbol: 'util_t', label: 'utilisation', unit: '%' },
        notes: 'Tone bands: ok ≤ 90%, warn 90–105%, danger > 105%.',
      },
      {
        id: 'over-allocation',
        label: 'Over-allocation integral',
        latex: 'OA = \\int_{T} \\max(0,\\ D_t - Cap_t)\\ dt',
        plain: 'OA = Σ_t max(0, D_t − Cap_t)    over the 18-month window',
        inputs: [
          { symbol: 'D_t, Cap_t', label: 'demand vs cap at month t', unit: 'crew' },
        ],
        output: { symbol: 'OA', label: 'over-allocation', unit: 'crew-month' },
        notes: 'Drawn as the rose-shaded region above the cap line; planners aim to drive OA → 0 by sliding events into trough months.',
      },
      {
        id: 'leveling-objective',
        label: 'Leveling objective (optimizer)',
        plain: 'min Σ_t max(0, D_t − Cap_t)^2  +  λ · slip(events)',
        inputs: [
          { symbol: 'slip(events)', label: 'aggregate slip from baseline', unit: 'days' },
          { symbol: 'λ', label: 'slip penalty weight', source: 'planner policy' },
        ],
        output: { symbol: 'objective', label: 'leveling objective', unit: 'crew²·month + days' },
        notes: 'Quadratic over-cap penalty + linear slip term; solved by the optimizer service when the planner clicks "Level".',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 4. Critical-path DAG
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'turnaround-capex:dag',
    label: 'Critical-path DAG',
    appSlug: 'turnaround-capex',
    appLabel: 'Turnaround & Capex Scheduler',
    explanation:
      "Twelve nodes describe the upcoming Catlettsburg crude-unit turnaround as a directed acyclic graph: each node is a work package, each edge is a finish-to-start dependency. A forward pass through the graph computes the earliest each step can start and finish; a backward pass computes the latest it can without slipping the overall completion date. The amber-highlighted edges are the critical path — the sequence with zero slack, where any delay slips the whole TAR. Click any node or edge to inspect predecessors, slack, and the bound data sources powering that step.",
    dataSourceIds: [
      'cognite-cdf',
      'sap-s4',
      'lab-lims-products',
      'apc-galveston',
      'pi-galveston',
      'sirion-clm',
      'rest-model-registry',
    ],
    formulas: [
      {
        id: 'forward-pass',
        label: 'Forward pass — earliest start / finish',
        latex: 'ES_j = \\max_{i \\to j} EF_i;\\ EF_j = ES_j + d_j',
        plain: 'ES_j = max over predecessors i of EF_i;   EF_j = ES_j + d_j',
        inputs: [
          { symbol: 'd_j', label: 'duration of node j', unit: 'days', source: 'three-point estimate (Beta-PERT mode)' },
          { symbol: 'i → j', label: 'edges feeding j', source: 'TAR network model' },
        ],
        output: { symbol: 'ES_j, EF_j', label: 'earliest start / finish', unit: 'days from t0' },
        notes: 'Source nodes (no predecessors) take ES = 0. The project completion date is max(EF_j) over all sink nodes.',
      },
      {
        id: 'backward-pass',
        label: 'Backward pass — latest start / finish',
        latex: 'LF_i = \\min_{i \\to j} LS_j;\\ LS_i = LF_i - d_i',
        plain: 'LF_i = min over successors j of LS_j;   LS_i = LF_i − d_i',
        inputs: [
          { symbol: 'd_i', label: 'duration of node i', unit: 'days' },
          { symbol: 'i → j', label: 'edges leaving i', source: 'TAR network model' },
        ],
        output: { symbol: 'LS_i, LF_i', label: 'latest start / finish', unit: 'days from t0' },
        notes: 'Sink nodes take LF = max(EF) so the backward pass anchors against the same completion date the forward pass derived.',
      },
      {
        id: 'slack',
        label: 'Slack (total float)',
        latex: 'S_i = LS_i - ES_i = LF_i - EF_i',
        plain: 'slack_i = LS_i − ES_i = LF_i − EF_i',
        inputs: [
          { symbol: 'ES_i, LS_i', label: 'earliest, latest start', unit: 'days' },
        ],
        output: { symbol: 'S_i', label: 'total float', unit: 'days' },
        notes: 'Nodes with S_i = 0 are critical and rendered in amber. Slack < 2 days is "near-critical" and rendered in deep cyan.',
      },
      {
        id: 'critical-path',
        label: 'Critical path identification',
        plain: 'CP = { (i, j) : i, j critical AND edge(i, j) ∈ E }',
        inputs: [
          { symbol: 'edge(i, j)', label: 'edge between two critical nodes', source: 'TAR network model' },
        ],
        output: { symbol: 'CP', label: 'critical-path edge set' },
        notes: 'Highlighted in amber on the DAG; in the demo network this is n1 → n2 → n4 → n7 → n10 → n11 → n12.',
      },
      {
        id: 'edge-saturation',
        label: 'Edge saturation pressure',
        plain: 'sat(i,j) = (EF_i + lag_ij) / LS_j   ∈ [0, 1]',
        inputs: [
          { symbol: 'lag_ij', label: 'optional lag/lead on edge', unit: 'days', source: 'planner override' },
        ],
        output: { symbol: 'sat(i,j)', label: 'edge tightness', unit: '0..1' },
        notes: 'Edges with sat → 1 are starved of slack and render thicker; if sat = 1 the edge sits on the critical path.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 5. Opportunity-cost overlay
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'turnaround-capex:oppcost',
    label: 'Opportunity-cost overlay',
    appSlug: 'turnaround-capex',
    appLabel: 'Turnaround & Capex Scheduler',
    explanation:
      "This twin-axis chart pairs three signals month by month. The amber line is the opportunity-cost gap — the dollars-per-day of margin we are leaving on the table because a capex project hasn't been pulled forward or because a turnaround is sitting longer than necessary. The cyan bars are the capex spend profile across the same horizon. The dashed line is the unmet backlog: the rolling sum of work scoped but not yet funded. Annotations call out specific recommended pulls or defers from the optimizer — for example, pulling an FCC heat-exchanger swap into Q2 to capture the spring crack window.",
    dataSourceIds: [
      'rest-optimizer-svc',
      'rest-margin-svc',
      'edw-mpc',
      'argus-crude',
      'platts-products',
    ],
    formulas: [
      {
        id: 'opportunity-cost-gap',
        label: 'Opportunity-cost gap',
        latex: 'OC_t = \\sum_p U_p \\cdot \\mathbb{1}[\\,t < t^*_p\\,] \\cdot (1 - ramp_p(t))',
        plain: 'OC_t = Σ_p U_p · 1[t < t*_p] · (1 − ramp_p(t))',
        inputs: [
          { symbol: 'U_p', label: 'project p daily uplift after start-up', unit: '$/d', source: 'optimizer shadow-price' },
          { symbol: 't*_p', label: 'optimizer-recommended start month for p', source: 'rest-optimizer-svc' },
          { symbol: 'ramp_p(t)', label: 'post start-up ramp curve', unit: '0..1', source: 'project benefit-realisation curve (S-curve)' },
        ],
        output: { symbol: 'OC_t', label: 'opportunity cost', unit: '$/d' },
        notes: 'Rendered as the amber line on the left axis; the integral over the horizon is the headline number on the KPI strip.',
      },
      {
        id: 'capex-profile',
        label: 'Capex spend profile',
        plain: 'CX_t = Σ_p spend_p,t       where spend_p,t follows the project S-curve',
        inputs: [
          { symbol: 'spend_p,t', label: 'project p capex draw in month t', unit: '$', source: 'SAP IM/PS commitment curve' },
        ],
        output: { symbol: 'CX_t', label: 'monthly capex', unit: '$M/mo' },
        notes: 'Rendered as cyan bars on the right axis; total bar height is the sum across all in-flight projects.',
      },
      {
        id: 'unmet-backlog',
        label: 'Unmet backlog accumulation',
        plain: 'B_t = B_{t−1} + scoped_t − funded_t',
        inputs: [
          { symbol: 'scoped_t', label: 'newly scoped work this month', unit: '$', source: 'engineering scope-of-work issuance' },
          { symbol: 'funded_t', label: 'work moved to FID this month', unit: '$', source: 'capital governance committee minutes' },
        ],
        output: { symbol: 'B_t', label: 'unmet backlog', unit: '$M' },
        notes: 'Rendered as the dashed line; rising B_t signals the sanction pipeline cannot keep up with new scope.',
      },
      {
        id: 'pull-defer-recommendation',
        label: 'Pull / defer recommendation',
        plain: 'action_p = pull   if Δ NPV_p(pull) > θ;\n          defer  if Δ NPV_p(defer) > θ;\n          hold   otherwise',
        inputs: [
          { symbol: 'Δ NPV_p(pull)', label: 'NPV gain from one-quarter pull-forward', unit: '$', source: 'optimizer scenario re-run' },
          { symbol: 'θ', label: 'sanction-threshold', unit: '$', source: 'governance policy' },
        ],
        output: { symbol: 'action_p', label: 'pull | defer | hold' },
        notes: 'Highest-impact recommendations are surfaced as labelled annotations on the chart.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 6. Permit & constraint calendar
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'turnaround-capex:calendar',
    label: 'Permit & constraint calendar',
    appSlug: 'turnaround-capex',
    appLabel: 'Turnaround & Capex Scheduler',
    explanation:
      "Seven sites by thirty-six months. Each cell is colour-coded for permit and adjacency state: green is clear, amber is permit pending or approval-in-flight, rose is a hard blackout that the planner cannot stack work into. Click any cell to open a modal with the agency, the contract or registry source backing that constraint, and the expected resolution date. The blackout adjacency rule means a turnaround cannot start in or finish into a rose cell — and a buffer either side keeps mobilisation and demobilisation away from the boundary too.",
    dataSourceIds: [
      'sirion-clm',
      'ferc-noms',
      'rest-model-registry',
      'cognite-cdf',
    ],
    formulas: [
      {
        id: 'permit-window',
        label: 'Permit window indicator',
        plain: 'state(s, t) = clear  if permit(s,t) = approved;\n             pending if permit(s,t) ∈ {issued, in-review};\n             blackout if permit(s,t) = denied OR seasonal lockout',
        inputs: [
          { symbol: 'permit(s, t)', label: 'permit status for site s, month t', source: 'SIRION CLM permit ledger + agency portals' },
        ],
        output: { symbol: 'state(s, t)', label: 'cell state' },
        notes: 'Amber pending state surfaces on the right-rail count so the planner sees the open-permit pipeline.',
      },
      {
        id: 'blackout-adjacency-rule',
        label: 'Blackout adjacency rule',
        plain: 'admissible(e, s) = TRUE iff [s_e − Δ_buf, f_e + Δ_buf] ∩ blackouts(s) = ∅',
        inputs: [
          { symbol: 'blackouts(s)', label: 'rose cells at site s', source: 'calendar dataset' },
          { symbol: 'Δ_buf', label: 'mobilisation/demob buffer', unit: 'days', source: 'planner policy (default 5)' },
        ],
        output: { symbol: 'admissible', label: 'pass/fail flag' },
        notes: 'Same rule used by the master Gantt; surfaced here as a tooltip so the planner can see the buffer envelope before clicking through.',
      },
      {
        id: 'constraint-density',
        label: 'Site constraint density',
        plain: 'ρ_s = (count amber + 2·count rose) / 36   over the rolling 36-month horizon',
        inputs: [
          { symbol: 'count amber, count rose', label: 'cell counts by state', source: 'calendar dataset' },
        ],
        output: { symbol: 'ρ_s', label: 'constraint density', unit: '0..1' },
        notes: 'Sites with ρ_s > 0.4 are flagged on the row label; sustained high density triggers a permit-strategy review.',
      },
      {
        id: 'expected-clearance',
        label: 'Expected clearance date',
        plain: 'ETC_p = filed_p + lead_p + buffer_p',
        inputs: [
          { symbol: 'filed_p', label: 'permit filing date', source: 'SIRION CLM' },
          { symbol: 'lead_p', label: 'agency processing lead time', unit: 'days', source: 'historical model registry' },
          { symbol: 'buffer_p', label: 'planner risk buffer', unit: 'days', source: 'policy (default 14 days)' },
        ],
        output: { symbol: 'ETC_p', label: 'expected clearance', unit: 'date' },
        notes: 'Shown in the cell modal alongside the agency name; ETC overruns trigger the amber pending state to escalate to rose.',
      },
    ],
  },

  // ───────────────────────────────────────────────────────────────────────────
  // 7. Scenario compare (Current / Optimized / Stress)
  // ───────────────────────────────────────────────────────────────────────────
  {
    vizId: 'turnaround-capex:scenarios',
    label: 'Scenario compare',
    appSlug: 'turnaround-capex',
    appLabel: 'Turnaround & Capex Scheduler',
    explanation:
      "Three scenario cards side by side: the current plan as filed, the optimizer's recommended plan, and a stress plan that asks 'what if we slip 90 days and cracks weaken'. Each card carries the same vital-signs strip — total NPV, schedule slip risk, capture rate, and unmet backlog — so the planner can read across at a glance. The deltas between Current and Optimized show the size of the prize from rescheduling; the deltas between Current and Stress show the downside the plan is exposed to. The optimizer card is the recommendation; the stress card is the warning.",
    dataSourceIds: [
      'rest-optimizer-svc',
      'rest-margin-svc',
      'sap-s4',
      'edw-mpc',
      'rest-model-registry',
    ],
    formulas: [
      {
        id: 'scenario-npv-delta',
        label: 'Scenario NPV delta',
        plain: 'ΔNPV_k = NPV_k − NPV_current      for k ∈ {optimized, stress}',
        inputs: [
          { symbol: 'NPV_k', label: 'portfolio NPV under scenario k', unit: '$', source: 'optimizer scenario re-run' },
        ],
        output: { symbol: 'ΔNPV_k', label: 'NPV delta vs current', unit: '$' },
        notes: 'Positive deltas tone green, negative tone red; the optimized card almost always shows positive ΔNPV by construction.',
      },
      {
        id: 'scenario-slip-delta',
        label: 'Schedule slip risk delta',
        plain: 'ΔSlip_k = E[slip_k] − E[slip_current]      where E[slip] is mean P50 slip over all events',
        inputs: [
          { symbol: 'E[slip_k]', label: 'mean expected slip in scenario k', unit: 'days', source: 'Beta-PERT P50 sum from optimizer scenario' },
        ],
        output: { symbol: 'ΔSlip_k', label: 'slip-risk delta', unit: 'days' },
        notes: 'Negative values are favourable (less slip than current).',
      },
      {
        id: 'scenario-capture-delta',
        label: 'Capture-rate delta',
        latex: '\\Delta\\eta_{cap,k} = \\eta_{cap,k} - \\eta_{cap,current}',
        plain: 'ΔCapture_k = capture_k − capture_current',
        inputs: [
          { symbol: 'capture_k', label: 'fraction of theoretical margin captured under scenario k', unit: '%', source: 'rest-margin-svc' },
        ],
        output: { symbol: 'ΔCapture_k', label: 'capture delta', unit: 'pp' },
      },
      {
        id: 'scenario-stress-shock',
        label: 'Stress shock vector',
        plain: 'shock = { duration ×1.15, crack −$3/bbl, contractor avail −10%, permit lead +30 days }',
        inputs: [
          { symbol: 'duration', label: 'event duration multiplier', source: 'reliability-history left tail' },
          { symbol: 'crack', label: 'crack-spread shock', unit: '$/bbl', source: 'historical 95th-percentile drawdown' },
          { symbol: 'contractor avail', label: 'craft availability haircut', source: 'macro-labour stress assumption' },
          { symbol: 'permit lead', label: 'permit lead-time stretch', unit: 'days', source: 'agency-history right tail' },
        ],
        output: { symbol: 'shock', label: 'multi-factor stress vector' },
        notes: 'Applied to the optimizer baseline to produce the stress card; the scenario engine re-solves the full schedule under this shock.',
      },
      {
        id: 'recommendation-strength',
        label: 'Recommendation strength',
        plain: 'strength = sign(ΔNPV_opt) · min( ΔNPV_opt / NPV_current, 1 ) · confidence_opt',
        inputs: [
          { symbol: 'ΔNPV_opt', label: 'NPV uplift of optimized scenario', unit: '$' },
          { symbol: 'confidence_opt', label: 'optimizer confidence', unit: '%', source: 'scenario engine calibration' },
        ],
        output: { symbol: 'strength', label: 'recommendation strength', unit: '−1..+1' },
        notes: 'Drives the badge tone on the optimizer card — strong positive recommendations render in emerald; weak or negative ones in slate.',
      },
    ],
  },
];
