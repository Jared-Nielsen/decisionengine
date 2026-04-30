// =============================================================================
// Lean Business Case auto-population values.
//
// Anchors that the LBC page renders by default. Numbers are deterministic and
// align with the rest of the demo (POA + Solution Vision + Roadmap).
// =============================================================================

export interface LbcKpi {
  label: string;
  value: string;
  unit: string;
  /** -100..+100 sparkline-friendly trend. */
  trend: number[];
  delta: number;
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
}

export interface LbcPainPoint {
  id: string;
  title: string;
  detail: string;
  /** PRISM lens slug this drills through to. */
  drillLens: string;
}

export interface LbcAssumption {
  id: string;
  text: string;
  status: 'validated' | 'in-progress' | 'flagged';
  /** Why this assumption matters — what the rest of the LBC depends on. */
  reasoning: string;
  /** How we'd prove or disprove it. */
  validationMethod: string;
  /** Owner of the validation evidence. */
  owner: string;
  /** When we re-test the assumption (ISO date). */
  retestDate: string;
  /** What breaks if the assumption is invalidated. */
  impactIfFalse: string;
}

export interface LbcConstraint {
  id: string;
  category: 'technical' | 'budget' | 'regulatory' | 'commercial' | 'operational' | 'safety';
  text: string;
  owner: string;
  /** Document or system of record where the constraint is anchored. */
  source: string;
}

export type NfrCategory =
  | 'performance' | 'security' | 'scalability' | 'reliability' | 'usability'
  | 'observability' | 'maintainability' | 'compliance' | 'accessibility'
  | 'data-quality' | 'cost' | 'portability';

export interface LbcNfr {
  id: string;
  category: NfrCategory;
  requirement: string;
  target: string;
  status: 'green' | 'amber' | 'red';
  /** How the NFR is measured / observed. */
  measurement: string;
  /** Which PRISM lens(es) carry the NFR. */
  lensCoverage: string;
  owner: string;
}

export type LbcCostCategory =
  | 'labour' | 'software' | 'hardware' | 'cloud' | 'training' | 'travel' | 'professional' | 'contingency';

export interface LbcCostLine {
  id: string;
  category: LbcCostCategory;
  description: string;
  plannedUsd: number;
  actualUsd: number;
  /** PI band the spend lands in (1-8). */
  piBand: [number, number];
  /** Owner of the line item. */
  owner: string;
  /** Optional refinery scope (omit for fleet-wide). */
  refineryId?: string;
}

export interface LbcRoiInputs {
  /** Net realised margin uplift, $/bbl, fleet-weighted. */
  marginUpliftUsdBbl: number;
  /** Fleet-weighted throughput, MMbbl/yr. */
  throughputMmbblYr: number;
  /** Discount rate for NPV. */
  discountRate: number;
  /** Capex envelope ($M) — initial investment. */
  capexUsdM: number;
  /** Years considered in NPV horizon. */
  horizonYears: number;
}

// =============================================================================
// Project team — surfaced in the LBC ProjectTeam panel.
// =============================================================================
export interface LbcTeamMember {
  id: string;
  name: string;
  role: string;
  /** Domain icon hint used by the team card (cloud / arch / ot / cyber / solution). */
  iconKey: 'cloud' | 'arch' | 'ot' | 'cyber' | 'solution';
}

export const LBC_TEAM: LbcTeamMember[] = [
  { id: 't1', name: 'Bill Madden',    role: 'Senior Cloud Engineer',         iconKey: 'cloud'    },
  { id: 't2', name: 'John Trevino',   role: 'Senior System Architect',       iconKey: 'arch'     },
  { id: 't3', name: 'Mitch Kraemer',  role: 'Senior OT Engineer',            iconKey: 'ot'       },
  { id: 't4', name: 'Chris Byler',    role: 'Senior Cybersecurity Engineer', iconKey: 'cyber'    },
  { id: 't5', name: 'Elijah Weber',   role: 'Cloud Engineer',                iconKey: 'cloud'    },
  { id: 't6', name: 'Jared Nielsen',  role: 'Senior Solution Architect',     iconKey: 'solution' },
];

// ────────────────────────── Defaults ─────────────────────────────────────────
export const LBC_HERO = {
  epicHypothesis:
    'If we deploy PRISM across all 13 MPC refineries, we will lift fleet-weighted realised margin by $0.42/bbl, drop unplanned downtime 22%, and reduce Solomon EII by 4.6 points — all within an 18-month rollout window.',
  status: 'AT-RISK-FOR-RAMP' as const,
  productOwner: 'J. Nielsen',
  sponsor: 'EVP Refining & Operations',
  lastRefreshed: 'Synced 2026-04-30 14:18 from POA + Margin Intelligence',
};

export const LBC_KPIS: LbcKpi[] = [
  {
    label: 'Margin uplift',
    value: '$0.42',
    unit: '$/bbl realised',
    trend: [0.12, 0.18, 0.22, 0.28, 0.31, 0.33, 0.38, 0.42],
    delta: 18.5,
    tone: 'ok',
  },
  {
    label: 'Downtime reduction',
    value: '22%',
    unit: 'unplanned hours',
    trend: [4, 8, 11, 13, 15, 18, 20, 22],
    delta: 9.4,
    tone: 'ok',
  },
  {
    label: 'Solomon EII',
    value: '−4.6',
    unit: 'pts vs baseline',
    trend: [0, -0.5, -1.2, -2.0, -2.8, -3.4, -4.1, -4.6],
    delta: 11.2,
    tone: 'ok',
  },
  {
    label: 'Tier 1+2 PSE',
    value: '0',
    unit: 'incidents YTD',
    trend: [2, 1, 1, 1, 0, 0, 0, 0],
    delta: -100,
    tone: 'ok',
  },
  {
    label: 'Working capital',
    value: '−$110M',
    unit: 'tied-up reduction',
    trend: [0, 12, 28, 44, 62, 80, 98, 110],
    delta: 8.8,
    tone: 'ok',
  },
];

export const LBC_PAIN_POINTS: LbcPainPoint[] = [
  {
    id: 'pp1',
    title: 'Margin attribution drift across refineries',
    detail: 'Crack capture rates diverge by >$1.20/bbl between like-configured sites with no traceable driver.',
    drillLens: 'margin-intelligence',
  },
  {
    id: 'pp2',
    title: 'LP plan vs actual yield gap >1%',
    detail: 'Operators run conservative against LP targets; cumulative uplift loss across the fleet is ≈$54M/yr.',
    drillLens: 'yield-slate',
  },
  {
    id: 'pp3',
    title: 'Reactive maintenance still dominates bad-actor list',
    detail: 'PdM signals exist but are not surfaced in workorder generation; predictive catch rate <55%.',
    drillLens: 'asset-reliability',
  },
  {
    id: 'pp4',
    title: 'Crude scheduling misses demurrage windows',
    detail: 'Vessel ETA + tank ullage decisions sit in spreadsheets; 8% of voyages incur preventable demurrage.',
    drillLens: 'logistics-mplx',
  },
  {
    id: 'pp5',
    title: 'Working capital tied up in misaligned crude inventory',
    detail: 'Tank ullage decisions and crude staging are spreadsheet-driven; ~$110M tied up unnecessarily across the fleet.',
    drillLens: 'logistics-mplx',
  },
];

