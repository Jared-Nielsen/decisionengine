// =============================================================================
// Solution Intent — fixed/variable intent, ADRs, traceability matrix.
//
// Aligned with LBC: pilot wave is CAT+CAN (Wave 1), no decarbonization scope,
// Working-Capital trace feature, J. Nielsen as Epic Owner, assumptions cross-
// linked to LBC dependencies / risks.
// =============================================================================

export interface IntentItem {
  id: string;
  title: string;
  text: string;
  /** Source of truth (PRISM Core SRD, LBC NFRs, etc.) */
  source: string;
  /** "Locked" rows are the fixed intent; "Evolving" are the variable ones. */
  flavour: 'locked' | 'evolving';
}

export interface Adr {
  id: string;
  title: string;
  status: 'proposed' | 'accepted' | 'superseded' | 'deprecated';
  date: string;
  decision: string;
  consequences: string;
  supersededBy?: string;
}

export interface Spec {
  id: string;
  component: string;
  description: string;
  /** Path to the diagram artefact in the codebase / docs. */
  artefact: string;
  category: 'system' | 'component' | 'interface';
}

export interface NfrRow {
  id: string;
  area: 'performance' | 'security' | 'scalability' | 'reliability' | 'usability' | 'compliance';
  requirement: string;
  target: string;
  validation: string;
  status: 'green' | 'amber' | 'red';
}

export interface TraceabilityCell {
  /** Row: LBC feature / capability id */
  feature: string;
  /** Col: POA task id family (phase prefix) */
  poaPhase: string;
  /** 0..1 strength of linkage. */
  strength: number;
  /** Test count for the row × col cell. */
  tests: number;
}

export interface AssumptionRow {
  id: string;
  text: string;
  status: 'validated' | 'in-progress' | 'flagged';
  validation: string;
  owner: string;
  /** Cross-link to LBC item (LBC_DEPENDENCIES / LBC_RISKS_LBC / LBC_ASSUMPTIONS id). */
  linkedLbcId?: string;
}

export interface EnablerRow {
  id: string;
  title: string;
  /** Which architectural runway theme (data / compute / governance / experience). */
  theme: 'data' | 'compute' | 'governance' | 'experience';
  /** PI band where the enabler is committed. */
  pi: number;
  status: 'queued' | 'in-flight' | 'shipped';
  description: string;
  /** LBC wave this enabler unlocks, if any. */
  unlocksWave?: 1 | 2 | 3 | 4;
}

// ────────────────────────── Header meta (Epic Owner, sponsor) ───────────────
export const INTENT_META = {
  epicOwner: 'J. Nielsen',
  ownerRole: 'Epic Owner / PRISM Product Manager',
  sponsor: 'EVP Refining & Operations',
  refineries: 13,
  lastReview: '2026-04-15',
  nextReview: '2026-06-15',
};

// ────────────────────────── Content ──────────────────────────────────────────
export const FIXED_INTENT: IntentItem[] = [
  { id: 'fx1', title: 'Refinery LP SLA', text: 'Full plant LP shall solve in < 60 s on Gurobi compute pool.', source: 'Core SRD §3.2 + LBC NFR n1', flavour: 'locked' },
  { id: 'fx2', title: 'Process Safety veto authority', text: 'Setpoint writes shall be gated by Process Safety lens veto on any degraded barrier.', source: 'Lens 6 SRD §3.3 + LBC c5', flavour: 'locked' },
  { id: 'fx3', title: 'Closed-loop write latency', text: 'PRISM → APC handoff latency shall be < 200 ms p99 across all 13 sites.', source: 'LBC NFR n5', flavour: 'locked' },
  { id: 'fx4', title: 'Audit trail completeness', text: 'Every model output that drives a setpoint shall be reproducible from a logged feature snapshot.', source: 'Core SRD §6 + Model Explainability lens + LBC NFR n4', flavour: 'locked' },
  { id: 'fx5', title: 'Reference dictionary trio', text: 'Every viz shall expose Explain / Data Sources / Formulas controls.', source: 'TODO-lens-reference-rollout + LBC NFR n8', flavour: 'locked' },
  { id: 'fx6', title: 'Solomon EII reporting', text: 'EII baseline shall be refreshed quarterly per peer-group definition.', source: 'Energy & Carbon Intelligence lens + LBC OKR okr3' , flavour: 'locked' },
  { id: 'fx7', title: '13-refinery rollout cadence', text: 'Rollout shall follow LBC wave plan: Wave 1 (CAT+CAN) pilot → Wave 2 Midwest → Wave 3 Gulf giants → Wave 4 West-Coast/Mid-Con tail.', source: 'LBC_WAVES', flavour: 'locked' },
  { id: 'fx8', title: 'Cognite CDF as canonical data plane', text: 'All time-series, asset hierarchy, and event records flow through Cognite CDF; no parallel data planes during cutover.', source: 'ADR-001 + LBC dep d1', flavour: 'locked' },
];

