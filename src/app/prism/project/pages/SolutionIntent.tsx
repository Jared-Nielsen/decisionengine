// =============================================================================
// Solution Intent — fixed/variable intent, ADRs, specs, NFRs, traceability,
// assumptions, enablers. Tabbed canvas with header meta strip.
// =============================================================================
import { useState } from 'react';
import {
  BookCheck,
  ClipboardCheck,
  Compass,
  FileCog,
  GitMerge,
  Grid3x3,
  Info,
  ListTree,
  ShieldAlert,
  Workflow,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { ProjectPanel as Panel } from '../ProjectPanel';
import {
  ADRS,
  ASSUMPTIONS_ROWS,
  ENABLERS,
  FIXED_INTENT,
  INTENT_META,
  NFR_ROWS,
  SPECS,
  TRACE_FEATURES,
  TRACE_MATRIX,
  TRACE_PHASES,
  VARIABLE_INTENT,
} from '../data/solutionIntent.data';
import { PHASES } from '../data/poaProject.data';

type TabKey =
  | 'fixed'
  | 'variable'
  | 'adrs'
  | 'specs'
  | 'nfrs'
  | 'traceability'
  | 'assumptions'
  | 'enablers';

const TABS: Array<{ key: TabKey; label: string; icon: typeof Compass }> = [
  { key: 'fixed',         label: 'Fixed Intent',     icon: BookCheck },
  { key: 'variable',      label: 'Variable Intent',  icon: GitMerge },
  { key: 'adrs',          label: 'ADRs',             icon: ListTree },
  { key: 'specs',         label: 'System / Specs',   icon: FileCog },
  { key: 'nfrs',          label: 'NFRs',             icon: ShieldAlert },
  { key: 'traceability',  label: 'Traceability',     icon: Grid3x3 },
  { key: 'assumptions',   label: 'Assumptions',      icon: ClipboardCheck },
  { key: 'enablers',      label: 'Enablers',         icon: Workflow },
];

const TOUR: VoiceTourStep[] = [
  { selector: '[data-voice-tour="intent-meta"]', title: 'Intent meta strip',
    narration: "The header meta strip carries Epic Owner J. Nielsen, sponsor, refinery count of 13, last review and next governance review date — same numbers as the Lean Business Case, sourced from a single canonical record." },
  { selector: '[data-voice-tour="intent-tabs"]', title: 'Solution Intent tabs',
    narration: "Eight tabs slice the Intent canvas. Fixed Intent is the locked, non-negotiable spine pulled from PRISM Core SRD. Variable Intent is the evolving design space. ADRs are the architectural decision records. Specs is the system surface. NFRs are the targets. Traceability is the bidirectional matrix. Assumptions is the validation list cross-linked to LBC. Enablers is the architectural runway, tagged with the wave each one unlocks." },
  { selector: '[data-voice-tour="intent-body"]', title: 'Active panel',
    narration: "The body re-renders against the active tab. Each row carries a refresh-from-live-data cue and a status pill where applicable. The Traceability tab is where executives spend most of their time — it confirms that every LBC feature ties back to POA tasks and tests across all eight features and five phases." },
];

export function SolutionIntent() {
  const [tab, setTab] = useState<TabKey>('fixed');
  return (
    <PageScaffold
      title="Solution Intent"
      subtitle="Fixed / variable intent · ADRs · specs · NFRs · traceability · assumptions · enablers — aligned to the LBC 13-refinery rollout."
      headerActions={<VoiceTourButton steps={TOUR} />}
    >
      <div data-voice-tour="intent-meta" className="mb-4">
        <IntentMetaStrip />
      </div>

      <div data-voice-tour="intent-tabs" className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = t.key === tab;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={[
                'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition',
                active
                  ? 'border-amber-400/50 bg-amber-400/10 text-amber-200'
                  : 'border-ink-700 bg-ink-950/40 text-slate-300 hover:border-ink-600 hover:text-amber-200',
              ].join(' ')}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div data-voice-tour="intent-body">
        {tab === 'fixed' && <IntentList items={FIXED_INTENT} flavour="locked" />}
        {tab === 'variable' && <IntentList items={VARIABLE_INTENT} flavour="evolving" />}
        {tab === 'adrs' && <AdrsTab />}
        {tab === 'specs' && <SpecsTab />}
        {tab === 'nfrs' && <NfrsTab />}
        {tab === 'traceability' && <TraceabilityTab />}
        {tab === 'assumptions' && <AssumptionsTab />}
        {tab === 'enablers' && <EnablersTab />}
      </div>
    </PageScaffold>
  );
}

// =============================================================================
// Header meta strip — mirrors LBC Hero meta row for consistency
// =============================================================================
function IntentMetaStrip() {
  return (
    <Panel
      title="Solution Intent · Meta"
      subtitle="Header meta — same record as the Lean Business Case."
      icon={<Info className="h-4 w-4" />}
      vizId="solution-intent:meta"
    >
      <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
        <Meta label="Epic Owner" value={INTENT_META.epicOwner} sub={INTENT_META.ownerRole} />
        <Meta label="Sponsor" value={INTENT_META.sponsor} />
        <Meta label="Refineries" value={`${INTENT_META.refineries} of 13`} sub="LBC wave plan" />
        <Meta label="Last review" value={INTENT_META.lastReview} />
        <Meta label="Next review" value={INTENT_META.nextReview} sub="PI Planning gate" />
        <Meta label="ADR count" value={`${ADRS.length}`} sub={`${ADRS.filter((a) => a.status === 'accepted').length} accepted`} />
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

// =============================================================================
// Fixed / Variable
// =============================================================================
function IntentList({
  items,
  flavour,
}: {
  items: typeof FIXED_INTENT;
  flavour: 'locked' | 'evolving';
}) {
  return (
    <Panel
      title={flavour === 'locked' ? 'Fixed Intent' : 'Variable Intent'}
      subtitle={
        flavour === 'locked'
          ? `Non-negotiable — ${items.length} locked statements sourced from PRISM Core SRD + LBC.`
          : `Evolving design space — ${items.length} statements that refresh from POA WBS and current models.`
      }
      icon={flavour === 'locked' ? <BookCheck className="h-4 w-4" /> : <GitMerge className="h-4 w-4" />}
      vizId={flavour === 'locked' ? 'solution-intent:fixed' : 'solution-intent:variable'}
    >
      <ul className="space-y-2">
        {items.map((it) => (
          <li
            key={it.id}
            className="rounded-lg border border-ink-700 bg-ink-950/40 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-medium text-slate-100">{it.title}</div>
              <span
                className={[
                  'rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em]',
                  flavour === 'locked'
                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                    : 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300',
                ].join(' ')}
              >
                {flavour}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{it.text}</p>
            <div className="mt-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
              source: {it.source}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// =============================================================================
// ADRs
// =============================================================================
function AdrsTab() {
  return (
    <Panel
      title="Architectural Decision Records"
      subtitle={`${ADRS.length} ADRs · ${ADRS.filter((a) => a.status === 'accepted').length} accepted · ${ADRS.filter((a) => a.status === 'proposed').length} proposed.`}
      icon={<ListTree className="h-4 w-4" />}
      vizId="solution-intent:adrs"
    >
      <ul className="space-y-2">
        {ADRS.map((adr) => (
          <li key={adr.id} className="rounded-lg border border-ink-700 bg-ink-950/40 p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono text-amber-300">{adr.id}</span>
                <span className="font-medium text-slate-100">{adr.title}</span>
              </div>
              <span
                className={[
                  'rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em]',
                  adr.status === 'accepted'
                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                    : adr.status === 'proposed'
                      ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
                      : adr.status === 'superseded'
                        ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                        : 'border-rose-400/40 bg-rose-400/10 text-rose-300',
                ].join(' ')}
              >
                {adr.status}
              </span>
            </div>
            <div className="mt-1 grid grid-cols-1 gap-2 text-xs text-slate-400 lg:grid-cols-2">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">decision</div>
                <div className="mt-0.5 text-slate-300">{adr.decision}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">consequences</div>
                <div className="mt-0.5">{adr.consequences}</div>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
              <span>{adr.date}</span>
              {adr.supersededBy && <span>superseded by {adr.supersededBy}</span>}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// =============================================================================
// Specs
// =============================================================================
function SpecsTab() {
  return (
    <Panel
      title="System & Component Specs"
      subtitle="Sourced from PRISM Core data model + stochastic engine surfaces + LBC wave plan."
      icon={<FileCog className="h-4 w-4" />}
      vizId="solution-intent:specs"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-left text-[10px] uppercase tracking-[0.18em] text-slate-500">
            <tr className="border-b border-ink-800">
              <th className="px-2 py-1.5">Category</th>
              <th className="px-2 py-1.5">Component</th>
              <th className="px-2 py-1.5">Description</th>
              <th className="px-2 py-1.5">Artefact</th>
            </tr>
          </thead>
          <tbody>
            {SPECS.map((s) => (
              <tr key={s.id} className="border-b border-ink-900 last:border-b-0">
                <td className="px-2 py-1.5 capitalize text-slate-400">{s.category}</td>
                <td className="px-2 py-1.5 font-medium text-slate-200">{s.component}</td>
                <td className="px-2 py-1.5 text-slate-400">{s.description}</td>
                <td className="px-2 py-1.5 font-mono text-[10px] text-amber-300">{s.artefact}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// =============================================================================
// NFRs
// =============================================================================
function NfrsTab() {
  const counts = NFR_ROWS.reduce(
    (a, n) => ({ ...a, [n.status]: (a[n.status] ?? 0) + 1 }),
    {} as Record<'green' | 'amber' | 'red', number>,
  );
  return (
    <Panel
      title="Non-Functional Requirements"
      subtitle={`${NFR_ROWS.length} NFRs · ${counts.green ?? 0} green · ${counts.amber ?? 0} amber · ${counts.red ?? 0} red — performance · security · scalability · reliability · usability · compliance.`}
      icon={<ShieldAlert className="h-4 w-4" />}
      vizId="solution-intent:nfrs"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-left text-[10px] uppercase tracking-[0.18em] text-slate-500">
            <tr className="border-b border-ink-800">
              <th className="px-2 py-1">Area</th>
              <th className="px-2 py-1">Requirement</th>
              <th className="px-2 py-1">Target</th>
              <th className="px-2 py-1">Validation</th>
              <th className="px-2 py-1 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {NFR_ROWS.map((n) => (
              <tr key={n.id} className="border-b border-ink-900 last:border-b-0">
                <td className="px-2 py-1.5 capitalize text-slate-400">{n.area}</td>
                <td className="px-2 py-1.5 text-slate-200">{n.requirement}</td>
                <td className="px-2 py-1.5 font-mono text-[11px] text-amber-300">{n.target}</td>
                <td className="px-2 py-1.5 text-slate-400">{n.validation}</td>
                <td className="px-2 py-1.5 text-right">
                  <NfrStatus tone={n.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function NfrStatus({ tone }: { tone: 'green' | 'amber' | 'red' }) {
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
// Traceability
// =============================================================================
function TraceabilityTab() {
  const phaseNames: Record<string, string> = Object.fromEntries(PHASES.map((p) => [p.id, p.name]));
  const cellFor = (feat: string, phase: string) =>
    TRACE_MATRIX.find((c) => c.feature === feat && c.poaPhase === phase)!;
  return (
    <Panel
      title="Traceability Matrix"
      subtitle="LBC features × POA phases — colour intensity tracks linkage strength; cell number is test count."
      icon={<Grid3x3 className="h-4 w-4" />}
      vizId="solution-intent:traceability"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr>
              <th className="px-2 py-1.5 text-left text-[10px] uppercase tracking-[0.18em] text-slate-500">
                Feature ↓ / POA Phase →
              </th>
              {TRACE_PHASES.map((ph) => (
                <th key={ph} className="px-2 py-1.5 text-left text-[10px] uppercase tracking-[0.18em] text-slate-500">
                  {phaseNames[ph]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TRACE_FEATURES.map((feat) => (
              <tr key={feat} className="border-t border-ink-800">
                <td className="px-2 py-1.5 text-slate-200">{feat}</td>
                {TRACE_PHASES.map((ph) => {
                  const c = cellFor(feat, ph);
                  const op = Math.round(c.strength * 90) + 5;
                  return (
                    <td key={ph} className="px-2 py-1.5">
                      <div
                        className="flex h-9 items-center justify-center rounded font-mono text-[11px] text-amber-100"
                        style={{ background: `rgba(251,191,36,${op / 100})` }}
                        title={`${(c.strength * 100).toFixed(0)}% linkage · ${c.tests} tests`}
                      >
                        {c.tests || '—'}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// =============================================================================
// Assumptions
// =============================================================================
function AssumptionsTab() {
  return (
    <Panel
      title="Assumptions & Constraints"
      subtitle={`${ASSUMPTIONS_ROWS.length} assumptions cross-linked to LBC dependencies / risks. Validation status carries through to the LBC + Approval Hub.`}
      icon={<ClipboardCheck className="h-4 w-4" />}
      vizId="solution-intent:assumptions-constraints"
    >
      <ul className="space-y-2">
        {ASSUMPTIONS_ROWS.map((a) => {
          const tone =
            a.status === 'validated'
              ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
              : a.status === 'in-progress'
                ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                : 'border-rose-400/40 bg-rose-400/10 text-rose-300';
          return (
            <li key={a.id} className="rounded-lg border border-ink-700 bg-ink-950/40 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-slate-100">{a.text}</span>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] ${tone}`}>
                  {a.status}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{a.validation}</div>
              <div className="mt-1 flex items-center gap-3 text-[10px] text-slate-500">
                <span>owner · {a.owner}</span>
                {a.linkedLbcId && (
                  <span className="rounded border border-ink-700 bg-ink-950 px-1.5 py-[1px] font-mono text-[9px] text-amber-300">
                    LBC link · {a.linkedLbcId}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

// =============================================================================
// Enablers
// =============================================================================
function EnablersTab() {
  const themes: Array<typeof ENABLERS[number]['theme']> = ['data', 'compute', 'governance', 'experience'];
  const waveTone = (w: 1 | 2 | 3 | 4 | undefined) => {
    if (!w) return 'border-ink-700 bg-ink-950 text-slate-400';
    return w === 1 ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
      : w === 2 ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
      : w === 3 ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
      : 'border-violet-400/40 bg-violet-400/10 text-violet-300';
  };
  return (
    <Panel
      title="Enablers · Architectural Runway"
      subtitle={`${ENABLERS.length} POA backlog items tagged Enabler — coloured by the LBC wave each one unlocks.`}
      icon={<Workflow className="h-4 w-4" />}
      vizId="solution-intent:enablers"
    >
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
        {themes.map((theme) => {
          const items = ENABLERS.filter((e) => e.theme === theme);
          return (
            <div key={theme} className="rounded-lg border border-ink-700 bg-ink-950/40 p-3">
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                {theme}
              </div>
              <ul className="mt-2 space-y-2">
                {items.map((it) => (
                  <li key={it.id} className="rounded border border-ink-800 bg-ink-950 p-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">{it.title}</span>
                      <span className="font-mono text-[10px] text-amber-300">PI {it.pi}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{it.description}</div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[10px]">
                      <span className="uppercase tracking-[0.18em] text-slate-400">{it.status}</span>
                      {it.unlocksWave && (
                        <span className={`rounded-full border px-1.5 py-[1px] text-[9px] uppercase tracking-[0.14em] ${waveTone(it.unlocksWave)}`}>
                          unlocks W{it.unlocksWave}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
