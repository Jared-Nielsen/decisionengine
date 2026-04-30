// =============================================================================
// Lean Business Case — single-screen SAFe LBC for the PRISM Marathon project.
//
// IA (top-down):
//   • Hero — Epic Hypothesis + WSJF badge + meta strip (Owner / Sponsor / reviews)
//   • Problem · Opportunity (drill to PRISM lens use-case library)
//   • Solution · Outcome (auto-summary)
//   ── Scope (13 refineries) ────────────────────────────────────────────────
//   • Refinery Roster (13 rows × wave / uplift / capex / readiness pips)
//   • Wave Plan (4 swim-lanes across PI 1–8 + first-value markers)
//   • Site Readiness Matrix (13 × 6 grid of green/amber/red gates)
//   ── Value ────────────────────────────────────────────────────────────────
//   • Business Benefits — KPI cards + per-refinery contribution bar
//   • Financials with Ranges — NPV / IRR / payback bands
//   • Cost of Delay — $/month callout + lever breakdown
//   ── Execution ────────────────────────────────────────────────────────────
//   • WSJF — sliders + portfolio rank
//   • Assumptions | Dependencies | Risks (3 cols, risks classified + mitigated)
//   • NFR table
//   • Cost Estimate (multi-level budget tree)
//   • Timeline + Monte Carlo summary
//   ── Governance ──────────────────────────────────────────────────────────
//   • Governance — reviewers + cadence + 4-check approval criteria
//   • Approval — version history + export + Sponsor → PM → Executive workflow
// =============================================================================
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  ClipboardList,
  Compass,
  Cpu,
  DollarSign,
  Factory,
  GanttChartSquare,
  Gavel,
  Layers,
  ListChecks,
  Lock,
  Map as MapIcon,
  Network,
  ShieldCheck,
  Sparkles,
  Sigma,
  Target,
  Timer,
  TrendingUp,
  Users,
  Workflow,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { ProjectPanel as Panel } from '../ProjectPanel';
import { wsjfScore, wsjfTone, WSJF_SCALE } from '../lib/wsjf';
import { computeEvm } from '../lib/evm';
import { runProjectMc, percentile, buildSCurve } from '../lib/monteCarlo';
import {
  PHASES,
  TASKS,
  PROJECT_META,
  TOTAL_PLANNED_USD,
} from '../data/poaProject.data';
import {
  LBC_HERO,
  LBC_KPIS,
  LBC_PAIN_POINTS,
  LBC_TEAM,
  LBC_ASSUMPTIONS,
  LBC_CONSTRAINTS,
  LBC_NFRS,
  LBC_COST_LINES,
  LBC_REFINERIES,
  LBC_WAVES,
  LBC_CUTOVER_PHASES,
  LBC_DEPENDENCIES,
  LBC_RISKS_LBC,
  LBC_COD,
  LBC_FINANCIALS_RANGE,
  LBC_GOVERNANCE,
  LBC_FLEET_TOTALS,
  READINESS_GATES,
  findCutoverPhase,
  type LbcRefinery,
  type LbcDependency,
  type LbcRiskItem,
  type LbcWave,
  type LbcCostLine,
  type ReadinessTone,
} from '../data/lbc.data';

const fmtUsdM = (v: number) => `$${(v / 1_000_000).toFixed(1)}M`;
const fmtUsdMShort = (v: number) => `$${v.toFixed(1)}M`;
const fmtPct = (v: number) => `${(v * 100).toFixed(0)}%`;

// =============================================================================
// Voice tour
// =============================================================================
const TOUR: VoiceTourStep[] = [
  { selector: '[data-voice-tour="lbc-team"]', title: 'Project team',
    narration: "Six core engineers carry the PRISM rollout: Bill Madden as Senior Cloud Engineer; John Trevino as Senior System Architect; Mitch Kraemer as Senior OT Engineer; Chris Byler as Senior Cybersecurity Engineer; Elijah Weber as Cloud Engineer; and Jared Nielsen as Senior Solution Architect, also Epic Owner of the LBC." },
  { selector: '[data-voice-tour="lbc-hero"]', title: 'Epic hypothesis',
    narration: "The hero strip carries the Epic Hypothesis — the if-then bet of the entire 13-refinery PRISM rollout — alongside the live WSJF score. The meta row shows the Epic Owner, sponsor, last review date, and the next governance gate." },
  { selector: '[data-voice-tour="lbc-problem"]', title: 'Problem and opportunity',
    narration: "Five pain points pulled from the PRISM use-case library, each with a one-click drill-through to the lens that addresses it." },
  { selector: '[data-voice-tour="lbc-roster"]', title: 'Refinery roster',
    narration: "All 13 Marathon refineries on one screen, sorted by wave. For each site you see configuration, wave assignment, expected $/bbl uplift, throughput, capex allocation, downtime delta, and a six-gate readiness pip strip. This is the single-pane scope view of the entire rollout." },
  { selector: '[data-voice-tour="lbc-waves"]', title: 'Wave plan',
    narration: "Four-wave rollout across PI 1 through PI 8. Wave 1 — Catlettsburg and Canton — is the lowest-execution-risk MVP pilot. Wave 2 replicates across the Midwest. Wave 3 brings in Galveston Bay and Garyville, the Gulf giants, only after methodology is proven. Wave 4 closes out the West Coast and the Mid-Continent tail." },
  { selector: '[data-voice-tour="lbc-readiness"]', title: 'Site readiness matrix',
    narration: "Thirteen rows of refineries against six readiness gates: data plane, OT segmentation, operator training, console refresh, change management, and cyber clearance. Green dots are cleared, amber are in-progress, red are blockers. The matrix is the executive's heat-map of where execution risk concentrates." },
  { selector: '[data-voice-tour="lbc-benefits"]', title: 'Business benefits',
    narration: "Six KPI cards summarising the PRISM thesis at the fleet level, then a stacked contribution bar showing how each of the 13 refineries adds to the $445M-per-year fleet annual benefit." },
  { selector: '[data-voice-tour="lbc-financials"]', title: 'Financials with ranges',
    narration: "SAFe asks for ranges, not point estimates. NPV, IRR, and payback period are each shown as low–base–high bands derived from ±10% on annual benefit and ±15% on capex. The confidence note on the right tells you what drives the bounds." },
  { selector: '[data-voice-tour="lbc-cod"]', title: 'Cost of delay',
    narration: "Every month of slip surrenders one month of $445-million-per-year realised fleet value — about $37 million per month. The breakdown lists the four levers: margin uplift forgone, downtime risk, Solomon EII improvement deferred, and working-capital release." },
  { selector: '[data-voice-tour="lbc-wsjf"]', title: 'WSJF score',
    narration: "WSJF is SAFe's prioritisation maths: business value plus time criticality plus risk reduction, divided by job size. Slide any of the four inputs and the score recalculates live." },
  { selector: '[data-voice-tour="lbc-acdr"]', title: 'Assumptions, dependencies, risks',
    narration: "Three columns separated per the SAFe template. Assumptions show validation status. Dependencies are vendors, regulators, cross-team handoffs, and infra prerequisites with owners and due dates. Risks carry a technical, business, or operational classification, plus an explicit mitigation paragraph and an owner." },
  { selector: '[data-voice-tour="lbc-nfrs"]', title: 'Non-functional requirements',
    narration: "The NFR table spans performance, security, scalability, reliability, and usability with green-amber-red status pips." },
  { selector: '[data-voice-tour="lbc-budget"]', title: 'Cost estimate',
    narration: "A multi-level budget tree with EVM roll-ups: planned, actual, EAC, CPI, SPI, and TCPI." },
  { selector: '[data-voice-tour="lbc-timeline"]', title: 'Timeline + Monte Carlo',
    narration: "A mini-Gantt of the five POA phases plus the Monte Carlo S-curve summary with P50, P70, and P90 completion percentiles." },
  { selector: '[data-voice-tour="lbc-governance"]', title: 'Governance',
    narration: "The governance panel names every reviewer body — Portfolio Steering, Lean Portfolio Management, Enterprise Architects, Business Owners — with cadence and scope. The four-check approval criteria block scores Strategic Fit, Economic Viability, Risk Balance, and Capacity Readiness with a status pip and rationale." },
  { selector: '[data-voice-tour="lbc-approval"]', title: 'Approval controls',
    narration: "Sponsor → PM → Executive workflow, version history, and four export targets — PDF, Word, Excel, JSON — for SAFe portfolio-management tools." },
];