export const LBC_ASSUMPTIONS: LbcAssumption[] = [
  { id: 'a1', text: 'PI System tag dictionary stabilises by end of Q3 2026', status: 'in-progress',
    reasoning: 'All 13-site Cognite CDF ingest depends on a harmonised tag taxonomy across sites with divergent legacy schemas.',
    validationMethod: 'Quarterly tag-dictionary sync audit · CDF schema-validation runner · per-site sample checks.',
    owner: 'IT/OT Integration', retestDate: '2026-09-30',
    impactIfFalse: 'Wave 2 ingest stalls; all per-site analytics gated; estimated 6-8 week schedule slip.' },
  { id: 'a2', text: 'Operator SOC adoption ≥ 70% within 12 months of go-live', status: 'flagged',
    reasoning: 'Realised margin uplift requires operators acting on PRISM recommendations, not just receiving them.',
    validationMethod: 'Adoption telemetry (action-rate per recommendation) · monthly SOC dashboard · paired-shift surveys.',
    owner: 'Change Mgmt Lead', retestDate: '2026-08-31',
    impactIfFalse: 'Margin uplift reduces from $0.42/bbl to ~$0.15/bbl realised; ROI thesis erodes by ~60%.' },
  { id: 'a3', text: 'Cognite CDF remains the canonical data plane', status: 'validated',
    reasoning: 'PRISM is built around CDF as the source of truth; alternative (e.g. Snowflake-only) would require re-architecture.',
    validationMethod: 'Marathon Cloud Architecture Council ratification · 5-yr CDF master agreement.',
    owner: 'Marathon Cloud Plat.', retestDate: '2027-01-15',
    impactIfFalse: 'Re-platforming 12-18 months and ~$8M re-write of ingest layers + lens connectors.' },
  { id: 'a4', text: 'Gurobi compute pool seats are pre-purchased before Phase 2', status: 'validated',
    reasoning: 'Stochastic engine throughput at fleet scale demands commercial solver; open-source CBC is 4-7× slower.',
    validationMethod: 'Gurobi license entitlement check · monthly seat utilisation report.',
    owner: 'Finance × Optim. Lead', retestDate: '2026-12-15',
    impactIfFalse: 'LP / MILP solve SLA breach (NFR n1); Wave 3 + 4 throughput halved.' },
  { id: 'a5', text: 'OT cyber clearance windows align with refinery wave cadence', status: 'in-progress',
    reasoning: 'Setpoint write-path enablement requires segmented network change windows that compete with TAR cycles.',
    validationMethod: 'Joint planning between Marathon CISO and refinery PMO · 18-month cyber-window calendar.',
    owner: 'Marathon CISO', retestDate: '2026-11-30',
    impactIfFalse: 'Closed-loop disabled for waves with cyber-window misses; $/bbl uplift drops 30-40% per affected site.' },
  { id: 'a6', text: 'Process Safety SOL bands are tunable without legal review', status: 'validated',
    reasoning: 'PRISM uses Safe-Operating-Limit envelopes as constraints; if every tweak triggers legal/HSE re-cert, iteration speed dies.',
    validationMethod: 'PSE governance memo · refinery HSE sign-off · API 754 reporting playbook.',
    owner: 'Process Safety Lead', retestDate: '2027-03-31',
    impactIfFalse: 'PSE iteration cycle stretches from days to months; recommendation freshness collapses.' },
  { id: 'a7', text: 'Marathon CFO accepts NPV bands rather than point estimates', status: 'validated',
    reasoning: 'SAFe LBC requires range financials; finance-as-usual culture sometimes pushes back on bands.',
    validationMethod: 'CFO governance memo · SAFe LPM training delivery confirmation.',
    owner: 'Finance × LPM', retestDate: '2026-10-15',
    impactIfFalse: 'LBC reverts to point-estimate financials, ranges discounted in approval review.' },
  { id: 'a8', text: 'Refining Compliance accepts API 754 Tier 1+2 reporting via PRISM as primary', status: 'in-progress',
    reasoning: 'Wave-1 cutover requires PRISM-sourced PSE reporting to be the system of record, not a parallel report.',
    validationMethod: 'Refining Compliance memo · API 754 audit trail · 90-day parallel-run.',
    owner: 'Refining Compliance', retestDate: '2026-11-30',
    impactIfFalse: 'Parallel reporting continues indefinitely; Wave 1 close-out delayed.' },
  { id: 'a9', text: 'Hedging book reconciliation tolerates ≤ 0.5% drift per cycle close', status: 'validated',
    reasoning: 'PRISM trading lens publishes attribution that has to align with Trading\'s ledger within tolerance.',
    validationMethod: 'Daily recon reports · monthly drift trend · Trading sign-off.',
    owner: 'Trading × Refining', retestDate: '2026-09-30',
    impactIfFalse: 'Margin attribution disputes block Wave 2 deployment; risk r4 materialises.' },
  { id: 'a10', text: 'Operator console refresh hardware available on Wave-1 cadence', status: 'validated',
    reasoning: 'Lens delivery requires updated console hardware; supply chain has ~16-week lead time.',
    validationMethod: 'PO confirmations · vendor delivery commit letters · weekly inventory check.',
    owner: 'Procurement', retestDate: '2026-07-31',
    impactIfFalse: 'Console refresh slips 4-6 weeks per affected wave; lens UX falls back to legacy panels.' },
  { id: 'a11', text: 'Refinery turnaround calendars are stable through Wave-3 cutover', status: 'in-progress',
    reasoning: 'Galveston Bay TAR-27 + Garyville TAR-28 windows must NOT shift into Wave-3 cutover weeks.',
    validationMethod: 'Refining Operations TAR calendar · monthly checkpoint · 90-day lock.',
    owner: 'Refining Ops PMO', retestDate: '2027-04-30',
    impactIfFalse: 'Wave 3 forced into advisory-only mode; closed-loop value capture deferred 2 PIs.' },
  { id: 'a12', text: 'Marathon Cloud quota lifts approved before Wave-2 ingest scale', status: 'validated',
    reasoning: 'GPU + 64-thread CPU shapes require Azure quota lifts that take 30-60 days through cloud governance.',
    validationMethod: 'Azure quota dashboard · Marathon Cloud Plat. ticket closure.',
    owner: 'Marathon Cloud Plat.', retestDate: '2026-06-30',
    impactIfFalse: 'Stochastic engine throughput at fleet scale halves; LP SLA NFR breach.' },
];

export const LBC_CONSTRAINTS: LbcConstraint[] = [
  { id: 'c1', category: 'budget', text: 'Capex envelope capped at $38.4M across 18 months.',
    owner: 'CFO Office', source: 'Capital Plan FY26 — Refining Capital Committee charter v3.2.' },
  { id: 'c2', category: 'technical', text: 'Stochastic engine SLA: full LP < 60 s; multi-period < 5 min; Monte Carlo < 8 s on 10k draws.',
    owner: 'Optimization Lead', source: 'PRISM Core SRD §4.1 · Stochastic Engine SRD §3.' },
  { id: 'c3', category: 'regulatory', text: 'API 754 Tier 1+2 reporting cannot be regressed during cutover.',
    owner: 'Refining Compliance', source: 'API RP 754 · Marathon Process Safety Manual §12.' },
  { id: 'c4', category: 'commercial', text: 'Hedging book reconciliation drift < 0.5% per cycle close.',
    owner: 'Trading × Refining', source: 'Trading × Refining shared-ledger accord (2026-02-15).' },
  { id: 'c5', category: 'technical', text: 'OT segmentation: setpoint writes from PRISM gated by Process Safety lens veto.',
    owner: 'Process Safety Lead', source: 'PRISM Core SRD §6.2 · Process Safety lens SRD §5.' },
  { id: 'c6', category: 'safety', text: 'Closed-loop write enablement requires HSE sign-off per refinery before activation.',
    owner: 'Refining HSE Council', source: 'Marathon HSE Charter · NIOSH-aligned closed-loop activation gate.' },
  { id: 'c7', category: 'operational', text: 'No closed-loop activation during refinery turnaround windows (TAR cycles).',
    owner: 'Refining Ops PMO', source: 'Refining Operations TAR Calendar v9.' },
  { id: 'c8', category: 'commercial', text: 'Trading lens cannot publish positions outside the Marathon Trading desk.',
    owner: 'Marathon Trading', source: 'Trading Compliance Charter §3 · regulatory firewalls.' },
  { id: 'c9', category: 'regulatory', text: 'CARB / LCFS reporting drives Martinez RFF + LA cutover compliance gates.',
    owner: 'West-Coast Compliance', source: 'CARB LCFS regulation · Marathon Renewables MRV protocol.' },
  { id: 'c10', category: 'technical', text: 'PRISM dataplane must remain SOC-2 + IEC-62443 zone-3 compliant during cutover.',
    owner: 'Marathon CISO', source: 'IEC 62443-3-3 · SOC 2 Type II audit boundary.' },
];

export const LBC_NFRS: LbcNfr[] = [
  { id: 'n1', category: 'performance',     requirement: 'Stochastic Optimizer LP solve',                 target: '< 60 s',                       status: 'green',
    measurement: 'p95 solver wall-clock from 10k synthetic LPs',                                         lensCoverage: 'Stochastic Optimizer',                  owner: 'Optim. Lead' },
  { id: 'n2', category: 'performance',     requirement: 'Monte Carlo (10k draws on 200 tasks)',          target: '< 8 s',                        status: 'green',
    measurement: 'Vitest perf bench — buildSCurve + tornado',                                             lensCoverage: 'Solution Roadmap · LBC',               owner: 'Optim. Lead' },
  { id: 'n3', category: 'performance',     requirement: 'LBC canvas first paint',                        target: '< 2 s',                        status: 'green',
    measurement: 'Lighthouse + LCP synthetic test',                                                       lensCoverage: 'Project surface',                       owner: 'Frontend Lead' },
  { id: 'n4', category: 'security',        requirement: 'RBAC + audit trail across all writes',          target: '100 % coverage',               status: 'green',
    measurement: 'Audit-log verification harness',                                                        lensCoverage: 'All write surfaces',                    owner: 'Security' },
  { id: 'n5', category: 'security',        requirement: 'Setpoint write latency (closed-loop)',          target: '< 200 ms p99',                 status: 'amber',
    measurement: 'OT-to-PRISM round-trip telemetry per refinery',                                         lensCoverage: 'Process Safety · Stochastic Optimizer', owner: 'Process Safety Lead' },
  { id: 'n6', category: 'scalability',     requirement: 'Concurrent users / sessions',                    target: '50+ plan, 100+ peak',          status: 'green',
    measurement: 'Load test against staging cluster',                                                     lensCoverage: 'Project surface',                       owner: 'Infra Lead' },
  { id: 'n7', category: 'reliability',     requirement: 'Project data plane uptime',                      target: '99.9 %',                       status: 'green',
    measurement: 'Cognite CDF SLA dashboard',                                                              lensCoverage: 'Data plane',                            owner: 'Cognite TAM' },
  { id: 'n8', category: 'usability',       requirement: 'Voice-tour + reference trio on every viz',       target: '100 % lens coverage',          status: 'amber',
    measurement: 'CI script — VIZ_FORMULAS coverage vs viz registry',                                     lensCoverage: 'All lenses',                            owner: 'Frontend Lead' },
  { id: 'n9', category: 'observability',   requirement: 'Structured event emission per recommendation',   target: 'OpenTelemetry-compliant',      status: 'green',
    measurement: 'OTel collector — recommendation_emitted spans',                                         lensCoverage: 'All advice surfaces',                   owner: 'Platform Eng.' },
  { id: 'n10', category: 'maintainability', requirement: 'Lens type-check + unit-test pass on PR',         target: '< 4 min CI',                   status: 'green',
    measurement: 'GitHub Actions CI duration p95',                                                         lensCoverage: 'Repo-wide',                             owner: 'Frontend Lead' },
  { id: 'n11', category: 'compliance',      requirement: 'API 754 Tier 1+2 reporting accuracy',            target: '100 % parity vs legacy',       status: 'amber',
    measurement: '90-day parallel-run reconciliation',                                                    lensCoverage: 'Process Safety',                        owner: 'Refining Compliance' },
  { id: 'n12', category: 'accessibility',   requirement: 'WCAG 2.2 AA for all PRISM lenses',               target: 'No A or AAA contrast issues',  status: 'amber',
    measurement: 'axe-core CI scan + monthly manual review',                                              lensCoverage: 'All lenses',                            owner: 'Frontend Lead' },
  { id: 'n13', category: 'data-quality',    requirement: 'Tag dictionary completeness',                    target: '≥ 98 % required tags present', status: 'amber',
    measurement: 'CDF schema-validation runner per site',                                                 lensCoverage: 'All site lenses',                       owner: 'IT/OT Integration' },
  { id: 'n14', category: 'cost',            requirement: 'Solver compute spend per fleet-wide solve',      target: '< $14',                        status: 'green',
    measurement: 'Azure billing tag · per-solve cost telemetry',                                          lensCoverage: 'Stochastic Optimizer',                  owner: 'Finance × Optim. Lead' },
  { id: 'n15', category: 'portability',     requirement: 'Lens runtime containerisable on AKS or self-hosted', target: 'Helm chart parity',         status: 'green',
    measurement: 'CI: helm install on isolated cluster',                                                   lensCoverage: 'All runtime services',                  owner: 'Infra Lead' },
  { id: 'n16', category: 'reliability',     requirement: 'Recommendation freshness (margin lens)',          target: '≤ 5 min stale',                status: 'green',
    measurement: 'Lens freshness dashboard · stale-detection alarm',                                      lensCoverage: 'Margin Intelligence',                   owner: 'Margin Lens Lead' },
];

