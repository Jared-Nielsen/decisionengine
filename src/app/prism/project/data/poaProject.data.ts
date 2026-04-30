// =============================================================================
// POA — sample WBS for the "PRISM Marathon implementation" project.
//
// Deterministic via mulberry32; 5 phases × ~24 tasks ≈ 120 tasks total.
// Each task carries a 3-point estimate (O / M / P), planned cost, dependency
// list, % complete, owner, and a risk-tag.
//
// Self-referential by design: every numeric story the executive surfaces tell
// (margin uplift, downtime reduction, CO2 trajectory) ties back to a real PRISM
// lens that already exists in the codebase.
// =============================================================================

// ────────────────────────── Seeded RNG ────────────────────────────────────────
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function rand() {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(0xC0DE_2026);
const rng = () => rand();
const between = (a: number, b: number) => a + rng() * (b - a);

// ────────────────────────── Types ────────────────────────────────────────────
export type RiskTag = 'tech' | 'data' | 'people' | 'commercial' | 'compliance' | 'safety';
export type TaskStatus = 'not-started' | 'in-progress' | 'complete' | 'at-risk';

export interface PoaTask {
  id: string;
  phaseId: string;
  name: string;
  owner: string;
  /** Optimistic / Most-likely / Pessimistic days */
  estimate: { o: number; m: number; p: number };
  /** Days from project start (ES) — derived from CPM, but stored for stable demo. */
  startDay: number;
  /** Planned duration in days = PERT μ rounded to integer day. */
  durationDays: number;
  /** Predecessor task IDs — finish-to-start. */
  predecessors: string[];
  /** Cost in USD (planned). */
  plannedCostUsd: number;
  /** Actual cost incurred to date — only non-zero on complete / in-progress tasks. */
  actualCostUsd: number;
  percentComplete: number;
  status: TaskStatus;
  /** Whether this task is part of the critical path. */
  critical: boolean;
  riskTag: RiskTag;
  /** Optional flag — POA backlog "Enabler" items as defined in SI-FR. */
  enabler?: boolean;
  /** Cross-link back to a PRISM surface — drill-through hook. */
  linkedLens?: string;
}

export interface PoaPhase {
  id: string;
  name: string;
  description: string;
  /** PI bands the phase spans (1–8). */
  pis: number[];
}

export interface PoaRisk {
  id: string;
  title: string;
  description: string;
  category: RiskTag;
  /** Probability 0–1 */
  probability: number;
  /** Cost impact in USD if risk realises. */
  costImpactUsd: number;
  /** Schedule impact in days if risk realises. */
  scheduleImpactDays: number;
  owner: string;
  status: 'open' | 'mitigated' | 'accepted' | 'closed';
  mitigation: string;
}

export interface PoaResource {
  id: string;
  name: string;
  role: string;
  capacityFte: number;
  utilization: number;
  costPerDayUsd: number;
}

// ────────────────────────── Phases ───────────────────────────────────────────
export const PHASES: PoaPhase[] = [
  {
    id: 'p1',
    name: 'Foundation & Discovery',
    description: 'Data foundation, integration scaffolding, refinery scoping.',
    pis: [1, 2],
  },
  {
    id: 'p2',
    name: 'Stochastic Core',
    description: 'LP/MILP/MINLP engines, Monte Carlo, RL setpoint runtime.',
    pis: [2, 3, 4],
  },
  {
    id: 'p3',
    name: 'Intelligence Lenses',
    description: 'Margin, yield, energy, reliability, blending, logistics lenses.',
    pis: [3, 4, 5],
  },
  {
    id: 'p4',
    name: 'Refinery Rollout',
    description: 'Pilot at GB → wave-by-wave deployment across all 13 sites.',
    pis: [5, 6, 7],
  },
  {
    id: 'p5',
    name: 'Operate & Sustain',
    description: 'Hypercare, model retraining cadence, governance hardening.',
    pis: [7, 8],
  },
];

// ────────────────────────── Owners / risk tags ───────────────────────────────
const OWNERS = [
  'J. Nielsen', 'M. Patel', 'K. Iverson', 'L. Han', 'D. Romero',
  'R. Patel', 'S. Carver', 'T. Nguyen', 'J. Whittaker', 'E. Holloway',
];

const RISK_TAGS: RiskTag[] = ['tech', 'data', 'people', 'commercial', 'compliance', 'safety'];

// ────────────────────────── Task generators ──────────────────────────────────
const PHASE_TASK_TEMPLATES: Record<string, Array<{ name: string; lens?: string; enabler?: boolean }>> = {
  p1: [
    { name: 'Cognite CDF tenant + RBAC scaffold', enabler: true },
    { name: 'PI System AF asset hierarchy mapping' },
    { name: 'SAP MM crude assay ETL', lens: 'feedstock-intelligence' },
    { name: 'MPLX SCADA tag dictionary alignment' },
    { name: 'Argus / Platts price feed onboarding', lens: 'margin-intelligence' },
    { name: 'Lab LIMS spec catalog ingestion' },
    { name: 'Data quality scorecard baseline', enabler: true },
    { name: 'Refinery footprint & user-class survey' },
    { name: 'RBAC + SSO + audit trail wiring', enabler: true },
    { name: 'Reference dictionary v1 (formulas + sources)' },
    { name: 'Use-case scoring & WSJF baseline' },
    { name: 'Integration lab on Galveston Bay' },
    { name: 'Net-realised-margin telemetry baseline', lens: 'margin-intelligence' },
    { name: 'Governance & change-board charter' },
    { name: 'PRISM Core SRD freeze' },
    { name: 'Solomon EII benchmark wiring', lens: 'energy-carbon' },
    { name: 'Vendor / partner kickoff (Cognite, Pyomo, Gurobi)' },
    { name: 'Foundation acceptance review' },
    { name: 'OT-network segmentation review' },
    { name: 'Business value model v1' },
    { name: 'Compliance tracker scaffolding' },
    { name: 'Reference architecture drop' },
    { name: 'Discovery readout to executive sponsor' },
    { name: 'Phase 1 retro & PI 2 commit' },
  ],
  p2: [
    { name: 'Refinery LP — slate & cut-points', lens: 'stochastic-optimizer' },
    { name: 'Pooling LP w/ recursion on quality' },
    { name: 'Multi-period S&OP rolling horizon', lens: 'crude-scheduling' },
    { name: 'FCC / HCR yield MINLP', lens: 'yield-slate' },
    { name: 'H₂ network optimization' },
    { name: 'HEN cleaning scheduler', lens: 'energy-carbon' },
    { name: '2-stage stochastic crude purchase' },
    { name: 'Margin Monte Carlo & VaR engine' },
    { name: 'RL setpoint policy training harness' },
    { name: 'Multi-site Lagrangian decomposition' },
    { name: 'Crude transport network MILP' },
    { name: 'Steam & utility balance LP', lens: 'energy-carbon' },
    { name: 'Fuel-gas / flare-avoid MILP' },
    { name: 'Catalyst renewal MDP' },
    { name: 'Outage MC + spare-parts MDP', lens: 'asset-reliability' },
    { name: 'Hedging portfolio CVaR' },
    { name: 'Inventory RL multi-echelon', lens: 'inventory-capital' },
    { name: 'Decarbonization portfolio MILP', lens: 'decarbonization' },
    { name: 'Column-generation blending' },
    { name: 'Marine demurrage MC', lens: 'logistics-mplx' },
    { name: 'Solver tenant + license wiring', enabler: true },
    { name: 'Stochastic engine SLA harness' },
    { name: 'Hyperparameter sweep on RL policy' },
    { name: 'Phase 2 acceptance: 22 calculators green' },
  ],
  p3: [
    { name: 'Margin Intelligence lens', lens: 'margin-intelligence' },
    { name: 'Yield & Slate Maximizer', lens: 'yield-slate' },
    { name: 'Energy & Carbon Intelligence', lens: 'energy-carbon' },
    { name: 'Crude Scheduling & Trading', lens: 'crude-scheduling' },
    { name: 'Blending & Offsites', lens: 'blending-offsites' },
    { name: 'Asset Reliability', lens: 'asset-reliability' },
    { name: 'Process Safety lens', lens: 'process-safety' },
    { name: 'Logistics & MPLX', lens: 'logistics-mplx' },
    { name: 'Inventory & Working Capital', lens: 'inventory-capital' },
    { name: 'Decarbonization simulator', lens: 'decarbonization' },
    { name: 'Digital Twin (3D) lens', lens: 'digital-twin' },
    { name: 'Cybersecurity OT lens', lens: 'cybersecurity-ot' },
    { name: 'Production Accounting', lens: 'production-accounting' },
    { name: 'Model Explainability lens', lens: 'model-explainability' },
    { name: 'Feedstock Intelligence lens', lens: 'feedstock-intelligence' },
    { name: 'Cross-lens lens-bus protocol', enabler: true },
    { name: 'Voice-tour + reference trio rollout', enabler: true },
    { name: 'Closed-loop governance gates' },
    { name: 'Lens-by-lens UAT (13 lenses)' },
    { name: 'Pitch deck v1' },
    { name: 'Operator console hardware spec' },
    { name: 'GenAI Copilot RAG corpus' },
    { name: 'Mission-control ribbon polish' },
    { name: 'Phase 3 acceptance: lens parity' },
  ],
  p4: [
    { name: 'GB pilot — shadow-mode go-live', lens: 'mission-control' },
    { name: 'GB pilot — closed-loop on FCC severity', lens: 'yield-slate' },
    { name: 'GVL wave 2 enablement' },
    { name: 'CAT wave 2 enablement' },
    { name: 'ROB wave 3 enablement' },
    { name: 'DET wave 3 enablement' },
    { name: 'CAN wave 4 enablement' },
    { name: 'SPP wave 4 enablement' },
    { name: 'MAN wave 5 enablement' },
    { name: 'LAR wave 5 enablement' },
    { name: 'ANA wave 6 enablement' },
    { name: 'MTZ RFF wave 6 enablement', lens: 'decarbonization' },
    { name: 'SLC wave 7 enablement' },
    { name: 'ELP wave 7 enablement' },
    { name: 'Pre-go-live operator training', lens: 'process-safety' },
    { name: 'Hypercare runbook v1' },
    { name: 'Cutover & rollback rehearsals' },
    { name: 'Wave-by-wave CO₂ baseline lock-in' },
    { name: 'Inventory cutover support', lens: 'inventory-capital' },
    { name: 'Trading desk integration smoke', lens: 'crude-scheduling' },
    { name: 'Production-accounting dual-run' },
    { name: 'Closed-loop margin proof', lens: 'margin-intelligence' },
    { name: 'OT cyber readiness sign-off', lens: 'cybersecurity-ot' },
    { name: 'Phase 4 acceptance: 13 sites green' },
  ],
  p5: [
    { name: 'Hypercare ticket triage cadence' },
    { name: 'Model retraining cadence — drift triggers', enabler: true },
    { name: 'Quarterly governance retro' },
    { name: 'Solomon EII benchmark refresh', lens: 'energy-carbon' },
    { name: 'Closed-loop margin attribution audit', lens: 'margin-intelligence' },
    { name: 'Reliability bad-actor purge', lens: 'asset-reliability' },
    { name: 'Decarb portfolio rebalance', lens: 'decarbonization' },
    { name: 'Annual safety case refresh', lens: 'process-safety' },
    { name: 'Operator-experience NPS pulse' },
    { name: 'Compute-cost optimization' },
    { name: 'Reference-dictionary refresh' },
    { name: 'Trading book reconciliation upgrade', lens: 'crude-scheduling' },
    { name: 'Reports & exports v2' },
    { name: 'Mission control telemetry tighten' },
    { name: 'Fleet KPI lock-in for FY board' },
    { name: 'Lessons-learned playbook v2' },
    { name: 'Sustainment funding case for FY+1' },
    { name: 'Long-horizon LCFS / RIN tracker', lens: 'decarbonization' },
    { name: 'GenAI Copilot RAG re-index' },
    { name: 'Backlog grooming cadence' },
    { name: 'Onboarding kit for new operators' },
    { name: 'Phase 5 retro & sustain handoff' },
    { name: 'Year-2 OKR review' },
    { name: 'Multi-year roadmap refresh' },
  ],
};

// ────────────────────────── Build tasks ──────────────────────────────────────
function pertMu(o: number, m: number, p: number): number {
  return (o + 4 * m + p) / 6;
}

const tasks: PoaTask[] = [];
let dayCursor = 0;

PHASES.forEach((phase, phaseIx) => {
  const tpl = PHASE_TASK_TEMPLATES[phase.id]!;
  // Each phase spans roughly 90–140 days; tasks within a phase loosely chain.
  const phaseStartDay = dayCursor;
  let intraCursor = phaseStartDay;
  const taskIdsInPhase: string[] = [];

  tpl.forEach((entry, ix) => {
    const id = `${phase.id}.t${String(ix + 1).padStart(2, '0')}`;
    const o = Math.round(between(4, 10));
    const m = o + Math.round(between(2, 8));
    const p = m + Math.round(between(3, 14));
    const mu = Math.round(pertMu(o, m, p));
    // Some tasks chain to the prior; some run in parallel for visual richness.
    const usePrev = ix > 0 && rng() < 0.55;
    const start = usePrev
      ? intraCursor + Math.floor(between(0, 4))
      : phaseStartDay + Math.floor(between(0, 25));
    const predecessors = usePrev ? [taskIdsInPhase[taskIdsInPhase.length - 1]] : [];
    const plannedCostUsd = Math.round(between(35_000, 380_000));
    // % complete is informed by phase position relative to "today" (day 320).
    const todayDay = 320;
    const finishDay = start + mu;
    let percentComplete = 0;
    let status: TaskStatus = 'not-started';
    if (finishDay <= todayDay) {
      percentComplete = 100;
      status = 'complete';
    } else if (start <= todayDay) {
      percentComplete = Math.round(((todayDay - start) / Math.max(1, mu)) * 100);
      status = rng() < 0.18 ? 'at-risk' : 'in-progress';
    } else if (rng() < 0.05) {
      // small chance an unstarted task is already flagged at-risk
      status = 'at-risk';
    }
    const actualCostUsd = Math.round(plannedCostUsd * (percentComplete / 100) * between(0.93, 1.12));
    const critical = phaseIx <= 3 ? rng() < 0.18 : rng() < 0.08;
    const riskTag = RISK_TAGS[Math.floor(rng() * RISK_TAGS.length)] ?? 'tech';

    tasks.push({
      id,
      phaseId: phase.id,
      name: entry.name,
      owner: OWNERS[Math.floor(rng() * OWNERS.length)] ?? 'J. Nielsen',
      estimate: { o, m, p },
      startDay: start,
      durationDays: mu,
      predecessors,
      plannedCostUsd,
      actualCostUsd,
      percentComplete,
      status,
      critical,
      riskTag,
      enabler: entry.enabler,
      linkedLens: entry.lens,
    });

    taskIdsInPhase.push(id);
    intraCursor = Math.max(intraCursor, start + mu);
  });
  dayCursor = intraCursor + Math.floor(between(8, 22));
});

export const TASKS: PoaTask[] = tasks;

// ────────────────────────── Risk register ────────────────────────────────────
export const RISKS: PoaRisk[] = [
  {
    id: 'r1',
    title: 'PI System tag drift across refineries',
    description: 'Tag naming inconsistencies between refineries delay margin attribution.',
    category: 'data',
    probability: 0.45,
    costImpactUsd: 1_400_000,
    scheduleImpactDays: 28,
    owner: 'D. Romero',
    status: 'open',
    mitigation: 'AF dictionary alignment workstream + automated tag-naming validator.',
  },
  {
    id: 'r2',
    title: 'Gurobi license throughput shortfall',
    description: 'Concurrent solver demand on multi-period and stochastic LPs may exceed seats.',
    category: 'tech',
    probability: 0.32,
    costImpactUsd: 720_000,
    scheduleImpactDays: 14,
    owner: 'M. Patel',
    status: 'mitigated',
    mitigation: 'Pre-purchased 4× compute pool seats + queueing service.',
  },
  {
    id: 'r3',
    title: 'OT cyber gating slows wave 2 cutover',
    description: 'Cyber team approval of zone-to-zone connectors may push GVL go-live.',
    category: 'compliance',
    probability: 0.38,
    costImpactUsd: 2_100_000,
    scheduleImpactDays: 35,
    owner: 'R. Patel',
    status: 'open',
    mitigation: 'Pre-cleared change packs + early threat-model review.',
  },
  {
    id: 'r4',
    title: 'Operator adoption slower than business case assumes',
    description: 'WSJF assumed 70% SOC adoption by month 12; behavioural change tracker is short.',
    category: 'people',
    probability: 0.42,
    costImpactUsd: 4_800_000,
    scheduleImpactDays: 20,
    owner: 'L. Han',
    status: 'open',
    mitigation: 'Operator champion network + adoption telemetry dashboard.',
  },
  {
    id: 'r5',
    title: 'Crude price volatility breaks LBC ROI envelope',
    description: 'Stress test on $20/bbl down-crack widens NPV CI uncomfortably.',
    category: 'commercial',
    probability: 0.28,
    costImpactUsd: 5_400_000,
    scheduleImpactDays: 0,
    owner: 'S. Carver',
    status: 'accepted',
    mitigation: 'CVaR hedging portfolio module covers tail risk; flagged in ROI sensitivities.',
  },
  {
    id: 'r6',
    title: 'Model drift on FCC yield MINLP after catalyst swap',
    description: 'MINLP relies on assumed catalyst severity; major swap forces retraining.',
    category: 'tech',
    probability: 0.25,
    costImpactUsd: 480_000,
    scheduleImpactDays: 10,
    owner: 'T. Nguyen',
    status: 'open',
    mitigation: 'Drift-trigger retraining cadence built into Phase 5 sustainment.',
  },
  {
    id: 'r7',
    title: 'Refinery-side SAP master-data gaps',
    description: 'Cost-centre roll-ups missing for some legacy assets.',
    category: 'data',
    probability: 0.22,
    costImpactUsd: 320_000,
    scheduleImpactDays: 8,
    owner: 'J. Whittaker',
    status: 'mitigated',
    mitigation: 'EDW reconciliation workstream completed PI 2.',
  },
  {
    id: 'r8',
    title: 'Process Safety lens veto-rate higher than expected',
    description: 'Conservative SOL gating vetoes too many setpoint moves, eroding capture rate.',
    category: 'safety',
    probability: 0.30,
    costImpactUsd: 1_900_000,
    scheduleImpactDays: 0,
    owner: 'E. Holloway',
    status: 'open',
    mitigation: 'Re-tune SOL bands w/ ops champions; explainability audit.',
  },
];

// ────────────────────────── Resources ────────────────────────────────────────
export const RESOURCES: PoaResource[] = [
  { id: 'rs1', name: 'Data Engineering', role: 'Cognite + PI integration', capacityFte: 6, utilization: 0.92, costPerDayUsd: 7200 },
  { id: 'rs2', name: 'Optimization Sci.', role: 'Pyomo / Gurobi solver authoring', capacityFte: 4, utilization: 0.88, costPerDayUsd: 6800 },
  { id: 'rs3', name: 'Frontend Eng.', role: 'React/TS lens delivery', capacityFte: 5, utilization: 0.81, costPerDayUsd: 5800 },
  { id: 'rs4', name: 'Site Reliability', role: 'Refinery-side runtime', capacityFte: 3, utilization: 0.74, costPerDayUsd: 5400 },
  { id: 'rs5', name: 'Process Safety', role: 'SOL bands + barrier model', capacityFte: 2, utilization: 0.66, costPerDayUsd: 6200 },
  { id: 'rs6', name: 'OT Cyber', role: 'Zone-to-zone clearance', capacityFte: 2, utilization: 0.62, costPerDayUsd: 6800 },
  { id: 'rs7', name: 'Change Management', role: 'Operator adoption', capacityFte: 2, utilization: 0.58, costPerDayUsd: 4400 },
];

// ────────────────────────── Project meta ─────────────────────────────────────
export const PROJECT_META = {
  id: 'prism-marathon-impl',
  name: 'PRISM Marathon Implementation',
  sponsor: 'EVP Refining & Operations',
  productOwner: 'J. Nielsen',
  startDate: '2025-04-15',
  baselineFinishDate: '2027-08-30',
  budgetUsd: 38_400_000,
  currency: 'USD',
  refineries: 13,
  /** "Today" relative to project start, in days. Drives % complete colour. */
  elapsedDays: 320,
};

// ────────────────────────── Roll-ups (memoised in module scope) ──────────────
export const TOTAL_PLANNED_USD = TASKS.reduce((a, t) => a + t.plannedCostUsd, 0);
export const TOTAL_ACTUAL_USD = TASKS.reduce((a, t) => a + t.actualCostUsd, 0);
export const TOTAL_EARNED_USD = TASKS.reduce(
  (a, t) => a + (t.percentComplete / 100) * t.plannedCostUsd,
  0,
);