// =============================================================================
// Page
// =============================================================================
export function LeanBusinessCase() {
  return (
    <PageScaffold
      title="Lean Business Case"
      subtitle="SAFe LBC for PRISM Marathon — 13-refinery rollout, auto-populated from POA + core PRISM stochastic engine."
      headerActions={<VoiceTourButton steps={TOUR} />}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div data-voice-tour="lbc-team" className="lg:col-span-12">
          <ProjectTeamPanel />
        </div>
        <div data-voice-tour="lbc-hero" className="lg:col-span-12">
          <Hero />
        </div>
        <div data-voice-tour="lbc-problem" className="lg:col-span-7">
          <ProblemPanel />
        </div>
        <div className="lg:col-span-5">
          <SolutionPanel />
        </div>

        {/* ── Scope ──────────────────────────────────────────────────────── */}
        <div data-voice-tour="lbc-roster" className="lg:col-span-12">
          <RefineryRosterPanel />
        </div>
        <div data-voice-tour="lbc-waves" className="lg:col-span-12">
          <WavePlanPanel />
        </div>

        {/* ── Value ──────────────────────────────────────────────────────── */}
        <div data-voice-tour="lbc-benefits" className="lg:col-span-12">
          <BenefitsPanel />
        </div>
        <div data-voice-tour="lbc-financials" className="lg:col-span-7">
          <FinancialsRangePanel />
        </div>
        <div data-voice-tour="lbc-cod" className="lg:col-span-5">
          <CostOfDelayPanel />
        </div>

        {/* ── Execution ──────────────────────────────────────────────────── */}
        <div data-voice-tour="lbc-wsjf" className="lg:col-span-12">
          <WsjfPanel />
        </div>
        <div data-voice-tour="lbc-assumptions" className="lg:col-span-12 xl:col-span-6">
          <AssumptionsPanel />
        </div>
        <div data-voice-tour="lbc-readiness" className="lg:col-span-12 xl:col-span-6">
          <SiteReadinessMatrixPanel />
        </div>
        <div data-voice-tour="lbc-deps" className="lg:col-span-12 xl:col-span-6">
          <DependenciesPanel />
        </div>
        <div data-voice-tour="lbc-risks" className="lg:col-span-12 xl:col-span-6">
          <RisksPanel />
        </div>
        <div data-voice-tour="lbc-nfrs" className="lg:col-span-12 xl:col-span-6">
          <NfrPanel />
        </div>
        <div data-voice-tour="lbc-budget" className="lg:col-span-12 xl:col-span-6">
          <BudgetPanel />
        </div>
        <div data-voice-tour="lbc-timeline" className="lg:col-span-12">
          <TimelinePanel />
        </div>

        {/* ── Governance ─────────────────────────────────────────────────── */}
        <div data-voice-tour="lbc-governance" className="lg:col-span-12 xl:col-span-6">
          <GovernancePanel />
        </div>
        <div data-voice-tour="lbc-approval" className="lg:col-span-12 xl:col-span-6">
          <ApprovalPanel />
        </div>
      </div>
    </PageScaffold>
  );
}

// =============================================================================
// Project Team — full-width card above the Hero
// =============================================================================
const TEAM_ICON: Record<string, typeof Cloud> = {
  cloud:    Cloud,
  arch:     Cpu,
  ot:       Factory,
  cyber:    Lock,
  solution: Compass,
};

