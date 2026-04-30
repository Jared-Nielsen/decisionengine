// =============================================================================
// Executive Approval Hub — CEO View. Single-screen approval cockpit.
//
// Heavily reuses upstream LBC + Solution Vision + Solution Roadmap data and
// renders a compressed cockpit:
//   • Header — project / sponsor / J. Nielsen Epic Owner / health / governance dates
//   • Vision snapshot
//   • Business case highlights — NPV / IRR / payback as low–base–high bands +
//     Cost of Delay (SAFe ranges, not point estimates)
//   • Mini roadmap — wave-tagged S-curve
//   • Live metrics — on-time prob, EAC, fleet annual benefit, top-3 LBC risks
//   • Wave status — 13-site strip coloured by LBC wave
//   • Solution Intent summary — capabilities + NFR pass-rate
//   • Risk · Monte Carlo summary — S-curve + tornado (capped, no overflow)
//   • Approval controls — 4-check criteria + e-sign + Approve/Reject/Changes
// =============================================================================
import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  BookCheck,
  CheckCircle2,
  Crown,
  GanttChartSquare,
  Map as MapIcon,
  PenLine,
  Pencil,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { ProjectPanel as Panel } from '../ProjectPanel';
import { runProjectMc, percentile, probabilityBelow } from '../lib/monteCarlo';
import { computeEvm } from '../lib/evm';
import {
  PROJECT_META,
  TASKS,
  TOTAL_PLANNED_USD,
} from '../data/poaProject.data';
import {
  LBC_HERO,
  LBC_KPIS,
  LBC_FINANCIALS_RANGE,
  LBC_FLEET_TOTALS,
  LBC_COD,
  LBC_GOVERNANCE,
  LBC_RISKS_LBC,
  LBC_REFINERIES,
  LBC_WAVES,
} from '../data/lbc.data';
import {
  VISION_HERO,
  VISION_OUTCOMES,
} from '../data/solutionVision.data';
import {
  ROADMAP_MILESTONES,
  VALUE_CURVE_BANDS,
  PI_COUNT,
} from '../data/solutionRoadmap.data';
import {
  NFR_ROWS,
  VARIABLE_INTENT,
} from '../data/solutionIntent.data';

const fmtUsdM = (v: number) => `$${(v / 1_000_000).toFixed(1)}M`;
const fmtPct = (v: number) => `${(v * 100).toFixed(0)}%`;

const TOUR: VoiceTourStep[] = [
  { selector: '[data-voice-tour="hub-header"]', title: 'Project header',
    narration: "The header carries Epic Owner J. Nielsen, sponsor, current decision status, the overall health score derived from EVM, MC P70, and risk-fire rate, plus the governance dates — last review and next PI Planning gate. It is the single number a sponsor reads first." },
  { selector: '[data-voice-tour="hub-vision"]', title: 'Vision snapshot',
    narration: "A compressed Vision Statement — same content as the Solution Vision module's hero, cropped to a one-paragraph cell. Click through to the full Vision via the link in the corner." },
  { selector: '[data-voice-tour="hub-business"]', title: 'Business case highlights',
    narration: "WSJF, NPV, payback, and annual benefit — but rendered as low-base-high bands per SAFe, not point estimates. The Cost of Delay tile sits alongside: every month of slip surrenders thirty-seven million dollars of fleet realised value." },
  { selector: '[data-voice-tour="hub-roadmap"]', title: 'Mini roadmap',
    narration: "An embedded shrink of the Solution Roadmap S-curve with P50, P70, and P90 bands. Useful for the quick when question without leaving the cockpit." },
  { selector: '[data-voice-tour="hub-metrics"]', title: 'Live metrics',
    narration: "Three cards — completion probability at the on-time deadline, EAC, and fleet annual benefit — plus the top three LBC risks by expected loss, classified as technical, business, operational, safety, or compliance, with an explicit mitigation per row." },
  { selector: '[data-voice-tour="hub-wave"]', title: '13-refinery wave status',
    narration: "All thirteen Marathon refineries on a single strip, coloured by LBC wave assignment. Wave 1 in green for the lowest-risk pilot, Wave 2 cyan, Wave 3 amber for the Gulf giants, Wave 4 violet for the West Coast and Mid-Continent tail — the same scope view the LBC roster surfaces." },
  { selector: '[data-voice-tour="hub-intent"]', title: 'Intent summary',
    narration: "Capabilities plus NFR pass-rate — green, amber, red counts. Two-column compress of the Solution Intent module — the design fingerprint at a glance." },
  { selector: '[data-voice-tour="hub-mc"]', title: 'Risk · Monte Carlo summary',
    narration: "S-curve and tornado. The S-curve is the cumulative completion probability against project days; the tornado below ranks the top six task drivers." },
  { selector: '[data-voice-tour="hub-approval"]', title: 'Approval controls',
    narration: "The four-check approval criteria — Strategic Fit, Economic Viability, Risk Balance, Capacity Readiness — pulled from the LBC governance pane. Approve, Reject, or Request Changes. On Approve the system baselines all four prior modules, locks the Hub, generates a certificate PDF, and broadcasts notifications." },
];