export const VARIABLE_INTENT: IntentItem[] = [
  { id: 'vr1', title: 'RL setpoint policy architecture', text: 'PPO baseline; SAC / IMPALA evaluated as alternates after Phase 2 retrospective.', source: 'POA p2.t09', flavour: 'evolving' },
  { id: 'vr2', title: 'Closed-loop ladder per wave', text: 'CAT and CAN go closed-loop on FCC severity first (Wave 1 pilot); subsequent waves stage on operator readiness — Wave 3 (GB + GVL) only after solver SLA + CDF tenant scale validated.', source: 'POA p4.t01-t14 + LBC_WAVES', flavour: 'evolving' },
  { id: 'vr3', title: 'Working-capital RL horizon', text: '600k-step baseline; horizon will be tuned after multi-echelon backtest against the $110M tied-up release target.', source: 'POA p2.t17 + LBC OKR okr4', flavour: 'evolving' },
  { id: 'vr4', title: 'Wave-3 cyber-cutover playbook', text: 'Cyber-clearance window for Galveston Bay TAR-27 + Garyville TAR-28 still being negotiated; fallback is advisory-only mode for the affected refinery.', source: 'POA p4.t08 + LBC dep d8 + risk r5', flavour: 'evolving' },
  { id: 'vr5', title: 'Voice-tour cadence', text: 'Step count per page tunes between 4–14 narrations as we learn from operator NPS — LBC currently runs 14 steps.', source: 'POA p3.t17', flavour: 'evolving' },
  { id: 'vr6', title: 'Trading × Refining attribution model', text: 'Shared-ledger model is current baseline; arbitration rule re-tuned quarterly until drift < 0.5%.', source: 'POA p3.t11 + LBC dep d9 + risk r4', flavour: 'evolving' },
];

export const ADRS: Adr[] = [
  {
    id: 'ADR-001',
    title: 'Cognite CDF as canonical data plane',
    status: 'accepted',
    date: '2025-05-22',
    decision: 'All time-series, asset hierarchy, and event records flow through Cognite CDF; PRISM consumes via SDK + Function APIs.',
    consequences: 'Tight integration with MPC fleet AF; vendor coupling tracked as LBC risk r6 (CDF outage).',
  },
  {
    id: 'ADR-002',
    title: 'Pyomo + Gurobi for LP / MILP',
    status: 'accepted',
    date: '2025-06-04',
    decision: 'Pyomo modeling layer with Gurobi solver pool. SCIP / BARON for MINLP only.',
    consequences: 'License footprint must scale with concurrent demand; mitigation in LBC dep d2 (seat-lift commitment).',
  },
  {
    id: 'ADR-003',
    title: 'Closed-loop write gated by Process Safety',
    status: 'accepted',
    date: '2025-09-11',
    decision: 'Process Safety lens has hard veto on any setpoint write that would breach a SOL band or violate barrier health.',
    consequences: 'Reduces capture rate ceiling but is non-negotiable per Marathon PSM policy; codified in LBC fixed intent fx2 and risk r10.',
  },
  {
    id: 'ADR-004',
    title: 'Voice tour over modal walkthrough',
    status: 'accepted',
    date: '2025-12-02',
    decision: 'Replace modal-based UI tours with the in-line voice-tour overlay used in the Margin Intelligence rollout.',
    consequences: 'New surface required on every lens; tracked in Phase 3 backlog and LBC NFR n8.',
  },
  {
    id: 'ADR-005',
    title: 'Initial RL agent: PPO',
    status: 'proposed',
    date: '2026-02-19',
    decision: 'Adopt PPO as the baseline RL agent for setpoint policy across all units.',
    consequences: 'Will be revisited after Phase 2 backtest; SAC under evaluation.',
  },
  {
    id: 'ADR-006',
    title: 'Reference trio per visualization',
    status: 'accepted',
    date: '2026-01-16',
    decision: 'Every viz exposes Explain / Data Sources / Formulas icons in a consistent trio.',
    consequences: 'Reference catalog now load-bearing for governance — owned by core team.',
    supersededBy: undefined,
  },
  {
    id: 'ADR-007',
    title: 'Lowest-execution-risk-first wave plan',
    status: 'accepted',
    date: '2026-03-12',
    decision: 'Wave 1 pilot is CAT + CAN (mature OT, small blast radius). Gulf giants (GB + GVL) are Wave 3, only after methodology proven and CDF tenant scale + Gurobi SLA validated.',
    consequences: 'Slightly delays peak $/yr value capture but compresses execution risk; codified in LBC_WAVES and Solution Roadmap PI mapping.',
  },
  {
    id: 'ADR-008',
    title: 'Decarbonization scope removed from PRISM project',
    status: 'accepted',
    date: '2026-04-22',
    decision: 'Decarbonization / CCS / SAF / RD portfolio MILP removed from PRISM project scope. Marathon decarbonization runs as a separate program; PRISM contributes only Solomon EII improvement and CARB / LCFS reporting where required (Martinez RFF + LA).',
    consequences: 'LBC, Vision, Roadmap, and Approval Hub no longer claim decarb benefits; CO₂ intensity dropped from KPI set; capability c6 retasked to working-capital lens.',
  },
];

