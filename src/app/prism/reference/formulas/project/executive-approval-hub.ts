// =============================================================================
// Executive Approval Hub — formula catalog.
// vizId scheme: `approval-hub:<panel-slug>`.
//
// Aligned with LBC: classified risks (LBC_RISKS_LBC), range financials
// (LBC_FINANCIALS_RANGE), explicit Cost of Delay (LBC_COD), 4-check approval
// criteria (LBC_GOVERNANCE.approvalCriteria), 13-refinery wave status
// (LBC_REFINERIES + LBC_WAVES). Every entry now carries `dataSourceIds`.
// =============================================================================
import type { VizFormulaSet } from '../../types';

export const executiveApprovalHubFormulas: VizFormulaSet[] = [
  {
    vizId: 'approval-hub:header',
    label: 'Project header + health score',
    appSlug: 'approval-hub',
    appLabel: 'Executive Approval Hub',
    explanation:
      "The header carries the project name, sponsor, Epic Owner J. Nielsen, the overall health score (composite of EVM, MC P70, and risk-fire rate), envelope, EAC, MC P50 finish, and the LBC governance review dates. Single-glance summary of where the project sits.",
    dataSourceIds: ['rest-margin-svc', 'rest-optimizer-svc', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'health-score',
        label: 'Health score (composite)',
        latex: 'H = 100 \\cdot w_e (1 - |1 - CPI|) + w_m \\cdot \\Phi_{MC}^{P70} + w_r (1 - \\bar p_{risk})',
        plain: 'H = weighted blend of CPI proximity to 1, MC P70 success prob, and inverse risk-fire rate',
        inputs: [
          { symbol: 'CPI',     label: 'cost performance index',         unit: 'unitless' },
          { symbol: 'Φ_MC^P70', label: 'P(complete by P70 deadline)',     unit: '0..1' },
          { symbol: 'p_risk',  label: 'avg risk fire probability',       unit: '0..1' },
          { symbol: 'w_*',     label: 'weights summing to 1',            unit: 'unitless' },
        ],
        output: { symbol: 'H', label: 'health score', unit: '0..100' },
      },
    ],
  },
  {
    vizId: 'approval-hub:vision-snapshot',
    label: 'Vision snapshot',
    appSlug: 'approval-hub',
    appLabel: 'Executive Approval Hub',
    explanation:
      "Compressed Solution Vision hero — the same one-paragraph statement plus three outcome chips (margin, downtime, EII). Click-through to the full Vision via the corner link.",
    dataSourceIds: ['rest-margin-svc', 'edw-mpc', 'sap-s4'],
    formulas: [
      {
        id: 'snapshot-extract',
        label: 'Snapshot extractor',
        plain: 'snapshot = first paragraph(vision.statement) + top-3(outcomes by improvement %)',
        inputs: [{ symbol: 'vision', label: 'vision module record' }],
        output: { symbol: 'snapshot', label: 'compressed canvas' },
      },
    ],
  },
  {
    vizId: 'approval-hub:business-case-highlights',
    label: 'Business case highlights · ranges + Cost of Delay',
    appSlug: 'approval-hub',
    appLabel: 'Executive Approval Hub',
    explanation:
      "NPV, IRR, and payback rendered as low-base-high bands (per SAFe LBC, ranges not point estimates) plus the explicit Cost of Delay tile — every month of slip surrenders one month of $445M/yr fleet realised value. Same numbers as the LBC; re-rendered so the CEO never has to chase between modules.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-margin-svc', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'annual-benefit',
        label: 'Annual benefit',
        plain: 'AB = Σ Δm_i × Q_i  (over 13 refineries)',
        inputs: [
          { symbol: 'Δm_i', label: 'realised margin uplift per site', unit: '$/bbl' },
          { symbol: 'Q_i',  label: 'site throughput',                 unit: 'bbl/yr' },
        ],
        output: { symbol: 'AB', label: 'fleet annual benefit', unit: '$/yr' },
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
      },
      {
        id: 'cod-monthly',
        label: 'Cost of Delay',
        latex: 'CoD_{/mo} = AB / 12',
        plain: 'cost_of_delay_per_month = annual_benefit / 12',
        inputs: [{ symbol: 'AB', label: 'fleet annual benefit', unit: 'USD/yr' }],
        output: { symbol: 'CoD', label: 'cost of delay', unit: 'USD/month' },
      },
    ],
  },
  {
    vizId: 'approval-hub:roadmap-mini',
    label: 'Mini roadmap · wave-tagged',
    appSlug: 'approval-hub',
    appLabel: 'Executive Approval Hub',
    explanation:
      "Embedded shrink of the Solution Roadmap S-curve with P50 / P70 / P90 bands. PI band coloured pills along the top show which LBC wave each PI belongs to (W1 emerald, W2 cyan, W3 amber, W4 violet) — same palette as the LBC roster.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-model-registry', 'edw-mpc'],
    formulas: [
      {
        id: 'minify-curve',
        label: 'Curve minify',
        plain: 'fewer points (8 PIs) + tighter padding; same area-band polygons as Roadmap',
        inputs: [{ symbol: 'value_curve', label: 'cumulative value bands' }],
        output: { symbol: 'mini', label: 'rendered svg' },
      },
      {
        id: 'wave-pi-mapping',
        label: 'Wave-to-PI mapping',
        plain: 'wave(pi) = floor((pi − 1) / 2) + 1   for pi ∈ 1..8',
        inputs: [{ symbol: 'pi', label: 'program increment 1..8' }],
        output: { symbol: 'wave', label: 'LBC wave 1..4' },
        notes: 'Same mapping the LBC Wave Plan canvas + Solution Vision roadmap snapshot use.',
      },
    ],
  },
  {
    vizId: 'approval-hub:metrics-cards',
    label: 'Live metrics · LBC top-3 risks',
    appSlug: 'approval-hub',
    appLabel: 'Executive Approval Hub',
    explanation:
      "Three cards plus the top-3 LBC risk list. On-time probability is P(MC ≤ baseline finish day); EAC is CPI-based; annual benefit is the 13-site fleet steady-state $/yr. Risks are pulled from LBC_RISKS_LBC (classified — technical / business / operational / safety / compliance — with explicit mitigation), not the raw POA risk register.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-margin-svc', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'on-time-prob',
        label: 'On-time completion probability',
        plain: 'P(on-time) = #(samples_i ≤ baseline_finish_day) / N',
        inputs: [
          { symbol: 'samples_i',           label: 'MC completion samples', unit: 'days' },
          { symbol: 'baseline_finish_day', label: 'baseline finish day' },
          { symbol: 'N',                   label: 'iterations' },
        ],
        output: { symbol: 'P(on-time)', label: 'success probability', unit: '0..1' },
      },
      {
        id: 'top3-risks',
        label: 'Top-3 LBC risks by expected loss',
        plain: 'top3 = sortDesc(p_i · impact_i)[:3]   on LBC_RISKS_LBC',
        inputs: [
          { symbol: 'p_i',      label: 'risk probability' },
          { symbol: 'impact_i', label: 'cost impact', unit: 'USD' },
        ],
        output: { symbol: 'top3', label: 'rendered list w/ classification + mitigation' },
      },
    ],
  },
  {
    vizId: 'approval-hub:wave-status',
    label: '13-refinery wave status',
    appSlug: 'approval-hub',
    appLabel: 'Executive Approval Hub',
    explanation:
      "Same 13-refinery strip the LBC roster + Solution Vision wave strip surface — re-rendered into the cockpit so the CEO sees scope at the same glance. Sites coloured by LBC wave assignment (W1 emerald, W2 cyan, W3 amber, W4 violet) with each site's $/bbl uplift.",
    dataSourceIds: ['sap-s4', 'mes-mpc', 'edw-mpc', 'cognite-cdf'],
    formulas: [
      {
        id: 'fleet-totals',
        label: 'Fleet totals',
        plain: 'fleet_total = Σ_i metric_i  for each refinery i',
        inputs: [
          { symbol: 'metric_i', label: 'per-site metric (uplift, throughput, capex)' },
        ],
        output: { symbol: 'fleet_total', label: 'rolled-up fleet total' },
      },
    ],
  },
  {
    vizId: 'approval-hub:intent-summary',
    label: 'Solution Intent summary',
    appSlug: 'approval-hub',
    appLabel: 'Executive Approval Hub',
    explanation:
      "Capabilities + NFR pass-rate plus a sample of Variable Intent. Two-column compress of the Solution Intent module.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-model-registry', 'edw-mpc'],
    formulas: [
      {
        id: 'nfr-pass',
        label: 'NFR pass-rate',
        plain: 'pass% = #green / total',
        inputs: [{ symbol: '#green', label: 'green-status NFR rows' }],
        output: { symbol: 'pass%', label: 'pass rate', unit: '%' },
      },
    ],
  },
  {
    vizId: 'approval-hub:risk-mc-summary',
    label: 'Risk · Monte Carlo summary',
    appSlug: 'approval-hub',
    appLabel: 'Executive Approval Hub',
    explanation:
      "S-curve of cumulative completion probability against project days plus a 6-bar tornado. Same maths as the Roadmap module's MC summary — re-rendered into the cockpit's tighter grid. Tornado bars are capped at 48% from centre so they never overflow the row.",
    dataSourceIds: ['rest-optimizer-svc', 'rest-model-registry', 'edw-mpc'],
    formulas: [
      {
        id: 'cumulative-cdf',
        label: 'Empirical CDF',
        plain: 'F(x) = #(samples_i ≤ x) / N',
        inputs: [
          { symbol: 'samples_i', label: 'sorted ascending samples' },
          { symbol: 'N',         label: 'iterations' },
        ],
        output: { symbol: 'F(x)', label: 'empirical CDF' },
      },
      {
        id: 'tornado',
        label: 'Tornado correlation',
        plain: 'ρ_i = Cov(d_i − μ_i, T) / (σ_d · σ_T)',
        inputs: [
          { symbol: 'd_i', label: 'task duration draw' },
          { symbol: 'T',   label: 'project completion (per iter)' },
        ],
        output: { symbol: 'ρ_i', label: 'sensitivity', unit: '−1..1' },
      },
    ],
  },
  {
    vizId: 'approval-hub:approval-controls',
    label: 'Approval controls · 4-check + e-sign',
    appSlug: 'approval-hub',
    appLabel: 'Executive Approval Hub',
    explanation:
      "Four-check approval criteria pulled from LBC_GOVERNANCE.approvalCriteria — Strategic Fit, Economic Viability, Risk Balance, Capacity Readiness — each with a green/amber/red status pip and rationale. E-signature mock plus comment textarea. On Approve the system baselines all four upstream modules (LBC + Intent + Vision + Roadmap), locks the Hub, generates a certificate PDF, and broadcasts notifications to Sponsor + PM + 13 wave PMs.",
    dataSourceIds: ['rest-model-registry', 'sirion-clm', 'sap-s4', 'edw-mpc'],
    formulas: [
      {
        id: 'criteria-aggregate',
        label: 'Approval-criteria composite',
        plain: 'overall = green if all green; amber if any amber and none red; red if any red',
        inputs: [{ symbol: 'criteria_status', label: 'per-criterion green/amber/red' }],
        output: { symbol: 'overall', label: 'composite approval signal' },
        references: ['SAFe 6.0 — LBC approval criteria'],
      },
      {
        id: 'baseline-all',
        label: 'Baseline upstream modules',
        plain: 'on approve → for each m ∈ {LBC, Intent, Vision, Roadmap}: appendVersion({slug, payload, signer, baselinedAt})',
        inputs: [
          { symbol: 'm',       label: 'module slug' },
          { symbol: 'payload', label: 'module record at approval time' },
        ],
        output: { symbol: 'version', label: 'persisted baseline' },
      },
      {
        id: 'certificate',
        label: 'Certificate generation',
        plain: 'certificate = composite_pdf(LBC summary + Vision hero + Roadmap snapshot + signature meta)',
        inputs: [
          { symbol: 'signer', label: 'signer identity' },
          { symbol: 'ts',     label: 'baseline timestamp' },
        ],
        output: { symbol: 'certificate', label: 'PDF asset' },
      },
    ],
  },
];