export const LBC_COST_LINES: LbcCostLine[] = [
  // ── Labour ───────────────────────────────────────────────────────────────
  { id: 'cl1',  category: 'labour',       description: 'Optimization sci. — Pyomo / Gurobi authoring',           plannedUsd: 4_400_000, actualUsd: 3_120_000, piBand: [1, 6], owner: 'Optim. Lead' },
  { id: 'cl2',  category: 'labour',       description: 'Frontend eng. — lens delivery (TS / React)',              plannedUsd: 3_900_000, actualUsd: 2_880_000, piBand: [1, 7], owner: 'Frontend Lead' },
  { id: 'cl3',  category: 'labour',       description: 'Data eng. — Cognite + PI integration',                    plannedUsd: 3_200_000, actualUsd: 2_410_000, piBand: [1, 5], owner: 'IT/OT Integration' },
  { id: 'cl4',  category: 'labour',       description: 'Site reliability + change mgmt',                          plannedUsd: 2_800_000, actualUsd: 1_920_000, piBand: [2, 8], owner: 'Change Mgmt Lead' },
  { id: 'cl5',  category: 'labour',       description: 'Process engineers (refinery liaison × 4 regions)',         plannedUsd: 1_900_000, actualUsd: 1_280_000, piBand: [1, 8], owner: 'Refining Ops PMO' },
  { id: 'cl6',  category: 'labour',       description: 'Process safety / HSE specialists',                         plannedUsd: 1_400_000, actualUsd:   840_000, piBand: [1, 7], owner: 'Process Safety Lead' },
  { id: 'cl7',  category: 'labour',       description: 'Quality / SDET — lens regression coverage',                plannedUsd:   980_000, actualUsd:   540_000, piBand: [3, 8], owner: 'QA Lead' },
  { id: 'cl8',  category: 'labour',       description: 'Cybersecurity — OT segmentation + SOC-2 audit',            plannedUsd:   880_000, actualUsd:   520_000, piBand: [1, 6], owner: 'Marathon CISO' },

  // ── Software / licensing ─────────────────────────────────────────────────
  { id: 'cl9',  category: 'software',     description: 'Gurobi solver pool — pre-purchased seats (64-thread)',     plannedUsd: 1_650_000, actualUsd: 1_650_000, piBand: [1, 8], owner: 'Finance × Optim. Lead' },
  { id: 'cl10', category: 'software',     description: 'Cognite CDF tenant — 13-site ingest',                       plannedUsd: 1_200_000, actualUsd:   920_000, piBand: [1, 8], owner: 'Marathon Cloud Plat.' },
  { id: 'cl11', category: 'software',     description: 'Pi System AF licence uplift (data plane)',                  plannedUsd:   620_000, actualUsd:   470_000, piBand: [1, 4], owner: 'IT/OT Integration' },
  { id: 'cl12', category: 'software',     description: 'Observability stack — OTel + Grafana enterprise',           plannedUsd:   320_000, actualUsd:   210_000, piBand: [2, 8], owner: 'Platform Eng.' },
  { id: 'cl13', category: 'software',     description: 'Voice-tour / TTS — ElevenLabs enterprise voices',           plannedUsd:   140_000, actualUsd:    80_000, piBand: [3, 8], owner: 'Frontend Lead' },

  // ── Cloud compute ────────────────────────────────────────────────────────
  { id: 'cl14', category: 'cloud',        description: 'Azure compute — GPU + 64-thread CPU shapes (reserved)',     plannedUsd:   740_000, actualUsd:   520_000, piBand: [1, 8], owner: 'Marathon Cloud Plat.' },
  { id: 'cl15', category: 'cloud',        description: 'Azure storage + egress (CDF + warm pool)',                  plannedUsd:   320_000, actualUsd:   210_000, piBand: [1, 8], owner: 'Marathon Cloud Plat.' },
  { id: 'cl16', category: 'cloud',        description: 'DR + cold-standby region (CDF mirror)',                      plannedUsd:   210_000, actualUsd:    90_000, piBand: [4, 8], owner: 'Marathon Cloud Plat.' },

  // ── Hardware ─────────────────────────────────────────────────────────────
  { id: 'cl17', category: 'hardware',     description: 'Operator console refresh — Wave 1 (CAT + CAN)',             plannedUsd:   480_000, actualUsd:   320_000, piBand: [1, 2], owner: 'Procurement', refineryId: 'refinery-catlettsburg' },
  { id: 'cl18', category: 'hardware',     description: 'Operator console refresh — Wave 2 (4 sites)',                plannedUsd:   720_000, actualUsd:   220_000, piBand: [3, 4], owner: 'Procurement' },
  { id: 'cl19', category: 'hardware',     description: 'Operator console refresh — Wave 3 + 4 (7 sites)',           plannedUsd: 1_080_000, actualUsd:         0, piBand: [5, 8], owner: 'Procurement' },
  { id: 'cl20', category: 'hardware',     description: 'OT segmentation hardware (firewall + zone-3 switches)',     plannedUsd:   620_000, actualUsd:   410_000, piBand: [1, 6], owner: 'Marathon CISO' },

  // ── Training & change-mgmt ───────────────────────────────────────────────
  { id: 'cl21', category: 'training',     description: 'Operator SOC training cohorts (≥ 200 operators)',           plannedUsd:   860_000, actualUsd:   320_000, piBand: [1, 7], owner: 'Refining HR' },
  { id: 'cl22', category: 'training',     description: 'Voice-tour content authoring + QA',                          plannedUsd:   180_000, actualUsd:    90_000, piBand: [2, 7], owner: 'Frontend Lead' },
  { id: 'cl23', category: 'training',     description: 'Super-user network — paired-shift change-mgmt',              plannedUsd:   240_000, actualUsd:   140_000, piBand: [2, 8], owner: 'Change Mgmt Lead' },

  // ── Travel ───────────────────────────────────────────────────────────────
  { id: 'cl24', category: 'travel',       description: 'Site survey + cutover travel (× 13 sites)',                  plannedUsd:   320_000, actualUsd:   180_000, piBand: [1, 7], owner: 'Refining Ops PMO' },

  // ── Professional services ────────────────────────────────────────────────
  { id: 'cl25', category: 'professional', description: 'SAFe portfolio coaching (LPM + EA training)',                plannedUsd:   180_000, actualUsd:   120_000, piBand: [1, 4], owner: 'LPM Office' },
  { id: 'cl26', category: 'professional', description: 'Cognite TAM + Gurobi advisory retainer',                     plannedUsd:   240_000, actualUsd:   140_000, piBand: [1, 8], owner: 'Optim. Lead' },
  { id: 'cl27', category: 'professional', description: 'IEC 62443 + SOC-2 external auditor',                         plannedUsd:   160_000, actualUsd:    60_000, piBand: [3, 7], owner: 'Marathon CISO' },

  // ── Contingency reserves ─────────────────────────────────────────────────
  { id: 'cl28', category: 'contingency',  description: 'Risk reserve — 15 % of labour',                              plannedUsd: 2_200_000, actualUsd:         0, piBand: [1, 8], owner: 'CFO Office' },
  { id: 'cl29', category: 'contingency',  description: 'Schedule reserve — Wave 3 + 4 buffer',                       plannedUsd: 1_400_000, actualUsd:         0, piBand: [5, 8], owner: 'PMO' },
  { id: 'cl30', category: 'contingency',  description: 'Solver overrun reserve (cl9 ceiling)',                       plannedUsd:   320_000, actualUsd:         0, piBand: [3, 8], owner: 'Finance × Optim. Lead' },
];