function ProjectTeamPanel() {
  return (
    <Panel
      title="Project Team"
      subtitle={`${LBC_TEAM.length} core engineers delivering the PRISM rollout across all 13 refineries.`}
      icon={<Users className="h-4 w-4" />}
      vizId="lbc:project-team"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {LBC_TEAM.map((m) => {
          const Icon = TEAM_ICON[m.iconKey] ?? Users;
          return (
            <div
              key={m.id}
              className="flex items-start gap-2.5 rounded-lg border border-ink-700 bg-ink-950/40 p-3"
            >
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-400/10 text-amber-300">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-slate-100">{m.name}</div>
                <div className="text-[11px] leading-tight text-slate-400">{m.role}</div>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// =============================================================================
// Hero
// =============================================================================
function Hero() {
  const [bv, setBv] = useState(13);
  const [tc, setTc] = useState(8);
  const [rr, setRr] = useState(8);
  const [js, setJs] = useState(8);
  const score = wsjfScore({ businessValue: bv, timeCriticality: tc, riskReduction: rr, jobSize: js });
  const tone = wsjfTone(score);
  const toneClass =
    tone === 'top'
      ? 'border-amber-300 bg-amber-300/15 text-amber-200'
      : tone === 'high'
        ? 'border-amber-400/60 bg-amber-400/10 text-amber-300'
        : tone === 'mid'
          ? 'border-cyan-400/40 bg-cyan-500/10 text-cyan-300'
          : 'border-ink-600 bg-ink-800 text-slate-300';

  return (
    <Panel
      title="Epic Hypothesis"
      subtitle={LBC_HERO.lastRefreshed}
      icon={<Sparkles className="h-4 w-4" />}
      vizId="lbc:hero"
      right={
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
          <CheckCircle2 className="h-3 w-3" />
          {LBC_HERO.status.replace(/-/g, ' ').toLowerCase()}
        </span>
      }
    >
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <div className="lg:col-span-9">
          <p className="text-base leading-relaxed text-slate-100">
            {LBC_HERO.epicHypothesis}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-slate-400 sm:grid-cols-3 xl:grid-cols-6">
            <Meta label="Epic Owner" value={LBC_GOVERNANCE.owner} sub={LBC_GOVERNANCE.ownerRole} />
            <Meta label="Sponsor" value={LBC_HERO.sponsor} />
            <Meta label="Refineries" value={`${LBC_FLEET_TOTALS.refineries} of 13`} sub={`${LBC_FLEET_TOTALS.totalThroughputMmbblYr.toLocaleString()} MMbbl/yr`} />
            <Meta label="Capex envelope" value={fmtUsdM(PROJECT_META.budgetUsd)} sub={`${LBC_FLEET_TOTALS.totalCapexUsdM.toFixed(1)}M alloc.`} />
            <Meta label="Last review" value={LBC_GOVERNANCE.lastReviewDate} />
            <Meta label="Next review" value={LBC_GOVERNANCE.nextReviewDate} sub="PI Planning gate" />
          </div>
        </div>
        <div className="lg:col-span-3">
          <div className="rounded-lg border border-amber-400/30 bg-amber-400/5 p-3">
            <div className="text-[10px] uppercase tracking-[0.2em] text-amber-200/80">
              WSJF score
            </div>
            <div className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-2xl ${toneClass}`}>
              {score.toFixed(1)}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1 text-[10px]">
              <SliderRow label="BV" value={bv} setValue={setBv} />
              <SliderRow label="TC" value={tc} setValue={setTc} />
              <SliderRow label="RR" value={rr} setValue={setRr} />
              <SliderRow label="JS" value={js} setValue={setJs} />
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Meta({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-0.5 font-medium text-slate-200">{value}</div>
      {sub && <div className="text-[10px] text-slate-500">{sub}</div>}
    </div>
  );
}

function SliderRow({ label, value, setValue }: { label: string; value: number; setValue: (v: number) => void }) {
  return (
    <label className="flex items-center justify-between gap-1 text-slate-400">
      <span>{label}</span>
      <select
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="rounded border border-ink-700 bg-ink-950 px-1 font-mono text-[10px] text-slate-200"
      >
        {WSJF_SCALE.map((v) => (
          <option key={v} value={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}

// =============================================================================
// Problem / Opportunity
// =============================================================================
function ProblemPanel() {
  return (
    <Panel
      title="Problem · Opportunity"
      subtitle="Pain-point drill-through to the PRISM lens that addresses each one."
      icon={<AlertTriangle className="h-4 w-4" />}
      vizId="lbc:problem-opportunity"
    >
      <ul className="space-y-2">
        {LBC_PAIN_POINTS.map((pp) => (
          <li
            key={pp.id}
            className="rounded-lg border border-ink-700 bg-ink-950/50 p-3 transition hover:border-amber-400/30"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-medium text-slate-100">{pp.title}</div>
              <a
                href={`/prism/intelligence/${pp.drillLens}`}
                className="text-[10px] uppercase tracking-[0.18em] text-amber-300 hover:underline"
              >
                Drill →
              </a>
            </div>
            <div className="mt-1 text-xs leading-relaxed text-slate-400">{pp.detail}</div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function SolutionPanel() {
  const phaseSummary = PHASES.map((p) => ({ id: p.id, name: p.name, desc: p.description, pis: p.pis }));
  return (
    <Panel
      title="Solution · Outcome"
      subtitle="Auto-summary from POA WBS roll-up across five phases."
      icon={<Compass className="h-4 w-4" />}
      vizId="lbc:solution-outcome"
    >
      <ol className="space-y-2 text-xs">
        {phaseSummary.map((p, i) => (
          <li key={p.id} className="flex gap-2">
            <span className="mt-0.5 w-5 flex-shrink-0 font-mono text-[10px] text-slate-500">
              0{i + 1}
            </span>
            <div>
              <div className="font-medium text-slate-200">{p.name}</div>
              <div className="text-slate-500">PI {p.pis.join('–')} · {p.desc}</div>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

// =============================================================================
// Refinery Roster — 13 sites, sorted by wave
// =============================================================================
function RefineryRosterPanel() {
  const rows = [...LBC_REFINERIES].sort((a, b) => a.wave - b.wave || b.throughputMmbblYr - a.throughputMmbblYr);
  return (
    <Panel
      title="Refinery Roster — 13 Sites"
      subtitle={`Fleet-weighted uplift ${LBC_FLEET_TOTALS.fleetWeightedUpliftUsdBbl.toFixed(2)} $/bbl · ${fmtUsdMShort(LBC_FLEET_TOTALS.totalAnnualBenefitUsdM)}/yr annual benefit · ${fmtUsdMShort(LBC_FLEET_TOTALS.totalCapexUsdM)} capex.`}
      icon={<Factory className="h-4 w-4" />}
      vizId="lbc:refinery-roster"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-left text-[10px] uppercase tracking-[0.16em] text-slate-500">
            <tr className="border-b border-ink-800">
              <th className="px-2 py-1">Site</th>
              <th className="px-2 py-1">Region</th>
              <th className="px-2 py-1">Capacity</th>
              <th className="px-2 py-1">Configuration</th>
              <th className="px-2 py-1 text-center">Wave</th>
              <th className="px-2 py-1 text-right">Uplift $/bbl</th>
              <th className="px-2 py-1 text-right">Annual $M</th>
              <th className="px-2 py-1 text-right">Capex $M</th>
              <th className="px-2 py-1 text-right">Δ Downtime h/yr</th>
              <th className="px-2 py-1 text-center">Readiness</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const annualUsdM = r.upliftUsdBbl * r.throughputMmbblYr;
              const downtimeDelta = r.downtimeBaselineHrsYr - r.downtimeTargetHrsYr;
              return (
                <tr key={r.id} className="border-b border-ink-900 last:border-b-0">
                  <td className="px-2 py-1.5">
                    <div className="font-medium text-slate-100">{r.name}</div>
                    <div className="font-mono text-[10px] text-slate-500">{r.short} · {r.state}</div>
                  </td>
                  <td className="px-2 py-1.5 text-slate-400">{r.region}</td>
                  <td className="px-2 py-1.5 font-mono text-[11px] text-slate-300">{r.capacityLabel}</td>
                  <td className="px-2 py-1.5 text-slate-400">{r.configuration}</td>
                  <td className="px-2 py-1.5 text-center"><WaveBadge wave={r.wave} /></td>
                  <td className="px-2 py-1.5 text-right font-mono text-amber-300">${r.upliftUsdBbl.toFixed(2)}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-200">{annualUsdM.toFixed(1)}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-slate-300">{r.capexUsdM.toFixed(1)}</td>
                  <td className="px-2 py-1.5 text-right font-mono text-emerald-300">−{downtimeDelta}</td>
                  <td className="px-2 py-1.5">
                    <ReadinessRow refinery={r} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function WaveBadge({ wave }: { wave: 1 | 2 | 3 | 4 }) {
  const cls =
    wave === 1 ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
    : wave === 2 ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
    : wave === 3 ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
    : 'border-violet-400/40 bg-violet-400/10 text-violet-300';
  return (
    <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[10px] ${cls}`}>
      {wave}
    </span>
  );
}

function ReadinessRow({ refinery }: { refinery: LbcRefinery }) {
  return (
    <div className="flex items-center justify-center gap-1">
      {READINESS_GATES.map((g) => (
        <ReadinessDot key={g.id} tone={refinery.readiness[g.id]} title={`${g.label}: ${refinery.readiness[g.id]}`} />
      ))}
    </div>
  );
}

function ReadinessDot({ tone, title }: { tone: ReadinessTone; title: string }) {
  const cls = tone === 'green' ? 'bg-emerald-400' : tone === 'amber' ? 'bg-amber-300' : 'bg-rose-400';
  return <span title={title} className={`h-2 w-2 rounded-full ${cls}`} />;
}

// =============================================================================
// Wave Plan — 4 multi-phase swim-lanes across PI 1–8 (full-width)
//
// Layout per swim-lane (vertical):
//   [phase strip]     ← coloured segments for each cutover phase
//   [milestone strip] ← diamonds (firstValue) / squares (goLive) / circles (gate)
//   [date strip]      ← key dates + refinery short-codes (own row, no overlap)
// =============================================================================
const WAVE_LANE_HEIGHT = 96;
const WAVE_PHASE_BAR_H = 28;
const WAVE_MILESTONE_H = 18;
const WAVE_LEGEND_H = 60;
const WAVE_TOP_PAD = 28;
const WAVE_BOTTOM_PAD = 12;
const WAVE_LEFT_GUTTER = 150;
const WAVE_RIGHT_PAD = 24;
const WAVE_VIEWBOX_W = 1200;

function WavePlanPanel() {
  const piCount = 8;
  const totalH = WAVE_TOP_PAD + LBC_WAVES.length * WAVE_LANE_HEIGHT + WAVE_LEGEND_H + WAVE_BOTTOM_PAD;
  const innerW = WAVE_VIEWBOX_W - WAVE_LEFT_GUTTER - WAVE_RIGHT_PAD;
  const piColW = innerW / piCount;

  /** Map a (wave, weekIndex) tuple to an absolute X coord in the SVG. */
  const xForWaveWeek = (wave: LbcWave, week: number) => {
    const wavePiStart = wave.piRange[0] - 1;
    const wavePiEnd = wave.piRange[1];
    const wavePiSpan = wavePiEnd - wavePiStart;
    const waveW = wavePiSpan * piColW;
    const waveX0 = WAVE_LEFT_GUTTER + wavePiStart * piColW;
    return waveX0 + (week / wave.durationWeeks) * waveW;
  };

  return (
    <Panel
      title="Rollout Wave Plan"
      subtitle="Lowest-execution-risk-first MVP cadence · PI 1–8 · 9 cutover phases per wave with first-value diamonds, go-live squares, and explicit governance gates."
      icon={<Workflow className="h-4 w-4" />}
      vizId="lbc:wave-plan"
    >
      <div className="w-full">
        <svg
          viewBox={`0 0 ${WAVE_VIEWBOX_W} ${totalH}`}
          className="block w-full h-auto"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* PI tick lines + labels */}
          {Array.from({ length: piCount + 1 }).map((_, i) => {
            const x = WAVE_LEFT_GUTTER + i * piColW;
            const laneEnd = WAVE_TOP_PAD + LBC_WAVES.length * WAVE_LANE_HEIGHT;
            return (
              <g key={`pi-${i}`}>
                <line x1={x} y1={WAVE_TOP_PAD - 14} x2={x} y2={laneEnd} stroke="#1f2937" strokeWidth={1} />
                {i < piCount && (
                  <text x={x + 6} y={WAVE_TOP_PAD - 4} fill="#64748b" fontSize={11} fontFamily="monospace">
                    PI {i + 1}
                  </text>
                )}
              </g>
            );
          })}

          {/* Per-wave swim-lanes */}
          {LBC_WAVES.map((w, i) => {
            const laneY = WAVE_TOP_PAD + i * WAVE_LANE_HEIGHT;
            const phaseStripY = laneY + 4;
            const milestoneY = phaseStripY + WAVE_PHASE_BAR_H + 8;
            const dateY = milestoneY + WAVE_MILESTONE_H;
            return (
              <g key={`wave-${w.id}`}>
                {/* Lane background */}
                <rect
                  x={WAVE_LEFT_GUTTER - 6}
                  y={laneY}
                  width={WAVE_VIEWBOX_W - WAVE_LEFT_GUTTER - WAVE_RIGHT_PAD + 6}
                  height={WAVE_LANE_HEIGHT - 6}
                  rx={6}
                  fill="#0b1220"
                  fillOpacity={0.4}
                />
                {/* Wave label column */}
                <text x={12} y={laneY + 18} fill="#cbd5e1" fontSize={12} fontWeight={600} fontFamily="monospace">
                  {w.label}
                </text>
                <text x={12} y={laneY + 34} fill="#64748b" fontSize={10} fontFamily="monospace">
                  PI {w.piRange[0]}–{w.piRange[1]} · {w.durationWeeks}w
                </text>
                <text x={12} y={laneY + 50} fill="#94a3b8" fontSize={10}>
                  {w.refineryIds.length} site{w.refineryIds.length === 1 ? '' : 's'}: {w.refineryIds
                    .map((id) => LBC_REFINERIES.find((r) => r.id === id)?.short)
                    .join(' · ')}
                </text>
                <text x={12} y={laneY + 66} fill="#fbbf24" fontSize={10} fontFamily="monospace">
                  go-live {w.goLiveDate}
                </text>

                {/* Phase strip — coloured segments */}
                {w.phases.map((p) => {
                  const phase = findCutoverPhase(p.phaseId);
                  if (!phase) return null;
                  const x0 = xForWaveWeek(w, p.weekStart);
                  const x1 = xForWaveWeek(w, p.weekEnd);
                  const segW = x1 - x0;
                  // Horizontal stagger: phases are stacked into 3 sub-rows so overlapping
                  // (data, ot, training, console all run partly in parallel) doesn't collide.
                  const subRow = phaseSubRow(p.phaseId);
                  const segH = (WAVE_PHASE_BAR_H - 2) / 3;
                  const y = phaseStripY + subRow * segH;
                  return (
                    <g key={`${w.id}-${p.phaseId}`}>
                      <title>
                        {phase.label} · weeks {p.weekStart}–{p.weekEnd}
                        {phase.description ? `\n${phase.description}` : ''}
                      </title>
                      <rect
                        x={x0}
                        y={y}
                        width={Math.max(2, segW)}
                        height={segH - 1}
                        rx={2}
                        fill={phase.color}
                        fillOpacity={0.55}
                        stroke={phase.color}
                        strokeOpacity={0.85}
                        strokeWidth={0.6}
                      />
                      {segW > 60 && (
                        <text
                          x={x0 + 4}
                          y={y + segH - 3}
                          fill="#0f172a"
                          fontSize={9}
                          fontFamily="monospace"
                          fontWeight={600}
                        >
                          {phase.label}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Milestone strip */}
                {w.milestones.map((m) => {
                  const x = xForWaveWeek(w, m.week);
                  const y = milestoneY + WAVE_MILESTONE_H / 2;
                  return (
                    <g key={`${w.id}-${m.id}`}>
                      <title>{m.label} · week {m.week}</title>
                      {m.kind === 'firstValue' && (
                        <polygon
                          points={`${x},${y - 7} ${x + 7},${y} ${x},${y + 7} ${x - 7},${y}`}
                          fill="#22d3ee"
                          stroke="#0e7490"
                          strokeWidth={0.7}
                        />
                      )}
                      {m.kind === 'goLive' && (
                        <rect
                          x={x - 5}
                          y={y - 5}
                          width={10}
                          height={10}
                          fill="#fbbf24"
                          stroke="#92400e"
                          strokeWidth={0.7}
                        />
                      )}
                      {m.kind === 'gate' && (
                        <circle cx={x} cy={y} r={4} fill="#94a3b8" stroke="#475569" strokeWidth={0.7} />
                      )}
                    </g>
                  );
                })}

                {/* Date strip — milestone labels in their own row, no overlap */}
                {w.milestones.map((m, mi) => {
                  const x = xForWaveWeek(w, m.week);
                  // Stagger labels into 2 sub-rows so adjacent milestones don't overlap
                  const yOff = mi % 2 === 0 ? 0 : 11;
                  const fill = m.kind === 'firstValue' ? '#67e8f9' : m.kind === 'goLive' ? '#fde68a' : '#94a3b8';
                  return (
                    <text
                      key={`${w.id}-${m.id}-lbl`}
                      x={x}
                      y={dateY + yOff}
                      fill={fill}
                      fontSize={9}
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {m.label}
                    </text>
                  );
                })}
              </g>
            );
          })}

          {/* Phase legend */}
          <g transform={`translate(${WAVE_LEFT_GUTTER}, ${WAVE_TOP_PAD + LBC_WAVES.length * WAVE_LANE_HEIGHT + 14})`}>
            <text x={0} y={0} fill="#94a3b8" fontSize={10} fontFamily="monospace" fontWeight={600}>
              Cutover phases
            </text>
            {LBC_CUTOVER_PHASES.map((p, idx) => (
              <g key={p.id} transform={`translate(${(idx % 5) * 200}, ${12 + Math.floor(idx / 5) * 16})`}>
                <rect x={0} y={-7} width={10} height={9} rx={1.5} fill={p.color} fillOpacity={0.55} stroke={p.color} strokeOpacity={0.85} />
                <text x={14} y={1} fill="#cbd5e1" fontSize={9} fontFamily="monospace">{p.label}</text>
              </g>
            ))}
            {/* Milestone legend */}
            <g transform={`translate(${innerW - 280}, 0)`}>
              <text x={0} y={0} fill="#94a3b8" fontSize={10} fontFamily="monospace" fontWeight={600}>
                Milestones
              </text>
              <g transform="translate(0, 14)">
                <polygon points="0,-4 5,0 0,4 -5,0" fill="#22d3ee" />
                <text x={10} y={3} fill="#cbd5e1" fontSize={9} fontFamily="monospace">first value</text>
              </g>
              <g transform="translate(110, 14)">
                <rect x={-4} y={-4} width={8} height={8} fill="#fbbf24" />
                <text x={10} y={3} fill="#cbd5e1" fontSize={9} fontFamily="monospace">go-live</text>
              </g>
              <g transform="translate(190, 14)">
                <circle cx={0} cy={0} r={3.5} fill="#94a3b8" />
                <text x={10} y={3} fill="#cbd5e1" fontSize={9} fontFamily="monospace">gate</text>
              </g>
            </g>
          </g>
        </svg>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-1.5 text-[11px] text-slate-400 lg:grid-cols-2">
        {LBC_WAVES.map((w) => (
          <div key={w.id} className="flex gap-2">
            <WaveBadge wave={w.id} />
            <div className="min-w-0">
              <span className="text-slate-300">{w.label}:</span>{' '}
              <span className="text-slate-500">{w.rationale}</span>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

/**
 * Stack overlapping cutover phases into 3 sub-rows so concurrent activities
 * (data plane / OT seg / training / console run partly in parallel) don't
 * draw on top of each other.
 */
function phaseSubRow(phaseId: string): 0 | 1 | 2 {
  switch (phaseId) {
    case 'discovery':
    case 'pilot':
    case 'closed':
    case 'stabilise':
    case 'retro':
      return 0;
    case 'data-plane':
    case 'training':
      return 1;
    case 'ot-seg':
    case 'console':
      return 2;
    default:
      return 0;
  }
}

// =============================================================================
// Site Readiness Matrix — 13 × 6
// =============================================================================
function SiteReadinessMatrixPanel() {
  const rows = [...LBC_REFINERIES].sort((a, b) => a.wave - b.wave);
  const counts = rows.reduce(
    (acc, r) => {
      READINESS_GATES.forEach((g) => {
        const t = r.readiness[g.id];
        if (t === 'green') acc.green++;
        else if (t === 'amber') acc.amber++;
        else acc.red++;
      });
      return acc;
    },
    { green: 0, amber: 0, red: 0 },
  );
  const total = counts.green + counts.amber + counts.red;
  return (
    <Panel
      title="Site Readiness Matrix"
      subtitle={`${counts.green}/${total} green · ${counts.amber} amber · ${counts.red} red — heat-map of execution risk by gate.`}
      icon={<MapIcon className="h-4 w-4" />}
      vizId="lbc:site-readiness"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead>
            <tr className="border-b border-ink-800 text-left text-[10px] uppercase tracking-[0.14em] text-slate-500">
              <th className="px-1.5 py-1">Site</th>
              <th className="px-1.5 py-1 text-center">W</th>
              {READINESS_GATES.map((g) => (
                <th key={g.id} className="px-1 py-1 text-center" title={g.label}>{g.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-ink-900 last:border-b-0">
                <td className="px-1.5 py-1.5">
                  <div className="font-mono text-[10px] text-slate-300">{r.short}</div>
                  <div className="text-[10px] text-slate-500">{r.name}</div>
                </td>
                <td className="px-1.5 py-1.5 text-center"><WaveBadge wave={r.wave} /></td>
                {READINESS_GATES.map((g) => (
                  <td key={g.id} className="px-1 py-1.5 text-center">
                    <ReadinessTile tone={r.readiness[g.id]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-500">
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" />cleared</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-300" />in-progress</span>
        <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-400" />blocker</span>
      </div>
    </Panel>
  );
}

function ReadinessTile({ tone }: { tone: ReadinessTone }) {
  const cls =
    tone === 'green' ? 'bg-emerald-400/30 border-emerald-400/40'
    : tone === 'amber' ? 'bg-amber-400/25 border-amber-400/40'
    : 'bg-rose-400/25 border-rose-400/40';
  return <span className={`mx-auto block h-3.5 w-6 rounded border ${cls}`} />;
}

// =============================================================================
// Business Benefits — KPI cards + per-refinery contribution bar
// =============================================================================
function BenefitsPanel() {
  const contribRows = [...LBC_REFINERIES]
    .map((r) => ({ id: r.id, short: r.short, name: r.name, value: r.upliftUsdBbl * r.throughputMmbblYr }))
    .sort((a, b) => b.value - a.value);
  const total = contribRows.reduce((a, b) => a + b.value, 0);

  return (
    <Panel
      title="Business Benefits"
      subtitle={`Fleet annual benefit ≈ ${fmtUsdMShort(total)}/yr · realised across 13 sites.`}
      icon={<TrendingUp className="h-4 w-4" />}
      vizId="lbc:business-benefits"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {LBC_KPIS.map((k) => (
          <BenefitCard key={k.label} kpi={k} />
        ))}
      </div>

      <div className="mt-4">
        <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-slate-500">
          <span>Per-refinery annual benefit contribution ($M/yr, sorted descending)</span>
          <span className="font-mono text-amber-300">total {fmtUsdMShort(total)}/yr</span>
        </div>
        <div className="space-y-1">
          {contribRows.map((r) => {
            const w = (r.value / total) * 100;
            return (
              <div key={r.id} className="flex items-center gap-2 text-[11px]">
                <div className="w-32 truncate text-slate-300">
                  <span className="font-mono text-[10px] text-slate-500">{r.short}</span> {r.name}
                </div>
                <div className="relative h-3 flex-1 overflow-hidden rounded bg-ink-900">
                  <div className="absolute inset-y-0 left-0 rounded bg-amber-400/60" style={{ width: `${w}%` }} />
                </div>
                <div className="w-16 text-right font-mono text-slate-300">{fmtUsdMShort(r.value)}</div>
                <div className="w-12 text-right font-mono text-[10px] text-slate-500">{w.toFixed(0)}%</div>
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}

function BenefitCard({ kpi }: { kpi: typeof LBC_KPIS[number] }) {
  const W = 120;
  const H = 28;
  const min = Math.min(...kpi.trend);
  const max = Math.max(...kpi.trend);
  const path = kpi.trend
    .map((v, i) => {
      const x = (i / Math.max(1, kpi.trend.length - 1)) * W;
      const y = H - ((v - min) / Math.max(1e-6, max - min)) * (H - 4) - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <div className="rounded-lg border border-ink-700 bg-ink-950/40 p-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{kpi.label}</div>
      <div className="mt-1 font-mono text-2xl text-amber-300">{kpi.value}</div>
      <div className="text-[10px] text-slate-500">{kpi.unit}</div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-1 h-7 w-full">
        <path d={path} fill="none" stroke="#fbbf24" strokeWidth={1.4} strokeLinecap="round" />
      </svg>
    </div>
  );
}

// =============================================================================
// Financials with Ranges — replaces point-estimate ROI panel
// =============================================================================
function FinancialsRangePanel() {
  const f = LBC_FINANCIALS_RANGE;
  return (
    <Panel
      title="Financials — Ranges, not point estimates"
      subtitle="SAFe LBC requires ranges. NPV / IRR / payback shown as low–base–high derived from ±10% on benefit and ±15% on capex."
      icon={<Target className="h-4 w-4" />}
      vizId="lbc:financials-range"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <RangeTile label="NPV (8-yr, 10% disc.)"
          low={`$${f.npvUsdM.low.toLocaleString()}M`}
          base={`$${f.npvUsdM.base.toLocaleString()}M`}
          high={`$${f.npvUsdM.high.toLocaleString()}M`}
          tone="ok"
        />
        <RangeTile label="IRR"
          low={`${f.irrPct.low}%`}
          base={`${f.irrPct.base}%`}
          high={`${f.irrPct.high}%`}
          tone="ok"
        />
        <RangeTile label="Payback period"
          low={`${f.paybackYears.low.toFixed(2)} y`}
          base={`${f.paybackYears.base.toFixed(2)} y`}
          high={`${f.paybackYears.high.toFixed(2)} y`}
          tone="ok"
        />
      </div>
      <div className="mt-3 rounded border border-ink-700 bg-ink-950/40 p-3 text-[11px] text-slate-400">
        <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Confidence note</div>
        <div className="mt-1">{f.confidenceNote}</div>
      </div>
      <FinancialsTornado />
    </Panel>
  );
}

function RangeTile({ label, low, base, high, tone }: { label: string; low: string; base: string; high: string; tone: 'ok' }) {
  const cls = tone === 'ok' ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : '';
  return (
    <div className={`rounded-lg border p-3 ${cls}`}>
      <div className="text-[10px] uppercase tracking-[0.18em]">{label}</div>
      <div className="mt-1 font-mono text-2xl">{base}</div>
      <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-emerald-200/70">
        <span>low {low}</span>
        <span>high {high}</span>
      </div>
      <div className="relative mt-2 h-1.5 overflow-hidden rounded bg-ink-900">
        <div className="absolute inset-y-0 left-[10%] right-[10%] rounded bg-emerald-400/40" />
        <div className="absolute inset-y-0 left-[50%] -translate-x-1/2 w-px bg-emerald-200" />
      </div>
    </div>
  );
}

function FinancialsTornado() {
  const mc = useMemo(() => runProjectMc(TASKS, [], 4_000), []);
  const tornado = mc.tornado.slice(0, 6);
  const tornMax = Math.max(...tornado.map((t) => Math.abs(t.correlation)), 0.01);
  return (
    <div className="mt-4">
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
        Tornado — top sensitivities (Pearson task duration vs project completion)
      </div>
      <div className="mt-2 space-y-1">
        {tornado.map((t) => {
          // Bar starts at the centre line and extends one direction; cap width at 50%
          // so positive bars never overflow the right edge and negative never overflow the left.
          const w = (Math.abs(t.correlation) / tornMax) * 48;
          const positive = t.correlation >= 0;
          return (
            <div key={t.taskId} className="flex items-center gap-2 text-xs">
              <div className="w-44 truncate font-mono text-[10px] text-slate-400">{t.taskId}</div>
              <div className="relative flex h-3 w-full items-center overflow-hidden">
                <div className="absolute left-1/2 top-0 h-3 w-px bg-ink-700" />
                {positive ? (
                  <div className="absolute left-1/2 top-0 h-3 rounded-r bg-amber-400/60" style={{ width: `${w}%` }} />
                ) : (
                  <div className="absolute right-1/2 top-0 h-3 rounded-l bg-cyan-400/60" style={{ width: `${w}%` }} />
                )}
              </div>
              <div className="w-12 text-right font-mono text-[10px] text-slate-500">{t.correlation.toFixed(2)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// =============================================================================
// Cost of Delay
// =============================================================================
function CostOfDelayPanel() {
  const cod = LBC_COD;
  const max = Math.max(...cod.breakdown.map((b) => b.usdPerMonth));
  return (
    <Panel
      title="Cost of Delay"
      subtitle={cod.basis}
      icon={<Timer className="h-4 w-4" />}
      vizId="lbc:cost-of-delay"
    >
      <div className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-3">
        <div className="text-[10px] uppercase tracking-[0.18em] text-amber-200/80">If we slip one month</div>
        <div className="mt-1 font-mono text-3xl text-amber-200">${(cod.usdPerMonth / 1_000_000).toFixed(0)}M</div>
        <div className="text-[10px] text-amber-200/70">/ month surrendered · ${(cod.usdPerQuarter / 1_000_000).toFixed(0)}M / quarter</div>
      </div>
      <div className="mt-3">
        <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">Lever breakdown</div>
        <div className="space-y-1.5">
          {cod.breakdown.map((b) => {
            const w = (b.usdPerMonth / max) * 100;
            return (
              <div key={b.lever} className="flex items-center gap-2 text-xs">
                <div className="w-56 truncate text-slate-300">{b.lever}</div>
                <div className="relative h-2.5 flex-1 overflow-hidden rounded bg-ink-900">
                  <div className="absolute inset-y-0 left-0 rounded bg-amber-400/60" style={{ width: `${w}%` }} />
                </div>
                <div className="w-16 text-right font-mono text-slate-300">${(b.usdPerMonth / 1_000_000).toFixed(1)}M</div>
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}

// =============================================================================
// WSJF panel
// =============================================================================
function WsjfPanel() {
  const [bv, setBv] = useState(13);
  const [tc, setTc] = useState(8);
  const [rr, setRr] = useState(8);
  const [js, setJs] = useState(8);
  const score = wsjfScore({ businessValue: bv, timeCriticality: tc, riskReduction: rr, jobSize: js });

  const portfolio = [
    { id: 'wsjf-prism', label: 'PRISM rollout',                      score },
    { id: 'wsjf-mplx',  label: 'MPLX terminal RTU refresh',          score: 3.6 },
    { id: 'wsjf-hsg',   label: 'HSG handheld OT scanner',            score: 2.4 },
    { id: 'wsjf-cdf',   label: 'CDF expansion to 7 mid-stream sites', score: 2.9 },
    { id: 'wsjf-ev',    label: 'EV charging analytics',              score: 1.7 },
  ].sort((a, b) => b.score - a.score);
  const max = Math.max(...portfolio.map((p) => p.score), 1);

  return (
    <Panel
      title="WSJF — Weighted Shortest Job First"
      subtitle="(BV + TC + RR) / JS · sliders drive the live recompute."
      icon={<Sigma className="h-4 w-4" />}
      vizId="lbc:wsjf"
    >
      <div className="grid grid-cols-2 gap-3">
        <WsjfControl label="Business Value"     value={bv} setValue={setBv} hint="Direct margin / safety / EII contribution" />
        <WsjfControl label="Time Criticality"   value={tc} setValue={setTc} hint="Cost-of-delay risk per quarter slip" />
        <WsjfControl label="Risk Reduction"     value={rr} setValue={setRr} hint="OE risk + commercial volatility hedge" />
        <WsjfControl label="Job Size"           value={js} setValue={setJs} hint="Engineering + change-mgmt scope" />
      </div>

      <div className="mt-4 space-y-1.5">
        {portfolio.map((p) => (
          <div key={p.id} className="flex items-center gap-2 text-xs">
            <div className="w-44 truncate text-slate-300">{p.label}</div>
            <div className="relative h-3.5 flex-1 rounded bg-ink-900">
              <div
                className={`absolute inset-y-0 left-0 rounded ${p.id === 'wsjf-prism' ? 'bg-amber-400/70' : 'bg-cyan-400/30'}`}
                style={{ width: `${(p.score / max) * 100}%` }}
              />
            </div>
            <div className="w-12 text-right font-mono text-slate-200">{p.score.toFixed(1)}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function WsjfControl({ label, value, setValue, hint }: { label: string; value: number; setValue: (v: number) => void; hint: string }) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-950/40 p-2">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <span>{label}</span>
        <span className="text-slate-300">{value}</span>
      </div>
      <div className="mt-1 flex flex-wrap gap-1">
        {WSJF_SCALE.map((v) => (
          <button
            type="button"
            key={v}
            onClick={() => setValue(v)}
            className={[
              'rounded border px-1.5 py-[1px] font-mono text-[10px]',
              v === value
                ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
                : 'border-ink-700 bg-ink-900 text-slate-400 hover:border-ink-600',
            ].join(' ')}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="mt-1 text-[10px] text-slate-500">{hint}</div>
    </div>
  );
}

// =============================================================================
// Assumptions (+ Constraints) — full-detail panel
// =============================================================================
function AssumptionsPanel() {
  return (
    <Panel
      title="Assumptions · Constraints"
      subtitle={`${LBC_ASSUMPTIONS.length} testable claims with reasoning, validation method, owner, re-test date, and impact-if-false. ${LBC_CONSTRAINTS.length} hard constraints with source of record.`}
      icon={<ListChecks className="h-4 w-4" />}
      vizId="lbc:assumptions"
    >
      <ColumnHeader label="Assumptions" />
      <ul className="space-y-2">
        {LBC_ASSUMPTIONS.map((a) => (
          <li key={a.id} className="rounded border border-ink-700 bg-ink-950/40 p-2.5">
            <div className="flex items-start gap-2">
              <StatusPip tone={a.status} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-medium text-slate-100">{a.text}</div>
                  <span className="font-mono text-[10px] text-slate-500">re-test {a.retestDate}</span>
                </div>
                <div className="mt-1 grid grid-cols-1 gap-y-0.5 text-[10.5px] leading-relaxed lg:grid-cols-2 lg:gap-x-3">
                  <div className="text-slate-400"><span className="text-slate-500">why · </span>{a.reasoning}</div>
                  <div className="text-slate-400"><span className="text-slate-500">validate · </span>{a.validationMethod}</div>
                  <div className="text-slate-400"><span className="text-slate-500">owner · </span>{a.owner}</div>
                  <div className="text-amber-300/80"><span className="text-slate-500">if false · </span>{a.impactIfFalse}</div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-4">
        <ColumnHeader label="Constraints" />
        <ul className="space-y-1.5">
          {LBC_CONSTRAINTS.map((c) => (
            <li key={c.id} className="rounded border border-ink-700 bg-ink-950/40 p-2 text-[11px]">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 rounded border border-ink-700 bg-ink-950 px-1.5 py-[1px] text-[9px] uppercase tracking-[0.18em] text-slate-400">
                  {c.category}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-slate-200">{c.text}</div>
                  <div className="mt-0.5 text-[10px] text-slate-500">owner · {c.owner} · source · {c.source}</div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

// =============================================================================
// Dependencies — full-detail panel
// =============================================================================
function DependenciesPanel() {
  return (
    <Panel
      title="Dependencies"
      subtitle={`${LBC_DEPENDENCIES.length} external prerequisites — vendor, regulatory, cross-team, data, infra, commercial, safety. Each carries upstream party, internal recipient, blast-radius, and CoD $/day if it slips.`}
      icon={<Network className="h-4 w-4" />}
      vizId="lbc:dependencies"
    >
      <ul className="space-y-2">
        {LBC_DEPENDENCIES.map((d) => (
          <DependencyRow key={d.id} dep={d} />
        ))}
      </ul>
    </Panel>
  );
}

function DependencyRow({ dep }: { dep: LbcDependency }) {
  const tone =
    dep.status === 'delivered' ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
    : dep.status === 'on-track' ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
    : dep.status === 'at-risk' ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
    : 'border-rose-400/40 bg-rose-400/10 text-rose-300';
  return (
    <li className="rounded border border-ink-700 bg-ink-950/40 p-2.5 text-[11px]">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded border border-ink-700 bg-ink-950 px-1.5 py-[1px] text-[9px] uppercase tracking-[0.16em] text-slate-400">
          {dep.type}
        </span>
        <span className={`rounded-full border px-1.5 py-[1px] text-[9px] uppercase tracking-[0.14em] ${tone}`}>
          {dep.status}
        </span>
        <span className="ml-auto font-mono text-[9px] text-slate-500">due {dep.dueDate}</span>
        <span className="font-mono text-[9px] text-amber-300/80">CoD ${(dep.codDailyUsd / 1000).toFixed(0)}k/d</span>
      </div>
      <div className="mt-1 text-slate-200">{dep.text}</div>
      <div className="mt-1 grid grid-cols-1 gap-y-0.5 text-[10px] leading-relaxed lg:grid-cols-2 lg:gap-x-3">
        <div className="text-slate-400"><span className="text-slate-500">upstream · </span>{dep.upstreamParty}</div>
        <div className="text-slate-400"><span className="text-slate-500">recipient · </span>{dep.internalRecipient}</div>
        <div className="text-slate-400"><span className="text-slate-500">owner · </span>{dep.owner}</div>
        {dep.linkedRiskIds && (
          <div className="text-slate-400"><span className="text-slate-500">linked risks · </span>{dep.linkedRiskIds.join(', ')}</div>
        )}
      </div>
      <div className="mt-1 text-[10px] text-rose-200/80">
        <span className="text-slate-500">if it slips · </span>{dep.blastRadius}
      </div>
    </li>
  );
}

// =============================================================================
// Risks — full-detail panel
// =============================================================================
function RisksPanel() {
  return (
    <Panel
      title="Risks (classified · trigger · detection · mitigation · response)"
      subtitle={`${LBC_RISKS_LBC.length} risks across technical / business / operational / safety / compliance. Each carries pre- vs residual probability, $M impact, leading-indicator trigger, detection method, proactive mitigation, and reactive response.`}
      icon={<AlertTriangle className="h-4 w-4" />}
      vizId="lbc:risks"
    >
      <ul className="space-y-2">
        {LBC_RISKS_LBC.map((r) => (
          <RiskRow key={r.id} risk={r} />
        ))}
      </ul>
    </Panel>
  );
}

function RiskRow({ risk }: { risk: LbcRiskItem }) {
  const classCls =
    risk.classification === 'technical'   ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
    : risk.classification === 'business'  ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
    : risk.classification === 'safety'    ? 'border-rose-400/40 bg-rose-400/10 text-rose-300'
    : risk.classification === 'compliance'? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
    : 'border-violet-400/40 bg-violet-400/10 text-violet-300';
  const expectedLossPre = risk.probability * risk.impactUsdM;
  const expectedLossResid = risk.residualProbability * risk.impactUsdM;
  return (
    <li className="rounded border border-ink-700 bg-ink-950/40 p-2.5 text-[11px]">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[9px] text-slate-500">{risk.id}</span>
        <span className={`rounded-full border px-1.5 py-[1px] text-[9px] uppercase tracking-[0.16em] ${classCls}`}>
          {risk.classification}
        </span>
        <span className="rounded border border-ink-700 bg-ink-950 px-1.5 py-[1px] text-[9px] uppercase tracking-[0.16em] text-slate-400">
          status {risk.status}
        </span>
        <span className="ml-auto font-mono text-[10px] text-amber-300">
          {fmtPct(risk.probability)} → {fmtPct(risk.residualProbability)} · ${risk.impactUsdM}M
        </span>
        <span className="font-mono text-[9px] text-slate-500">EL ${expectedLossPre.toFixed(1)}M → ${expectedLossResid.toFixed(1)}M</span>
      </div>
      <div className="mt-1 font-medium text-slate-100">{risk.text}</div>
      <div className="mt-1 grid grid-cols-1 gap-y-0.5 text-[10px] leading-relaxed lg:grid-cols-2 lg:gap-x-3">
        <div className="text-slate-400"><span className="text-slate-500">trigger · </span>{risk.trigger}</div>
        <div className="text-slate-400"><span className="text-slate-500">detection · </span>{risk.detection}</div>
        <div className="text-slate-400 lg:col-span-2"><span className="text-slate-500">mitigation (proactive) · </span>{risk.mitigation}</div>
        <div className="text-slate-400 lg:col-span-2"><span className="text-slate-500">response (reactive) · </span>{risk.response}</div>
        <div className="text-slate-400"><span className="text-slate-500">owner · </span>{risk.owner}</div>
        {risk.linkedItems && (
          <div className="text-slate-400"><span className="text-slate-500">linked · </span>{risk.linkedItems.join(', ')}</div>
        )}
      </div>
    </li>
  );
}

function ColumnHeader({ label }: { label: string }) {
  return (
    <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
      {label}
    </div>
  );
}

function StatusPip({ tone }: { tone: 'validated' | 'in-progress' | 'flagged' }) {
  const dot =
    tone === 'validated' ? 'bg-emerald-400' : tone === 'in-progress' ? 'bg-amber-300' : 'bg-rose-400';
  return <span className={`mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full ${dot}`} />;
}

// =============================================================================
// NFR panel
// =============================================================================
function NfrPanel() {
  const counts = LBC_NFRS.reduce(
    (a, n) => ({ ...a, [n.status]: (a[n.status] ?? 0) + 1 }),
    {} as Record<'green' | 'amber' | 'red', number>,
  );
  return (
    <Panel
      title="Non-Functional Requirements"
      subtitle={`${LBC_NFRS.length} NFRs across performance · security · scalability · reliability · usability · observability · maintainability · compliance · accessibility · data-quality · cost · portability. ${counts.green ?? 0} green · ${counts.amber ?? 0} amber · ${counts.red ?? 0} red.`}
      icon={<ShieldCheck className="h-4 w-4" />}
      vizId="lbc:nfrs"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-left text-[10px] uppercase tracking-[0.16em] text-slate-500">
            <tr className="border-b border-ink-800">
              <th className="px-2 py-1">Area</th>
              <th className="px-2 py-1">Requirement</th>
              <th className="px-2 py-1">Target</th>
              <th className="px-2 py-1">Measurement</th>
              <th className="px-2 py-1">Lens / Owner</th>
              <th className="px-2 py-1 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {LBC_NFRS.map((n) => (
              <tr key={n.id} className="border-b border-ink-900 last:border-b-0 align-top">
                <td className="px-2 py-1.5 capitalize text-slate-400">{n.category}</td>
                <td className="px-2 py-1.5 text-slate-200">{n.requirement}</td>
                <td className="px-2 py-1.5 font-mono text-[11px] text-slate-400">{n.target}</td>
                <td className="px-2 py-1.5 text-[11px] text-slate-400">{n.measurement}</td>
                <td className="px-2 py-1.5 text-[11px] text-slate-400">
                  <div>{n.lensCoverage}</div>
                  <div className="text-[10px] text-slate-500">{n.owner}</div>
                </td>
                <td className="px-2 py-1.5 text-right">
                  <StatusBadge tone={n.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function StatusBadge({ tone }: { tone: 'green' | 'amber' | 'red' }) {
  const cls =
    tone === 'green'
      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
      : tone === 'amber'
        ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
        : 'border-rose-400/40 bg-rose-400/10 text-rose-300';
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${cls}`}>
      {tone}
    </span>
  );
}

// =============================================================================
// Budget panel — multi-category tree + by-refinery view + EVM
// =============================================================================
function BudgetPanel() {
  const [view, setView] = useState<'category' | 'refinery' | 'pi'>('category');
  const evm = useMemo(() => computeEvm(TASKS, PROJECT_META.elapsedDays), []);
  const cats: LbcCostLine['category'][] = ['labour', 'software', 'cloud', 'hardware', 'training', 'travel', 'professional', 'contingency'];
  const grouped = cats.map((cat) => ({
    cat,
    lines: LBC_COST_LINES.filter((l) => l.category === cat),
    plan: LBC_COST_LINES.filter((l) => l.category === cat).reduce((a, b) => a + b.plannedUsd, 0),
    actual: LBC_COST_LINES.filter((l) => l.category === cat).reduce((a, b) => a + b.actualUsd, 0),
  }));
  const total = grouped.reduce((a, b) => a + b.plan, 0);
  const totalActual = grouped.reduce((a, b) => a + b.actual, 0);

  const byRefinery = LBC_REFINERIES.map((r) => ({ id: r.id, short: r.short, name: r.name, wave: r.wave, capex: r.capexUsdM }))
    .sort((a, b) => a.wave - b.wave || b.capex - a.capex);

  const piBuckets = Array.from({ length: 8 }).map((_, idx) => {
    const pi = idx + 1;
    const lines = LBC_COST_LINES.filter((l) => l.piBand[0] <= pi && l.piBand[1] >= pi);
    // Spread each line evenly across its PI band so no double-count.
    const plan = lines.reduce((a, l) => a + l.plannedUsd / (l.piBand[1] - l.piBand[0] + 1), 0);
    return { pi, plan };
  });
  const piMax = Math.max(...piBuckets.map((b) => b.plan), 1);

  return (
    <Panel
      title="Cost Estimate"
      subtitle={`${LBC_COST_LINES.length} lines across 8 categories · Planned ${fmtUsdM(total)} · Actual ${fmtUsdM(totalActual)} · EAC ${fmtUsdM(evm.eacUsd)} · CPI ${evm.cpi.toFixed(2)}`}
      icon={<DollarSign className="h-4 w-4" />}
      vizId="lbc:cost-estimate"
      right={
        <div className="flex gap-1">
          {(['category', 'refinery', 'pi'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={[
                'rounded border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em]',
                v === view
                  ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
                  : 'border-ink-700 bg-ink-950 text-slate-400 hover:border-ink-600',
              ].join(' ')}
            >
              {v === 'pi' ? 'by PI' : `by ${v}`}
            </button>
          ))}
        </div>
      }
    >
      {view === 'category' && (
        <div className="space-y-3">
          {grouped.map((g) => {
            const utilization = g.plan > 0 ? g.actual / g.plan : 0;
            return (
              <div key={g.cat}>
                <div className="mb-1 flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-slate-500">
                  <span>{g.cat}</span>
                  <span className="font-mono text-amber-300">{fmtUsdM(g.actual)} / {fmtUsdM(g.plan)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded bg-ink-900">
                  <div className="h-full bg-amber-400/70" style={{ width: `${Math.min(utilization, 1) * 100}%` }} />
                </div>
                <ul className="mt-1 space-y-0.5">
                  {g.lines.map((l) => (
                    <li key={l.id} className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="min-w-0 flex-1 truncate">{l.description}</span>
                      <span className="font-mono text-[10px] text-slate-500">PI {l.piBand[0]}-{l.piBand[1]}</span>
                      <span className="font-mono text-slate-500">{fmtUsdM(l.plannedUsd)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {view === 'refinery' && (
        <div className="space-y-1">
          <div className="mb-1 grid grid-cols-12 text-[10px] uppercase tracking-[0.16em] text-slate-500">
            <div className="col-span-4">Site</div>
            <div className="col-span-1 text-center">Wave</div>
            <div className="col-span-5">Allocation</div>
            <div className="col-span-2 text-right">Capex $M</div>
          </div>
          {byRefinery.map((r) => {
            const w = (r.capex / Math.max(...byRefinery.map((x) => x.capex))) * 100;
            return (
              <div key={r.id} className="grid grid-cols-12 items-center gap-2 text-[11px]">
                <div className="col-span-4 truncate text-slate-300">
                  <span className="font-mono text-[10px] text-slate-500">{r.short}</span> {r.name}
                </div>
                <div className="col-span-1 text-center"><WaveBadge wave={r.wave as 1 | 2 | 3 | 4} /></div>
                <div className="col-span-5">
                  <div className="h-2.5 overflow-hidden rounded bg-ink-900">
                    <div className="h-full bg-amber-400/60" style={{ width: `${w}%` }} />
                  </div>
                </div>
                <div className="col-span-2 text-right font-mono text-slate-300">${r.capex.toFixed(1)}M</div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'pi' && (
        <div className="space-y-1.5">
          {piBuckets.map((b) => {
            const w = (b.plan / piMax) * 100;
            return (
              <div key={b.pi} className="flex items-center gap-2 text-[11px]">
                <div className="w-12 font-mono text-[10px] text-slate-500">PI {b.pi}</div>
                <div className="relative h-3 flex-1 overflow-hidden rounded bg-ink-900">
                  <div className="absolute inset-y-0 left-0 rounded bg-cyan-400/50" style={{ width: `${w}%` }} />
                </div>
                <div className="w-16 text-right font-mono text-slate-300">{fmtUsdM(b.plan)}</div>
              </div>
            );
          })}
          <div className="mt-1 text-[10px] text-slate-500">Spend distributed evenly across each line's PI band; sums approximate the planned envelope.</div>
        </div>
      )}

      <div className="mt-3 rounded border border-ink-700 bg-ink-950/40 p-2 text-xs">
        <div className="flex justify-between">
          <span className="text-slate-500">EVM Variance at Completion</span>
          <span className={`font-mono ${evm.vacUsd >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
            {fmtUsdM(evm.vacUsd)}
          </span>
        </div>
        <div className="mt-0.5 flex justify-between">
          <span className="text-slate-500">SPI / TCPI</span>
          <span className="font-mono text-slate-200">
            {evm.spi.toFixed(2)} · {evm.tcpi.toFixed(2)}
          </span>
        </div>
      </div>
    </Panel>
  );
}

// =============================================================================
// Timeline + Monte Carlo summary — task-level Gantt with critical-path,
// wave-milestone overlay, and PI summary strip.
// =============================================================================
function TimelinePanel() {
  const mc = useMemo(() => runProjectMc(TASKS, [], 4_000), []);
  const sCurve = useMemo(() => buildSCurve(mc.completionDays, 80), [mc.completionDays]);
  const p50 = percentile(mc.completionDays, 0.5);
  const p70 = percentile(mc.completionDays, 0.7);
  const p90 = percentile(mc.completionDays, 0.9);

  // Per-task Gantt rows, grouped by phase
  const tasksByPhase = PHASES.map((ph) => ({
    phase: ph,
    tasks: TASKS.filter((t) => t.phaseId === ph.id).sort((a, b) => a.startDay - b.startDay),
  }));

  const projectStart = Math.min(...TASKS.map((t) => t.startDay));
  const projectEnd = Math.max(...TASKS.map((t) => t.startDay + t.durationDays));
  const span = projectEnd - projectStart;

  const TIMELINE_W = 1200;
  const TIMELINE_LEFT_GUTTER = 200;
  const TIMELINE_RIGHT_PAD = 24;
  const TIMELINE_INNER_W = TIMELINE_W - TIMELINE_LEFT_GUTTER - TIMELINE_RIGHT_PAD;
  const TIMELINE_TOP_PAD = 28;

  const PHASE_HEADER_H = 22;
  const TASK_ROW_H = 16;
  const PHASE_BOTTOM_GAP = 10;

  const totalTimelineH =
    TIMELINE_TOP_PAD +
    tasksByPhase.reduce((acc, p) => acc + PHASE_HEADER_H + p.tasks.length * TASK_ROW_H + PHASE_BOTTOM_GAP, 0) +
    18; // PI tick-label strip

  const todayX = TIMELINE_LEFT_GUTTER + ((PROJECT_META.elapsedDays - projectStart) / span) * TIMELINE_INNER_W;

  // Wave milestones overlay onto the day axis. Approximate week-to-day mapping: 7 days/week.
  const waveOverlay = LBC_WAVES.flatMap((w) => {
    const wavePiStart = w.piRange[0] - 1;
    const wavePiSpan = w.piRange[1] - wavePiStart;
    const piDays = span / 8;
    const waveDay0 = projectStart + wavePiStart * piDays;
    const dayPerWeek = (wavePiSpan * piDays) / w.durationWeeks;
    return w.milestones.map((m) => ({
      ...m,
      waveId: w.id,
      day: waveDay0 + m.week * dayPerWeek,
    }));
  });

  // S-curve viewbox
  const xs = sCurve.map((p) => p.x);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const sW = 540;
  const sH = 220;
  const path = sCurve
    .map((p, i) => {
      const x = ((p.x - xMin) / Math.max(1e-6, xMax - xMin)) * sW;
      const y = sH - p.cdf * sH;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const criticalCount = TASKS.filter((t) => t.critical).length;
  const atRiskCount = TASKS.filter((t) => t.status === 'at-risk').length;

  return (
    <Panel
      title="Timeline · Schedule"
      subtitle={`${TASKS.length} POA tasks across ${PHASES.length} phases · ${criticalCount} on critical path · ${atRiskCount} flagged at-risk · today ${PROJECT_META.elapsedDays}d into rollout · P50 ${p50.toFixed(0)}d / P70 ${p70.toFixed(0)}d / P90 ${p90.toFixed(0)}d.`}
      icon={<GanttChartSquare className="h-4 w-4" />}
      vizId="lbc:timeline"
    >
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Task Gantt */}
        <div className="xl:col-span-8">
          <svg
            viewBox={`0 0 ${TIMELINE_W} ${totalTimelineH}`}
            className="block h-auto w-full"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Today marker */}
            <line x1={todayX} y1={6} x2={todayX} y2={totalTimelineH - 18} stroke="#22d3ee" strokeDasharray="3 3" strokeWidth={1.2} />
            <text x={todayX + 4} y={16} fill="#22d3ee" fontSize={10} fontFamily="monospace">today</text>

            {/* Phase + task rows */}
            {(() => {
              let y = TIMELINE_TOP_PAD;
              return tasksByPhase.map(({ phase, tasks }) => {
                const phaseY = y;
                y += PHASE_HEADER_H;
                const headerEl = (
                  <g key={phase.id}>
                    {/* Phase row separator */}
                    <line x1={0} y1={phaseY} x2={TIMELINE_W} y2={phaseY} stroke="#1f2937" strokeWidth={1} />
                    <text x={8} y={phaseY + 14} fill="#fde68a" fontSize={11} fontWeight={600} fontFamily="monospace">
                      {phase.name}
                    </text>
                    <text x={TIMELINE_LEFT_GUTTER - 6} y={phaseY + 14} fill="#64748b" fontSize={9} fontFamily="monospace" textAnchor="end">
                      PI {phase.pis.join('–')} · {tasks.length} tasks
                    </text>
                  </g>
                );
                const taskEls = tasks.map((t, i) => {
                  const x0 = TIMELINE_LEFT_GUTTER + ((t.startDay - projectStart) / span) * TIMELINE_INNER_W;
                  const w = (t.durationDays / span) * TIMELINE_INNER_W;
                  const ty = y + i * TASK_ROW_H + 2;
                  const fill = t.critical ? '#f87171' : t.status === 'at-risk' ? '#fbbf24' : '#22d3ee';
                  const fillOp = t.status === 'complete' ? 0.55 : 0.30;
                  const strokeOp = t.critical ? 0.95 : 0.65;
                  return (
                    <g key={t.id}>
                      <text x={TIMELINE_LEFT_GUTTER - 6} y={ty + TASK_ROW_H - 4} fill="#94a3b8" fontSize={9} fontFamily="monospace" textAnchor="end">
                        {t.name.length > 38 ? t.name.slice(0, 36) + '…' : t.name}
                      </text>
                      <rect
                        x={x0}
                        y={ty}
                        width={Math.max(2, w)}
                        height={TASK_ROW_H - 4}
                        rx={2}
                        fill={fill}
                        fillOpacity={fillOp}
                        stroke={fill}
                        strokeOpacity={strokeOp}
                        strokeWidth={t.critical ? 1 : 0.6}
                      >
                        <title>
                          {t.name} · {t.durationDays}d · owner {t.owner}
                          {'\n'}status {t.status} · {t.percentComplete.toFixed(0)}% complete
                          {t.critical ? '\nON CRITICAL PATH' : ''}
                        </title>
                      </rect>
                      {/* Progress bar within the task rect */}
                      {t.percentComplete > 0 && (
                        <rect
                          x={x0}
                          y={ty}
                          width={Math.max(2, w * t.percentComplete / 100)}
                          height={TASK_ROW_H - 4}
                          rx={2}
                          fill={fill}
                          fillOpacity={0.85}
                        />
                      )}
                    </g>
                  );
                });
                y += tasks.length * TASK_ROW_H + PHASE_BOTTOM_GAP;
                return (
                  <g key={`grp-${phase.id}`}>
                    {headerEl}
                    {taskEls}
                  </g>
                );
              });
            })()}

            {/* Wave milestones overlay */}
            {waveOverlay.map((m) => {
              const x = TIMELINE_LEFT_GUTTER + ((m.day - projectStart) / span) * TIMELINE_INNER_W;
              const fill = m.kind === 'firstValue' ? '#22d3ee' : m.kind === 'goLive' ? '#fbbf24' : '#94a3b8';
              return (
                <g key={`mile-${m.id}`}>
                  <line x1={x} y1={TIMELINE_TOP_PAD - 6} x2={x} y2={totalTimelineH - 18} stroke={fill} strokeOpacity={0.18} strokeWidth={1} />
                  <polygon points={`${x},${TIMELINE_TOP_PAD - 8} ${x + 4},${TIMELINE_TOP_PAD - 2} ${x},${TIMELINE_TOP_PAD + 4} ${x - 4},${TIMELINE_TOP_PAD - 2}`}
                    fill={fill} stroke="#0f172a" strokeWidth={0.6}>
                    <title>W{m.waveId} · {m.label}</title>
                  </polygon>
                </g>
              );
            })}

            {/* PI tick strip at the bottom */}
            <g transform={`translate(0, ${totalTimelineH - 14})`}>
              {Array.from({ length: 9 }).map((_, i) => {
                const x = TIMELINE_LEFT_GUTTER + (i / 8) * TIMELINE_INNER_W;
                return (
                  <g key={`pi-${i}`}>
                    <line x1={x} y1={-4} x2={x} y2={4} stroke="#475569" />
                    {i < 8 && (
                      <text x={x + 4} y={11} fill="#64748b" fontSize={9} fontFamily="monospace">PI {i + 1}</text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Legend */}
          <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-slate-500">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-3 rounded-sm bg-rose-400" />on critical path</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-3 rounded-sm bg-amber-400" />at-risk task</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-3 rounded-sm bg-cyan-400" />normal task</span>
            <span className="inline-flex items-center gap-1"><polygon points="0,4 4,0 0,-4 -4,0" transform="translate(4,4)" fill="#22d3ee" /> first value</span>
            <span className="inline-flex items-center gap-1"><polygon points="0,4 4,0 0,-4 -4,0" transform="translate(4,4)" fill="#fbbf24" /> wave go-live</span>
          </div>
        </div>

        {/* S-curve + summary */}
        <div className="xl:col-span-4">
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Monte Carlo · completion S-curve</div>
          <svg viewBox={`0 0 ${sW} ${sH}`} className="mt-1 block h-auto w-full">
            <path d={path} fill="none" stroke="#fbbf24" strokeWidth={1.8} />
            {[0.5, 0.7, 0.9].map((p) => {
              const v = percentile(mc.completionDays, p);
              const x = ((v - xMin) / Math.max(1e-6, xMax - xMin)) * sW;
              return (
                <g key={p}>
                  <line x1={x} y1={0} x2={x} y2={sH} stroke="#22d3ee" strokeOpacity={0.55} strokeDasharray="2 2" />
                  <text x={x + 3} y={sH * (1 - p) - 4} fill="#22d3ee" fontSize={10} fontFamily="monospace">
                    P{Math.round(p * 100)} {v.toFixed(0)}d
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-300">
            <div className="rounded border border-cyan-400/40 bg-cyan-400/10 p-1.5 text-center">
              <div className="text-[10px] uppercase tracking-[0.16em] text-cyan-200/80">P50</div>
              <div className="text-amber-300">{p50.toFixed(0)} d</div>
            </div>
            <div className="rounded border border-cyan-400/40 bg-cyan-400/10 p-1.5 text-center">
              <div className="text-[10px] uppercase tracking-[0.16em] text-cyan-200/80">P70</div>
              <div className="text-amber-300">{p70.toFixed(0)} d</div>
            </div>
            <div className="rounded border border-cyan-400/40 bg-cyan-400/10 p-1.5 text-center">
              <div className="text-[10px] uppercase tracking-[0.16em] text-cyan-200/80">P90</div>
              <div className="text-amber-300">{p90.toFixed(0)} d</div>
            </div>
          </div>

          {/* PI burndown summary */}
          <div className="mt-3">
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">PI-by-PI task density</div>
            <div className="mt-1 space-y-1">
              {Array.from({ length: 8 }).map((_, idx) => {
                const pi = idx + 1;
                const piDayStart = projectStart + (idx / 8) * span;
                const piDayEnd = projectStart + ((idx + 1) / 8) * span;
                const tasksInPi = TASKS.filter(
                  (t) => t.startDay < piDayEnd && t.startDay + t.durationDays > piDayStart,
                );
                const completeInPi = tasksInPi.filter((t) => t.status === 'complete').length;
                const w = (tasksInPi.length / Math.max(1, TASKS.length / 4)) * 100;
                return (
                  <div key={pi} className="flex items-center gap-2 text-[10.5px]">
                    <div className="w-10 font-mono text-[10px] text-slate-500">PI {pi}</div>
                    <div className="relative h-2.5 flex-1 overflow-hidden rounded bg-ink-900">
                      <div className="absolute inset-y-0 left-0 rounded bg-amber-400/40" style={{ width: `${Math.min(100, w)}%` }} />
                      {tasksInPi.length > 0 && (
                        <div
                          className="absolute inset-y-0 left-0 rounded bg-emerald-400/60"
                          style={{ width: `${Math.min(100, (completeInPi / tasksInPi.length) * w)}%` }}
                        />
                      )}
                    </div>
                    <div className="w-20 text-right font-mono text-[10px] text-slate-400">
                      {tasksInPi.length} t · {completeInPi} done
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}

// =============================================================================
// Governance panel — reviewers + 4-check approval criteria
// =============================================================================
function GovernancePanel() {
  const g = LBC_GOVERNANCE;
  return (
    <Panel
      title="Governance"
      subtitle={`Owner · ${g.owner} (${g.ownerRole}) · last review ${g.lastReviewDate} · next ${g.nextReviewDate} · ${g.formNote}`}
      icon={<Gavel className="h-4 w-4" />}
      vizId="lbc:governance"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ColumnHeader label="Reviewer roster" />
          <ul className="space-y-1.5">
            {g.reviewers.map((r) => (
              <li key={r.role} className="rounded border border-ink-700 bg-ink-950/40 p-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <div className="font-medium text-slate-200">
                    <Network className="mr-1 inline h-3 w-3 text-amber-300" />
                    {r.role}
                  </div>
                  <div className="font-mono text-[10px] text-amber-300">{r.cadence}</div>
                </div>
                <div className="mt-0.5 text-slate-400">{r.who}</div>
                <div className="mt-0.5 text-[10px] text-slate-500">{r.scope}</div>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5">
          <ColumnHeader label="Approval criteria — 4-check" />
          <ul className="space-y-1.5">
            {g.approvalCriteria.map((c) => (
              <li key={c.id} className="rounded border border-ink-700 bg-ink-950/40 p-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <div className="font-medium text-slate-200">{c.label}</div>
                  <StatusBadge tone={c.status} />
                </div>
                <div className="mt-0.5 text-[10px] text-slate-500">{c.rationale}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}

// =============================================================================
// Approval panel
// =============================================================================
function ApprovalPanel() {
  return (
    <Panel
      title="Approval · Version History · Export"
      subtitle="Sponsor → PM → Executive workflow with version log."
      icon={<ClipboardList className="h-4 w-4" />}
      vizId="lbc:approval-controls"
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Approval workflow</div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[
              { label: 'Sponsor',   who: 'EVP Refining', state: 'approved' },
              { label: 'PM',        who: 'J. Nielsen',   state: 'approved' },
              { label: 'Executive', who: 'CEO',          state: 'pending' },
            ].map((row) => (
              <div
                key={row.label}
                className={[
                  'rounded border p-2 text-xs',
                  row.state === 'approved'
                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
                    : 'border-amber-400/40 bg-amber-400/10 text-amber-200',
                ].join(' ')}
              >
                <div className="text-[10px] uppercase tracking-[0.18em]">{row.label}</div>
                <div className="mt-1 font-medium">{row.who}</div>
                <div className="text-[10px] capitalize">{row.state}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-3">
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Version history</div>
          <ul className="mt-2 space-y-1 text-xs">
            {['v1.4 — 2026-04-30', 'v1.3 — 2026-04-12', 'v1.2 — 2026-03-29', 'v1.1 — 2026-03-08'].map((v) => (
              <li key={v} className="flex items-center justify-between rounded border border-ink-700 bg-ink-950/40 px-2 py-1">
                <span className="text-slate-300">{v}</span>
                <button className="text-[10px] uppercase tracking-[0.18em] text-amber-300 hover:underline">Diff</button>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-3">
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Export</div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {['PDF', 'Word', 'Excel', 'JSON'].map((fmt) => (
              <button
                key={fmt}
                className="rounded border border-ink-700 bg-ink-950/40 px-2 py-1.5 font-medium text-slate-300 transition hover:border-amber-400/40 hover:text-amber-200"
              >
                {fmt}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-slate-500">
            <Layers className="h-3 w-3" /> SAFe one-page format default
          </div>
        </div>
      </div>
      <div className="mt-3 rounded border border-ink-700 bg-ink-950/40 p-2 text-[11px] text-slate-500">
        Total planned envelope <span className="font-mono text-amber-300">{fmtUsdM(TOTAL_PLANNED_USD)}</span> · sourced from {TASKS.length} POA tasks across {PHASES.length} phases.
      </div>
    </Panel>
  );
}
