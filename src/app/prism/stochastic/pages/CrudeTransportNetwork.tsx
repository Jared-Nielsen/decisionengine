// =============================================================================
// CrudeTransportNetwork
// -----------------------------------------------------------------------------
// Network-MILP page that co-optimises pipeline, marine, and rail crude flows
// across the 13-refinery footprint. The flagship visualisation is a
// cross-refinery US map with click-to-popup detail panels for both refineries
// (variable source data: cover, slate, inbound shipments, recommendation) and
// edges (capacity, flow, status, alternatives).
// =============================================================================
import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, Database, Map as MapIcon, Sparkles, X } from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  EDGES,
  MODE_COLOR,
  SITES,
  STATUS_COLOR,
  SUPPLY_NODES,
  TONE_COLOR,
  computeKpis,
  modeCostBreakdown,
  type Edge,
  type Mode,
  type SiteNode,
} from './CrudeTransportNetwork.data';

// =============================================================================
// Page entry
// =============================================================================

export function CrudeTransportNetwork() {
  const kpis = useMemo(() => computeKpis(), []);
  const modeCosts = useMemo(() => modeCostBreakdown(), []);
  const [selectedSite, setSelectedSite] = useState<SiteNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<Edge | null>(null);
  const [scenario, setScenario] = useState<'plan' | 'reroute'>('plan');

  return (
    <PageScaffold
      title="Crude Transport Network"
      subtitle="Cross-refinery pipeline + marine + rail co-optimization. Click any site or edge for detail."
      highlight
    >
      <div className="space-y-4">
        <StochasticRoiBanner />

        <KpiStrip kpis={kpis} />

        <Panel
          vizId="crude-transport-network:map"
          title="Cross-refinery network map"
          subtitle="13 MPC refineries · 8 supply nodes · pipeline / marine / rail flows"
          icon={<MapIcon className="h-4 w-4" />}
          right={
            <div className="flex items-center gap-2">
              <ScenarioToggle scenario={scenario} onChange={setScenario} />
              <Legend />
            </div>
          }
        >
          <NetworkMap
            scenario={scenario}
            onSiteClick={(s) => {
              setSelectedSite(s);
              setSelectedEdge(null);
            }}
            onEdgeClick={(e) => {
              setSelectedEdge(e);
              setSelectedSite(null);
            }}
          />
        </Panel>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <Panel
              vizId="crude-transport-network:mode-costs"
              title="Mode cost decomposition"
              subtitle="Daily transport spend by pipeline / marine / rail"
              icon={<Database className="h-4 w-4" />}
            >
              <ModeCostBars rows={modeCosts} />
            </Panel>
          </div>
          <Panel
            vizId="crude-transport-network:reroute-queue"
            title="Reroute recommendations"
            subtitle="Optimiser proposals with $/d uplift + confidence"
            icon={<Sparkles className="h-4 w-4" />}
          >
            <RerouteQueue />
          </Panel>
        </div>
      </div>

      {selectedSite && (
        <SitePopup site={selectedSite} onClose={() => setSelectedSite(null)} />
      )}
      {selectedEdge && (
        <EdgePopup edge={selectedEdge} onClose={() => setSelectedEdge(null)} />
      )}
    </PageScaffold>
  );
}

// =============================================================================
// Cross-refinery network map
// =============================================================================

const MAP_W = 1100;
const MAP_H = 560;
// Equirectangular for CONUS + Alaska inset.
const LAT_MIN = 24;
const LAT_MAX = 50;
const LNG_MIN = -125;
const LNG_MAX = -75;
const MAP_PAD_X = 32;
const MAP_PAD_Y = 28;

// Alaska inset rectangle in viewport coords.
const ALASKA_X = 30;
const ALASKA_Y = MAP_H - 130;
const ALASKA_W = 200;
const ALASKA_H = 110;