export const SPECS: Spec[] = [
  { id: 'sp1', component: 'Stochastic Engine API',     description: 'Solver abstraction over Pyomo / Gurobi / SCIP / BARON',    artefact: '_docs/PRISM/SRD/stochastic.md', category: 'system' },
  { id: 'sp2', component: 'Lens Bus protocol',          description: 'Inter-lens event + dependency contract',                   artefact: '_docs/PRISM/SRD/lens-bus.md', category: 'system' },
  { id: 'sp3', component: 'Reference Catalog schema',   description: 'Formula + Data Source + Test-Case schema',                  artefact: 'src/app/prism/reference/types.ts', category: 'component' },
  { id: 'sp4', component: 'POA Stochastic engine call', description: 'Project MC contract feeding LBC + Roadmap + Hub',          artefact: 'src/app/prism/project/lib/monteCarlo.ts', category: 'interface' },
  { id: 'sp5', component: 'Setpoint write contract',    description: 'PRISM → APC handoff w/ Process Safety veto',                artefact: '_docs/PRISM/SRD/closed-loop.md', category: 'interface' },
  { id: 'sp6', component: 'Voice tour contract',        description: 'data-voice-tour selectors + narration JSON',                artefact: 'src/app/prism/voice-tour/', category: 'component' },
  { id: 'sp7', component: 'LBC wave plan schema',       description: 'LBC_WAVES + LBC_REFINERIES + readiness gates · canonical',  artefact: 'src/app/prism/project/data/lbc.data.ts', category: 'component' },
  { id: 'sp8', component: 'Project surface routes',     description: 'LBC + Intent + Vision + Roadmap + Approval Hub routes',     artefact: 'src/app/router.tsx (project segment)', category: 'system' },
];

