// =============================================================================
// Solution Vision — executive one-pager content.
//
// Aligned with LBC: 13-refinery rollout, J. Nielsen as Epic Owner, no
// decarbonization scope, wave plan matches LBC_WAVES (lowest-execution-risk
// first), KPIs match LBC_KPIS (margin / downtime / EII / PSE / working-cap).
// =============================================================================

export interface VisionPersona {
  id: string;
  role: string;
  pain: string;
  prismMoment: string;
  /** Lens slug they would land on first. */
  homeLens: string;
}

export interface VisionCapability {
  id: string;
  title: string;
  detail: string;
  iconKey:
    | 'crude'
    | 'margin'
    | 'energy'
    | 'reliability'
    | 'scheduling'
    | 'safety'
    | 'inventory'
    | 'closedloop';
}

export interface VisionOutcome {
  id: string;
  metric: string;
  before: string;
  after: string;
  /** Improvement, used for the bar visual. 0..1 */
  delta: number;
  unit: string;
}

export interface VisionOkr {
  id: string;
  objective: string;
  /** Each KR stays as a one-liner. */
  keyResults: string[];
  /** 'leading' shows in the leading group, 'lagging' in the lagging group. */
  group: 'leading' | 'lagging';
}

export interface VisionRoadmapPi {
  pi: number;
  label: string;
  highlights: string[];
  /** Cumulative confidence band on cumulative $ value, P50/P70/P90 in $M. */
  p50: number;
  p70: number;
  p90: number;
  /** LBC wave that lands in this PI band, if any. */
  wave?: 1 | 2 | 3 | 4;
}

// ────────────────────────── Content ──────────────────────────────────────────
export const VISION_HERO = {
  statement:
    'Make every Marathon barrel measurably more profitable, reliably safer, and energy-efficient — by pairing the world\'s best refinery operators with a stochastic mesh that thinks one PI ahead.',
  tagline: 'Predictive Refinery Intelligence Simulation Mesh',
  status: 'Approved by EVP Refining; awaiting CEO sign-off',
  refineries: 13,
  fleetCapacityMmbpd: 2.9,
  /** Pulled from LBC_FLEET_TOTALS / LBC_FINANCIALS_RANGE for executive one-pager. */
  epicOwner: 'J. Nielsen',
  ownerRole: 'Epic Owner / PRISM Product Manager',
  sponsor: 'EVP Refining & Operations',
  fleetAnnualBenefitUsdM: 487,
  npvBaseUsdM: 2330,
  paybackMonths: 1,
  capexEnvelopeUsdM: 38.4,
};

export const VISION_STRATEGIC_THEMES = [
  { id: 't1', refineryGoal: 'Top-quartile margin capture',          prismContribution: 'Stochastic optimizer + closed-loop margin attribution across 13 sites' },
  { id: 't2', refineryGoal: 'Highest-tier process safety',          prismContribution: 'Process Safety lens with hard veto on every setpoint write' },
  { id: 't3', refineryGoal: 'Solomon-best EII trajectory',          prismContribution: 'Energy & Carbon lens + steam / fuel-gas balance LP' },
  { id: 't4', refineryGoal: 'Reliability runway for next decade',   prismContribution: 'Asset Reliability PdM + spare-parts MDP + bad-actor pareto' },
  { id: 't5', refineryGoal: 'Working-capital release ($110M/yr)',   prismContribution: 'Stochastic logistics mesh + vessel/tank/ullage co-optimisation' },
];