export const LBC_ROI: LbcRoiInputs = {
  marginUpliftUsdBbl: 0.42,
  throughputMmbblYr: 1058,  // ~2.9 MMbpd × 365
  discountRate: 0.10,
  capexUsdM: 38.4,
  horizonYears: 8,
};

// =============================================================================
// 13-refinery rollout scope (NEW)
// =============================================================================

/** Readiness pip for each capability gate that a refinery must clear pre-cutover. */
export type ReadinessTone = 'green' | 'amber' | 'red';

export type ReadinessGate =
  | 'dataPlane'        // PI System tag dictionary + CDF ingest
  | 'otSeg'            // OT / IT segmentation, write-path
  | 'operatorTraining' // Operator SOC adoption + Voice Tour rollout
  | 'consoleRefresh'   // Operator console refresh wave
  | 'changeMgmt'       // Refining HR + change-mgmt sign-off
  | 'cyberClearance';  // OT cyber clearance windows

export interface LbcRefinery {
  /** Matches MPC_REFINERIES.id from RefineryContext. */
  id: string;
  short: string;
  name: string;
  state: string;
  region: 'Gulf Coast' | 'Midwest' | 'West Coast' | 'Mid-Continent';
  /** Nameplate kbpd (or RD MMgpy for Martinez). */
  capacityLabel: string;
  configuration: string;
  /** PI rollout wave 1–4. Wave 1 is lowest-risk pilot. */
  wave: 1 | 2 | 3 | 4;
  /** Per-site $/bbl realised margin uplift (PRISM thesis). */
  upliftUsdBbl: number;
  /** Throughput MMbbl/yr that the uplift applies to (or RD-equivalent for Martinez). */
  throughputMmbblYr: number;
  /** Capex allocated to this site, $M. Sums close to LBC_ROI.capexUsdM. */
  capexUsdM: number;
  /** Baseline unplanned downtime, h/yr — used to compute the post-PRISM target. */
  downtimeBaselineHrsYr: number;
  /** Post-PRISM unplanned downtime target, h/yr. */
  downtimeTargetHrsYr: number;
  /** Six readiness gate pips. */
  readiness: Record<ReadinessGate, ReadinessTone>;
}

/**
 * Wave plan — lowest-execution-risk-first MVP cadence:
 *  Wave 1 (PI 1–2):  Catlettsburg + Canton — small/mid Midwest, mature OT, low blast radius.
 *  Wave 2 (PI 3–4):  Detroit, Robinson, St. Paul Park, Mandan — Midwest expansion.
 *  Wave 3 (PI 5–6):  Galveston Bay + Garyville — Gulf giants, biggest $/bbl impact, run after methodology proven.
 *  Wave 4 (PI 7–8):  LA, Anacortes, Martinez RFF, SLC, El Paso — West Coast + Mid-Continent tail.
 */
export const LBC_REFINERIES: LbcRefinery[] = [
  // ── Wave 1 ── pilots ─────────────────────────────────────────────────────
  {
    id: 'refinery-catlettsburg', short: 'CAT', name: 'Catlettsburg', state: 'KY', region: 'Midwest',
    capacityLabel: '291 kbpd', configuration: 'Cracking · Coker · Reformer',
    wave: 1, upliftUsdBbl: 0.48, throughputMmbblYr: 106, capexUsdM: 3.6,
    downtimeBaselineHrsYr: 84, downtimeTargetHrsYr: 64,
    readiness: { dataPlane: 'green', otSeg: 'green', operatorTraining: 'green', consoleRefresh: 'green', changeMgmt: 'green', cyberClearance: 'green' },
  },
  {
    id: 'refinery-canton', short: 'CAN', name: 'Canton', state: 'OH', region: 'Midwest',
    capacityLabel: '102 kbpd', configuration: 'Cracking · Asphalt',
    wave: 1, upliftUsdBbl: 0.50, throughputMmbblYr: 37, capexUsdM: 2.4,
    downtimeBaselineHrsYr: 71, downtimeTargetHrsYr: 55,
    readiness: { dataPlane: 'green', otSeg: 'green', operatorTraining: 'green', consoleRefresh: 'green', changeMgmt: 'green', cyberClearance: 'amber' },
  },

  // ── Wave 2 ── Midwest expansion ──────────────────────────────────────────
  {
    id: 'refinery-detroit', short: 'DET', name: 'Detroit', state: 'MI', region: 'Midwest',
    capacityLabel: '140 kbpd', configuration: 'Heavy sour · Coker · HCR',
    wave: 2, upliftUsdBbl: 0.52, throughputMmbblYr: 51, capexUsdM: 3.0,
    downtimeBaselineHrsYr: 96, downtimeTargetHrsYr: 73,
    readiness: { dataPlane: 'green', otSeg: 'green', operatorTraining: 'amber', consoleRefresh: 'green', changeMgmt: 'amber', cyberClearance: 'green' },
  },
  {
    id: 'refinery-robinson', short: 'ROB', name: 'Robinson', state: 'IL', region: 'Midwest',
    capacityLabel: '253 kbpd', configuration: 'Cracking · Reformer · Alky',
    wave: 2, upliftUsdBbl: 0.46, throughputMmbblYr: 92, capexUsdM: 3.4,
    downtimeBaselineHrsYr: 88, downtimeTargetHrsYr: 67,
    readiness: { dataPlane: 'green', otSeg: 'amber', operatorTraining: 'green', consoleRefresh: 'amber', changeMgmt: 'green', cyberClearance: 'amber' },
  },
  {
    id: 'refinery-st-paul-park', short: 'SPP', name: 'St. Paul Park', state: 'MN', region: 'Midwest',
    capacityLabel: '105 kbpd', configuration: 'Cracking · Asphalt',
    wave: 2, upliftUsdBbl: 0.55, throughputMmbblYr: 38, capexUsdM: 2.5,
    downtimeBaselineHrsYr: 76, downtimeTargetHrsYr: 58,
    readiness: { dataPlane: 'green', otSeg: 'green', operatorTraining: 'amber', consoleRefresh: 'amber', changeMgmt: 'green', cyberClearance: 'green' },
  },
  {
    id: 'refinery-mandan', short: 'MAN', name: 'Mandan', state: 'ND', region: 'Midwest',
    capacityLabel: '71 kbpd', configuration: 'Sweet light · Reformer',
    wave: 2, upliftUsdBbl: 0.58, throughputMmbblYr: 26, capexUsdM: 2.0,
    downtimeBaselineHrsYr: 62, downtimeTargetHrsYr: 47,
    readiness: { dataPlane: 'green', otSeg: 'amber', operatorTraining: 'green', consoleRefresh: 'green', changeMgmt: 'amber', cyberClearance: 'amber' },
  },

  // ── Wave 3 ── Gulf giants ────────────────────────────────────────────────
  {
    id: 'refinery-galveston-bay', short: 'GB', name: 'Galveston Bay', state: 'TX', region: 'Gulf Coast',
    capacityLabel: '593 kbpd', configuration: 'Heavy sour · FCC · Coker · HCR · Aro',
    wave: 3, upliftUsdBbl: 0.43, throughputMmbblYr: 216, capexUsdM: 6.4,
    downtimeBaselineHrsYr: 142, downtimeTargetHrsYr: 108,
    readiness: { dataPlane: 'amber', otSeg: 'amber', operatorTraining: 'amber', consoleRefresh: 'red', changeMgmt: 'amber', cyberClearance: 'amber' },
  },
  {
    id: 'refinery-garyville', short: 'GVL', name: 'Garyville', state: 'LA', region: 'Gulf Coast',
    capacityLabel: '596 kbpd', configuration: 'Heavy sour · FCC · Coker · HCR · Aro',
    wave: 3, upliftUsdBbl: 0.41, throughputMmbblYr: 217, capexUsdM: 6.4,
    downtimeBaselineHrsYr: 138, downtimeTargetHrsYr: 105,
    readiness: { dataPlane: 'amber', otSeg: 'green', operatorTraining: 'amber', consoleRefresh: 'amber', changeMgmt: 'amber', cyberClearance: 'amber' },
  },

  // ── Wave 4 ── West Coast + Mid-Continent tail ───────────────────────────
  {
    id: 'refinery-los-angeles', short: 'LAR', name: 'Los Angeles', state: 'CA', region: 'West Coast',
    capacityLabel: '365 kbpd', configuration: 'Cracking · HCR · Aro · CARB',
    wave: 4, upliftUsdBbl: 0.45, throughputMmbblYr: 133, capexUsdM: 4.4,
    downtimeBaselineHrsYr: 118, downtimeTargetHrsYr: 90,
    readiness: { dataPlane: 'amber', otSeg: 'amber', operatorTraining: 'red', consoleRefresh: 'amber', changeMgmt: 'red', cyberClearance: 'amber' },
  },
  {
    id: 'refinery-anacortes', short: 'ANA', name: 'Anacortes', state: 'WA', region: 'West Coast',
    capacityLabel: '119 kbpd', configuration: 'Cracking · Reformer · Aro',
    wave: 4, upliftUsdBbl: 0.50, throughputMmbblYr: 43, capexUsdM: 2.6,
    downtimeBaselineHrsYr: 81, downtimeTargetHrsYr: 62,
    readiness: { dataPlane: 'amber', otSeg: 'amber', operatorTraining: 'amber', consoleRefresh: 'green', changeMgmt: 'amber', cyberClearance: 'amber' },
  },
  {
    id: 'refinery-martinez', short: 'MTZ', name: 'Martinez RFF', state: 'CA', region: 'West Coast',
    capacityLabel: '730 MMgpy RD', configuration: 'Renewable diesel · SAF',
    wave: 4, upliftUsdBbl: 0.30, throughputMmbblYr: 56, capexUsdM: 1.7,
    downtimeBaselineHrsYr: 64, downtimeTargetHrsYr: 50,
    readiness: { dataPlane: 'amber', otSeg: 'amber', operatorTraining: 'amber', consoleRefresh: 'amber', changeMgmt: 'amber', cyberClearance: 'red' },
  },
  {
    id: 'refinery-salt-lake-city', short: 'SLC', name: 'Salt Lake City', state: 'UT', region: 'West Coast',
    capacityLabel: '58 kbpd', configuration: 'Sweet light · Reformer',
    wave: 4, upliftUsdBbl: 0.62, throughputMmbblYr: 21, capexUsdM: 1.8,
    downtimeBaselineHrsYr: 58, downtimeTargetHrsYr: 44,
    readiness: { dataPlane: 'amber', otSeg: 'amber', operatorTraining: 'green', consoleRefresh: 'amber', changeMgmt: 'amber', cyberClearance: 'amber' },
  },
  {
    id: 'refinery-el-paso', short: 'ELP', name: 'El Paso', state: 'TX', region: 'Mid-Continent',
    capacityLabel: '133 kbpd', configuration: 'Sweet light · Reformer · Alky',
    wave: 4, upliftUsdBbl: 0.40, throughputMmbblYr: 49, capexUsdM: 2.5,
    downtimeBaselineHrsYr: 78, downtimeTargetHrsYr: 60,
    readiness: { dataPlane: 'amber', otSeg: 'green', operatorTraining: 'amber', consoleRefresh: 'amber', changeMgmt: 'green', cyberClearance: 'amber' },
  },
];