export function ExecutiveApprovalHub() {
  const [decision, setDecision] = useState<'pending' | 'approved' | 'rejected' | 'changes'>('pending');
  const mc = useMemo(() => runProjectMc(TASKS, [], 4_000), []);
  const evm = useMemo(() => computeEvm(TASKS, PROJECT_META.elapsedDays), []);
  const annualBenefit = LBC_FLEET_TOTALS.totalAnnualBenefitUsdM * 1_000_000;
  const baselineFinishDay = (() => {
    const start = new Date(PROJECT_META.startDate).getTime();
    const baseline = new Date(PROJECT_META.baselineFinishDate).getTime();
    return Math.round((baseline - start) / (1000 * 60 * 60 * 24));
  })();
  const onTimeProbability = probabilityBelow(mc.completionDays, baselineFinishDay);

  return (
    <PageScaffold
      title="Executive Approval Hub"
      subtitle="CEO View · single-screen cockpit · one-click sign-off baselines all upstream modules · 13-refinery rollout."
      headerActions={<VoiceTourButton steps={TOUR} />}
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div data-voice-tour="hub-header" className="lg:col-span-12">
          <Header decision={decision} mcMean={percentile(mc.completionDays, 0.5)} eac={evm.eacUsd} />
        </div>
        <div data-voice-tour="hub-vision" className="lg:col-span-7">
          <VisionSnapshot />
        </div>
        <div data-voice-tour="hub-business" className="lg:col-span-5">
          <BusinessHighlights />
        </div>
        <div data-voice-tour="hub-roadmap" className="lg:col-span-7">
          <RoadmapMini />
        </div>
        <div data-voice-tour="hub-metrics" className="lg:col-span-5">
          <Metrics
            onTimeProb={onTimeProbability}
            eacUsd={evm.eacUsd}
            annualBenefit={annualBenefit}
          />
        </div>
        <div data-voice-tour="hub-wave" className="lg:col-span-12">
          <WaveStatus />
        </div>
        <div data-voice-tour="hub-intent" className="lg:col-span-6">
          <IntentSummary />
        </div>
        <div data-voice-tour="hub-mc" className="lg:col-span-6">
          <McSummary
            completionDays={mc.completionDays}
            tornado={mc.tornado}
          />
        </div>
        <div data-voice-tour="hub-approval" className="lg:col-span-12">
          <ApprovalControls decision={decision} setDecision={setDecision} />
        </div>
      </div>
    </PageScaffold>
  );
}