export const VISION_PERSONAS: VisionPersona[] = [
  { id: 'pl', role: 'Refinery Planner',
    pain: 'Re-runs the daily LP by hand when crack spreads move; loses an hour each shift.',
    prismMoment: 'Margin Intelligence + LP solve in 60 s; SOC card delivered to console.',
    homeLens: 'margin-intelligence' },
  { id: 'op', role: 'Console Operator',
    pain: 'SOC suggestions arrive after the move-window has already closed.',
    prismMoment: 'Voice-tour walks operator through the move; closed-loop signs PSF veto where appropriate.',
    homeLens: 'mission-control' },
  { id: 'tr', role: 'Crude Trader',
    pain: 'Flat-price assumptions; tail risk lives in spreadsheets.',
    prismMoment: 'Stochastic crude purchase + CVaR hedging portfolio surfaces in trading screen.',
    homeLens: 'crude-scheduling' },
  { id: 'rm', role: 'Reliability Manager',
    pain: 'PdM signal exists but workorders are still reactive.',
    prismMoment: 'Asset reliability lens auto-pushes PM workorders; bad-actor pareto $/d.',
    homeLens: 'asset-reliability' },
  { id: 'ex', role: 'Executive Sponsor',
    pain: 'Status updates arrive in deck-form 3 weeks late.',
    prismMoment: 'Executive Approval Hub — single screen, live, sign-off in one click.',
    homeLens: 'mission-control' },
];

export const VISION_CAPABILITIES: VisionCapability[] = [
  { id: 'c1', title: 'Stochastic core',          detail: '22 calculators — LP, MINLP, Monte Carlo, RL — at sub-minute SLA',  iconKey: 'margin' },
  { id: 'c2', title: 'Closed-loop margin',       detail: 'Setpoint moves with operator-grade explainability',                 iconKey: 'closedloop' },
  { id: 'c3', title: 'Predictive reliability',   detail: 'PdM bad-actor pareto $/d feeding workorder generation',             iconKey: 'reliability' },
  { id: 'c4', title: 'Energy + EII',             detail: 'Solomon EII attribution + steam / fuel-gas balance LP',              iconKey: 'energy' },
  { id: 'c5', title: 'Crude scheduling mesh',    detail: 'Vessel + pipeline + tank co-optimisation with demurrage MC',        iconKey: 'scheduling' },
  { id: 'c6', title: 'Working-capital lens',     detail: 'Tank ullage + ship-to-shore inventory optimised against $110M tied-up release', iconKey: 'inventory' },
  { id: 'c7', title: 'Process safety veto',      detail: 'SOL + barrier-health hard-stop on every setpoint write',             iconKey: 'safety' },
  { id: 'c8', title: 'Live executive cockpit',   detail: 'CEO View — Vision + LBC + Roadmap + risks in one screen',            iconKey: 'crude' },
];

export const VISION_OUTCOMES: VisionOutcome[] = [
  { id: 'o1', metric: 'Realised margin',         before: '$11.18/bbl', after: '$11.60/bbl', delta: 0.47, unit: '+$0.42/bbl' },
  { id: 'o2', metric: 'Unplanned downtime',      before: '8.4 d/yr',   after: '6.5 d/yr',   delta: 0.62, unit: '−22% hours' },
  { id: 'o3', metric: 'Solomon EII',             before: '108',        after: '103.4',      delta: 0.55, unit: '−4.6 pts' },
  { id: 'o4', metric: 'Tier 1+2 PSE',            before: '2 / yr',     after: '0 / yr',     delta: 0.85, unit: 'zero target' },
  { id: 'o5', metric: 'Working capital tied-up', before: '$1.62B',     after: '$1.51B',     delta: 0.32, unit: '−$110M' },
];

export const VISION_OKRS: VisionOkr[] = [
  {
    id: 'okr1', group: 'leading',
    objective: 'Earn the right to write — every move must be explainable',
    keyResults: [
      'Reference trio on 100% of lens viz by end-of-PI 4',
      'Voice tour narration on 100% of executive surfaces by PI 5',
      'Audit log lookup p99 < 300 ms across the fleet',
    ],
  },
  {
    id: 'okr2', group: 'leading',
    objective: 'Squeeze the LP to actual gap',
    keyResults: [
      'LP→actual yield variance < 1% across 90% of CDU+FCC unit-days',
      'Operator SOC acceptance ≥ 70% by month 12 of go-live',
      'Closed-loop margin proof at Wave-1 sites demonstrates +$0.30/bbl over 30 days',
    ],
  },
  {
    id: 'okr3', group: 'lagging',
    objective: 'Operate top-quartile reliability across the fleet',
    keyResults: [
      'Predictive catch rate ≥ 80% on bad-actor unit list',
      'Unplanned downtime −22% by end FY+1 (8.4 → 6.5 d/yr)',
      'Reliability spare-parts working capital −$45M with 99% service level',
    ],
  },
  {
    id: 'okr4', group: 'lagging',
    objective: 'Run a measurably safer, financially leaner fleet',
    keyResults: [
      'Tier 1+2 PSE = 0 across all 13 sites for trailing 12 months',
      'Operating envelope time-in-violation < 0.5%',
      'Working-capital release of $110M / yr realised by end FY+1',
    ],
  },
];