/**
 * Standard cutover phases that each wave runs through. Each phase has a
 * stable id, a kind that drives colour, and a one-line description shown in
 * tooltips and the legend.
 */
export type CutoverPhaseKind = 'discovery' | 'data' | 'ot' | 'people' | 'pilot' | 'closedLoop' | 'stabilise';

export interface LbcCutoverPhase {
  id: string;
  label: string;
  kind: CutoverPhaseKind;
  /** Hex colour for the swimlane segment. */
  color: string;
  description: string;
}

export const LBC_CUTOVER_PHASES: LbcCutoverPhase[] = [
  { id: 'discovery',  label: 'Discovery & Survey',     kind: 'discovery',  color: '#94a3b8',
    description: 'Pre-cutover site walkthrough · OT inventory · stakeholder map · risk register update.' },
  { id: 'data-plane', label: 'Data Plane Integration', kind: 'data',       color: '#22d3ee',
    description: 'PI System tag dictionary harmonisation · Cognite CDF ingest · lab/MES data plumbing.' },
  { id: 'ot-seg',     label: 'OT Segmentation',        kind: 'ot',         color: '#0ea5e9',
    description: 'Network segmentation cutover · firewall rules · setpoint write-path with PSE veto enabled.' },
  { id: 'training',   label: 'Operator Training',      kind: 'people',     color: '#a78bfa',
    description: 'Operator SOC training · Voice Tour rollout · super-user network · paired-shift change-mgmt.' },
  { id: 'console',    label: 'Console Refresh',        kind: 'people',     color: '#c084fc',
    description: 'Operator console hardware refresh · PRISM lens deployment to control rooms.' },
  { id: 'pilot',      label: 'Pilot / Advisory Mode',  kind: 'pilot',      color: '#fbbf24',
    description: 'PRISM running advisory-only · recommendations logged but not auto-applied · A/B audit live.' },
  { id: 'closed',     label: 'Closed-Loop Enablement', kind: 'closedLoop', color: '#f97316',
    description: 'Setpoint write-back live (PSE veto enforced) · margin-intelligence feedback closes the loop.' },
  { id: 'stabilise',  label: 'Stabilisation / Hypercare', kind: 'stabilise', color: '#34d399',
    description: '30-day intensive support · adoption telemetry · NFR compliance verification.' },
  { id: 'retro',      label: 'Wave Retrospective',     kind: 'stabilise',  color: '#10b981',
    description: 'Lessons-learned · playbook hardening · handoff to next wave kickoff.' },
];

export const PHASE_KIND_ORDER: CutoverPhaseKind[] = ['discovery', 'data', 'ot', 'people', 'pilot', 'closedLoop', 'stabilise'];

export interface LbcWavePhaseInstance {
  phaseId: string;
  /** Week index within the wave, 0-based. */
  weekStart: number;
  weekEnd: number;
}

export interface LbcWaveMilestone {
  id: string;
  label: string;
  /** Week index within the wave when it lands. */
  week: number;
  kind: 'firstValue' | 'goLive' | 'gate';
}

export interface LbcWave {
  id: 1 | 2 | 3 | 4;
  label: string;
  /** PI band (inclusive). */
  piRange: [number, number];
  /** Total wave duration in weeks (PI count × 12). */
  durationWeeks: number;
  refineryIds: string[];
  firstValueDate: string;
  goLiveDate: string;
  /** Per-wave phase instances. */
  phases: LbcWavePhaseInstance[];
  /** Diamonds + squares dropped along the lane. */
  milestones: LbcWaveMilestone[];
  /** One-line rationale shown in the executive view. */
  rationale: string;
}

/** Standard 24-week (2 PI) cutover phase plan, applied per-wave with offsets. */
const STANDARD_PHASES_24W: LbcWavePhaseInstance[] = [
  { phaseId: 'discovery',  weekStart: 0,  weekEnd: 2  },
  { phaseId: 'data-plane', weekStart: 2,  weekEnd: 8  },
  { phaseId: 'ot-seg',     weekStart: 5,  weekEnd: 10 },
  { phaseId: 'training',   weekStart: 6,  weekEnd: 11 },
  { phaseId: 'console',    weekStart: 7,  weekEnd: 11 },
  { phaseId: 'pilot',      weekStart: 11, weekEnd: 16 },
  { phaseId: 'closed',     weekStart: 16, weekEnd: 20 },
  { phaseId: 'stabilise',  weekStart: 20, weekEnd: 23 },
  { phaseId: 'retro',      weekStart: 22, weekEnd: 24 },
];

/** Wave 2 / 3 / 4 inherit STANDARD but stagger pilot vs closed-loop differently. */
const STANDARD_PHASES_24W_FAST: LbcWavePhaseInstance[] = [
  { phaseId: 'discovery',  weekStart: 0,  weekEnd: 2  },
  { phaseId: 'data-plane', weekStart: 1,  weekEnd: 6  },
  { phaseId: 'ot-seg',     weekStart: 4,  weekEnd: 8  },
  { phaseId: 'training',   weekStart: 5,  weekEnd: 9  },
  { phaseId: 'console',    weekStart: 6,  weekEnd: 9  },
  { phaseId: 'pilot',      weekStart: 9,  weekEnd: 13 },
  { phaseId: 'closed',     weekStart: 13, weekEnd: 18 },
  { phaseId: 'stabilise',  weekStart: 18, weekEnd: 22 },
  { phaseId: 'retro',      weekStart: 21, weekEnd: 24 },
];