export const NFR_ROWS: NfrRow[] = [
  { id: 'nf1',  area: 'performance',  requirement: 'Project Monte Carlo (10k draws · 200 tasks)',     target: '< 8 s',                              validation: 'Bench in `monteCarlo.ts`',                     status: 'green' },
  { id: 'nf2',  area: 'performance',  requirement: 'Lens first paint',                                 target: '< 2 s',                              validation: 'Lighthouse / Web Vitals',                       status: 'green' },
  { id: 'nf3',  area: 'performance',  requirement: 'Closed-loop setpoint latency p99',                 target: '< 200 ms',                           validation: 'APC handoff probe',                             status: 'amber' },
  { id: 'nf4',  area: 'security',     requirement: 'RBAC across all writes',                           target: '100 % coverage',                     validation: 'OPA policy bundle',                             status: 'green' },
  { id: 'nf5',  area: 'security',     requirement: 'OT zone segmentation',                             target: 'NIST 800-82 Z3 → Z2 only via gateway', validation: 'Cyber attestation',                             status: 'amber' },
  { id: 'nf6',  area: 'scalability',  requirement: 'Concurrent users (fleet-wide)',                    target: '100 peak',                           validation: 'k6 test plan',                                  status: 'green' },
  { id: 'nf7',  area: 'reliability',  requirement: 'Project data uptime',                              target: '99.9 %',                             validation: 'Synthetic monitoring',                          status: 'green' },
  { id: 'nf8',  area: 'usability',    requirement: 'Voice tour + reference trio coverage',             target: '100 % of lens viz',                  validation: 'CI script + tracking sheet',                    status: 'amber' },
  { id: 'nf9',  area: 'compliance',   requirement: 'API 754 Tier 1+2 PSE reporting parity',            target: 'No regressions during cutover',      validation: 'Process Safety lens audit · 90-day parallel-run', status: 'green' },
  { id: 'nf10', area: 'compliance',   requirement: 'IEC 62443 zone-3 + SOC-2 boundary preserved',      target: 'No new control gaps',                validation: 'External auditor attestation',                  status: 'green' },
  { id: 'nf11', area: 'scalability',  requirement: 'Cognite CDF tenant ingest at fleet scale',          target: '≥ 50 k tags · 1 s sampling · 13 sites', validation: 'Cognite SLA dashboard',                         status: 'green' },
  { id: 'nf12', area: 'reliability',  requirement: 'Gurobi solver pool concurrent solve SLA',           target: 'p95 < 60 s @ fleet concurrency',     validation: 'Solver-pool SLA dashboard',                     status: 'green' },
];

export const TRACE_FEATURES = [
  'Margin Capture',
  'Yield Optimization',
  'Energy & EII',
  'Asset Reliability',
  'Crude Scheduling',
  'Blending & Specs',
  'Working Capital',
  'Process Safety',
];

export const TRACE_PHASES = ['p1', 'p2', 'p3', 'p4', 'p5'];

export const TRACE_MATRIX: TraceabilityCell[] = (() => {
  const out: TraceabilityCell[] = [];
  // Hand-tuned to look believable: stochastic core (p2) is the spine for most
  // outcome-bearing features, lens delivery (p3) lights up everywhere, and
  // rollout (p4) hits site-specific items.
  const grid: Record<string, Record<string, [number, number]>> = {
    'Margin Capture':       { p1: [0.4, 6],  p2: [0.95, 14], p3: [0.85, 18], p4: [0.7, 12], p5: [0.4, 6] },
    'Yield Optimization':   { p1: [0.3, 4],  p2: [0.9, 12],  p3: [0.85, 16], p4: [0.65, 10], p5: [0.35, 5] },
    'Energy & EII':         { p1: [0.45, 7], p2: [0.7, 8],   p3: [0.9, 14],  p4: [0.55, 8],  p5: [0.5, 7] },
    'Asset Reliability':    { p1: [0.35, 4], p2: [0.55, 7],  p3: [0.85, 14], p4: [0.7, 11],  p5: [0.65, 9] },
    'Crude Scheduling':     { p1: [0.5, 7],  p2: [0.85, 11], p3: [0.85, 14], p4: [0.55, 8],  p5: [0.4, 6] },
    'Blending & Specs':     { p1: [0.25, 3], p2: [0.7, 9],   p3: [0.85, 13], p4: [0.55, 8],  p5: [0.3, 4] },
    'Working Capital':      { p1: [0.3, 4],  p2: [0.65, 8],  p3: [0.8, 12],  p4: [0.7, 11],  p5: [0.55, 7] },
    'Process Safety':       { p1: [0.4, 5],  p2: [0.55, 6],  p3: [0.9, 14],  p4: [0.85, 12], p5: [0.55, 7] },
  };
  for (const f of TRACE_FEATURES) {
    for (const ph of TRACE_PHASES) {
      const [s, t] = grid[f]?.[ph] ?? [0, 0];
      out.push({ feature: f, poaPhase: ph, strength: s, tests: t });
    }
  }
  return out;
})();