/**
 * 8-PI roadmap snapshot mapped to LBC waves (lowest-execution-risk first):
 *   PI 1–2 = Wave 1 (Catlettsburg + Canton — pilot)
 *   PI 3–4 = Wave 2 (Detroit + Robinson + St. Paul Park + Mandan)
 *   PI 5–6 = Wave 3 (Galveston Bay + Garyville — Gulf giants)
 *   PI 7–8 = Wave 4 (LA + Anacortes + Martinez RFF + Salt Lake City + El Paso)
 * Cumulative $M values reflect the LBC fleet annual benefit ramping from
 * pilot through fleet steady-state at ≈ $445–490M/yr.
 */
export const VISION_ROADMAP_PIS: VisionRoadmapPi[] = [
  { pi: 1, label: 'Wave 1 prep',         wave: 1, highlights: ['CDF tenant', 'PI AF map', 'CAT + CAN cutover prep'],                p50: 12,  p70: 9,   p90: 6 },
  { pi: 2, label: 'Wave 1 go-live',      wave: 1, highlights: ['CAT + CAN closed-loop', 'first $0.30/bbl proof'],                    p50: 38,  p70: 32,  p90: 22 },
  { pi: 3, label: 'Wave 2 cutover',      wave: 2, highlights: ['DET + ROB + SPP + MAN ingest + advisory mode'],                       p50: 92,  p70: 78,  p90: 60 },
  { pi: 4, label: 'Wave 2 go-live',      wave: 2, highlights: ['Midwest fleet at run-rate', 'methodology hardened'],                  p50: 168, p70: 142, p90: 110 },
  { pi: 5, label: 'Wave 3 cutover',      wave: 3, highlights: ['GB + GVL ingest', 'CDF tenant scale verified'],                       p50: 246, p70: 210, p90: 162 },
  { pi: 6, label: 'Wave 3 go-live',      wave: 3, highlights: ['Gulf giants closed-loop', 'fleet ≈ $280M/yr realised'],                p50: 332, p70: 286, p90: 220 },
  { pi: 7, label: 'Wave 4 cutover',      wave: 4, highlights: ['LAR · ANA · MTZ · SLC · ELP cutover wave', 'CARB compliance cleared'], p50: 412, p70: 358, p90: 282 },
  { pi: 8, label: 'Steady-state · 13/13', wave: 4, highlights: ['All 13 sites at run-rate', '$445M/yr fleet annual benefit'],          p50: 487, p70: 432, p90: 348 },
];

export const VISION_COMPETITIVE_EDGE = {
  narrative:
    'Where peer refiners deploy point solutions, PRISM ships a stochastic mesh: 22 calculators that talk to one another, 14 lenses that share a single explainability spine, and one cockpit that turns the whole thing into a single CEO-grade decision surface — proven across all 13 Marathon refineries.',
  competitorComparison: [
    { dimension: 'Stochastic core',      peer: 'Single-LP solver',          prism: '22 calculators + Monte Carlo + RL' },
    { dimension: 'Closed-loop',          peer: 'Advisory only',             prism: 'Setpoint write w/ Process Safety veto' },
    { dimension: 'Reference / audit',    peer: 'Doc page',                  prism: 'Reference trio per viz + audit on every write' },
    { dimension: 'Working capital',      peer: 'Static reorder points',     prism: 'Stochastic logistics mesh + demurrage MC + tank ullage co-opt.' },
    { dimension: 'Operator UX',          peer: 'Static dashboards',         prism: 'Voice tour + SOC cards + GenAI Copilot' },
  ],
};