export const LBC_WAVES: LbcWave[] = [
  {
    id: 1, label: 'Wave 1 — Pilot', piRange: [1, 2], durationWeeks: 24,
    refineryIds: ['refinery-catlettsburg', 'refinery-canton'],
    firstValueDate: '2026-08-15', goLiveDate: '2026-09-30',
    phases: STANDARD_PHASES_24W,
    milestones: [
      { id: 'w1-kickoff',     label: 'Wave 1 Kickoff',           week: 0,  kind: 'gate' },
      { id: 'w1-data-clear',  label: 'Data plane cleared',       week: 8,  kind: 'gate' },
      { id: 'w1-first-value', label: 'First Value · CAT + CAN',  week: 14, kind: 'firstValue' },
      { id: 'w1-go-live',     label: 'Wave 1 Go-Live',           week: 20, kind: 'goLive' },
      { id: 'w1-handoff',     label: 'Handoff to Wave 2',        week: 24, kind: 'gate' },
    ],
    rationale: 'Lowest execution risk · mature OT · small blast radius. Prove methodology before fleet ramp.',
  },
  {
    id: 2, label: 'Wave 2 — Midwest Expansion', piRange: [3, 4], durationWeeks: 24,
    refineryIds: ['refinery-detroit', 'refinery-robinson', 'refinery-st-paul-park', 'refinery-mandan'],
    firstValueDate: '2027-01-31', goLiveDate: '2027-03-31',
    phases: STANDARD_PHASES_24W_FAST,
    milestones: [
      { id: 'w2-kickoff',     label: 'Wave 2 Kickoff (4 sites)',     week: 0,  kind: 'gate' },
      { id: 'w2-cdf-scale',   label: 'CDF tenant scale verified',    week: 6,  kind: 'gate' },
      { id: 'w2-first-value', label: 'First Value · DET + ROB',      week: 12, kind: 'firstValue' },
      { id: 'w2-go-live',     label: 'Wave 2 Go-Live (all 4)',       week: 18, kind: 'goLive' },
      { id: 'w2-handoff',     label: 'Handoff to Wave 3',            week: 24, kind: 'gate' },
    ],
    rationale: 'Midwest fleet replication using Wave-1 hardened playbook. Highest $/bbl uplift cohort.',
  },
  {
    id: 3, label: 'Wave 3 — Gulf Giants', piRange: [5, 6], durationWeeks: 24,
    refineryIds: ['refinery-galveston-bay', 'refinery-garyville'],
    firstValueDate: '2027-07-15', goLiveDate: '2027-09-30',
    phases: STANDARD_PHASES_24W,
    milestones: [
      { id: 'w3-kickoff',     label: 'Wave 3 Kickoff',                  week: 0,  kind: 'gate' },
      { id: 'w3-solver-sla',  label: 'Solver SLA verified at fleet scale', week: 6,  kind: 'gate' },
      { id: 'w3-tar-window',  label: 'TAR-overlap cutover window',       week: 11, kind: 'gate' },
      { id: 'w3-first-value', label: 'First Value · GB + GVL',           week: 14, kind: 'firstValue' },
      { id: 'w3-go-live',     label: 'Wave 3 Go-Live (Gulf giants)',     week: 20, kind: 'goLive' },
      { id: 'w3-handoff',     label: 'Handoff to Wave 4',                week: 24, kind: 'gate' },
    ],
    rationale: 'Largest $/yr value capture (≈ $182M/yr combined). Wave 3 only after solver SLA + CDF tenant scale validated.',
  },
  {
    id: 4, label: 'Wave 4 — West Coast + Mid-Con Tail', piRange: [7, 8], durationWeeks: 24,
    refineryIds: ['refinery-los-angeles', 'refinery-anacortes', 'refinery-martinez', 'refinery-salt-lake-city', 'refinery-el-paso'],
    firstValueDate: '2028-01-31', goLiveDate: '2028-04-30',
    phases: STANDARD_PHASES_24W_FAST,
    milestones: [
      { id: 'w4-kickoff',      label: 'Wave 4 Kickoff (5 sites)',     week: 0,  kind: 'gate' },
      { id: 'w4-carb-clear',   label: 'CARB / RD compliance cleared', week: 7,  kind: 'gate' },
      { id: 'w4-first-value',  label: 'First Value · LAR + ANA',      week: 12, kind: 'firstValue' },
      { id: 'w4-rd-go-live',   label: 'Martinez RD Go-Live',          week: 16, kind: 'goLive' },
      { id: 'w4-go-live',      label: 'Fleet Go-Live (13/13)',        week: 22, kind: 'goLive' },
      { id: 'w4-rollout-done', label: 'PRISM rollout complete',       week: 24, kind: 'gate' },
    ],
    rationale: 'CARB / RD complexity (LAR + MTZ) + smaller specialty sites. Closes the 13-refinery rollout.',
  },
];

/** Helper to look up a phase by id. */
export function findCutoverPhase(id: string): LbcCutoverPhase | undefined {
  return LBC_CUTOVER_PHASES.find((p) => p.id === id);
}

// =============================================================================
// Dependencies (distinct from assumptions per SAFe LBC template)
// =============================================================================
export interface LbcDependency {
  id: string;
  type: 'vendor' | 'regulatory' | 'cross-team' | 'data' | 'infra' | 'commercial' | 'safety';
  text: string;
  owner: string;
  dueDate: string;
  status: 'on-track' | 'at-risk' | 'blocked' | 'delivered';
  /** External party we depend on. */
  upstreamParty: string;
  /** Internal team that consumes the dependency. */
  internalRecipient: string;
  /** What breaks if it slips — specific blast radius statement. */
  blastRadius: string;
  /** Cost-of-delay $/day if this dep slips past dueDate. */
  codDailyUsd: number;
  /** Linked risk IDs if any. */
  linkedRiskIds?: string[];
}

export const LBC_DEPENDENCIES: LbcDependency[] = [
  { id: 'd1', type: 'vendor', text: 'Cognite CDF tenant scale-up to 13-site ingest (≥ 50 k tags, 1 s sampling)',
    owner: 'Cognite TAM', dueDate: '2026-09-30', status: 'on-track',
    upstreamParty: 'Cognite Solutions', internalRecipient: 'Marathon Cloud Plat. + IT/OT Integration',
    blastRadius: 'Wave 2 cutover halts; data plane SLA degrades; 4-site ingest stuck at staging.',
    codDailyUsd: 92_000, linkedRiskIds: ['r6'] },
  { id: 'd2', type: 'vendor', text: 'Gurobi solver pool seat lift to 64-thread tenant',
    owner: 'Gurobi Eng. Sales', dueDate: '2026-12-15', status: 'on-track',
    upstreamParty: 'Gurobi Optimization', internalRecipient: 'Optimization Lead',
    blastRadius: 'LP / MILP solve SLA breached at fleet scale; throughput halves; closes-loop disabled.',
    codDailyUsd: 45_000, linkedRiskIds: ['r1', 'r7'] },
  { id: 'd3', type: 'regulatory', text: 'API 754 Tier 1+2 PSE reporting cutover plan signed off',
    owner: 'Refining Compliance', dueDate: '2026-07-31', status: 'at-risk',
    upstreamParty: 'Marathon Refining Compliance Council', internalRecipient: 'Process Safety Lead + Wave-1 PM',
    blastRadius: 'Wave 1 close-out delayed; legacy parallel reporting persists; PSE attribution disputes.',
    codDailyUsd: 38_000, linkedRiskIds: ['r5'] },
  { id: 'd4', type: 'cross-team', text: 'PI System tag dictionary harmonisation across all 13 refineries',
    owner: 'IT/OT Integration', dueDate: '2026-10-31', status: 'on-track',
    upstreamParty: 'Refinery IT/OT teams', internalRecipient: 'Data Engineering',
    blastRadius: 'Per-site analytics gated; CDF schema-validation fails; Wave 2 ingest stalls.',
    codDailyUsd: 32_000, linkedRiskIds: ['r1'] },
  { id: 'd5', type: 'data', text: 'SAP MDG — material / equipment master synced into Cognite CDF',
    owner: 'Master Data Office', dueDate: '2026-08-15', status: 'on-track',
    upstreamParty: 'SAP MDG Steward', internalRecipient: 'Data Engineering',
    blastRadius: 'Asset Reliability lens lacks equipment master; bad-actor list goes stale.',
    codDailyUsd: 18_000 },
  { id: 'd6', type: 'infra', text: 'Azure subscription quota lift — GPU + 64-thread CPU shapes',
    owner: 'Marathon Cloud Plat.', dueDate: '2026-06-30', status: 'delivered',
    upstreamParty: 'Microsoft Azure (CSP)', internalRecipient: 'Platform Eng. + Optim. Lead',
    blastRadius: 'Stochastic engine throughput halves at fleet scale; LP SLA breach; tornado runs slow.',
    codDailyUsd: 24_000 },
  { id: 'd7', type: 'cross-team', text: 'Operations training cohorts staffed for Waves 1–4 (≥ 200 operators)',
    owner: 'Refining HR', dueDate: '2026-09-30', status: 'at-risk',
    upstreamParty: 'Refining HR + each refinery operations supervisor', internalRecipient: 'Change Mgmt Lead',
    blastRadius: 'SOC adoption falls below 70 % threshold; r3 materialises; margin uplift drops 50 %.',
    codDailyUsd: 56_000, linkedRiskIds: ['r3'] },
  { id: 'd8', type: 'regulatory', text: 'OT cyber clearance windows aligned with refinery turnaround calendar',
    owner: 'Marathon CISO', dueDate: '2027-01-15', status: 'on-track',
    upstreamParty: 'Marathon CISO + each refinery cyber lead', internalRecipient: 'Wave PMs',
    blastRadius: 'Wave 3 forced into advisory-only; closed-loop deferred 2 PIs; r5 materialises.',
    codDailyUsd: 41_000, linkedRiskIds: ['r5'] },
  { id: 'd9', type: 'commercial', text: 'Trading × Refining shared-ledger attribution accord',
    owner: 'Trading × Refining steering', dueDate: '2026-09-30', status: 'on-track',
    upstreamParty: 'Marathon Trading desk', internalRecipient: 'Margin Intelligence lens lead',
    blastRadius: 'Margin attribution disputes between BUs; r4 fires; LBC sponsor confidence erodes.',
    codDailyUsd: 28_000, linkedRiskIds: ['r4'] },
  { id: 'd10', type: 'data', text: 'CARB / LCFS reporting connector for Martinez RFF + LA',
    owner: 'West-Coast Compliance', dueDate: '2027-10-31', status: 'on-track',
    upstreamParty: 'CARB / LCFS state portal', internalRecipient: 'West-Coast Compliance lead',
    blastRadius: 'Martinez RFF go-live blocked; Wave 4 first-value slips 4-6 weeks.',
    codDailyUsd: 15_000 },
  { id: 'd11', type: 'safety', text: 'HSE sign-off per refinery before closed-loop activation',
    owner: 'Refining HSE Council', dueDate: '2027-12-31', status: 'on-track',
    upstreamParty: 'Refinery HSE leads × 13', internalRecipient: 'Wave PMs',
    blastRadius: 'Closed-loop disabled per affected refinery; advisory-only mode eats $/bbl uplift.',
    codDailyUsd: 35_000, linkedRiskIds: ['r2'] },
  { id: 'd12', type: 'vendor', text: 'ElevenLabs enterprise voice tier — 13-site Voice-Tour',
    owner: 'Frontend Lead', dueDate: '2026-08-31', status: 'on-track',
    upstreamParty: 'ElevenLabs', internalRecipient: 'Frontend Lead',
    blastRadius: 'Voice-Tour falls back to Web Speech API; UX consistency drops; r3 amber stays amber.',
    codDailyUsd: 4_500 },
  { id: 'd13', type: 'cross-team', text: 'PRISM lens registry sign-off from Enterprise Architecture Council',
    owner: 'Enterprise Architecture', dueDate: '2026-09-15', status: 'on-track',
    upstreamParty: 'Marathon EA Council', internalRecipient: 'Platform Eng. + each lens lead',
    blastRadius: 'Lens deploys gated; cutover hold for any lens awaiting EA review.',
    codDailyUsd: 12_000 },
  { id: 'd14', type: 'commercial', text: 'CFO sign-off on range-based NPV reporting in LBC',
    owner: 'CFO Office', dueDate: '2026-08-31', status: 'on-track',
    upstreamParty: 'Marathon CFO', internalRecipient: 'LPM Office + LBC owner',
    blastRadius: 'LBC reverts to point-estimate financials; ranges deprioritised in approval review.',
    codDailyUsd: 6_000 },
];

