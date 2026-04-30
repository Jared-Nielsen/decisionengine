// =============================================================================
// Lean Business Case — formula catalog.
// vizId scheme: `lbc:<panel-slug>`.
//
// Every entry carries `dataSourceIds` so the Data-Sources icon trio resolves
// to a populated list. IDs match the registry in
// `src/app/prism/reference/data-sources/`.
// =============================================================================
import type { VizFormulaSet } from '../../types';

export const leanBusinessCaseFormulas: VizFormulaSet[] = [
  {
    vizId: 'lbc:project-team',
    label: 'Project Team',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Full-width card above the hero listing the six core engineers carrying the PRISM rollout: Bill Madden (Senior Cloud), John Trevino (Senior System Architect), Mitch Kraemer (Senior OT), Chris Byler (Senior Cybersecurity), Elijah Weber (Cloud), Jared Nielsen (Senior Solution Architect / Epic Owner).",
    dataSourceIds: ['rest-model-registry', 'sirion-clm', 'edw-mpc'],
    formulas: [
      {
        id: 'team-roster',
        label: 'Team roster',
        plain: 'team = [{name, role, iconKey} … ]   sourced from LBC_TEAM',
        inputs: [
          { symbol: 'LBC_TEAM', label: 'team roster array', source: 'lbc.data.ts' },
        ],
        output: { symbol: 'team', label: 'rendered roster grid' },
      },
    ],
  },
  {
    vizId: 'lbc:hero',
    label: 'Epic Hypothesis + WSJF badge',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "The hero strip carries the epic hypothesis — the if-then bet of the entire 13-refinery PRISM rollout — and the live WSJF score that ranks this initiative against the rest of the portfolio. The meta row shows Epic Owner, sponsor, last and next governance review, and capex envelope.",
    dataSourceIds: ['rest-margin-svc', 'rest-optimizer-svc', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'wsjf-formula',
        label: 'WSJF score',
        latex: 'wsjf = \\frac{BV + TC + RR}{JS}',
        plain: 'wsjf = (business value + time criticality + risk reduction) / job size',
        inputs: [
          { symbol: 'BV', label: 'business value', unit: 'SAFe scale 1–13', source: 'sponsor scoring + LBC ROI' },
          { symbol: 'TC', label: 'time criticality', unit: 'SAFe scale 1–13', source: 'cost of delay / quarter slip' },
          { symbol: 'RR', label: 'risk reduction', unit: 'SAFe scale 1–13', source: 'risk register impact-shift' },
          { symbol: 'JS', label: 'job size', unit: 'SAFe scale 1–13', source: 'eng + change-mgmt scope' },
        ],
        output: { symbol: 'wsjf', label: 'WSJF score', unit: 'unitless' },
        notes: 'Higher is better; the LBC ranks initiatives by descending WSJF.',
        references: ['SAFe 6.0 — WSJF prioritisation'],
      },
      {
        id: 'wsjf-tier',
        label: 'WSJF tier classifier',
        plain: 'tier = top  (score ≥ 6) | high (≥ 3.5) | mid (≥ 2) | low (< 2)',
        inputs: [{ symbol: 'wsjf', label: 'WSJF score', unit: 'unitless' }],
        output: { symbol: 'tier', label: 'badge tier' },
      },
    ],
  },
  {
    vizId: 'lbc:problem-opportunity',
    label: 'Problem · Opportunity drill-through',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Five pain points pulled from the PRISM use-case library. Each row carries a click-through to the lens that addresses it — a quick proof to the sponsor that every claim ties back to running code.",
    dataSourceIds: ['rest-margin-svc', 'mes-mpc', 'pi-galveston', 'pi-garyville', 'sap-s4'],
    formulas: [
      {
        id: 'gap-aggregation',
        label: 'Pain-point dollar gap',
        plain: 'gap_$/yr = sum_lens (gap_$/bbl × throughput_bbl/yr)',
        inputs: [
          { symbol: 'gap_$/bbl', label: 'lens-attributed margin gap', unit: '$/bbl', source: 'Margin Intelligence' },
          { symbol: 'throughput_bbl/yr', label: 'fleet throughput', unit: 'bbl/yr', source: 'SAP throughput roll-up' },
        ],
        output: { symbol: 'gap_$/yr', label: 'total addressable gap', unit: '$/yr' },
      },
    ],
  },
  {
    vizId: 'lbc:solution-outcome',
    label: 'Solution · Intended Outcome',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Auto-summary of the POA WBS rolled up to phase level. Each phase line carries its PI band and a one-sentence description so the executive can map money to work without opening the Gantt.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-model-registry', 'edw-mpc'],
    formulas: [
      {
        id: 'wbs-rollup',
        label: 'WBS phase roll-up',
        plain: 'phase_cost = Σ task ∈ phase  plannedCost',
        inputs: [{ symbol: 'plannedCost', label: 'task planned cost', unit: 'USD', source: 'POA budget module' }],
        output: { symbol: 'phase_cost', label: 'phase planned cost', unit: 'USD' },
      },
    ],
  },

  // ── Scope (NEW) ─────────────────────────────────────────────────────────
  {
    vizId: 'lbc:refinery-roster',
    label: '13-Refinery Rollout Roster',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "All 13 Marathon refineries on one screen, sorted by wave. For each site you see configuration, wave assignment (1–4), expected $/bbl realised uplift, throughput MMbbl/yr, capex allocation $M, downtime delta hours/year, and a six-gate readiness pip strip.",
    dataSourceIds: ['sap-s4', 'mes-mpc', 'edw-mpc', 'cognite-cdf', 'pi-galveston', 'pi-garyville', 'pi-robinson'],
    formulas: [
      {
        id: 'site-annual-benefit',
        label: 'Per-site annual benefit',
        latex: 'B_i = \\Delta m_i \\cdot Q_i',
        plain: 'B_i = uplift_i $/bbl × throughput_i bbl/yr',
        inputs: [
          { symbol: 'Δm_i', label: 'site realised margin uplift', unit: '$/bbl', source: 'Margin Intelligence' },
          { symbol: 'Q_i',  label: 'site throughput',              unit: 'bbl/yr', source: 'SAP S/4 + MES' },
        ],
        output: { symbol: 'B_i', label: 'annual benefit per site', unit: '$/yr' },
      },
      {
        id: 'fleet-weighted-uplift',
        label: 'Fleet-weighted uplift',
        latex: '\\overline{\\Delta m} = \\frac{\\sum_i \\Delta m_i Q_i}{\\sum_i Q_i}',
        plain: 'fleet_uplift = throughput-weighted average of per-site uplift',
        inputs: [
          { symbol: 'Δm_i', label: 'site uplift', unit: '$/bbl' },
          { symbol: 'Q_i',  label: 'site throughput', unit: 'bbl/yr' },
        ],
        output: { symbol: 'fleet_uplift', label: 'fleet uplift', unit: '$/bbl' },
      },
      {
        id: 'site-downtime-delta',
        label: 'Site downtime delta',
        plain: 'Δh_i = h_baseline_i − h_target_i',
        inputs: [
          { symbol: 'h_baseline_i', label: 'baseline unplanned hours', unit: 'h/yr', source: 'SAP PM' },
          { symbol: 'h_target_i',   label: 'post-PRISM unplanned hours', unit: 'h/yr', source: 'Asset Reliability lens' },
        ],
        output: { symbol: 'Δh_i', label: 'downtime avoided per site', unit: 'h/yr' },
      },
    ],
  },
  {
    vizId: 'lbc:wave-plan',
    label: 'Rollout Wave Plan (PI 1–8)',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Four-wave rollout cadence prioritised lowest-execution-risk first. Wave 1 — Catlettsburg + Canton — is the MVP pilot (mature OT, small blast radius). Wave 2 replicates across the Midwest. Wave 3 brings in the Gulf giants (Galveston Bay + Garyville) only after methodology is proven. Wave 4 closes out the West Coast and Mid-Continent.",
    dataSourceIds: ['rest-optimizer-svc', 'edw-mpc', 'sap-s4', 'cognite-cdf'],
    formulas: [
      {
        id: 'wave-readiness-score',
        label: 'Wave readiness score (composite)',
        plain: 'rs_w = mean_{i ∈ wave w} mean_g  pipScore(readiness_{i,g})',
        inputs: [
          { symbol: 'pipScore', label: 'green=1, amber=0.5, red=0' },
          { symbol: 'g',        label: 'readiness gate (6 total)' },
          { symbol: 'i',        label: 'refinery within wave' },
        ],
        output: { symbol: 'rs_w', label: 'wave readiness 0..1' },
        notes: 'Used to rank waves so the LBC pilot wave is the highest readiness score, not the highest $ value.',
      },
      {
        id: 'first-value-date',
        label: 'First-value milestone',
        plain: 'first_value = wave_start + (3/5) × wave_duration',
        inputs: [
          { symbol: 'wave_start',    label: 'first day of PI band', unit: 'date' },
          { symbol: 'wave_duration', label: 'PI count × 12 weeks',  unit: 'days' },
        ],
        output: { symbol: 'first_value', label: 'date of first measurable value capture' },
      },
    ],
  },
  {
    vizId: 'lbc:site-readiness',
    label: 'Site Readiness Matrix (13 × 6)',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Heat-map of execution risk across 13 refineries × 6 readiness gates: data plane, OT segmentation, operator training, console refresh, change management, and cyber clearance. Green dots are cleared; amber are in-progress; red are blockers.",
    dataSourceIds: ['cognite-cdf', 'pi-galveston', 'pi-garyville', 'pi-robinson', 'apc-galveston', 'apc-garyville', 'mes-mpc'],
    formulas: [
      {
        id: 'gate-pass-rate',
        label: 'Gate pass rate',
        plain: 'passRate_g = | { i : readiness_{i,g} = green } | / N',
        inputs: [
          { symbol: 'g', label: 'readiness gate' },
          { symbol: 'N', label: 'total refineries (13)' },
        ],
        output: { symbol: 'passRate_g', label: 'fraction sites cleared on gate g', unit: '0..1' },
      },
      {
        id: 'execution-risk-index',
        label: 'Execution risk index',
        plain: 'ERI = 1 − meanGate(passRate_g)',
        inputs: [{ symbol: 'passRate_g', label: 'per-gate pass rate' }],
        output: { symbol: 'ERI', label: 'execution risk', unit: '0..1, lower is better' },
      },
    ],
  },

  {
    vizId: 'lbc:business-benefits',
    label: 'Business Benefits / Value',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Five KPI cards summarising the PRISM thesis — margin uplift, downtime reduction, Solomon EII, Tier 1+2 PSE, working capital — plus a per-refinery contribution bar showing how each of the 13 sites adds to the fleet annual benefit.",
    dataSourceIds: ['rest-margin-svc', 'sap-s4', 'mes-mpc', 'lab-galveston', 'edw-mpc'],
    formulas: [
      {
        id: 'realised-margin',
        label: 'Realised margin uplift',
        latex: '\\Delta m = m_{post} - m_{pre}',
        plain: 'Δm = post-PRISM realised $/bbl − baseline realised $/bbl',
        inputs: [
          { symbol: 'm_post', label: 'post-PRISM realised', unit: '$/bbl', source: 'Margin Intelligence attribution' },
          { symbol: 'm_pre', label: 'baseline realised', unit: '$/bbl', source: 'pre-PRISM 12-month average' },
        ],
        output: { symbol: 'Δm', label: 'margin uplift', unit: '$/bbl' },
      },
      {
        id: 'downtime-pct',
        label: 'Unplanned downtime delta',
        plain: 'downtime% = (h_pre − h_post) / h_pre',
        inputs: [
          { symbol: 'h_pre', label: 'baseline unplanned hours', unit: 'h/yr', source: 'SAP PM' },
          { symbol: 'h_post', label: 'post-PRISM unplanned hours', unit: 'h/yr', source: 'SAP PM' },
        ],
        output: { symbol: 'downtime%', label: 'reduction', unit: '%' },
      },
      {
        id: 'site-share',
        label: 'Per-site benefit share',
        plain: 'share_i = B_i / Σ B_i',
        inputs: [{ symbol: 'B_i', label: 'site annual benefit', unit: '$/yr' }],
        output: { symbol: 'share_i', label: 'fraction of fleet benefit', unit: '0..1' },
      },
    ],
  },

  {
    vizId: 'lbc:financials-range',
    label: 'Financials with Confidence Ranges (NPV / IRR / Payback)',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "SAFe LBC requires ranges, not point estimates. NPV, IRR, and payback are each shown as low–base–high bands derived from ±10% on annual benefit and ±15% on capex. The tornado below ranks task-level sensitivities by Pearson correlation.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-margin-svc', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'npv',
        label: 'NPV',
        latex: 'NPV = -C_0 + \\sum_{y=1}^{Y} \\frac{AB_y}{(1+r)^y}',
        plain: 'NPV = −capex + Σ benefit_y / (1+r)^y',
        inputs: [
          { symbol: 'C_0',  label: 'capex envelope',          unit: 'USD' },
          { symbol: 'AB_y', label: 'annual benefit (year y)', unit: 'USD/yr' },
          { symbol: 'r',    label: 'discount rate',           unit: 'fraction' },
          { symbol: 'Y',    label: 'horizon',                 unit: 'years' },
        ],
        output: { symbol: 'NPV', label: 'net present value', unit: 'USD' },
      },
      {
        id: 'npv-band',
        label: 'NPV confidence band',
        plain: 'NPV ∈ [NPV(AB×0.9, C×1.15), NPV(AB×1.1, C×0.85)]',
        inputs: [
          { symbol: 'AB', label: 'annual benefit', unit: 'USD/yr' },
          { symbol: 'C',  label: 'capex',          unit: 'USD' },
        ],
        output: { symbol: 'NPV_low / NPV_base / NPV_high', label: 'three-point envelope', unit: 'USD' },
        notes: 'SAFe explicitly recommends ranges over point estimates; bounds here are MC-derived.',
      },
      {
        id: 'irr',
        label: 'IRR (Newton iteration)',
        plain: 'find r such that  −capex + Σ AB / (1+r)^y = 0',
        inputs: [
          { symbol: 'capex', label: 'capex envelope',     unit: 'USD' },
          { symbol: 'AB',    label: 'annual benefit',     unit: 'USD/yr' },
          { symbol: 'Y',     label: 'horizon',            unit: 'years' },
        ],
        output: { symbol: 'IRR', label: 'internal rate of return', unit: 'fraction' },
      },
      {
        id: 'payback',
        label: 'Payback period',
        plain: 'payback = capex / annual_benefit',
        inputs: [
          { symbol: 'capex', label: 'capex envelope', unit: 'USD' },
          { symbol: 'AB',    label: 'annual benefit', unit: 'USD/yr' },
        ],
        output: { symbol: 'payback', label: 'payback period', unit: 'years' },
      },
      {
        id: 'tornado-pearson',
        label: 'Tornado — Pearson correlation',
        latex: '\\rho_i = \\frac{Cov(d_i, T)}{\\sigma_{d_i} \\cdot \\sigma_T}',
        plain: 'ρ_i = Cov(task_i duration draw, project completion) / (σ_d × σ_T)',
        inputs: [
          { symbol: 'd_i', label: 'task duration draws (per iter)', unit: 'days' },
          { symbol: 'T',   label: 'project completion (per iter)',   unit: 'days' },
        ],
        output: { symbol: 'ρ_i', label: 'sensitivity', unit: '−1..1' },
      },
    ],
  },

  {
    vizId: 'lbc:cost-of-delay',
    label: 'Cost of Delay (SAFe explicit)',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "SAFe asks Cost of Delay to live as its own line, not just inside WSJF. Every month of slip surrenders one month of fleet annual benefit (≈ $37M/month). The breakdown decomposes the four levers: margin uplift forgone, downtime $ at risk, Solomon EII improvement deferred, working-capital release deferred.",
    dataSourceIds: ['rest-margin-svc', 'sap-s4', 'edw-mpc', 'argus-crude', 'platts-products'],
    formulas: [
      {
        id: 'cod-monthly',
        label: 'Monthly cost of delay',
        latex: 'CoD_{/mo} = \\frac{AB}{12}',
        plain: 'CoD_per_month = annual_benefit / 12',
        inputs: [{ symbol: 'AB', label: 'fleet annual benefit', unit: 'USD/yr' }],
        output: { symbol: 'CoD_/mo', label: 'cost of delay', unit: 'USD/month' },
      },
      {
        id: 'cod-quarterly',
        label: 'Quarterly cost of delay',
        plain: 'CoD_per_quarter = 3 × CoD_per_month',
        inputs: [{ symbol: 'CoD_/mo', label: 'monthly CoD', unit: 'USD/month' }],
        output: { symbol: 'CoD_/quarter', label: 'quarterly CoD', unit: 'USD/quarter' },
      },
      {
        id: 'lever-decomposition',
        label: 'Lever decomposition',
        plain: 'CoD_/mo = uplift_lost + downtime_value_lost + CO2_slip + WC_release_deferred',
        inputs: [
          { symbol: 'uplift_lost',           label: 'margin uplift forgone (× 13 sites)', unit: 'USD/month' },
          { symbol: 'downtime_value_lost',   label: 'avoided-downtime $ at risk',          unit: 'USD/month' },
          { symbol: 'eii_slip',              label: 'Solomon EII improvement deferred',    unit: 'USD/month' },
          { symbol: 'WC_release_deferred',   label: 'working-capital release deferred',    unit: 'USD/month' },
        ],
        output: { symbol: 'CoD_/mo', label: 'monthly cost of delay', unit: 'USD/month' },
      },
    ],
  },

  {
    vizId: 'lbc:wsjf',
    label: 'WSJF panel (sliders + portfolio rank)',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "The WSJF panel exposes the four SAFe-scale sliders and ranks the PRISM rollout against four other refinery initiatives. The amber bar is PRISM; cyan bars are peer initiatives.",
    dataSourceIds: ['rest-optimizer-svc', 'edw-mpc'],
    formulas: [
      {
        id: 'portfolio-rank',
        label: 'Portfolio rank',
        plain: 'rank_i = arg_sort_desc(wsjf_i)',
        inputs: [{ symbol: 'wsjf_i', label: 'WSJF for portfolio initiative i', unit: 'unitless' }],
        output: { symbol: 'rank_i', label: 'descending rank' },
      },
    ],
  },
  {
    vizId: 'lbc:assumptions-dependencies-risks',
    label: 'Assumptions · Dependencies · Risks',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Three columns separated per the SAFe LBC template. Assumptions show validation status. Dependencies are vendors / regulators / cross-team / data / infra with owner + due date. Risks carry a technical / business / operational classification, an explicit mitigation, and an owner.",
    dataSourceIds: ['rest-optimizer-svc', 'sap-s4', 'sirion-clm', 'cognite-cdf', 'edw-mpc'],
    formulas: [
      {
        id: 'risk-rank',
        label: 'Risk rank by expected loss',
        latex: 'EL_i = p_i \\cdot c_i',
        plain: 'expected_loss_i = probability_i × cost_impact_i',
        inputs: [
          { symbol: 'p_i', label: 'risk probability', unit: '0–1', source: 'POA risk register' },
          { symbol: 'c_i', label: 'risk cost impact', unit: 'USD', source: 'POA risk register' },
        ],
        output: { symbol: 'EL_i', label: 'expected loss', unit: 'USD' },
      },
      {
        id: 'dependency-slip-cost',
        label: 'Dependency slip cost',
        plain: 'slip_$ = days_late × CoD_/day',
        inputs: [
          { symbol: 'days_late', label: 'days past due',          unit: 'days' },
          { symbol: 'CoD_/day',  label: 'cost of delay per day',  unit: 'USD/day' },
        ],
        output: { symbol: 'slip_$', label: 'slip cost', unit: 'USD' },
      },
      {
        id: 'risk-classification',
        label: 'Risk classification',
        plain: 'classification ∈ { technical, business, operational }',
        inputs: [{ symbol: 'risk', label: 'risk register row' }],
        output: { symbol: 'classification', label: 'SAFe risk class' },
        references: ['SAFe 6.0 — risks-and-mitigations'],
      },
    ],
  },
  {
    vizId: 'lbc:nfrs',
    label: 'Non-Functional Requirements table',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "NFRs across performance, security, scalability, reliability, and usability with a green-amber-red status pip per row. Amber rows are the open execution risks the LBC declares to the sponsor.",
    dataSourceIds: ['rest-optimizer-svc', 'cognite-cdf', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'nfr-status',
        label: 'NFR status classifier',
        plain: 'status = green (target met) | amber (within 30%) | red (out of envelope)',
        inputs: [
          { symbol: 'measured', label: 'measured NFR value' },
          { symbol: 'target',   label: 'NFR target' },
        ],
        output: { symbol: 'status', label: 'tone' },
      },
    ],
  },
  {
    vizId: 'lbc:cost-estimate',
    label: 'Cost Estimate (multi-level budget)',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Multi-level budget tree (category → line) with EVM roll-ups. Each category bar shows actual / planned utilisation; the EVM strip below shows VAC, SPI, and TCPI.",
    dataSourceIds: ['sap-s4', 'edw-mpc', 'rest-margin-svc'],
    formulas: [
      {
        id: 'evm-cpi',
        label: 'CPI — Cost Performance Index',
        latex: 'CPI = \\frac{EV}{AC}',
        plain: 'cpi = earned value / actual cost',
        inputs: [
          { symbol: 'EV', label: 'earned value', unit: 'USD', source: 'POA percentComplete × planned' },
          { symbol: 'AC', label: 'actual cost',  unit: 'USD', source: 'POA actuals' },
        ],
        output: { symbol: 'CPI', label: 'cost performance index', unit: 'unitless' },
        references: ['PMI PMBOK 7 — EVM'],
      },
      {
        id: 'evm-eac',
        label: 'EAC — Estimate at Completion (CPI-based)',
        latex: 'EAC = AC + \\frac{BAC - EV}{CPI}',
        plain: 'eac = AC + (BAC − EV) / CPI',
        inputs: [
          { symbol: 'AC',  label: 'actual cost',          unit: 'USD' },
          { symbol: 'BAC', label: 'budget at completion', unit: 'USD' },
          { symbol: 'EV',  label: 'earned value',         unit: 'USD' },
          { symbol: 'CPI', label: 'cost performance index', unit: 'unitless' },
        ],
        output: { symbol: 'EAC', label: 'estimate at completion', unit: 'USD' },
      },
      {
        id: 'evm-tcpi',
        label: 'TCPI — To-Complete Performance Index',
        latex: 'TCPI = \\frac{BAC - EV}{BAC - AC}',
        plain: 'tcpi = (BAC − EV) / (BAC − AC)',
        inputs: [
          { symbol: 'BAC', label: 'budget at completion', unit: 'USD' },
          { symbol: 'EV',  label: 'earned value',         unit: 'USD' },
          { symbol: 'AC',  label: 'actual cost',          unit: 'USD' },
        ],
        output: { symbol: 'TCPI', label: 'to-complete CPI required', unit: 'unitless' },
      },
    ],
  },
  {
    vizId: 'lbc:timeline',
    label: 'Timeline + Monte Carlo summary',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Mini-Gantt of the five POA phases (cyan today marker) plus a Monte Carlo S-curve summary. The right-side P50 / P70 / P90 numbers come from the same MC engine that powers the Solution Roadmap.",
    dataSourceIds: ['rest-optimizer-svc', 'edw-mpc', 'rest-model-registry'],
    formulas: [
      {
        id: 'pert-mu',
        label: 'PERT mean duration',
        latex: '\\mu = \\frac{O + 4M + P}{6}',
        plain: 'μ = (optimistic + 4 × most-likely + pessimistic) / 6',
        inputs: [
          { symbol: 'O', label: 'optimistic duration',  unit: 'days' },
          { symbol: 'M', label: 'most-likely duration', unit: 'days' },
          { symbol: 'P', label: 'pessimistic duration', unit: 'days' },
        ],
        output: { symbol: 'μ', label: 'PERT mean', unit: 'days' },
        references: ['PMI PMBOK 7 — PERT/Beta'],
      },
      {
        id: 'pert-sigma',
        label: 'PERT variance',
        latex: '\\sigma^2 = \\left(\\frac{P - O}{6}\\right)^2',
        plain: 'σ² = ((P − O) / 6)²',
        inputs: [
          { symbol: 'O', label: 'optimistic',  unit: 'days' },
          { symbol: 'P', label: 'pessimistic', unit: 'days' },
        ],
        output: { symbol: 'σ²', label: 'variance', unit: 'days²' },
      },
      {
        id: 'mc-percentile',
        label: 'Percentile from sorted MC samples',
        plain: 'P_q = sortedAsc[lerp(0..N-1, q)]',
        inputs: [
          { symbol: 'q',         label: 'percentile',                   unit: '0..1' },
          { symbol: 'sortedAsc', label: 'sorted ascending sample array' },
        ],
        output: { symbol: 'P_q', label: 'completion-day percentile', unit: 'days' },
      },
    ],
  },

  {
    vizId: 'lbc:governance',
    label: 'Governance — reviewers + 4-check criteria',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Reviewer roster (Portfolio Steering, Lean Portfolio Management, Enterprise Architects, Business Owners) with cadence and scope, plus the four-check approval criteria — Strategic Fit, Economic Viability, Risk Balance, Capacity Readiness — each with a green/amber/red pip and rationale.",
    dataSourceIds: ['rest-model-registry', 'sirion-clm', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'criteria-aggregate',
        label: 'Approval-criteria composite',
        plain: 'overall = green if all criteria green; amber if any amber and none red; red if any red',
        inputs: [{ symbol: 'criteria_status', label: 'per-criterion green/amber/red' }],
        output: { symbol: 'overall', label: 'composite approval signal' },
        references: ['SAFe 6.0 — LBC approval'],
      },
      {
        id: 'review-cadence',
        label: 'Review cadence',
        plain: 'reviewers = { Portfolio Steering: quarterly, LPM: monthly, EA: per PI, BO: per PI Planning }',
        inputs: [{ symbol: 'reviewer_role', label: 'reviewer body identifier' }],
        output: { symbol: 'reviewers', label: 'reviewer cadence map' },
      },
    ],
  },

  {
    vizId: 'lbc:approval-controls',
    label: 'Approval · Version History · Export',
    appSlug: 'lean-business-case',
    appLabel: 'Lean Business Case',
    explanation:
      "Sponsor → PM → Executive workflow with a four-row version log and four export targets (PDF / Word / Excel / JSON). Approval state is mocked locally — IDB-backed in production.",
    dataSourceIds: ['rest-model-registry', 'sirion-clm', 'sap-s4'],
    formulas: [
      {
        id: 'version-diff',
        label: 'Version diff (line-level)',
        plain: 'diff(v1, v2) = lines added + lines removed across SAFe sections',
        inputs: [
          { symbol: 'v1', label: 'previous version JSON' },
          { symbol: 'v2', label: 'current version JSON' },
        ],
        output: { symbol: 'diff', label: 'change set' },
      },
    ],
  },
];