// =============================================================================
function Header({
  decision,
  mcMean,
  eac,
}: {
  decision: 'pending' | 'approved' | 'rejected' | 'changes';
  mcMean: number;
  eac: number;
}) {
  const ehRatio = eac / TOTAL_PLANNED_USD;
  const health =
    decision === 'approved' ? 91
    : ehRatio > 1.05 ? 68
    : mcMean > 900 ? 76
    : 84;
  const healthColor = health >= 85 ? 'emerald' : health >= 72 ? 'amber' : 'rose';

  const badge =
    decision === 'approved'
      ? { cls: 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200', label: 'CEO APPROVED' }
      : decision === 'rejected'
        ? { cls: 'border-rose-400/50 bg-rose-400/10 text-rose-200', label: 'REJECTED' }
        : decision === 'changes'
          ? { cls: 'border-amber-400/50 bg-amber-400/10 text-amber-200', label: 'CHANGES REQUESTED' }
          : { cls: 'border-amber-400/50 bg-amber-400/10 text-amber-200', label: 'AWAITING APPROVAL' };

  return (
    <Panel
      title="Project · PRISM Marathon Implementation (13 refineries)"
      subtitle={`Sponsor: ${LBC_HERO.sponsor} · Epic Owner: ${LBC_GOVERNANCE.owner} (${LBC_GOVERNANCE.ownerRole})`}
      icon={<Crown className="h-4 w-4" />}
      vizId="approval-hub:header"
      right={
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${badge.cls}`}>
          {badge.label}
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tile label="Health score" value={`${health}/100`} tone={healthColor as 'emerald' | 'amber' | 'rose'} />
        <Tile label="Envelope" value={fmtUsdM(TOTAL_PLANNED_USD)} tone="amber" />
        <Tile label="EAC (CPI-based)" value={fmtUsdM(eac)} tone={eac > TOTAL_PLANNED_USD ? 'amber' : 'emerald'} />
        <Tile label="MC P50 finish" value={`${mcMean.toFixed(0)} d`} tone="amber" />
        <Tile label="Last review" value={LBC_GOVERNANCE.lastReviewDate} tone="amber" />
        <Tile label="Next review" value={LBC_GOVERNANCE.nextReviewDate} tone="amber" />
      </div>
    </Panel>
  );
}

function Tile({ label, value, tone }: { label: string; value: string; tone: 'emerald' | 'amber' | 'rose' }) {
  const cls =
    tone === 'emerald'
      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
      : tone === 'rose'
        ? 'border-rose-400/40 bg-rose-400/10 text-rose-200'
        : 'border-amber-400/40 bg-amber-400/10 text-amber-200';
  return (
    <div className={`rounded-lg border p-3 ${cls}`}>
      <div className="text-[10px] uppercase tracking-[0.18em]">{label}</div>
      <div className="mt-1 font-mono text-2xl">{value}</div>
    </div>
  );
}

// =============================================================================
function VisionSnapshot() {
  return (
    <Panel
      title="Vision Snapshot"
      subtitle="Compressed from Solution Vision."
      icon={<Sparkles className="h-4 w-4" />}
      vizId="approval-hub:vision-snapshot"
      right={
        <a href="/prism/project/solution-vision" className="text-[10px] uppercase tracking-[0.18em] text-amber-300 hover:underline">
          Full Vision →
        </a>
      }
    >
      <p className="text-base leading-relaxed text-slate-100">
        {VISION_HERO.statement}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] text-slate-300">
        {VISION_OUTCOMES.slice(0, 3).map((o) => (
          <div key={o.id} className="rounded border border-ink-700 bg-ink-950/40 p-2">
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{o.metric}</div>
            <div className="mt-0.5 font-mono text-amber-300">{o.unit}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// =============================================================================
// Business Case Highlights — RANGES (low/base/high), per SAFe LBC
// =============================================================================
function BusinessHighlights() {
  const f = LBC_FINANCIALS_RANGE;
  return (
    <Panel
      title="Business Case Highlights"
      subtitle="NPV · IRR · payback as low–base–high bands · Cost of Delay · same numbers as the LBC."
      icon={<Target className="h-4 w-4" />}
      vizId="approval-hub:business-case-highlights"
      right={
        <a href="/prism/project/lean-business-case" className="text-[10px] uppercase tracking-[0.18em] text-amber-300 hover:underline">
          Full LBC →
        </a>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        <RangeTile label="NPV (8-yr)"
          base={`$${f.npvUsdM.base.toLocaleString()}M`}
          low={`$${f.npvUsdM.low.toLocaleString()}M`}
          high={`$${f.npvUsdM.high.toLocaleString()}M`}
        />
        <RangeTile label="Payback"
          base={`${f.paybackYears.base.toFixed(2)} y`}
          low={`${f.paybackYears.low.toFixed(2)} y`}
          high={`${f.paybackYears.high.toFixed(2)} y`}
        />
        <RangeTile label="IRR"
          base={`${f.irrPct.base}%`}
          low={`${f.irrPct.low}%`}
          high={`${f.irrPct.high}%`}
        />
        <CodTile />
      </div>
      <div className="mt-2 rounded border border-ink-700 bg-ink-950/40 p-2 text-[10px] leading-relaxed text-slate-500">
        <span className="text-slate-400">Confidence note · </span>{f.confidenceNote}
      </div>
    </Panel>
  );
}

function RangeTile({ label, base, low, high }: { label: string; base: string; low: string; high: string }) {
  return (
    <div className="rounded border border-emerald-400/30 bg-emerald-400/5 p-3">
      <div className="text-[10px] uppercase tracking-[0.18em] text-emerald-200/80">{label}</div>
      <div className="mt-1 font-mono text-xl text-emerald-300">{base}</div>
      <div className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-emerald-200/70">
        <span>low {low}</span>
        <span>high {high}</span>
      </div>
    </div>
  );
}

function CodTile() {
  return (
    <div className="rounded border border-amber-400/30 bg-amber-400/5 p-3">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-amber-200/80">
        <Timer className="h-3 w-3" /> Cost of Delay
      </div>
      <div className="mt-1 font-mono text-xl text-amber-300">${(LBC_COD.usdPerMonth / 1_000_000).toFixed(0)}M / mo</div>
      <div className="text-[10px] text-slate-500">${(LBC_COD.usdPerQuarter / 1_000_000).toFixed(0)}M / quarter forgone</div>
    </div>
  );
}

// =============================================================================
function RoadmapMini() {
  const W = 560;
  const H = 160;
  const padLeft = 40;
  const padTop = 16;
  const innerW = W - padLeft - 12;
  const innerH = H - padTop - 18;
  const max = Math.max(...VALUE_CURVE_BANDS.map((b) => b.p50));
  const xFor = (i: number) => padLeft + (i / (PI_COUNT - 1)) * innerW;
  const yFor = (v: number) => padTop + innerH - (v / max) * innerH;
  const buildArea = (lo: 'p70' | 'p90', hi: 'p50' | 'p70') => {
    const top = VALUE_CURVE_BANDS.map((b, i) => `${xFor(i).toFixed(1)} ${yFor(b[hi]).toFixed(1)}`).join(' ');
    const bot = VALUE_CURVE_BANDS.slice().reverse()
      .map((b, i) => `${xFor(PI_COUNT - 1 - i).toFixed(1)} ${yFor(b[lo]).toFixed(1)}`).join(' ');
    return `M${top} L${bot} Z`;
  };
  const buildPath = (key: 'p50' | 'p70' | 'p90') =>
    VALUE_CURVE_BANDS.map((b, i) => `${i === 0 ? 'M' : 'L'}${xFor(i).toFixed(1)} ${yFor(b[key]).toFixed(1)}`).join(' ');

  // Wave colour bands per PI on the top edge
  const waveColor = (w: 1 | 2 | 3 | 4) =>
    w === 1 ? '#34d399' : w === 2 ? '#22d3ee' : w === 3 ? '#fbbf24' : '#a78bfa';

  return (
    <Panel
      title="Mini Roadmap"
      subtitle="Cumulative value · P50 / P70 / P90 · PIs tagged with their LBC wave."
      icon={<GanttChartSquare className="h-4 w-4" />}
      vizId="approval-hub:roadmap-mini"
      right={
        <a href="/prism/project/solution-roadmap" className="text-[10px] uppercase tracking-[0.18em] text-amber-300 hover:underline">
          Full Roadmap →
        </a>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full">
        {/* Wave-coloured PI pills along the top */}
        {LBC_WAVES.map((w) => {
          const x0 = xFor(w.piRange[0] - 1);
          const x1 = xFor(w.piRange[1] - 1);
          return (
            <g key={`mini-wave-${w.id}`}>
              <rect x={x0} y={2} width={Math.max(2, x1 - x0)} height={5} rx={2} fill={waveColor(w.id)} fillOpacity={0.7} />
              <text x={(x0 + x1) / 2} y={padTop} fill={waveColor(w.id)} fontSize={9} fontFamily="monospace" textAnchor="middle">W{w.id}</text>
            </g>
          );
        })}
        <path d={buildArea('p70', 'p50')} fill="rgba(251,191,36,0.18)" />
        <path d={buildArea('p90', 'p70')} fill="rgba(251,191,36,0.10)" />
        <path d={buildPath('p50')} stroke="#fbbf24" strokeWidth={2} fill="none" />
        <path d={buildPath('p70')} stroke="#fbbf24" strokeOpacity={0.7} strokeWidth={1.4} fill="none" strokeDasharray="3 3" />
        <path d={buildPath('p90')} stroke="#fbbf24" strokeOpacity={0.45} strokeWidth={1.2} fill="none" strokeDasharray="2 4" />
        {VALUE_CURVE_BANDS.map((b, i) => (
          <text key={b.pi} x={xFor(i)} y={H - 4} fill="#64748b" fontSize={9} fontFamily="monospace" textAnchor="middle">
            PI {b.pi}
          </text>
        ))}
        <text x={6} y={padTop + 8} fill="#64748b" fontSize={9} fontFamily="monospace">$M</text>
      </svg>
      <div className="mt-2 flex flex-wrap gap-2 text-[10px]">
        {ROADMAP_MILESTONES.slice(0, 4).map((m) => (
          <span key={m.id} className="rounded border border-ink-700 bg-ink-950/40 px-1.5 py-[2px] text-slate-400">
            PI {m.pi} · {m.label}
          </span>
        ))}
      </div>
    </Panel>
  );
}

// =============================================================================
// Live Metrics — uses LBC_RISKS_LBC (classified, with mitigation) instead of POA
// =============================================================================
function Metrics({
  onTimeProb,
  eacUsd,
  annualBenefit,
}: {
  onTimeProb: number;
  eacUsd: number;
  annualBenefit: number;
}) {
  const topRisks = [...LBC_RISKS_LBC]
    .sort((a, b) => b.probability * b.impactUsdM - a.probability * a.impactUsdM)
    .slice(0, 3);
  return (
    <Panel
      title="Live Metrics"
      subtitle="Completion probability · EAC · fleet annual benefit · top-3 LBC risks (classified + mitigation)."
      icon={<Activity className="h-4 w-4" />}
      vizId="approval-hub:metrics-cards"
    >
      <div className="grid grid-cols-3 gap-2">
        <MetricCard label="On-time prob." value={fmtPct(onTimeProb)} hint="vs baseline finish date" />
        <MetricCard label="EAC" value={fmtUsdM(eacUsd)} hint="CPI-based" />
        <MetricCard label="Annual benefit" value={fmtUsdM(annualBenefit)} hint="13-site fleet" />
      </div>
      <div className="mt-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        Top 3 risks · LBC ranked by expected loss
      </div>
      <ul className="mt-1 space-y-1.5">
        {topRisks.map((r) => {
          const classCls =
            r.classification === 'technical'   ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
            : r.classification === 'business'  ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
            : r.classification === 'safety'    ? 'border-rose-400/40 bg-rose-400/10 text-rose-300'
            : r.classification === 'compliance'? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
            : 'border-violet-400/40 bg-violet-400/10 text-violet-300';
          return (
            <li key={r.id} className="rounded border border-ink-700 bg-ink-950/40 p-2 text-xs">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-amber-300" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[9px] text-slate-500">{r.id}</span>
                    <span className={`rounded-full border px-1.5 py-[1px] text-[9px] uppercase tracking-[0.16em] ${classCls}`}>
                      {r.classification}
                    </span>
                    <span className="ml-auto font-mono text-[10px] text-amber-300">
                      {fmtPct(r.probability)} · ${r.impactUsdM}M
                    </span>
                  </div>
                  <div className="mt-0.5 font-medium text-slate-100">{r.text}</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-slate-500">
                    <span className="text-slate-400">mitigation · </span>{r.mitigation}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function MetricCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded border border-amber-400/30 bg-amber-400/5 p-2">
      <div className="text-[10px] uppercase tracking-[0.18em] text-amber-200/80">{label}</div>
      <div className="mt-1 font-mono text-lg text-amber-300">{value}</div>
      <div className="text-[10px] text-slate-500">{hint}</div>
    </div>
  );
}

// =============================================================================
// 13-refinery wave status strip — full-width consistency w/ LBC + Vision
// =============================================================================
function WaveStatus() {
  const waveColor = (w: 1 | 2 | 3 | 4) =>
    w === 1 ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
    : w === 2 ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
    : w === 3 ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
    : 'border-violet-400/40 bg-violet-400/10 text-violet-300';
  const bySite = [...LBC_REFINERIES].sort((a, b) => a.wave - b.wave || b.throughputMmbblYr - a.throughputMmbblYr);
  return (
    <Panel
      title="13-Refinery Wave Status"
      subtitle={`Fleet-weighted uplift ${LBC_FLEET_TOTALS.fleetWeightedUpliftUsdBbl.toFixed(2)} $/bbl · ${LBC_FLEET_TOTALS.totalThroughputMmbblYr.toLocaleString()} MMbbl/yr · same wave plan as the LBC roster.`}
      icon={<MapIcon className="h-4 w-4" />}
      vizId="approval-hub:wave-status"
    >
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {LBC_WAVES.map((w) => (
          <div key={w.id} className={`rounded-lg border p-2 text-[11px] ${waveColor(w.id)}`}>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[10px]">{w.id}</span>
              <span className="font-semibold">{w.label}</span>
            </div>
            <div className="mt-0.5 text-[10px] opacity-80">PI {w.piRange[0]}–{w.piRange[1]} · go-live {w.goLiveDate}</div>
            <div className="mt-0.5 text-[10px] opacity-80">{w.refineryIds.length} site{w.refineryIds.length === 1 ? '' : 's'}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7 xl:grid-cols-13">
        {bySite.map((r) => (
          <div key={r.id} className={`rounded-lg border p-2 text-[10.5px] ${waveColor(r.wave)}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold">{r.short}</span>
              <span className="font-mono text-[9px] opacity-70">W{r.wave}</span>
            </div>
            <div className="mt-1 truncate text-slate-100">{r.name}</div>
            <div className="text-[10px] text-slate-400">{r.state}</div>
            <div className="mt-0.5 font-mono text-[9px] text-slate-300">${r.upliftUsdBbl.toFixed(2)}/bbl</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// =============================================================================
function IntentSummary() {
  const passing = NFR_ROWS.filter((n) => n.status === 'green').length;
  const amber = NFR_ROWS.filter((n) => n.status === 'amber').length;
  const red = NFR_ROWS.filter((n) => n.status === 'red').length;
  return (
    <Panel
      title="Solution Intent Summary"
      subtitle="Capabilities + NFR pass-rate."
      icon={<BookCheck className="h-4 w-4" />}
      vizId="approval-hub:intent-summary"
      right={
        <a href="/prism/project/solution-intent" className="text-[10px] uppercase tracking-[0.18em] text-amber-300 hover:underline">
          Full Intent →
        </a>
      }
    >
      <div className="grid grid-cols-3 gap-2 text-center">
        <NfrPill label="Green"  count={passing} tone="emerald" />
        <NfrPill label="Amber"  count={amber}   tone="amber"   />
        <NfrPill label="Red"    count={red}     tone="rose"    />
      </div>
      <div className="mt-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        Variable intent in flight
      </div>
      <ul className="mt-1 space-y-1 text-[11px] text-slate-400">
        {VARIABLE_INTENT.slice(0, 3).map((v) => (
          <li key={v.id} className="flex items-start gap-2">
            <Pencil className="mt-0.5 h-3 w-3 flex-shrink-0 text-cyan-300" />
            <span>{v.title}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        Headline KPI status
      </div>
      <div className="mt-1 flex flex-wrap gap-2 text-[11px]">
        {LBC_KPIS.slice(0, 4).map((k) => (
          <span key={k.label} className="rounded border border-ink-700 bg-ink-950/40 px-2 py-0.5 text-slate-300">
            {k.label}: <span className="font-mono text-amber-300">{k.value}</span>
          </span>
        ))}
      </div>
    </Panel>
  );
}

function NfrPill({ label, count, tone }: { label: string; count: number; tone: 'emerald' | 'amber' | 'rose' }) {
  const cls =
    tone === 'emerald'
      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
      : tone === 'amber'
        ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
        : 'border-rose-400/40 bg-rose-400/10 text-rose-300';
  return (
    <div className={`rounded border p-2 ${cls}`}>
      <div className="text-[10px] uppercase tracking-[0.18em]">{label}</div>
      <div className="mt-0.5 font-mono text-lg">{count}</div>
    </div>
  );
}

// =============================================================================
function McSummary({
  completionDays,
  tornado,
}: {
  completionDays: number[];
  tornado: Array<{ taskId: string; correlation: number }>;
}) {
  const W = 540;
  const H = 110;
  const bins = 50;
  const xs: number[] = [];
  for (let i = 0; i < bins; i++) {
    xs.push(percentile(completionDays, i / (bins - 1)));
  }
  const xMin = xs[0]!;
  const xMax = xs[xs.length - 1]!;
  const path = xs
    .map((x, i) => {
      const px = ((x - xMin) / Math.max(1e-6, xMax - xMin)) * W;
      const py = H - (i / (bins - 1)) * (H - 6) - 3;
      return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`;
    })
    .join(' ');

  const tmax = Math.max(...tornado.map((t) => Math.abs(t.correlation)), 0.01);

  return (
    <Panel
      title="Risk · Monte Carlo"
      subtitle="Cumulative S-curve + top task drivers."
      icon={<Trophy className="h-4 w-4" />}
      vizId="approval-hub:risk-mc-summary"
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full">
        <path d={path} stroke="#fbbf24" strokeWidth={1.6} fill="none" />
        {[0.5, 0.7, 0.9].map((p) => {
          const v = percentile(completionDays, p);
          const x = ((v - xMin) / Math.max(1e-6, xMax - xMin)) * W;
          return (
            <g key={p}>
              <line x1={x} y1={0} x2={x} y2={H} stroke="#22d3ee" strokeOpacity={0.5} strokeDasharray="2 2" />
              <text x={x + 3} y={H * (1 - p) - 4} fill="#22d3ee" fontSize={9} fontFamily="monospace">
                P{Math.round(p * 100)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 space-y-1">
        {tornado.slice(0, 6).map((t) => {
          // Bar starts at center; cap width at 48% so bars never overflow row.
          const w = (Math.abs(t.correlation) / tmax) * 48;
          const positive = t.correlation >= 0;
          return (
            <div key={t.taskId} className="flex items-center gap-2 text-xs">
              <div className="w-24 truncate font-mono text-[10px] text-slate-400">{t.taskId}</div>
              <div className="relative flex h-3 min-w-0 flex-1 items-center overflow-hidden">
                <div className="absolute left-1/2 top-0 h-3 w-px bg-ink-700" />
                {positive ? (
                  <div className="absolute left-1/2 top-0 h-3 rounded-r bg-amber-400/60" style={{ width: `${w}%` }} />
                ) : (
                  <div className="absolute right-1/2 top-0 h-3 rounded-l bg-cyan-400/60" style={{ width: `${w}%` }} />
                )}
              </div>
              <div className="w-12 text-right font-mono text-[10px] text-slate-500">
                {t.correlation.toFixed(2)}
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// =============================================================================
function ApprovalControls({
  decision,
  setDecision,
}: {
  decision: 'pending' | 'approved' | 'rejected' | 'changes';
  setDecision: (d: 'pending' | 'approved' | 'rejected' | 'changes') => void;
}) {
  const [comment, setComment] = useState('');
  const [signed, setSigned] = useState(false);
  const cannotApprove = !signed;
  return (
    <Panel
      title="Approval Controls"
      subtitle="Four-check approval criteria · e-signature · one-click sign-off auto-baselines all upstream modules."
      icon={<BadgeCheck className="h-4 w-4" />}
      vizId="approval-hub:approval-controls"
    >
      {/* SAFe 4-check approval criteria — same source as the LBC governance pane */}
      <div className="mb-4">
        <div className="mb-1.5 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          Approval criteria — 4-check (LBC governance)
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {LBC_GOVERNANCE.approvalCriteria.map((c) => {
            const cls =
              c.status === 'green' ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200'
              : c.status === 'amber' ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
              : 'border-rose-400/40 bg-rose-400/10 text-rose-200';
            return (
              <div key={c.id} className={`rounded border p-2 text-[11px] ${cls}`}>
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{c.label}</span>
                  <span className="rounded-full border px-1.5 py-[1px] text-[9px] uppercase tracking-[0.16em]">
                    {c.status}
                  </span>
                </div>
                <div className="mt-1 text-[10px] leading-relaxed opacity-90">{c.rationale}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">E-signature</div>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSigned((s) => !s)}
              className={[
                'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition',
                signed
                  ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200'
                  : 'border-ink-700 bg-ink-950/40 text-slate-300 hover:border-amber-400/40 hover:text-amber-200',
              ].join(' ')}
            >
              <PenLine className="h-3.5 w-3.5" />
              {signed ? 'Signed by CEO (mock)' : 'Sign as CEO'}
            </button>
            {signed && (
              <span className="text-[10px] uppercase tracking-[0.18em] text-emerald-300">
                {new Date().toISOString().slice(0, 19).replace('T', ' ')}
              </span>
            )}
          </div>
          <div className="mt-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">Comment</div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="Optional rationale for the decision…"
            className="mt-1 w-full rounded border border-ink-700 bg-ink-950 p-2 text-xs text-slate-200 outline-none focus:border-amber-400/40"
          />
        </div>
        <div className="lg:col-span-7">
          <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Decision</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <DecisionButton
              kind="approved"
              label="Approve"
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="emerald"
              disabled={cannotApprove}
              active={decision === 'approved'}
              onClick={() => setDecision('approved')}
            />
            <DecisionButton
              kind="changes"
              label="Request Changes"
              icon={<Pencil className="h-4 w-4" />}
              tone="amber"
              active={decision === 'changes'}
              onClick={() => setDecision('changes')}
            />
            <DecisionButton
              kind="rejected"
              label="Reject"
              icon={<XCircle className="h-4 w-4" />}
              tone="rose"
              active={decision === 'rejected'}
              onClick={() => setDecision('rejected')}
            />
          </div>
          {decision === 'approved' && (
            <div className="mt-3 rounded border border-emerald-400/40 bg-emerald-400/10 p-3 text-xs text-emerald-200">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4" />
                Project approved (mock)
              </div>
              <ul className="mt-2 space-y-0.5 text-[11px] text-emerald-300/90">
                <li>• Baselined LBC, Solution Intent, Solution Vision, Solution Roadmap</li>
                <li>• Generated approval certificate PDF (synthetic in this prototype)</li>
                <li>• Locked the Hub — read-only mode</li>
                <li>• Broadcast notifications to Sponsor + PM + key stakeholders + 13 refinery wave PMs</li>
              </ul>
            </div>
          )}
          <div className="mt-3 rounded border border-ink-700 bg-ink-950/40 p-2 text-[11px] text-slate-500">
            <ShieldCheck className="mr-1 inline-block h-3 w-3 align-text-bottom text-amber-300" />
            All actions audit-logged. Approval cannot be reversed without an explicit logged reversal action.
          </div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
        {[
          { label: 'PDF certificate' },
          { label: 'PowerPoint deck' },
          { label: 'Audit JSON' },
        ].map((x) => (
          <button
            key={x.label}
            type="button"
            className="rounded border border-ink-700 bg-ink-950/40 px-2 py-1.5 font-medium uppercase tracking-[0.18em] text-slate-300 transition hover:border-amber-400/40 hover:text-amber-200"
          >
            Export {x.label}
          </button>
        ))}
      </div>
    </Panel>
  );
}

function DecisionButton({
  label,
  icon,
  tone,
  active,
  disabled,
  onClick,
}: {
  kind: string;
  label: string;
  icon: React.ReactNode;
  tone: 'emerald' | 'amber' | 'rose';
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const base =
    tone === 'emerald'
      ? 'border-emerald-400/50 text-emerald-200'
      : tone === 'rose'
        ? 'border-rose-400/50 text-rose-200'
        : 'border-amber-400/50 text-amber-200';
  const fill =
    active
      ? tone === 'emerald'
        ? 'bg-emerald-400/15'
        : tone === 'rose'
          ? 'bg-rose-400/15'
          : 'bg-amber-400/15'
      : '';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={[
        'inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-semibold transition',
        base,
        fill,
        disabled ? 'cursor-not-allowed opacity-50' : 'hover:bg-ink-800/40',
      ].join(' ')}
    >
      {icon}
      {label}
    </button>
  );
}