export const ASSUMPTIONS_ROWS: AssumptionRow[] = [
  { id: 'as1', text: 'PI System tag dictionary stabilises by Q3 2026', status: 'in-progress',
    validation: 'Validator coverage 78 % — tracked in POA p1.t02',
    owner: 'IT/OT Integration', linkedLbcId: 'a1' },
  { id: 'as2', text: 'Operator SOC adoption ≥ 70 % within 12 months of go-live', status: 'flagged',
    validation: 'Adoption telemetry shows 52 % on early sites; tracked as LBC risk r3',
    owner: 'Change Mgmt Lead', linkedLbcId: 'a2' },
  { id: 'as3', text: 'Cognite CDF tenant remains canonical', status: 'validated',
    validation: 'ADR-001 — no dissent; LBC dep d1 on-track',
    owner: 'Marathon Cloud Plat.', linkedLbcId: 'a3' },
  { id: 'as4', text: 'Gurobi seats sufficient for stochastic + multi-period concurrency', status: 'validated',
    validation: 'LBC dep d2 — pre-purchased; r2 mitigated; 4× pool live since PI 2',
    owner: 'Optim. Lead', linkedLbcId: 'a4' },
  { id: 'as5', text: 'OT cyber clearance keeps pace with wave cadence', status: 'in-progress',
    validation: 'LBC dep d8 on-track; pre-cleared change packs deployed; Wave-3 TAR overlap still open as risk r5',
    owner: 'Marathon CISO', linkedLbcId: 'a5' },
  { id: 'as6', text: 'API 754 Tier 1+2 PSE reporting accepted via PRISM as primary', status: 'in-progress',
    validation: 'LBC dep d3 at-risk; 90-day parallel-run begins Wave-1 PI 2',
    owner: 'Refining Compliance', linkedLbcId: 'a8' },
  { id: 'as7', text: 'Refining Compliance + CFO accept range-based NPV in LBC', status: 'validated',
    validation: 'LBC dep d14 closed; CFO governance memo signed 2026-03-08',
    owner: 'Finance × LPM', linkedLbcId: 'a7' },
];

export const ENABLERS: EnablerRow[] = [
  { id: 'en1', title: 'Cognite tenant + RBAC scaffold',          theme: 'data',       pi: 1, status: 'shipped',   description: 'Foundational data plane + access control. Unlocks all subsequent waves.',                              unlocksWave: 1 },
  { id: 'en2', title: 'Gurobi compute pool + queue',              theme: 'compute',    pi: 2, status: 'shipped',   description: 'Pre-purchased seats; queue service stops contention. Required before Wave 2 fleet-scale solves.', unlocksWave: 2 },
  { id: 'en3', title: 'Reference dictionary v1',                  theme: 'governance', pi: 1, status: 'shipped',   description: 'Formulas + data sources surface across the platform.' },
  { id: 'en4', title: 'Voice tour + reference trio',              theme: 'experience', pi: 3, status: 'in-flight', description: 'Cross-lens narration + Explain / DS / Formulas trio · gates Wave-2 SOC adoption target.',         unlocksWave: 2 },
  { id: 'en5', title: 'Lens bus event protocol',                  theme: 'governance', pi: 3, status: 'in-flight', description: 'Cross-lens dependency + telemetry contract.' },
  { id: 'en6', title: 'Setpoint gateway w/ veto API',             theme: 'compute',    pi: 4, status: 'queued',    description: 'Process Safety hard veto on setpoint writes · gates Wave-2 closed-loop activation.',                  unlocksWave: 2 },
  { id: 'en7', title: 'CDF tenant scale verification',            theme: 'data',       pi: 4, status: 'queued',    description: '50 k tags · 1 s sampling · 13-site ingest verified before Wave-3 ramp.',                              unlocksWave: 3 },
  { id: 'en8', title: 'Drift-trigger retraining service',         theme: 'compute',    pi: 5, status: 'queued',    description: 'Sustains MINLP / RL accuracy through catalyst events.' },
  { id: 'en9', title: 'CARB / LCFS connector (Wave 4)',           theme: 'data',       pi: 6, status: 'queued',    description: 'Compliance reporting connector for Martinez RFF + LA cutover.',                                       unlocksWave: 4 },
  { id: 'en10', title: 'OT cyber cutover playbook (TAR overlap)', theme: 'governance', pi: 4, status: 'queued',    description: 'Compressed cyber-cutover playbook for Wave-3 Galveston Bay TAR-27 + Garyville TAR-28 overlap.',       unlocksWave: 3 },
];