// =============================================================================
// Risks (LBC view — classification + explicit mitigation per SAFe template)
// =============================================================================
export interface LbcRiskItem {
  id: string;
  classification: 'technical' | 'business' | 'operational' | 'safety' | 'compliance';
  text: string;
  /** 0..1 pre-mitigation likelihood. */
  probability: number;
  /** 0..1 residual likelihood after mitigation has landed. */
  residualProbability: number;
  /** Cost / schedule impact, $M (NPV-equivalent). */
  impactUsdM: number;
  /** Pro-active mitigation. */
  mitigation: string;
  /** Leading indicator that the risk is materialising. */
  trigger: string;
  /** How we'd detect the trigger firing. */
  detection: string;
  /** Reactive response if it fires (vs. mitigation, which is proactive). */
  response: string;
  owner: string;
  status: 'open' | 'monitoring' | 'closed';
  /** Linked dependency / NFR / assumption IDs. */
  linkedItems?: string[];
}

export const LBC_RISKS_LBC: LbcRiskItem[] = [
  { id: 'r1', classification: 'technical', probability: 0.30, residualProbability: 0.10, impactUsdM: 22, owner: 'Optim. Lead', status: 'open',
    text: 'Stochastic LP solver SLA degradation under fleet-scale concurrent solves',
    mitigation: 'Pre-warmed solver pool · per-tenant SLA monitoring · greedy heuristic fallback wired in lib/optimization.',
    trigger: 'p95 LP solve > 60 s for two consecutive days at fleet-scale concurrency.',
    detection: 'Solver-pool SLA dashboard alarm · auto-paged Optim. Lead.',
    response: 'Drain non-critical tenants · spin up Gurobi burst capacity · revert affected lens to advisory-only.',
    linkedItems: ['d2', 'n1', 'a4'] },
  { id: 'r2', classification: 'safety', probability: 0.25, residualProbability: 0.08, impactUsdM: 14, owner: 'Process Safety Lead', status: 'monitoring',
    text: 'OT/IT segmentation gating closed-loop writes introduces latency > 200 ms NFR',
    mitigation: 'Edge-cache deterministic veto path · Wave 1-2 latency-budget tests · revert to advisory mode if breach.',
    trigger: 'p99 setpoint write latency > 200 ms in any wave-1 site for > 1 hour.',
    detection: 'OT-to-PRISM round-trip telemetry · paged Process Safety Lead + Wave PM.',
    response: 'Disable closed-loop write for affected refinery · root-cause network hop · re-enable after fix.',
    linkedItems: ['n5', 'd11', 'a6'] },
  { id: 'r3', classification: 'business', probability: 0.35, residualProbability: 0.18, impactUsdM: 38, owner: 'Change Mgmt Lead', status: 'open',
    text: 'Operator SOC adoption stalls below 70 % threshold within 12 months of go-live',
    mitigation: 'Paired-shift change-mgmt · Voice Tour on every viz · super-user network · monthly adoption telemetry.',
    trigger: 'Adoption telemetry < 55 % action-rate at 6-month checkpoint per refinery.',
    detection: 'SOC adoption dashboard · paired-shift survey · monthly stakeholder review.',
    response: 'Re-engage paired-shift coaches · executive sponsor visit · refresh Voice-Tour content · raise CoD signal.',
    linkedItems: ['d7', 'a2', 'n8'] },
  { id: 'r4', classification: 'business', probability: 0.20, residualProbability: 0.06, impactUsdM: 26, owner: 'Trading × Refining', status: 'open',
    text: 'Margin attribution disputes between Trading and Refining business units',
    mitigation: 'Shared-ledger attribution model · weekly recon · SAP S/4 ledger as source of truth · quarterly steering review.',
    trigger: 'Reconciliation drift > 0.5 % per cycle close for 3 consecutive cycles.',
    detection: 'Daily drift dashboard · monthly Trading × Refining BU sync.',
    response: 'Open dispute case in shared-ledger system · escalate to BU Steering · pause attribution publish until resolved.',
    linkedItems: ['d9', 'a9', 'c4'] },
  { id: 'r5', classification: 'operational', probability: 0.30, residualProbability: 0.12, impactUsdM: 18, owner: 'PMO', status: 'monitoring',
    text: 'Cyber clearance windows clash with refinery turnaround calendars (esp. Galveston Bay TAR-27)',
    mitigation: '18-month rolling cutover window · OT pilot sandbox · compressed cyber-playbook for TAR overlap.',
    trigger: 'Refinery TAR calendar shifts forward into Wave-3 cutover weeks.',
    detection: 'TAR calendar monthly checkpoint · 90-day lock review.',
    response: 'Defer Wave-3 site cutover by 2 PIs · bridge with advisory mode · re-baseline Wave-3 plan.',
    linkedItems: ['d8', 'a5', 'a11'] },
  { id: 'r6', classification: 'technical', probability: 0.10, residualProbability: 0.03, impactUsdM: 64, owner: 'Cognite TAM', status: 'open',
    text: 'Cognite CDF tenant outage during Wave-3 cutover blocks all 13 sites',
    mitigation: 'Dual-region failover · CDF-mirrored cold standby · pre-cutover 99.95 % SLA verification window.',
    trigger: 'CDF tenant SLA dashboard shows < 99.5 % availability over rolling 7-day window.',
    detection: 'Cognite SLA dashboard · paged Marathon Cloud Plat. + Wave PM.',
    response: 'Failover to mirrored region · pause Wave-3 cutover · invoke Cognite incident-response retainer.',
    linkedItems: ['d1', 'n7'] },
  { id: 'r7', classification: 'business', probability: 0.18, residualProbability: 0.05, impactUsdM: 8, owner: 'Finance × Optim. Lead', status: 'closed',
    text: 'Solver license cost overrun against $1.65 M envelope',
    mitigation: 'Pre-purchased seats · usage-cap enforcement · quarterly review against POA actuals.',
    trigger: 'Quarterly solver spend > 28 % of annual envelope.',
    detection: 'Azure billing tag + per-solve cost telemetry · monthly finance review.',
    response: 'Tighten usage-cap · negotiate seat-burst clause with Gurobi · throttle non-critical solves.',
    linkedItems: ['d2', 'n14', 'cl9'] },
  { id: 'r8', classification: 'business', probability: 0.22, residualProbability: 0.10, impactUsdM: 32, owner: 'Sponsor', status: 'open',
    text: 'Wave-1 pilot reveals gap > 25 % to LBC promised uplift, eroding sponsor confidence',
    mitigation: 'A/B audit per pilot site · re-baseline LBC bands at end of PI 2 · sponsor checkpoint gate before Wave 2 spend.',
    trigger: 'Wave-1 site realised uplift < 0.32 $/bbl by week 14 of pilot.',
    detection: 'Wave-1 weekly readout · A/B audit dashboard · sponsor checkpoint memo.',
    response: 'Pause Wave 2 spend · root-cause attribution gap · re-baseline LBC ranges · raise sponsor risk to red.',
    linkedItems: ['a2', 'a8'] },
  { id: 'r9', classification: 'compliance', probability: 0.15, residualProbability: 0.05, impactUsdM: 12, owner: 'Refining Compliance', status: 'open',
    text: 'API 754 reporting drift during Wave-1 cutover triggers regulator audit',
    mitigation: '90-day parallel-run · automated parity checks · pre-cutover legal sign-off.',
    trigger: 'Parity-check delta > 2 % between PRISM-sourced and legacy PSE reporting.',
    detection: 'Parity-check CI alarm · weekly compliance review.',
    response: 'Roll back PRISM-sourced reporting to advisory · invoke legal incident-response · re-baseline parity tests.',
    linkedItems: ['d3', 'n11', 'a8'] },
  { id: 'r10', classification: 'safety', probability: 0.08, residualProbability: 0.02, impactUsdM: 48, owner: 'Process Safety Lead', status: 'open',
    text: 'PRISM recommendation drives operator into unsafe state ignored by PSE veto',
    mitigation: 'PSE veto path tested in pilot · Voice-Tour highlights veto · paired-shift coaching includes PSE awareness.',
    trigger: 'Any operator action accepting PRISM recommendation outside PSE-veto envelope.',
    detection: 'OT audit log · PSE incident reporter · weekly safety review.',
    response: 'Immediate disable closed-loop · stand-down review · refresh PSE training · raise to API 754 Tier 1 if applicable.',
    linkedItems: ['n5', 'a6', 'c5'] },
  { id: 'r11', classification: 'technical', probability: 0.20, residualProbability: 0.07, impactUsdM: 16, owner: 'IT/OT Integration', status: 'monitoring',
    text: 'Tag-dictionary harmonisation incomplete blocks Wave-2 ingest',
    mitigation: 'Per-site CDF schema-validation runner · monthly tag-dictionary sync audit.',
    trigger: 'Schema-validation runner < 95 % pass on any Wave-2 site at 90-day pre-cutover.',
    detection: 'Validation runner dashboard · weekly IT/OT sync.',
    response: 'Defer affected Wave-2 site by 1 PI · prioritise tag-dict cleanup · raise CoD on the site.',
    linkedItems: ['d4', 'a1', 'n13'] },
  { id: 'r12', classification: 'business', probability: 0.14, residualProbability: 0.05, impactUsdM: 22, owner: 'Procurement', status: 'open',
    text: 'Console refresh hardware delayed by global supply chain (16-week lead time)',
    mitigation: 'Pre-order Wave-1 + 2 hardware · weekly inventory check · vendor commit letters.',
    trigger: 'PO confirmation > 4 weeks past commit date for any wave.',
    detection: 'Procurement dashboard · weekly supply-chain sync.',
    response: 'Switch affected wave to legacy console + lens-only deploy · expedite freight · raise risk to amber.',
    linkedItems: ['a10', 'cl17', 'cl18', 'cl19'] },
  { id: 'r13', classification: 'compliance', probability: 0.10, residualProbability: 0.03, impactUsdM: 14, owner: 'West-Coast Compliance', status: 'monitoring',
    text: 'CARB / LCFS connector misses Martinez RFF cutover compliance gate',
    mitigation: 'CARB connector built in Wave-2 · 90-day parallel-run · early CARB engagement.',
    trigger: 'CARB connector parity < 98 % at Wave-4 90-day pre-cutover.',
    detection: 'CARB parity dashboard · monthly compliance review.',
    response: 'Defer Martinez RFF go-live · advisory-only mode · invoke West-Coast Compliance bridge plan.',
    linkedItems: ['d10', 'c9'] },
  { id: 'r14', classification: 'operational', probability: 0.20, residualProbability: 0.08, impactUsdM: 19, owner: 'Refining HR', status: 'open',
    text: 'Operator training cohort cancellation due to refinery shift coverage gaps',
    mitigation: 'Cohort schedule reviewed quarterly · backfill plan · Voice-Tour as bridge.',
    trigger: 'Training cohort cancellation rate > 15 % over a quarter for any wave.',
    detection: 'Training dashboard · monthly Refining HR sync.',
    response: 'Re-schedule affected cohort · expand Voice-Tour breadth · escalate to Refining VP if persistent.',
    linkedItems: ['d7', 'a2'] },
];