function project(lat: number, lng: number): { x: number; y: number; inset: boolean } {
  // Alaska — anything north of 55°N goes into the inset.
  if (lat > 55) {
    const ax = ALASKA_X + ((lng + 168) / (-140 + 168)) * ALASKA_W;
    const ay = ALASKA_Y + (1 - (lat - 53) / (72 - 53)) * ALASKA_H;
    return { x: ax, y: ay, inset: true };
  }
  const x = MAP_PAD_X + ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * (MAP_W - MAP_PAD_X * 2);
  const y =
    MAP_PAD_Y + (1 - (lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * (MAP_H - MAP_PAD_Y * 2);
  return { x, y, inset: false };
}

function NetworkMap({
  scenario,
  onSiteClick,
  onEdgeClick,
}: {
  scenario: 'plan' | 'reroute';
  onSiteClick: (s: SiteNode) => void;
  onEdgeClick: (e: Edge) => void;
}) {
  const sitePos = useMemo(
    () => new Map(SITES.map((s) => [s.id, project(s.lat, s.lng)])),
    [],
  );
  const supplyPos = useMemo(
    () => new Map(SUPPLY_NODES.map((s) => [s.id, project(s.lat, s.lng)])),
    [],
  );

  const positionOf = (id: string) =>
    sitePos.get(id) ?? supplyPos.get(id) ?? { x: 0, y: 0, inset: false };

  return (
    <svg
      viewBox={`0 0 ${MAP_W} ${MAP_H}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full rounded-md bg-ink-950/70"
    >
      {/* Rough CONUS outline */}
      <path
        d="M70 120 L150 70 L290 60 L500 60 L730 80 L900 110 L990 160 L1010 230 L990 320 L900 380 L760 420 L600 440 L420 440 L280 420 L170 380 L100 310 L60 220 Z"
        fill="rgba(34,211,238,0.04)"
        stroke="#1a2542"
        strokeWidth={1.5}
      />

      {/* Alaska inset frame */}
      <g>
        <rect
          x={ALASKA_X - 8}
          y={ALASKA_Y - 14}
          width={ALASKA_W + 16}
          height={ALASKA_H + 22}
          fill="rgba(7,11,20,0.6)"
          stroke="#1a2542"
          strokeWidth={1}
          rx={4}
        />
        <text
          x={ALASKA_X}
          y={ALASKA_Y - 2}
          fontSize={9}
          fill="#64748b"
          fontFamily="JetBrains Mono, monospace"
        >
          ALASKA INSET
        </text>
        <path
          d={`M${ALASKA_X + 10} ${ALASKA_Y + 70} L${ALASKA_X + 60} ${ALASKA_Y + 35} L${ALASKA_X + 110} ${ALASKA_Y + 30} L${ALASKA_X + 170} ${ALASKA_Y + 50} L${ALASKA_X + 180} ${ALASKA_Y + 80} L${ALASKA_X + 130} ${ALASKA_Y + 100} L${ALASKA_X + 70} ${ALASKA_Y + 100} Z`}
          fill="rgba(34,211,238,0.04)"
          stroke="#1a2542"
        />
      </g>

      {/* Edges (drawn under nodes) */}
      {EDGES.map((e) => {
        const a = positionOf(e.from);
        const b = positionOf(e.to);
        const color = MODE_COLOR[e.mode];
        const thickness = 1 + Math.min(5, e.flowKbpd / 80);
        const opacity = scenario === 'reroute' && e.status !== 'ok' ? 0.95 : 0.7;
        const dash = e.mode === 'rail' ? '4 3' : e.mode === 'marine' ? '2 3' : undefined;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - 16;
        return (
          <g key={e.id}>
            <path
              d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`}
              fill="none"
              stroke={color}
              strokeOpacity={opacity * 0.45}
              strokeWidth={thickness + 4}
            />
            <path
              d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`}
              fill="none"
              stroke={color}
              strokeOpacity={opacity}
              strokeWidth={thickness}
              strokeDasharray={dash}
              cursor="pointer"
              onClick={() => onEdgeClick(e)}
            >
              <title>
                {`${e.mode.toUpperCase()} · ${e.flowKbpd}/${e.capacityKbpd} kbpd · $${e.costUsdPerBbl.toFixed(2)}/bbl · ${e.status}`}
              </title>
            </path>
            {/* Status pip on edges with a flag */}
            {e.status !== 'ok' && (
              <circle
                cx={mx}
                cy={my + 8}
                r={4}
                fill={STATUS_COLOR[e.status]}
                stroke="#0b1220"
                strokeWidth={1.2}
              />
            )}
          </g>
        );
      })}

      {/* Supply nodes (basins / docks / rail terms) */}
      {SUPPLY_NODES.map((n) => {
        const p = supplyPos.get(n.id)!;
        const fill =
          n.kind === 'basin' ? '#fbbf24' : n.kind === 'marine' ? '#22d3ee' : '#a855f7';
        return (
          <g key={n.id}>
            <rect
              x={p.x - 8}
              y={p.y - 8}
              width={16}
              height={16}
              fill={`${fill}1f`}
              stroke={fill}
              strokeWidth={1.5}
              rx={2}
            />
            <text
              x={p.x}
              y={p.y - 12}
              fontSize={9}
              fill={fill}
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
            >
              {n.short}
            </text>
          </g>
        );
      })}

      {/* Refineries */}
      {SITES.map((s) => {
        const p = sitePos.get(s.id)!;
        const tone = TONE_COLOR[s.tone];
        const r = 8 + Math.min(7, s.capacityKbpd / 90);
        return (
          <g
            key={s.id}
            onClick={() => onSiteClick(s)}
            cursor="pointer"
            style={{ pointerEvents: 'all' }}
          >
            {/* outer ring */}
            <circle
              cx={p.x}
              cy={p.y}
              r={r + 4}
              fill="none"
              stroke={tone}
              strokeOpacity={0.45}
              strokeWidth={1.5}
            />
            {/* core */}
            <circle
              cx={p.x}
              cy={p.y}
              r={r}
              fill={`${tone}33`}
              stroke={tone}
              strokeWidth={1.6}
            />
            {/* short label */}
            <text
              x={p.x}
              y={p.y + 3}
              fontSize={10}
              fill="#0b1220"
              fontFamily="JetBrains Mono, monospace"
              fontWeight={700}
              textAnchor="middle"
            >
              {s.short}
            </text>
            {/* recommendation flag */}
            {s.recommendation && (
              <circle
                cx={p.x + r}
                cy={p.y - r}
                r={4}
                fill="#fbbf24"
                stroke="#0b1220"
                strokeWidth={1.2}
              >
                <title>{s.recommendation.description}</title>
              </circle>
            )}
            <title>
              {`${s.name} · ${s.capacityKbpd} kbpd · ${s.daysCover.toFixed(1)} d cover`}
            </title>
          </g>
        );
      })}
    </svg>
  );
}

// =============================================================================
// Site popup — variable source detail per refinery
// =============================================================================

function SitePopup({ site, onClose }: { site: SiteNode; onClose: () => void }) {
  return (
    <PopupShell
      title={`${site.name} — ${site.state}`}
      subtitle={`${site.capacityKbpd} kbpd capacity · ${site.daysCover.toFixed(1)} days of cover`}
      onClose={onClose}
      tone={site.tone}
    >
      {/* Slate composition pie + cover bar */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            Days of cover
          </div>
          <CoverBar days={site.daysCover} />
        </div>
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            Slate composition
          </div>
          <SlatePie slate={site.slate} />
        </div>
      </div>

      {/* Inbound */}
      <div className="mt-4">
        <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          Inbound (next 30d)
        </div>
        <ul className="divide-y divide-ink-800 rounded-md border border-ink-800 bg-ink-950/40 text-[11px]">
          {site.inbound.map((s, i) => (
            <li key={i} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
              <span className="font-mono text-slate-400">{s.eta}</span>
              <span className="flex-1 text-slate-200">
                <span className="font-semibold">{s.grade}</span>{' '}
                <span className="text-slate-500">· {s.kbbl.toLocaleString()} kbbl</span>
              </span>
              <span
                className="rounded-full border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider"
                style={{ borderColor: `${MODE_COLOR[s.mode]}66`, color: MODE_COLOR[s.mode] }}
              >
                {s.mode}
              </span>
              <span className="text-[10px] text-slate-500">{s.source}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Recommendation */}
      {site.recommendation && (
        <div className="mt-4 rounded-md border border-amber-400/30 bg-amber-400/10 p-2.5 text-[11.5px] leading-snug text-amber-100">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
            <Sparkles className="h-3 w-3" />
            Stochastic recommendation
          </div>
          {site.recommendation.description}
          <div className="mt-1 flex items-center gap-3 font-mono text-[11px]">
            <span className="text-emerald-300">
              +${(site.recommendation.upliftUsdPerDay / 1_000).toFixed(1)}k/d
            </span>
            <span className="text-slate-400">
              conf {site.recommendation.confidencePct}%
            </span>
          </div>
        </div>
      )}
    </PopupShell>
  );
}

function CoverBar({ days }: { days: number }) {
  const pct = Math.min(1, days / 14);
  const tone = days < 5 ? '#ef4444' : days < 6.5 ? '#fbbf24' : '#34d399';
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-2xl text-white">{days.toFixed(1)}</span>
        <span className="text-[10px] text-slate-500">14-day target</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink-900">
        <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, background: tone }} />
      </div>
      <div className="mt-1 flex justify-between text-[9px] text-slate-600">
        <span>0d</span>
        <span>5d watch</span>
        <span>14d</span>
      </div>
    </div>
  );
}

function SlatePie({ slate }: { slate: SiteNode['slate'] }) {
  const R = 38;
  const cx = 60;
  const cy = 48;
  let acc = 0;
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 120 96" width="120" height="96">
        {slate.map((s) => {
          const start = (acc / 100) * Math.PI * 2 - Math.PI / 2;
          acc += s.pct;
          const end = (acc / 100) * Math.PI * 2 - Math.PI / 2;
          const large = end - start > Math.PI ? 1 : 0;
          const x0 = cx + R * Math.cos(start);
          const y0 = cy + R * Math.sin(start);
          const x1 = cx + R * Math.cos(end);
          const y1 = cy + R * Math.sin(end);
          return (
            <path
              key={s.grade}
              d={`M${cx} ${cy} L${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`}
              fill={s.color}
              fillOpacity={0.85}
              stroke="#0b1220"
              strokeWidth={1}
            />
          );
        })}
      </svg>
      <ul className="flex flex-1 flex-col gap-0.5 text-[10px]">
        {slate.map((s) => (
          <li key={s.grade} className="flex items-center justify-between gap-2 text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
              {s.grade}
            </span>
            <span className="font-mono text-slate-400">{s.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// =============================================================================
// Edge popup — pipeline / marine / rail detail
// =============================================================================

function EdgePopup({ edge, onClose }: { edge: Edge; onClose: () => void }) {
  const utilPct = Math.round((edge.flowKbpd / edge.capacityKbpd) * 100);
  const fromName =
    SITES.find((s) => s.id === edge.from)?.name ??
    SUPPLY_NODES.find((s) => s.id === edge.from)?.name ??
    edge.from;
  const toName =
    SITES.find((s) => s.id === edge.to)?.name ??
    SUPPLY_NODES.find((s) => s.id === edge.to)?.name ??
    edge.to;
  return (
    <PopupShell
      title={`${fromName} → ${toName}`}
      subtitle={`${edge.mode.toUpperCase()} · ${edge.capacityKbpd} kbpd capacity`}
      onClose={onClose}
      tone={edge.status === 'ok' ? 'ok' : edge.status === 'outage' ? 'danger' : 'warn'}
    >
      <div className="grid grid-cols-2 gap-3 text-[11.5px]">
        <Stat label="Flow" value={`${edge.flowKbpd} kbpd`} subtone="ok" />
        <Stat
          label="Utilisation"
          value={`${utilPct}%`}
          subtone={utilPct > 90 ? 'warn' : 'ok'}
        />
        <Stat
          label="Tariff"
          value={`$${edge.costUsdPerBbl.toFixed(2)}/bbl`}
          subtone="neutral"
        />
        <Stat
          label="Status"
          value={edge.status.toUpperCase()}
          subtone={edge.status === 'ok' ? 'ok' : edge.status === 'outage' ? 'danger' : 'warn'}
        />
      </div>

      {/* utilisation bar */}
      <div className="mt-3">
        <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          Capacity utilisation
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-ink-900">
          <div
            className="h-full rounded-full"
            style={{
              width: `${utilPct}%`,
              background: utilPct > 90 ? '#fbbf24' : '#22d3ee',
            }}
          />
        </div>
      </div>

      {edge.notes && (
        <div className="mt-3 rounded-md border border-ink-700 bg-ink-950/50 p-2 text-[11px] text-slate-300">
          <div className="mb-0.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
            <AlertTriangle className="h-3 w-3" /> Operational note
          </div>
          {edge.notes}
        </div>
      )}
    </PopupShell>
  );
}

function Stat({
  label,
  value,
  subtone,
}: {
  label: string;
  value: string;
  subtone: 'ok' | 'warn' | 'danger' | 'neutral';
}) {
  const color =
    subtone === 'ok'
      ? '#34d399'
      : subtone === 'warn'
      ? '#fbbf24'
      : subtone === 'danger'
      ? '#ef4444'
      : '#cbd5e1';
  return (
    <div className="rounded-md border border-ink-700 bg-ink-950/50 p-2">
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-0.5 font-mono text-base" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

// =============================================================================
// Popup shell
// =============================================================================

function PopupShell({
  title,
  subtitle,
  onClose,
  tone,
  children,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
  tone: 'ok' | 'warn' | 'danger';
  children: React.ReactNode;
}) {
  const toneColor = tone === 'ok' ? '#34d399' : tone === 'warn' ? '#fbbf24' : '#ef4444';
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="pointer-events-auto fixed bottom-6 right-6 z-[1200] w-[380px] max-w-[calc(100vw-3rem)] rounded-xl border bg-ink-900/95 p-4 shadow-[0_18px_40px_rgba(0,0,0,0.55)] backdrop-blur"
      style={{ borderColor: `${toneColor}66` }}
    >
      <header className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: toneColor }}>
            Cross-refinery detail
          </div>
          <div className="truncate text-sm font-semibold text-white">{title}</div>
          <div className="truncate text-[11px] text-slate-500">{subtitle}</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          title="Close"
          className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-md border border-ink-700 bg-ink-950/60 text-slate-300 transition hover:border-rose-400/50 hover:text-rose-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </header>
      {children}
    </div>
  );
}

// =============================================================================
// Smaller blocks
// =============================================================================

function ScenarioToggle({
  scenario,
  onChange,
}: {
  scenario: 'plan' | 'reroute';
  onChange: (s: 'plan' | 'reroute') => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-md border border-ink-700 bg-ink-950/40 p-0.5">
      {(['plan', 'reroute'] as const).map((s) => {
        const active = s === scenario;
        return (
          <button
            key={s}
            type="button"
            onClick={() => onChange(s)}
            className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider transition ${
              active ? 'bg-amber-400/20 text-amber-200' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {s === 'plan' ? 'Current plan' : 'Reroute proposal'}
          </button>
        );
      })}
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
      {(['pipeline', 'marine', 'rail'] as Mode[]).map((m) => (
        <span key={m} className="inline-flex items-center gap-1">
          <span className="inline-block h-1 w-5" style={{ background: MODE_COLOR[m] }} />
          <span className="capitalize">{m}</span>
        </span>
      ))}
      <span className="ml-1 inline-flex items-center gap-1">
        <span className="inline-block h-2 w-2 rounded-full bg-amber-300" />
        recommendation
      </span>
    </div>
  );
}

function KpiStrip({ kpis }: { kpis: ReturnType<typeof computeKpis> }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => {
        const tone =
          k.tone === 'ok'
            ? 'text-emerald-300 border-emerald-400/30'
            : k.tone === 'warn'
            ? 'text-amber-300 border-amber-400/30'
            : k.tone === 'danger'
            ? 'text-rose-300 border-rose-400/30'
            : 'text-slate-200 border-ink-700';
        return (
          <div key={k.key} className={`rounded-xl border bg-ink-900/60 p-3 ${tone}`}>
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
              {k.label}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-xl text-white">{k.value}</span>
              {k.unit && <span className="text-[10px] text-slate-400">{k.unit}</span>}
            </div>
            {k.hint && <div className="mt-1 text-[10px] text-slate-500">{k.hint}</div>}
          </div>
        );
      })}
    </div>
  );
}

function ModeCostBars({ rows }: { rows: ReturnType<typeof modeCostBreakdown> }) {
  const max = Math.max(...rows.map((r) => r.spendUsdPerDay), 1);
  return (
    <div className="space-y-3">
      {rows.map((r) => {
        const utilPct = Math.round((r.flowKbpd / r.capacityKbpd) * 100);
        const w = (r.spendUsdPerDay / max) * 100;
        return (
          <div key={r.mode}>
            <div className="mb-1 flex items-baseline justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-semibold capitalize text-slate-200">
                <span className="h-2 w-3 rounded-sm" style={{ background: MODE_COLOR[r.mode] }} />
                {r.mode}
              </span>
              <span className="font-mono text-slate-400">
                ${(r.spendUsdPerDay / 1_000_000).toFixed(2)}M/d ·{' '}
                <span className="text-slate-300">{r.flowKbpd.toLocaleString()}</span> /{' '}
                {r.capacityKbpd.toLocaleString()} kbpd ({utilPct}%)
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-md bg-ink-950/60">
              <div
                className="h-full"
                style={{ width: `${w}%`, background: MODE_COLOR[r.mode], opacity: 0.6 }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RerouteQueue() {
  const recos = SITES.filter((s) => s.recommendation).map((s) => ({ site: s, reco: s.recommendation! }));
  return (
    <ul className="space-y-2">
      {recos.map(({ site, reco }) => (
        <li
          key={site.id}
          className="rounded-lg border border-ink-700 bg-ink-950/40 p-2.5 text-[11.5px]"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-semibold text-slate-100">{site.name}</span>
            <span className="font-mono text-emerald-300">
              +${(reco.upliftUsdPerDay / 1_000).toFixed(1)}k/d
            </span>
          </div>
          <div className="mt-1 leading-snug text-slate-400">{reco.description}</div>
          <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
            <Activity className="h-3 w-3" />
            confidence {reco.confidencePct}%
          </div>
        </li>
      ))}
      {recos.length === 0 && (
        <li className="rounded-lg border border-dashed border-ink-700 p-3 text-[11px] text-slate-500">
          No reroute opportunities currently above the materiality threshold.
        </li>
      )}
    </ul>
  );
}
