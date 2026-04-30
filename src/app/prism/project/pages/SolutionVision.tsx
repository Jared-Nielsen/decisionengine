// =============================================================================
// Solution Vision — full-screen executive one-pager.
//
// IA aligned with LBC redesign:
//   • Hero — vision statement + meta strip (J. Nielsen Epic Owner, sponsor,
//     fleet annual benefit, NPV base, payback, capex envelope)
//   • Strategic Alignment — refinery goals → PRISM contributions
//   • Refinery Wave Strip — 13 sites coloured by LBC wave assignment (consistency)
//   • Personas
//   • Capabilities
//   • Outcomes (5 LBC-aligned KPIs)
//   • OKRs (leading vs lagging)
//   • Roadmap snapshot — 8 PIs mapped to LBC waves
//   • Competitive edge
// =============================================================================
import { useState } from 'react';
import {
  Activity,
  Award,
  Battery,
  Boxes,
  Crown,
  Factory,
  Gauge,
  GitBranch,
  Map as MapIcon,
  Network,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { ProjectPanel as Panel } from '../ProjectPanel';
import {
  VISION_CAPABILITIES,
  VISION_COMPETITIVE_EDGE,
  VISION_HERO,
  VISION_OKRS,
  VISION_OUTCOMES,
  VISION_PERSONAS,
  VISION_ROADMAP_PIS,
  VISION_STRATEGIC_THEMES,
} from '../data/solutionVision.data';
import { LBC_REFINERIES, LBC_WAVES, LBC_FLEET_TOTALS } from '../data/lbc.data';

const CAP_ICON: Record<string, typeof Activity> = {
  crude: Crown,
  margin: TrendingUp,
  energy: Battery,
  reliability: Gauge,
  scheduling: GitBranch,
  safety: ShieldCheck,
  inventory: Boxes,
  closedloop: Zap,
};

const TOUR: VoiceTourStep[] = [
  { selector: '[data-voice-tour="vision-hero"]', title: 'Vision statement',
    narration: "The hero canvas leads with the one-liner: make every Marathon barrel measurably more profitable, reliably safer, and energy-efficient. The right-side stat strip carries fleet capacity, refinery count, fleet annual benefit, NPV, payback, and capex envelope — all sourced live from the Lean Business Case." },
  { selector: '[data-voice-tour="vision-strategic"]', title: 'Strategic alignment',
    narration: "Five rows pairing refinery goals with the PRISM contribution that delivers them. Top-quartile margin lands on the stochastic optimizer; safest tier lands on Process Safety with hard veto; the EII trajectory lives on the Energy & Carbon lens; reliability runway maps to predictive maintenance; and working-capital release maps to the stochastic logistics mesh." },
  { selector: '[data-voice-tour="vision-waves"]', title: '13-Refinery wave strip',
    narration: "All 13 Marathon refineries on one strip, coloured by their LBC wave assignment. Wave 1 in green for the lowest-risk pilot — Catlettsburg and Canton. Wave 2 in cyan for the Midwest expansion. Wave 3 in amber for the Gulf giants — Galveston Bay and Garyville. Wave 4 in violet for the West Coast and Mid-Continent tail." },
  { selector: '[data-voice-tour="vision-personas"]', title: 'Target users',
    narration: "Five personas the rollout touches — planner, console operator, crude trader, reliability manager, executive sponsor. Each card shows the pain they live with today and the PRISM moment they get tomorrow, with a default landing lens." },
  { selector: '[data-voice-tour="vision-capabilities"]', title: 'Key capabilities',
    narration: "Eight capability tiles — the visible surface of the platform. Stochastic core, closed-loop margin, predictive reliability, energy and EII, crude scheduling mesh, working-capital intelligence, process safety veto, and the live executive cockpit." },
  { selector: '[data-voice-tour="vision-outcomes"]', title: 'Transformative outcomes',
    narration: "Five before/after rows with delta bars matching the LBC business benefits panel. Margin uplift, downtime reduction, Solomon EII, Tier 1+2 PSE, and working capital. Bar fill scales with relative improvement so the executive can see at a glance which moves are biggest." },
  { selector: '[data-voice-tour="vision-okrs"]', title: 'OKRs',
    narration: "Four OKRs split into leading and lagging groups. Leading OKRs are the operational behaviours we are committing to. Lagging OKRs are the outcomes the board will measure us on a year out." },
  { selector: '[data-voice-tour="vision-roadmap"]', title: 'Roadmap snapshot',
    narration: "Eight-PI strip mapped one-for-one to the LBC wave plan. PIs 1 and 2 are Wave 1 pilot. PIs 3 and 4 are Wave 2 Midwest. PIs 5 and 6 are Wave 3 Gulf giants. PIs 7 and 8 are Wave 4 West-Coast and Mid-Con tail. Each row shows the cumulative value band P50, P70, and P90 in millions of dollars." },
  { selector: '[data-voice-tour="vision-edge"]', title: 'Competitive edge',
    narration: "The narrative that lets the CEO answer the question 'why does this work for Marathon?'. Five rows comparing peer-refiner toolchains against PRISM's mesh — with working capital surfaced as a distinct dimension." },
];

export function SolutionVision() {
  return (
    <PageScaffold
      title="Solution Vision"
      subtitle="Executive one-pager · auto-populated from LBC + Solution Intent + POA · 13-refinery rollout."
      headerActions={<VoiceTourButton steps={TOUR} />}
    >
      <div className="grid grid-cols-1 gap-4">
        <div data-voice-tour="vision-hero"><Hero /></div>
        <div data-voice-tour="vision-strategic"><StrategicAlignment /></div>
        <div data-voice-tour="vision-waves"><RefineryWaveStrip /></div>
        <div data-voice-tour="vision-personas"><Personas /></div>
        <div data-voice-tour="vision-capabilities"><Capabilities /></div>
        <div data-voice-tour="vision-outcomes"><Outcomes /></div>
        <div data-voice-tour="vision-okrs"><Okrs /></div>
        <div data-voice-tour="vision-roadmap"><RoadmapSnapshot /></div>
        <div data-voice-tour="vision-edge"><CompetitiveEdge /></div>
      </div>
    </PageScaffold>
  );
}

// =============================================================================
function Hero() {
  return (
    <Panel
      title="Vision Statement"
      subtitle={VISION_HERO.tagline}
      icon={<Sparkles className="h-4 w-4" />}
      vizId="solution-vision:hero"
      right={
        <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
          {VISION_HERO.status}
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="text-2xl font-semibold leading-snug text-white">
            {VISION_HERO.statement}
          </p>
          <p className="mt-3 text-sm text-slate-400">
            {VISION_HERO.tagline} — {VISION_HERO.refineries} refineries, ~{VISION_HERO.fleetCapacityMmbpd}M bpd of conventional capacity, plus the Martinez RFF renewable-diesel hub.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-slate-400 sm:grid-cols-3 xl:grid-cols-6">
            <Meta label="Epic Owner" value={VISION_HERO.epicOwner} sub={VISION_HERO.ownerRole} />
            <Meta label="Sponsor" value={VISION_HERO.sponsor} />
            <Meta label="Fleet benefit" value={`$${VISION_HERO.fleetAnnualBenefitUsdM}M/yr`} sub="LBC base case" />
            <Meta label="NPV (8-yr)" value={`$${(VISION_HERO.npvBaseUsdM / 1000).toFixed(2)}B`} sub="10% disc., base" />
            <Meta label="Payback" value={`≈ ${VISION_HERO.paybackMonths} mo`} sub="capex vs run-rate" />
            <Meta label="Capex envelope" value={`$${VISION_HERO.capexEnvelopeUsdM.toFixed(1)}M`} sub="18-mo rollout" />
          </div>
        </div>
        <div className="lg:col-span-4">
          <div className="grid grid-cols-2 gap-2 text-center">
            <Stat icon={<Factory className="h-4 w-4" />} label="Refineries" value={`${VISION_HERO.refineries}`} />
            <Stat icon={<Activity className="h-4 w-4" />} label="MMbpd" value={`${VISION_HERO.fleetCapacityMmbpd}`} />
            <Stat icon={<Trophy className="h-4 w-4" />} label="Lenses" value="14" />
            <Stat icon={<Boxes className="h-4 w-4" />} label="Calculators" value="22" />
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

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-950/40 p-2">
      <div className="flex items-center justify-center gap-1 text-amber-300">{icon}</div>
      <div className="mt-1 font-mono text-xl text-white">{value}</div>
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{label}</div>
    </div>
  );
}

// =============================================================================
function StrategicAlignment() {
  return (
    <Panel
      title="Strategic Alignment"
      subtitle="Refinery goals → PRISM contributions across 13 sites."
      icon={<Target className="h-4 w-4" />}
      vizId="solution-vision:strategic-alignment"
    >
      <ul className="space-y-2">
        {VISION_STRATEGIC_THEMES.map((t) => (
          <li
            key={t.id}
            className="grid grid-cols-1 items-center gap-2 rounded-lg border border-ink-700 bg-ink-950/40 p-3 text-xs lg:grid-cols-12"
          >
            <div className="font-medium text-slate-100 lg:col-span-5">{t.refineryGoal}</div>
            <div className="hidden text-amber-400/60 lg:col-span-1 lg:block lg:text-center">→</div>
            <div className="text-slate-300 lg:col-span-6">{t.prismContribution}</div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// =============================================================================
// Refinery Wave Strip — 13 sites coloured by LBC wave (consistency w/ LBC)
// =============================================================================
function RefineryWaveStrip() {
  const waveColor = (w: 1 | 2 | 3 | 4) =>
    w === 1 ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
    : w === 2 ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
    : w === 3 ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
    : 'border-violet-400/40 bg-violet-400/10 text-violet-300';
  const bySite = [...LBC_REFINERIES].sort((a, b) => a.wave - b.wave || b.throughputMmbblYr - a.throughputMmbblYr);

  return (
    <Panel
      title="13 Refineries · Wave Assignment"
      subtitle={`Same wave plan as the LBC. Fleet-weighted uplift ${LBC_FLEET_TOTALS.fleetWeightedUpliftUsdBbl.toFixed(2)} $/bbl · ${LBC_FLEET_TOTALS.totalThroughputMmbblYr.toLocaleString()} MMbbl/yr · $${LBC_FLEET_TOTALS.totalAnnualBenefitUsdM.toFixed(0)}M/yr fleet benefit at run-rate.`}
      icon={<MapIcon className="h-4 w-4" />}
      vizId="solution-vision:refinery-wave-strip"
    >
      {/* Wave legend */}
      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {LBC_WAVES.map((w) => (
          <div key={w.id} className={`flex items-start gap-2 rounded-lg border p-2 text-[11px] ${waveColor(w.id)}`}>
            <span className="inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border font-mono">
              {w.id}
            </span>
            <div className="min-w-0">
              <div className="font-semibold">{w.label}</div>
              <div className="mt-0.5 text-[10px] opacity-80">PI {w.piRange[0]}–{w.piRange[1]} · go-live {w.goLiveDate}</div>
            </div>
          </div>
        ))}
      </div>

      {/* 13-tile site strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7 xl:grid-cols-13">
        {bySite.map((r) => (
          <div key={r.id} className={`rounded-lg border p-2 text-[10.5px] ${waveColor(r.wave)}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold">{r.short}</span>
              <span className="font-mono text-[9px] opacity-70">W{r.wave}</span>
            </div>
            <div className="mt-1 truncate text-slate-100">{r.name}</div>
            <div className="text-[10px] text-slate-400">{r.state} · {r.region}</div>
            <div className="mt-1 font-mono text-[10px] text-slate-300">${r.upliftUsdBbl.toFixed(2)}/bbl</div>
            <div className="font-mono text-[9px] text-slate-500">{r.capacityLabel}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// =============================================================================
function Personas() {
  return (
    <Panel
      title="Target Users · Pain → PRISM Moment"
      subtitle="Five personas across planner, operator, trader, reliability, executive."
      icon={<Users className="h-4 w-4" />}
      vizId="solution-vision:target-users"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {VISION_PERSONAS.map((p) => (
          <div key={p.id} className="rounded-lg border border-ink-700 bg-ink-950/40 p-3">
            <div className="text-[10px] uppercase tracking-[0.18em] text-amber-300">{p.role}</div>
            <div className="mt-2 text-[11px] text-slate-400">
              <span className="text-rose-300">Pain:</span> {p.pain}
            </div>
            <div className="mt-1 text-[11px] text-slate-300">
              <span className="text-emerald-300">PRISM:</span> {p.prismMoment}
            </div>
            <div className="mt-2">
              <a
                href={`/prism/intelligence/${p.homeLens}`}
                className="text-[10px] uppercase tracking-[0.18em] text-amber-300 hover:underline"
              >
                Lens →
              </a>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// =============================================================================
function Capabilities() {
  return (
    <Panel
      title="Key Capabilities"
      subtitle="The 8-tile elevator surface — every tile maps to a real PRISM lens or stochastic calculator."
      icon={<Network className="h-4 w-4" />}
      vizId="solution-vision:capabilities"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {VISION_CAPABILITIES.map((c) => {
          const Icon = CAP_ICON[c.iconKey] ?? Activity;
          return (
            <div key={c.id} className="rounded-lg border border-ink-700 bg-ink-950/40 p-3">
              <div className="mb-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-400/10 text-amber-300">
                <Icon className="h-4 w-4" />
              </div>
              <div className="text-sm font-medium text-slate-100">{c.title}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">{c.detail}</div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// =============================================================================
function Outcomes() {
  return (
    <Panel
      title="Transformative Outcomes"
      subtitle="Quantified before/after across margin, downtime, EII, safety, and working capital — same KPIs as the LBC business benefits panel."
      icon={<TrendingUp className="h-4 w-4" />}
      vizId="solution-vision:transformative-outcomes"
    >
      <ul className="space-y-2">
        {VISION_OUTCOMES.map((o) => (
          <li key={o.id} className="rounded-lg border border-ink-700 bg-ink-950/40 p-3 text-xs">
            <div className="grid grid-cols-1 items-center gap-2 lg:grid-cols-12">
              <div className="font-medium text-slate-100 lg:col-span-3">{o.metric}</div>
              <div className="font-mono text-rose-300 lg:col-span-2">{o.before}</div>
              <div className="hidden text-center text-slate-500 lg:col-span-1 lg:block">→</div>
              <div className="font-mono text-emerald-300 lg:col-span-2">{o.after}</div>
              <div className="lg:col-span-3">
                <div className="h-2 overflow-hidden rounded bg-ink-900">
                  <div className="h-full bg-amber-400/60" style={{ width: `${Math.min(100, o.delta * 100)}%` }} />
                </div>
              </div>
              <div className="font-mono text-amber-300 lg:col-span-1">{o.unit}</div>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// =============================================================================
function Okrs() {
  const [tab, setTab] = useState<'leading' | 'lagging'>('leading');
  const okrs = VISION_OKRS.filter((o) => o.group === tab);
  return (
    <Panel
      title="OKRs"
      subtitle="Leading + lagging KPI sets — sourced from LBC + POA EVM."
      icon={<Award className="h-4 w-4" />}
      vizId="solution-vision:okrs"
      right={
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setTab('leading')}
            className={[
              'rounded-md border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] transition',
              tab === 'leading' ? 'border-amber-400/50 bg-amber-400/10 text-amber-200' : 'border-ink-700 text-slate-400',
            ].join(' ')}
          >
            Leading
          </button>
          <button
            type="button"
            onClick={() => setTab('lagging')}
            className={[
              'rounded-md border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] transition',
              tab === 'lagging' ? 'border-amber-400/50 bg-amber-400/10 text-amber-200' : 'border-ink-700 text-slate-400',
            ].join(' ')}
          >
            Lagging
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {okrs.map((o) => (
          <div key={o.id} className="rounded-lg border border-ink-700 bg-ink-950/40 p-3">
            <div className="text-sm font-semibold text-slate-100">{o.objective}</div>
            <ul className="mt-2 space-y-1 text-[11px] text-slate-300">
              {o.keyResults.map((kr) => (
                <li key={kr} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-400" />
                  <span>{kr}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// =============================================================================
function RoadmapSnapshot() {
  const max = Math.max(...VISION_ROADMAP_PIS.map((p) => p.p50));
  const waveBadge = (w: 1 | 2 | 3 | 4 | undefined) => {
    if (!w) return null;
    const cls =
      w === 1 ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
      : w === 2 ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
      : w === 3 ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
      : 'border-violet-400/40 bg-violet-400/10 text-violet-300';
    return (
      <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full border font-mono text-[9px] ${cls}`}>
        {w}
      </span>
    );
  };
  return (
    <Panel
      title="Roadmap Snapshot"
      subtitle="Cumulative value bands per PI · MM USD · mapped one-for-one to LBC waves."
      icon={<Activity className="h-4 w-4" />}
      vizId="solution-vision:roadmap-snapshot"
    >
      <div className="space-y-2">
        {VISION_ROADMAP_PIS.map((p) => (
          <div key={p.pi} className="grid grid-cols-1 items-center gap-2 lg:grid-cols-12">
            <div className="font-mono text-[11px] text-slate-500 lg:col-span-1">PI {p.pi}</div>
            <div className="flex items-center gap-1.5 text-xs text-slate-200 lg:col-span-3">
              {waveBadge(p.wave)}
              <span>{p.label}</span>
            </div>
            <div className="text-[11px] text-slate-500 lg:col-span-4">{p.highlights.join(' · ')}</div>
            <div className="lg:col-span-3">
              <div className="relative h-3.5 overflow-hidden rounded bg-ink-900">
                <div className="absolute inset-y-0 left-0 bg-amber-400/15" style={{ width: `${(p.p90 / max) * 100}%` }} />
                <div className="absolute inset-y-0 left-0 bg-amber-400/35" style={{ width: `${(p.p70 / max) * 100}%` }} />
                <div className="absolute inset-y-0 left-0 bg-amber-400/70" style={{ width: `${(p.p50 / max) * 100}%` }} />
              </div>
            </div>
            <div className="font-mono text-[11px] text-slate-300 lg:col-span-1">${p.p50}M</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        <span><span className="inline-block h-2 w-3 bg-amber-400/70 align-middle" /> P50</span>
        <span><span className="inline-block h-2 w-3 bg-amber-400/35 align-middle" /> P70</span>
        <span><span className="inline-block h-2 w-3 bg-amber-400/15 align-middle" /> P90</span>
      </div>
    </Panel>
  );
}

// =============================================================================
function CompetitiveEdge() {
  return (
    <Panel
      title="Competitive · Market Edge"
      subtitle="What PRISM does that point-solution peer toolchains do not."
      icon={<Trophy className="h-4 w-4" />}
      vizId="solution-vision:competitive-edge"
    >
      <p className="text-sm leading-relaxed text-slate-200">
        {VISION_COMPETITIVE_EDGE.narrative}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-left text-[10px] uppercase tracking-[0.18em] text-slate-500">
            <tr className="border-b border-ink-800">
              <th className="px-2 py-1.5">Dimension</th>
              <th className="px-2 py-1.5">Peer toolchain</th>
              <th className="px-2 py-1.5">PRISM</th>
            </tr>
          </thead>
          <tbody>
            {VISION_COMPETITIVE_EDGE.competitorComparison.map((c) => (
              <tr key={c.dimension} className="border-b border-ink-900 last:border-b-0">
                <td className="px-2 py-1.5 font-medium text-slate-200">{c.dimension}</td>
                <td className="px-2 py-1.5 text-rose-300">{c.peer}</td>
                <td className="px-2 py-1.5 text-emerald-300">{c.prism}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