// =============================================================================
// Cost of Delay (SAFe — explicit, separate from WSJF)
// =============================================================================
export interface LbcCostOfDelay {
  /** $/month if every refinery slips by one month. */
  usdPerMonth: number;
  /** $/quarter equivalent. */
  usdPerQuarter: number;
  /** Plain-text basis sentence. */
  basis: string;
  /** Where each contribution comes from. */
  breakdown: { lever: string; usdPerMonth: number }[];
}

export const LBC_COD: LbcCostOfDelay = {
  usdPerMonth: 37_000_000,
  usdPerQuarter: 111_000_000,
  basis: 'Fleet annual benefit ÷ 12. Every month of delay surrenders one month of $445M/yr realised value.',
  breakdown: [
    { lever: 'Margin uplift forgone (× 13 sites)',       usdPerMonth: 27_500_000 },
    { lever: 'Avoided downtime $ value at risk',          usdPerMonth:  6_500_000 },
    { lever: 'Solomon EII improvement deferred',          usdPerMonth:  2_300_000 },
    { lever: 'Working-capital release deferred',          usdPerMonth:    700_000 },
  ],
};

// =============================================================================
// Financials with confidence ranges (SAFe — ranges, not point estimates)
// =============================================================================
export interface LbcRangeBand {
  low: number;
  base: number;
  high: number;
}

export interface LbcFinancialsRange {
  npvUsdM: LbcRangeBand;
  irrPct: LbcRangeBand;
  paybackYears: LbcRangeBand;
  /** Confidence band derivation note. */
  confidenceNote: string;
}

export const LBC_FINANCIALS_RANGE: LbcFinancialsRange = {
  // 8-yr horizon, 10% discount; ranges from -10% / +10% on annual benefit and ±15% on capex.
  npvUsdM:      { low: 2090, base: 2330, high: 2580 },
  irrPct:       { low: 980,  base: 1158, high: 1340 },  // dominated by tiny capex vs huge benefit
  paybackYears: { low: 0.07, base: 0.09, high: 0.11 },
  confidenceNote:
    'Bands span ±10% on annual benefit and ±15% on capex. Bounds are MC-derived against the POA risk register; ' +
    'IRR is pinned by very small capex relative to fleet annual benefit — the ROI envelope lives or dies on adoption, not capex.',
};

// =============================================================================
// Governance — reviewers, cadence, approval criteria
// =============================================================================
export interface LbcReviewer {
  role: string;
  who: string;
  cadence: string;
  scope: string;
}

export interface LbcApprovalCriterion {
  id: 'strategicFit' | 'economicViability' | 'riskBalance' | 'capacityReadiness';
  label: string;
  status: 'green' | 'amber' | 'red';
  rationale: string;
}

export interface LbcGovernance {
  owner: string;
  ownerRole: string;
  lastReviewDate: string;
  nextReviewDate: string;
  reviewers: LbcReviewer[];
  approvalCriteria: LbcApprovalCriterion[];
  /** SAFe target length statement. */
  formNote: string;
}

export const LBC_GOVERNANCE: LbcGovernance = {
  owner: 'J. Nielsen',
  ownerRole: 'Epic Owner / PRISM Product Manager',
  lastReviewDate: '2026-04-15',
  nextReviewDate: '2026-06-15',
  reviewers: [
    { role: 'Portfolio Steering Committee', who: 'EVP Refining + CFO + CIO', cadence: 'Quarterly',     scope: 'Strategic alignment to 2030 margin plan.' },
    { role: 'Lean Portfolio Management',    who: 'LPM Office',                cadence: 'Monthly',       scope: 'Funding, capacity, prioritisation against rest of refining portfolio.' },
    { role: 'Enterprise Architects',        who: 'Refining Architecture Council', cadence: 'Per PI',     scope: 'Technical feasibility, NFR conformance, OT integration risk.' },
    { role: 'Business Owners',              who: 'VP Operations × 4 regions', cadence: 'Per PI Planning', scope: 'Customer and business value alignment per refinery wave.' },
  ],
  approvalCriteria: [
    { id: 'strategicFit',       label: 'Strategic fit',        status: 'green', rationale: 'Directly enables Marathon 2030 margin target ($0.42/bbl × 1.06B bbl/yr fleet realised uplift).' },
    { id: 'economicViability',  label: 'Economic viability',   status: 'green', rationale: 'NPV ≈ $2.33B (low $2.09B / high $2.58B); payback ≈ 1 month at fleet scale.' },
    { id: 'riskBalance',        label: 'Risk balance',         status: 'amber', rationale: 'Two amber NFRs (closed-loop write latency, voice-tour coverage) and adoption risk r3.' },
    { id: 'capacityReadiness',  label: 'Capacity readiness',   status: 'amber', rationale: 'Wave-3 sites depend on Cognite tenant scale-up + Gurobi seat lift, both due before PI 5.' },
  ],
  formNote: 'SAFe target length: one-page exec summary with this LBC as the single artefact of record. Review cadence: quarterly + every PI Planning.',
};

// =============================================================================
// Quick aggregates (computed once, for the Hero / Roster panels)
// =============================================================================
export const LBC_FLEET_TOTALS = {
  refineries: LBC_REFINERIES.length,
  totalThroughputMmbblYr: LBC_REFINERIES.reduce((a, r) => a + r.throughputMmbblYr, 0),
  totalAnnualBenefitUsdM: LBC_REFINERIES.reduce((a, r) => a + r.upliftUsdBbl * r.throughputMmbblYr, 0),
  totalCapexUsdM: LBC_REFINERIES.reduce((a, r) => a + r.capexUsdM, 0),
  fleetWeightedUpliftUsdBbl: (() => {
    const num = LBC_REFINERIES.reduce((a, r) => a + r.upliftUsdBbl * r.throughputMmbblYr, 0);
    const den = LBC_REFINERIES.reduce((a, r) => a + r.throughputMmbblYr, 0);
    return num / Math.max(1, den);
  })(),
  totalDowntimeAvoidedHrsYr: LBC_REFINERIES.reduce((a, r) => a + (r.downtimeBaselineHrsYr - r.downtimeTargetHrsYr), 0),
};

export const READINESS_GATES: { id: ReadinessGate; label: string }[] = [
  { id: 'dataPlane',         label: 'Data Plane' },
  { id: 'otSeg',             label: 'OT Seg.' },
  { id: 'operatorTraining',  label: 'Operator Tng.' },
  { id: 'consoleRefresh',    label: 'Console' },
  { id: 'changeMgmt',        label: 'Change Mgmt' },
  { id: 'cyberClearance',    label: 'Cyber' },
];
