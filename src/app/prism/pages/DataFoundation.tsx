// =============================================================================
// Data Foundation — top-level prototype (rebuilt for the Reference framework).
//
// Grounded in the Silo 2 SRD ("Data Foundation & Integration"). All sections
// trace back to specific Silo 2 deliverables, and every clickable source /
// connector reference deep-links into the Reference slide-out via
// `useReference()` so the right-side panel + diagram + live stream are one
// coherent experience:
//
//   openNode(id)                  → Reference slide-out, source detail
//   openConnector(id)             → Reference slide-out, connector detail
//   openLiveStreamForNode(id)     → Reference slide-out, live stream
//   openLiveStreamForConnector(id)→ Reference slide-out, live stream
//   openDiagram()                 → Reference slide-out, full data diagram
//   openDataSources()             → Reference slide-out, sources list
//
// Lens consumer pills are real `<Link>`s into `/prism/intelligence/<slug>`.
// =============================================================================

import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Database,
  ExternalLink,
  FileText,
  GitBranch,
  Layers,
  Lock,
  Minus,
  Network,
  ScrollText,
  Search,
  ShieldCheck,
  Workflow,
  Zap,
} from 'lucide-react';
import { PageScaffold } from '../PageScaffold';
import { useReference } from '../reference/ReferenceContext';
import { findConnector, findDataSource } from '../reference/data-sources';
import { intelligenceNav, topLevelNav } from '../nav';
import {
  DAMA_DIMS,
  DATA_SOURCES,
  DOMAINS,
  INCIDENTS,
  KG_EDGES,
  KG_NODES,
  KIND_LABELS,
  KIND_ORDER,
  LATENCY_COLOR,
  LATENCY_LABELS,
  LENSES,
  PIPELINE_STAGES,
  ROLE_LABELS,
  ROLES,
  STATUS_COLOR,
  activeAccessRequests,
  buildCoverage,
  buildFlowHops,
  buildKpis,
  buildLatencyMatrix,
  buildQualityRows,
  buildSourceRows,
  type AccessGlyph,
  type Coverage,
  type CoverageRow,
  type DomainRow,
  type FlowHop,
  type Incident,
  type IncidentSeverity,
  type IncidentStatus,
  type KgEdge,
  type KgNode,
  type Kpi,
  type LatencyCell,
  type PipelineStage,
  type QualityFailure,
  type QualityRow,
  type SourceRow,
  type Status,
  type SystemKind,
} from './DataFoundation.data';
import type { DataSource } from '../reference/types';

// =============================================================================
// Lens / consumer-app routing helpers.
// =============================================================================

interface ConsumerLink {
  id: string;
  short: string;
  title: string;
  path: string;
}

/** Map every lens id → its actual `/prism/intelligence/<slug>` route. */
const LENS_PATH_BY_ID: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  intelligenceNav.forEach((cat) => cat.items.forEach((leaf) => (map[leaf.id] = leaf.path)));
  return map;
})();

const TOP_LEVEL_PATH_BY_ID: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  topLevelNav.forEach((leaf) => (map[leaf.id] = leaf.path));
  return map;
})();

function lensPath(lensId: string): string {
  return LENS_PATH_BY_ID[lensId] ?? `/prism/intelligence/${lensId}`;
}

/**
 * Heuristic: which intelligence lenses (or top-level views) consume a given
 * SystemKind? Drives the consumer-app pills shown on every source row.
 */
const KIND_CONSUMERS: Record<SystemKind, string[]> = {
  'pi-af':         ['digital-twin', 'energy-carbon', 'asset-reliability', 'process-safety', 'production-accounting'],
  'cognite-cdf':   ['digital-twin', 'asset-reliability', 'energy-carbon', 'yield-slate', 'model-explainability'],
  'sap-erp':       ['margin-intelligence', 'crude-scheduling', 'inventory-capital', 'production-accounting'],
  flowcal:         ['logistics-mplx', 'production-accounting', 'inventory-capital'],
  tips:            ['logistics-mplx', 'inventory-capital', 'production-accounting'],
  sirion:          ['feedstock-intelligence', 'crude-scheduling'],
  'argus-platts':  ['margin-intelligence', 'feedstock-intelligence', 'crude-scheduling', 'yield-slate'],
  'lab-lims':      ['blending-offsites', 'yield-slate', 'feedstock-intelligence'],
  apc:             ['digital-twin', 'process-safety', 'yield-slate', 'energy-carbon'],
  mes:             ['production-accounting', 'yield-slate', 'blending-offsites'],
  edw:             ['margin-intelligence', 'inventory-capital', 'model-explainability'],
  eventhubs:       ['digital-twin', 'process-safety', 'cybersecurity-ot', 'model-explainability'],
  'rest-api':      ['model-explainability', 'margin-intelligence', 'stochastic-optimizer'],
  other:           ['logistics-mplx', 'decarbonization'],
};

function consumersForKind(kind: SystemKind): ConsumerLink[] {
  const ids = KIND_CONSUMERS[kind] ?? [];
  return ids.map((id) => {
    if (LENS_PATH_BY_ID[id]) {
      const leaf = intelligenceNav.flatMap((c) => c.items).find((l) => l.id === id)!;
      return { id, short: leaf.title.split(' ')[0], title: leaf.title, path: leaf.path };
    }
    if (TOP_LEVEL_PATH_BY_ID[id]) {
      const leaf = topLevelNav.find((l) => l.id === id)!;
      return { id, short: leaf.title.split(' ')[0], title: leaf.title, path: leaf.path };
    }
    return { id, short: id, title: id, path: `/prism/${id}` };
  });
}

/** Heuristic: which KG entity types are populated by which SystemKinds. */
const KIND_ENTITIES: Record<SystemKind, string[]> = {
  'pi-af':        ['sensor', 'time-series', 'equipment'],
  'cognite-cdf':  ['equipment', 'unit', 'refinery', 'sensor', 'time-series', 'event'],
  'sap-erp':      ['contract', 'supplier', 'customer', 'product-lift'],
  flowcal:        ['product-lift', 'crude-cargo'],
  tips:           ['product-lift', 'customer'],
  sirion:         ['contract', 'supplier', 'customer'],
  'argus-platts': ['crude-cargo', 'product-lift'],
  'lab-lims':     ['lab-sample', 'cert', 'spec'],
  apc:            ['controller', 'sensor', 'event'],
  mes:            ['batch', 'event', 'unit'],
  edw:            ['batch', 'product-lift', 'crude-cargo'],
  eventhubs:      ['event', 'time-series'],
  'rest-api':     ['event'],
  other:          ['crude-cargo', 'product-lift'],
};

function sourcesPopulatingEntity(entityId: string): DataSource[] {
  return DATA_SOURCES.filter((s) => (KIND_ENTITIES[s.kind] ?? []).includes(entityId));
}

// =============================================================================
// Page entry
// =============================================================================

export function DataFoundation() {
  const kpis = useMemo(() => buildKpis(), []);
  const sources = useMemo(() => buildSourceRows(), []);
  const flowHops = useMemo(() => buildFlowHops(), []);
  const latency = useMemo(() => buildLatencyMatrix(), []);
  const quality = useMemo(() => buildQualityRows(), []);
  const coverage = useMemo(() => buildCoverage(), []);
  const accessRequests = useMemo(() => activeAccessRequests(), []);

  return (
    <PageScaffold
      title="Data Foundation"
      subtitle="The unified data fabric — sources, knowledge graph, ingestion blueprint, quality & governance, integration health."
    >
      <div className="space-y-4">
        <KpiStrip items={kpis} />

        <SourceInventoryPanel rows={sources} />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <KgSchemaPanel nodes={KG_NODES} edges={KG_EDGES} />
          </div>
          <PipelinePanel stages={PIPELINE_STAGES} />
        </div>

        <FlowDiagramPanel hops={flowHops} />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <LatencyMapPanel cells={latency} />
          </div>
          <QualityPanel rows={quality.rows} watchlist={quality.watchlist} />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <GovernancePanel domains={DOMAINS} accessRequests={accessRequests} />
          </div>
          <IncidentsPanel incidents={INCIDENTS} />
        </div>

        <CoverageRibbon rows={coverage} />
      </div>
    </PageScaffold>
  );
}

// =============================================================================
// Shared UI primitives
// =============================================================================

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  right,
  action,
}: {
  icon: typeof Database;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  action?: { label: string; onClick: () => void; icon?: typeof ExternalLink };
}) {
  const ActionIcon = action?.icon ?? ExternalLink;
  return (
    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
      <div>
        <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
          <Icon className="h-3.5 w-3.5 text-amber-400" /> {title}
        </div>
        {subtitle && <div className="text-[11px] text-slate-500">{subtitle}</div>}
      </div>
      <div className="flex items-center gap-2">
        {right}
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-amber-200 transition hover:border-amber-400/60 hover:bg-amber-400/20"
            title="Open in Reference"
          >
            <ActionIcon className="h-3 w-3" />
            {action.label}
          </button>
        )}
      </div>
    </div>
  );
}

function ConsumerPills({ kind }: { kind: SystemKind }) {
  const consumers = consumersForKind(kind);
  if (consumers.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {consumers.map((c) => (
        <Link
          key={c.id}
          to={c.path}
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 rounded-full border border-accent-400/30 bg-accent-400/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-accent-200 transition hover:border-accent-400/60 hover:bg-accent-400/20"
          title={`Open ${c.title}`}
        >
          {c.short}
        </Link>
      ))}
    </div>
  );
}

// =============================================================================
// 1. KPI STRIP
// =============================================================================

function KpiStrip({ items }: { items: Kpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {items.map((k) => (
        <KpiCard key={k.key} k={k} />
      ))}
    </div>
  );
}

function KpiCard({ k }: { k: Kpi }) {
  const Icon =
    k.icon === 'database'
      ? Database
      : k.icon === 'activity'
      ? Activity
      : k.icon === 'network'
      ? Network
      : k.icon === 'gitbranch'
      ? GitBranch
      : k.icon === 'shield'
      ? ShieldCheck
      : Zap;

  const tone = STATUS_COLOR[k.status];
  const Trend = k.delta > 0.05 ? ArrowUpRight : k.delta < -0.05 ? ArrowDownRight : Minus;
  const trendColor =
    k.status === 'ok'
      ? 'text-emerald-300'
      : k.status === 'warn'
      ? 'text-amber-300'
      : k.status === 'danger'
      ? 'text-rose-300'
      : 'text-slate-400';

  const W = 100;
  const H = 28;
  const min = Math.min(...k.spark);
  const max = Math.max(...k.spark);
  const px = (i: number) => (i / (k.spark.length - 1)) * W;
  const py = (v: number) => H - ((v - min) / Math.max(1e-6, max - min)) * H;
  const path = k.spark
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`)
    .join(' ');

  return (
    <div className="panel panel-hover p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          <Icon className="h-3.5 w-3.5" style={{ color: tone }} />
          {k.label}
        </div>
        <span className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${trendColor}`}>
          <Trend className="h-3 w-3" />
          {k.delta > 0 ? '+' : ''}
          {k.delta.toFixed(1)}%
        </span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <div className="font-mono text-xl text-white">{k.value}</div>
        {k.unit && <div className="text-[11px] text-slate-400">{k.unit}</div>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-2 h-7 w-full">
        <path d={path} fill="none" stroke={tone} strokeWidth="1.4" opacity="0.9" />
      </svg>
    </div>
  );
}

// =============================================================================
// 2. SOURCE INVENTORY MATRIX (grouped by SystemKind)
// =============================================================================

function SourceInventoryPanel({ rows }: { rows: SourceRow[] }) {
  const { openDataSources, openNode, openLiveStreamForNode } = useReference();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filterKind, setFilterKind] = useState<SystemKind | 'all'>('all');
  const [search, setSearch] = useState('');

  const byKind = useMemo(() => {
    const m = new Map<SystemKind, SourceRow[]>();
    KIND_ORDER.forEach((k) => m.set(k, []));
    rows.forEach((r) => {
      const arr = m.get(r.source.kind);
      if (arr) arr.push(r);
    });
    return m;
  }, [rows]);

  const visibleKinds = filterKind === 'all' ? KIND_ORDER : [filterKind];
  const q = search.trim().toLowerCase();

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={Layers}
        title="Source inventory"
        subtitle={`${DATA_SOURCES.length} canonical sources · grouped by SystemKind · click a row to expand or open in Reference`}
        right={
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="filter sources…"
              className="w-44 rounded-md border border-ink-700 bg-ink-900/60 py-1 pl-6 pr-2 text-[11px] text-slate-200 placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
            />
          </div>
        }
        action={{ label: 'Open in Reference', onClick: openDataSources }}
      />

      <div className="mb-2 flex flex-wrap gap-1">
        <KindChip
          label="all"
          active={filterKind === 'all'}
          count={DATA_SOURCES.length}
          onClick={() => setFilterKind('all')}
        />
        {KIND_ORDER.map((k) => {
          const count = byKind.get(k)?.length ?? 0;
          if (count === 0) return null;
          return (
            <KindChip
              key={k}
              label={KIND_LABELS[k]}
              active={filterKind === k}
              count={count}
              onClick={() => setFilterKind(k)}
            />
          );
        })}
      </div>

      <div className="overflow-hidden rounded-md border border-ink-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-ink-900/80 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            <tr>
              <th className="px-3 py-2">Source</th>
              <th className="px-3 py-2">Vendor</th>
              <th className="px-3 py-2">Freshness</th>
              <th className="px-3 py-2">Top quality metric</th>
              <th className="px-3 py-2">Consumers</th>
              <th className="px-3 py-2 text-right">Cross-refs</th>
              <th className="px-3 py-2 text-right">Group</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-800/70">
            {visibleKinds.map((k) => {
              const group = (byKind.get(k) ?? []).filter(
                (r) =>
                  q === '' ||
                  r.source.name.toLowerCase().includes(q) ||
                  r.source.vendor.toLowerCase().includes(q) ||
                  r.source.id.toLowerCase().includes(q),
              );
              if (group.length === 0) return null;
              return (
                <KindGroup
                  key={k}
                  kind={k}
                  rows={group}
                  expanded={expanded}
                  onToggle={(id) => setExpanded(expanded === id ? null : id)}
                  onOpenReference={openNode}
                  onOpenLiveStream={openLiveStreamForNode}
                />
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function KindGroup({
  kind,
  rows,
  expanded,
  onToggle,
  onOpenReference,
  onOpenLiveStream,
}: {
  kind: SystemKind;
  rows: SourceRow[];
  expanded: string | null;
  onToggle: (id: string) => void;
  onOpenReference: (id: string) => void;
  onOpenLiveStream: (id: string) => void;
}) {
  return (
    <>
      <tr className="bg-ink-900/40">
        <td colSpan={7} className="px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-amber-300/80">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400" />
            {KIND_LABELS[kind]} · {rows.length}
          </span>
        </td>
      </tr>
      {rows.map((r) => {
        const isOpen = expanded === r.source.id;
        return (
          <SourceRowItem
            key={r.source.id}
            row={r}
            open={isOpen}
            onToggle={() => onToggle(r.source.id)}
            onOpenReference={() => onOpenReference(r.source.id)}
            onOpenLiveStream={() => onOpenLiveStream(r.source.id)}
          />
        );
      })}
    </>
  );
}

function KindChip({
  label,
  active,
  count,
  onClick,
}: {
  label: string;
  active: boolean;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] transition ${
        active
          ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
          : 'border-ink-700 bg-ink-900/60 text-slate-400 hover:border-ink-600 hover:text-slate-200'
      }`}
    >
      {label}
      <span className="font-mono text-[9px] text-slate-500">{count}</span>
    </button>
  );
}

function SourceRowItem({
  row,
  open,
  onToggle,
  onOpenReference,
  onOpenLiveStream,
}: {
  row: SourceRow;
  open: boolean;
  onToggle: () => void;
  onOpenReference: () => void;
  onOpenLiveStream: () => void;
}) {
  const tone = STATUS_COLOR[row.topMetric.tone] ?? STATUS_COLOR.neutral;
  return (
    <>
      <tr
        className={`cursor-pointer transition hover:bg-ink-800/40 ${open ? 'bg-ink-800/30' : ''}`}
        onClick={onToggle}
      >
        <td className="px-3 py-2 text-slate-100">
          <div className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: tone }} />
            {row.source.name}
          </div>
          <div className="mt-0.5 truncate text-[10px] text-slate-500">
            {row.source.description.slice(0, 110)}
            {row.source.description.length > 110 ? '…' : ''}
          </div>
        </td>
        <td className="px-3 py-2 text-slate-300">{row.source.vendor}</td>
        <td className="px-3 py-2 font-mono text-[11px] text-slate-300">{row.source.freshness}</td>
        <td className="px-3 py-2">
          <div className="flex flex-col">
            <span className="font-mono text-[11px]" style={{ color: tone }}>
              {row.topMetric.value}
            </span>
            <span className="text-[10px] text-slate-500">{row.topMetric.label}</span>
          </div>
        </td>
        <td className="px-3 py-2">
          <ConsumerPills kind={row.source.kind} />
        </td>
        <td className="px-3 py-2 text-right">
          <span className="inline-flex items-center gap-1 rounded border border-ink-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
            <GitBranch className="h-3 w-3 text-accent-400" />
            {row.integrationCount}
          </span>
        </td>
        <td className="px-3 py-2 text-right text-[10px] uppercase tracking-[0.16em] text-slate-500">
          {row.source.group ?? '—'}
        </td>
      </tr>
      {open && (
        <SourceRowExpanded
          row={row}
          onOpenReference={onOpenReference}
          onOpenLiveStream={onOpenLiveStream}
        />
      )}
    </>
  );
}

function SourceRowExpanded({
  row,
  onOpenReference,
  onOpenLiveStream,
}: {
  row: SourceRow;
  onOpenReference: () => void;
  onOpenLiveStream: () => void;
}) {
  const integrations = row.source.integrationDetails
    ? Object.entries(row.source.integrationDetails)
    : [];
  return (
    <tr>
      <td colSpan={7} className="border-t border-ink-800 bg-ink-950/60 px-3 py-3">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenReference();
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition hover:border-amber-400/60 hover:bg-amber-400/20"
          >
            <ExternalLink className="h-3 w-3" /> Open in Reference
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenLiveStream();
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-accent-400/40 bg-accent-400/10 px-2.5 py-1 text-[11px] font-medium text-accent-200 transition hover:border-accent-400/60 hover:bg-accent-400/20"
          >
            <Zap className="h-3 w-3" /> Live stream
          </button>
          <span className="ml-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            consumers:
          </span>
          <ConsumerPills kind={row.source.kind} />
        </div>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div>
            <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
              Description
            </div>
            <div className="mb-2 text-[11px] leading-relaxed text-slate-300">
              {row.source.description}
            </div>
            <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
              Sample payload
            </div>
            <pre className="max-h-56 overflow-auto rounded border border-ink-800 bg-ink-900/80 p-2 font-mono text-[10px] leading-relaxed text-slate-300">
              {row.source.jsonSample}
            </pre>
            <div className="mt-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">Schema</div>
            <div className="text-[11px] text-slate-300">{row.source.schema ?? '—'}</div>
          </div>
          <div>
            <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
              Integration cross-references
            </div>
            <div className="overflow-hidden rounded border border-ink-800">
              <table className="w-full text-[11px]">
                <thead className="bg-ink-900/80 text-[10px] uppercase tracking-[0.18em] text-slate-500">
                  <tr>
                    <th className="px-2 py-1 text-left">Target system</th>
                    <th className="px-2 py-1 text-left">Resource</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-800/70">
                  {integrations.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-2 py-2 text-[11px] italic text-slate-500">
                        No cross-references registered.
                      </td>
                    </tr>
                  )}
                  {integrations.map(([kind, det]) => (
                    <tr key={kind}>
                      <td className="px-2 py-1 align-top text-amber-200">
                        {KIND_LABELS[kind as SystemKind] ?? kind}
                      </td>
                      <td className="px-2 py-1 align-top text-slate-300">
                        <div className="font-mono text-[10px] text-slate-300">{det?.resource}</div>
                        {det?.notes && <div className="mt-0.5 text-[10px] text-slate-500">{det.notes}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
              Top quality metrics
            </div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {row.source.qualityMetrics.map((m, i) => {
                const t = STATUS_COLOR[(m.tone ?? 'neutral') as Status];
                return (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded bg-ink-900/60 px-2 py-1 text-[11px]"
                  >
                    <span className="text-slate-400">{m.label}</span>
                    <span className="font-mono" style={{ color: t }}>
                      {m.value}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </td>
    </tr>
  );
}

// =============================================================================
// 3. KNOWLEDGE-GRAPH SCHEMA VIEWER
// =============================================================================

function KgSchemaPanel({ nodes, edges }: { nodes: KgNode[]; edges: KgEdge[] }) {
  const { openDiagram, openNode } = useReference();
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const W = 800;
  const H = 400;

  const byId = new Map<string, KgNode>();
  nodes.forEach((n) => byId.set(n.id, n));

  const groupColor: Record<KgNode['group'], string> = {
    asset: '#fbbf24',
    measurement: '#22d3ee',
    commercial: '#a78bfa',
    governance: '#34d399',
  };

  const activeId = hoverId ?? selectedId;
  const activeNode = activeId ? byId.get(activeId) ?? null : null;
  const populating = selectedId ? sourcesPopulatingEntity(selectedId) : [];

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={Network}
        title="Knowledge-graph schema"
        subtitle={`${nodes.length} entity types · ${edges.length} relationships · click an entity to see populating sources`}
        right={
          <div className="flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.16em] text-slate-400">
            {(['asset', 'measurement', 'commercial', 'governance'] as KgNode['group'][]).map((g) => (
              <span key={g} className="inline-flex items-center gap-1">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ background: groupColor[g] }}
                />
                {g}
              </span>
            ))}
          </div>
        }
        action={{ label: 'Open diagram', onClick: openDiagram }}
      />

      <svg viewBox={`0 0 ${W} ${H}`} className="h-[400px] w-full">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />
        <defs>
          <marker
            id="kg-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 Z" fill="#475569" />
          </marker>
          <marker
            id="kg-arrow-hot"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 Z" fill="#fbbf24" />
          </marker>
        </defs>

        {edges.map((e, idx) => {
          const a = byId.get(e.from);
          const b = byId.get(e.to);
          if (!a || !b) return null;
          const isHot = activeId !== null && (activeId === e.from || activeId === e.to);
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2 - 12 - (idx % 3) * 4;
          const path = `M${a.x},${a.y} Q${midX},${midY} ${b.x},${b.y}`;
          return (
            <g key={`${e.from}-${e.to}-${idx}`} opacity={isHot ? 1 : 0.6}>
              <path
                d={path}
                stroke={isHot ? '#fbbf24' : '#3f4a6b'}
                strokeWidth={isHot ? 1.4 : 0.9}
                fill="none"
                markerEnd={isHot ? 'url(#kg-arrow-hot)' : 'url(#kg-arrow)'}
              />
              {isHot && (
                <text
                  x={midX}
                  y={midY - 2}
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {e.label}
                </text>
              )}
            </g>
          );
        })}

        {nodes.map((n) => {
          const isHover = hoverId === n.id;
          const isSelected = selectedId === n.id;
          return (
            <g
              key={n.id}
              transform={`translate(${n.x - 50}, ${n.y - 14})`}
              onMouseEnter={() => setHoverId(n.id)}
              onMouseLeave={() => setHoverId(null)}
              onClick={() => setSelectedId(isSelected ? null : n.id)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                width={100}
                height={28}
                rx={6}
                fill={isHover || isSelected ? 'rgba(15,23,42,0.95)' : 'rgba(15,23,42,0.78)'}
                stroke={groupColor[n.group]}
                strokeWidth={isSelected ? 2 : isHover ? 1.6 : 1}
              />
              <text
                x={50}
                y={18}
                textAnchor="middle"
                fontSize="11"
                fill={isHover || isSelected ? '#fff' : '#e2e8f0'}
                fontFamily="Inter, sans-serif"
              >
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 min-h-[2.25rem] rounded border border-ink-800 bg-ink-950/40 p-2 text-[11px] text-slate-300">
        {activeNode ? (
          <div className="space-y-2">
            <div>
              <span className="mr-2 inline-flex rounded border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber-200">
                {activeNode.label}
              </span>
              {activeNode.definition}
            </div>
            {selectedId && (
              <div>
                <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
                  Populated by ({populating.length})
                </div>
                {populating.length === 0 ? (
                  <span className="text-[11px] italic text-slate-500">
                    No registered sources populate this entity yet.
                  </span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {populating.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => openNode(s.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-accent-400/30 bg-accent-400/10 px-2 py-0.5 text-[10px] text-accent-200 transition hover:border-accent-400/60 hover:bg-accent-400/20"
                        title={`Open ${s.name} in Reference`}
                      >
                        <Database className="h-3 w-3" />
                        {s.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <span className="text-slate-500">
            Hover any entity for its definition. Click to pin and see which DATA_SOURCES populate
            it. Edges follow the SRD ontology — Refinery → Unit → Equipment → Sensor → TimeSeries —
            extended with commercial and governance subgraphs.
          </span>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// 4. REAL-TIME vs BATCH FLOW DIAGRAM
// =============================================================================

function FlowDiagramPanel({ hops }: { hops: FlowHop[] }) {
  const { openDiagram, openConnector, openNode } = useReference();
  const realTime = hops.filter((h) => h.realTime);
  const batch = hops.filter((h) => !h.realTime);

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={Workflow}
        title="Real-time vs batch flow"
        subtitle={`${hops.length} connectors · ${realTime.length} event-driven · ${batch.length} polled / batch · click any path to scope Reference to that connector`}
        right={
          <div className="flex gap-3 font-mono text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-3 rounded-sm bg-amber-400" /> real-time p95 1.2 s
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-3 rounded-sm bg-accent-400" /> batch p95 12 min
            </span>
          </div>
        }
        action={{ label: 'Open full diagram', onClick: openDiagram }}
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <FlowLane
          title="Real-time · event-driven"
          hops={realTime}
          color="#fbbf24"
          accent="#fde68a"
          arrowId="flow-arr-rt"
          onOpenConnector={openConnector}
          onOpenNode={openNode}
        />
        <FlowLane
          title="Batch · polled / scheduled"
          hops={batch}
          color="#22d3ee"
          accent="#67e8f9"
          arrowId="flow-arr-bt"
          onOpenConnector={openConnector}
          onOpenNode={openNode}
        />
      </div>
    </div>
  );
}

function FlowLane({
  title,
  hops,
  color,
  accent,
  arrowId,
  onOpenConnector,
  onOpenNode,
}: {
  title: string;
  hops: FlowHop[];
  color: string;
  accent: string;
  arrowId: string;
  onOpenConnector: (id: string) => void;
  onOpenNode: (id: string) => void;
}) {
  const W = 540;
  const rowH = 38;
  const visible = hops.slice(0, 14);
  const H = visible.length * rowH + 28;
  const xFrom = 130;
  const xTo = W - 130;

  return (
    <div className="rounded-md border border-ink-800 bg-ink-950/40 p-2">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-[0.18em]" style={{ color }}>
          {title}
        </span>
        <span className="font-mono text-[10px] text-slate-500">
          {hops.length} hops · showing {visible.length}
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0,0 L10,5 L0,10 Z" fill={accent} />
          </marker>
        </defs>

        {visible.map((h, i) => {
          const y = 18 + i * rowH;
          const fromConn = findConnector(h.id);
          return (
            <g key={h.id} transform={`translate(0, ${y})`}>
              <g
                onClick={() => fromConn && onOpenNode(fromConn.fromId)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={4}
                  y={-12}
                  width={xFrom - 8}
                  height={22}
                  rx={4}
                  fill="rgba(15,23,42,0.85)"
                  stroke={color}
                  strokeOpacity={0.5}
                />
                <text
                  x={xFrom / 2 + 2}
                  y={3}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="10"
                  fontFamily="Inter, sans-serif"
                >
                  {h.fromLabel.length > 22 ? `${h.fromLabel.slice(0, 21)}…` : h.fromLabel}
                </text>
                <text
                  x={xFrom / 2 + 2}
                  y={-15}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="7"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {KIND_LABELS[h.fromKind]}
                </text>
              </g>

              <g onClick={() => onOpenConnector(h.id)} style={{ cursor: 'pointer' }}>
                <path
                  d={`M${xFrom},0 C${xFrom + 70},0 ${xTo - 70},0 ${xTo},0`}
                  stroke={color}
                  strokeOpacity={0.55}
                  strokeWidth={1.4}
                  fill="none"
                  markerEnd={`url(#${arrowId})`}
                />
                <rect
                  x={(xFrom + xTo) / 2 - 28}
                  y={-9}
                  width={56}
                  height={18}
                  rx={3}
                  fill="rgba(7,11,20,0.85)"
                  stroke={color}
                  strokeOpacity={0.45}
                />
                <text
                  x={(xFrom + xTo) / 2}
                  y={3}
                  textAnchor="middle"
                  fontSize="9"
                  fill={accent}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatLatency(h.latencyMs)}
                </text>
                <text
                  x={(xFrom + xTo) / 2}
                  y={-12}
                  textAnchor="middle"
                  fontSize="7"
                  fill="#64748b"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {h.format} · {h.frequency.length > 18 ? `${h.frequency.slice(0, 17)}…` : h.frequency}
                </text>
              </g>

              <g
                onClick={() => fromConn && onOpenNode(fromConn.toId)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={xTo + 4}
                  y={-12}
                  width={W - xTo - 8}
                  height={22}
                  rx={4}
                  fill="rgba(15,23,42,0.85)"
                  stroke={color}
                  strokeOpacity={0.5}
                />
                <text
                  x={xTo + (W - xTo) / 2}
                  y={3}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="10"
                  fontFamily="Inter, sans-serif"
                >
                  {h.toLabel.length > 22 ? `${h.toLabel.slice(0, 21)}…` : h.toLabel}
                </text>
                <text
                  x={xTo + (W - xTo) / 2}
                  y={-15}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="7"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {KIND_LABELS[h.toKind]}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function formatLatency(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`;
  return `${Math.round(ms / 60_000)} min`;
}

// =============================================================================
// 5. LATENCY / CADENCE MAP
// =============================================================================

function LatencyMapPanel({ cells }: { cells: LatencyCell[] }) {
  const cellW = 38;
  const cellH = 22;
  const padL = 130;
  const padT = 64;
  const padB = 16;
  const padR = 12;
  const rows = KIND_ORDER;
  const cols = LENSES;
  const W = padL + cellW * cols.length + padR;
  const H = padT + cellH * rows.length + padB;

  const byKey = new Map<string, LatencyCell>();
  cells.forEach((c) => byKey.set(`${c.kind}|${c.lensId}`, c));

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={Activity}
        title="Latency / cadence map"
        subtitle="Source kind × consumer lens · cell shows refresh bucket · click to jump to lens"
        right={<LatencyLegend />}
      />

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="xMinYMid meet"
          className="w-full"
          style={{ minWidth: W * 0.7 }}
        >
          <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />

          {cols.map((l, i) => (
            <g key={l.id}>
              <line
                x1={padL + i * cellW + cellW / 2}
                x2={padL + i * cellW + cellW / 2}
                y1={padT}
                y2={padT + 4}
                stroke="#475569"
              />
              <a href={lensPath(l.id)}>
                <text
                  x={padL + i * cellW + cellW / 2}
                  y={padT - 8}
                  textAnchor="end"
                  transform={`rotate(-50, ${padL + i * cellW + cellW / 2}, ${padT - 8})`}
                  fontSize="10"
                  fill="#cbd5e1"
                  fontFamily="Inter, sans-serif"
                  style={{ cursor: 'pointer' }}
                >
                  {l.short}
                </text>
              </a>
            </g>
          ))}

          {rows.map((k, r) => (
            <g key={k}>
              <text
                x={padL - 8}
                y={padT + r * cellH + cellH / 2 + 3.5}
                textAnchor="end"
                fontSize="10"
                fill="#cbd5e1"
              >
                {KIND_LABELS[k]}
              </text>
              {cols.map((l, c) => {
                const cell = byKey.get(`${k}|${l.id}`);
                const x = padL + c * cellW + 2;
                const y = padT + r * cellH + 2;
                const w = cellW - 4;
                const h = cellH - 4;
                if (!cell || cell.bucket === null) {
                  return (
                    <rect
                      key={`${k}-${l.id}`}
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      rx={3}
                      fill="rgba(20,28,48,0.4)"
                      stroke="rgba(40,55,90,0.5)"
                      strokeDasharray="2 2"
                    />
                  );
                }
                const fill = LATENCY_COLOR[cell.bucket];
                return (
                  <a key={`${k}-${l.id}`} href={lensPath(l.id)}>
                    <g style={{ cursor: 'pointer' }}>
                      <rect x={x} y={y} width={w} height={h} rx={3} fill={fill} fillOpacity={0.85}>
                        <title>
                          {KIND_LABELS[k]} → {l.title}: {LATENCY_LABELS[cell.bucket]}
                        </title>
                      </rect>
                      <text
                        x={x + w / 2}
                        y={y + h / 2 + 3.5}
                        textAnchor="middle"
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                        fill="rgba(7,11,20,0.85)"
                      >
                        {LATENCY_LABELS[cell.bucket]}
                      </text>
                    </g>
                  </a>
                );
              })}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

function LatencyLegend() {
  const order = ['sub-sec', 'sec', 'min', 'hour', 'day'] as const;
  return (
    <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-slate-400">
      {order.map((b) => (
        <span key={b} className="inline-flex items-center gap-1">
          <span
            className="inline-block h-3 w-3 rounded-sm"
            style={{ background: LATENCY_COLOR[b] }}
          />
          {LATENCY_LABELS[b]}
        </span>
      ))}
      <span className="inline-flex items-center gap-1">
        <span className="inline-block h-3 w-3 rounded-sm border border-dashed border-slate-600 bg-ink-900" />
        none
      </span>
    </div>
  );
}

// =============================================================================
// 6. DATA-QUALITY SCORECARD
// =============================================================================

type QualitySortKey = 'overall' | 'name' | 'worst';

function QualityPanel({
  rows,
  watchlist,
}: {
  rows: QualityRow[];
  watchlist: QualityFailure[];
}) {
  const { openNode, openLiveStreamForNode } = useReference();
  const [sort, setSort] = useState<QualitySortKey>('overall');

  const sorted = useMemo(() => {
    const arr = [...rows];
    if (sort === 'name') arr.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'worst')
      arr.sort((a, b) => a.scores[a.worstDim] - b.scores[b.worstDim]);
    else arr.sort((a, b) => b.overall - a.overall);
    return arr;
  }, [rows, sort]);

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={ShieldCheck}
        title="DAMA quality scorecard"
        subtitle="DAMA dimensions · radial + bar combo · click a source to drill"
        right={
          <div className="flex gap-1 text-[10px] uppercase tracking-[0.16em]">
            <SortChip active={sort === 'overall'} onClick={() => setSort('overall')}>
              overall
            </SortChip>
            <SortChip active={sort === 'name'} onClick={() => setSort('name')}>
              name
            </SortChip>
            <SortChip active={sort === 'worst'} onClick={() => setSort('worst')}>
              worst
            </SortChip>
          </div>
        }
      />

      <div className="space-y-2">
        {sorted.map((r) => (
          <QualityRowItem
            key={r.sourceId}
            row={r}
            onOpen={() => openNode(r.sourceId)}
          />
        ))}
      </div>

      <div className="mt-3 rounded border border-rose-400/20 bg-rose-500/5 p-2">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-rose-300">
          <AlertTriangle className="h-3 w-3" /> Top-3 watchlist
        </div>
        <ul className="mt-1 space-y-1 text-[11px]">
          {watchlist.map((w, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-0.5 inline-block h-1.5 w-1.5 rounded-full bg-rose-400" />
              <span className="flex-1">
                <button
                  type="button"
                  onClick={() => openNode(w.sourceId)}
                  className="font-medium text-slate-200 underline-offset-2 transition hover:text-amber-200 hover:underline"
                >
                  {w.name}
                </button>
                <span className="ml-1 text-slate-500">·</span>
                <span className="ml-1 font-mono text-rose-300">
                  {w.dim} {w.score.toFixed(1)}
                </span>
                <button
                  type="button"
                  onClick={() => openLiveStreamForNode(w.sourceId)}
                  className="ml-2 inline-flex items-center gap-1 rounded border border-accent-400/30 bg-accent-400/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-accent-200 transition hover:border-accent-400/60"
                  title="Open live stream"
                >
                  <Zap className="h-2.5 w-2.5" /> live
                </button>
                <div className="text-[10px] text-slate-500">{w.detail}</div>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function QualityRowItem({ row, onOpen }: { row: QualityRow; onOpen: () => void }) {
  const overall = row.overall;
  const tone = overall >= 95 ? '#10b981' : overall >= 90 ? '#fbbf24' : '#f59e0b';
  const R = 22;
  const cx = R + 2;
  const cy = R + 2;
  const sides = DAMA_DIMS.length;

  const points = DAMA_DIMS.map((d, i) => {
    const a = -Math.PI / 2 + (i / sides) * Math.PI * 2;
    const r = (row.scores[d] / 100) * R;
    return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');

  const guideRing = (frac: number) => {
    const pts = DAMA_DIMS.map((_, i) => {
      const a = -Math.PI / 2 + (i / sides) * Math.PI * 2;
      const r = R * frac;
      return `${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`;
    }).join(' ');
    return pts;
  };

  return (
    <button
      type="button"
      onClick={onOpen}
      className="grid w-full grid-cols-12 items-center gap-2 rounded-md bg-ink-900/50 px-2 py-1.5 text-left transition hover:bg-ink-800/60"
      title="Open source in Reference"
    >
      <div className="col-span-4 truncate text-[11px] text-slate-200">{row.name}</div>
      <div className="col-span-2 flex items-center justify-center">
        <svg viewBox={`0 0 ${(R + 2) * 2} ${(R + 2) * 2}`} className="h-12 w-12">
          {[0.5, 0.75, 1].map((f) => (
            <polygon
              key={f}
              points={guideRing(f)}
              fill="none"
              stroke="#1a2542"
              strokeWidth={0.6}
              opacity={0.7}
            />
          ))}
          <polygon points={points} fill={tone} fillOpacity={0.22} stroke={tone} strokeWidth={1.1} />
        </svg>
      </div>
      <div className="col-span-5 grid grid-cols-5 gap-1">
        {DAMA_DIMS.map((d) => {
          const v = row.scores[d];
          const w = (v / 100) * 100;
          const dimTone = v >= 95 ? '#10b981' : v >= 90 ? '#fbbf24' : '#f59e0b';
          return (
            <div key={d} className="flex flex-col items-stretch gap-0.5">
              <div className="h-1.5 rounded bg-ink-800">
                <div
                  className="h-1.5 rounded"
                  style={{ width: `${w}%`, background: dimTone }}
                />
              </div>
              <span className="text-center text-[8px] uppercase tracking-[0.12em] text-slate-500">
                {d.slice(0, 4)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="col-span-1 text-right font-mono text-[12px]" style={{ color: tone }}>
        {overall.toFixed(1)}
      </div>
    </button>
  );
}

// =============================================================================
// 7. GOVERNANCE & ACCESS MATRIX
// =============================================================================

function GovernancePanel({
  domains,
  accessRequests,
}: {
  domains: DomainRow[];
  accessRequests: number;
}) {
  return (
    <div className="panel p-3">
      <SectionHeader
        icon={Lock}
        title="Governance & access matrix"
        subtitle="Data domain × role · least-privilege defaults"
        right={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
            <Activity className="h-3 w-3" /> {accessRequests} active access requests
          </span>
        }
      />

      <div className="overflow-hidden rounded-md border border-ink-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-ink-900/80 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            <tr>
              <th className="px-3 py-2">Domain</th>
              {ROLES.map((r) => (
                <th key={r} className="px-3 py-2 text-center">
                  {ROLE_LABELS[r]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-800/70">
            {domains.map((d) => (
              <tr key={d.id} className="hover:bg-ink-800/30">
                <td className="px-3 py-2">
                  <div className="text-slate-100">{d.label}</div>
                  <div className="text-[10px] text-slate-500">{d.description}</div>
                </td>
                {ROLES.map((r) => (
                  <td key={r} className="px-3 py-2 text-center">
                    <AccessIndicator glyph={d.access[r]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-[0.16em] text-slate-500">
        <AccessKey glyph="rw" label="read / write" />
        <AccessKey glyph="ro" label="read-only" />
        <AccessKey glyph="restricted" label="row-filtered" />
        <AccessKey glyph="denied" label="denied" />
      </div>
    </div>
  );
}

function AccessIndicator({ glyph }: { glyph: AccessGlyph }) {
  if (glyph === 'rw') {
    return (
      <span className="inline-flex h-5 w-7 items-center justify-center rounded border border-emerald-400/40 bg-emerald-400/10 font-mono text-[10px] uppercase tracking-wide text-emerald-300">
        R/W
      </span>
    );
  }
  if (glyph === 'ro') {
    return (
      <span className="inline-flex h-5 w-7 items-center justify-center rounded border border-accent-400/40 bg-accent-400/10 font-mono text-[10px] uppercase tracking-wide text-accent-300">
        RO
      </span>
    );
  }
  if (glyph === 'restricted') {
    return (
      <span className="inline-flex h-5 w-7 items-center justify-center rounded border border-amber-400/40 bg-amber-400/10 font-mono text-[10px] uppercase tracking-wide text-amber-300">
        RX
      </span>
    );
  }
  return (
    <span className="inline-flex h-5 w-7 items-center justify-center rounded border border-rose-500/40 bg-rose-500/10 font-mono text-[10px] uppercase tracking-wide text-rose-300">
      —
    </span>
  );
}

function AccessKey({ glyph, label }: { glyph: AccessGlyph; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <AccessIndicator glyph={glyph} />
      {label}
    </span>
  );
}

// =============================================================================
// 8. INGESTION ENRICHMENT PIPELINE
// =============================================================================

function PipelinePanel({ stages }: { stages: PipelineStage[] }) {
  const { openDataSources } = useReference();
  const [selected, setSelected] = useState<string>(stages[0].id);
  const W = 540;
  const H = 220;
  const colW = W / stages.length;
  const baseY = 110;

  const sel = stages.find((s) => s.id === selected) ?? stages[0];

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={Workflow}
        title="Ingestion enrichment pipeline"
        subtitle="Land → Validate → Contextualize → Enrich → Publish · click a stage for sample I/O"
        action={{ label: 'Open in Reference', onClick: openDataSources }}
      />

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="w-full">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />

        <line
          x1={colW / 2}
          x2={W - colW / 2}
          y1={baseY}
          y2={baseY}
          stroke="#3f4a6b"
          strokeWidth={1}
          strokeDasharray="4 5"
        />

        {stages.map((s, i) => {
          const x = colW * i + colW / 2;
          const isSel = s.id === selected;
          const errTone =
            s.errorRatePct < 0.1 ? '#10b981' : s.errorRatePct < 0.5 ? '#fbbf24' : '#f59e0b';
          return (
            <g
              key={s.id}
              transform={`translate(${x}, ${baseY})`}
              onClick={() => setSelected(s.id)}
              style={{ cursor: 'pointer' }}
            >
              <circle
                r={isSel ? 22 : 18}
                fill="rgba(15,23,42,0.95)"
                stroke={isSel ? '#fbbf24' : '#475569'}
                strokeWidth={isSel ? 2 : 1.2}
              />
              <text
                y={4}
                textAnchor="middle"
                fontSize="11"
                fill={isSel ? '#fde68a' : '#cbd5e1'}
                fontFamily="Inter, sans-serif"
              >
                {i + 1}
              </text>
              <text
                y={-32}
                textAnchor="middle"
                fontSize="11"
                fill={isSel ? '#fde68a' : '#cbd5e1'}
                fontWeight={isSel ? 600 : 400}
              >
                {s.label}
              </text>
              <text
                y={42}
                textAnchor="middle"
                fontSize="9"
                fill="#94a3b8"
                fontFamily="JetBrains Mono, monospace"
              >
                {s.runtimeMs} ms
              </text>
              <text
                y={56}
                textAnchor="middle"
                fontSize="9"
                fill={errTone}
                fontFamily="JetBrains Mono, monospace"
              >
                err {s.errorRatePct.toFixed(2)}%
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 rounded border border-ink-800 bg-ink-950/50 p-2">
        <div className="text-[10px] uppercase tracking-[0.18em] text-amber-300">{sel.label}</div>
        <div className="mb-2 text-[11px] text-slate-300">{sel.description}</div>
        <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
          <div>
            <div className="mb-0.5 text-[10px] uppercase tracking-wider text-slate-500">before</div>
            <pre className="overflow-x-auto rounded bg-ink-900/80 p-2 font-mono text-[10px] text-slate-300">
              {sel.before}
            </pre>
          </div>
          <div>
            <div className="mb-0.5 text-[10px] uppercase tracking-wider text-slate-500">after</div>
            <pre className="overflow-x-auto rounded bg-ink-900/80 p-2 font-mono text-[10px] text-emerald-200">
              {sel.after}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// 9. DATA INCIDENTS
// =============================================================================

type IncidentSortKey = 'severity' | 'opened' | 'status';

function IncidentsPanel({ incidents }: { incidents: Incident[] }) {
  const { openNode, openLiveStreamForNode } = useReference();
  const [sort, setSort] = useState<IncidentSortKey>('opened');

  const sorted = useMemo(() => {
    const arr = [...incidents];
    if (sort === 'severity') {
      const order: Record<IncidentSeverity, number> = { 'sev-1': 0, 'sev-2': 1, 'sev-3': 2 };
      arr.sort((a, b) => order[a.severity] - order[b.severity]);
    } else if (sort === 'status') {
      const order: Record<IncidentStatus, number> = {
        open: 0,
        mitigating: 1,
        monitoring: 2,
        resolved: 3,
      };
      arr.sort((a, b) => order[a.status] - order[b.status]);
    } else {
      arr.sort((a, b) => b.openedAt.localeCompare(a.openedAt));
    }
    return arr;
  }, [incidents, sort]);

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={ScrollText}
        title="Data incidents"
        subtitle={`Quality / availability / contextualisation log · ${incidents.length} entries`}
        right={
          <div className="flex gap-1 text-[10px] uppercase tracking-[0.16em]">
            <SortChip active={sort === 'opened'} onClick={() => setSort('opened')}>
              opened
            </SortChip>
            <SortChip active={sort === 'severity'} onClick={() => setSort('severity')}>
              severity
            </SortChip>
            <SortChip active={sort === 'status'} onClick={() => setSort('status')}>
              status
            </SortChip>
          </div>
        }
      />

      <div className="overflow-hidden rounded-md border border-ink-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-ink-900/80 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            <tr>
              <th className="px-2 py-2">Sev</th>
              <th className="px-2 py-2">Title</th>
              <th className="px-2 py-2">Status</th>
              <th className="px-2 py-2">Source</th>
              <th className="px-2 py-2">Opened</th>
              <th className="px-2 py-2">Owner</th>
              <th className="px-2 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-800/70">
            {sorted.map((inc) => {
              const sourceExists = !!findDataSource(inc.source);
              return (
                <tr key={inc.id} className="hover:bg-ink-800/30">
                  <td className="px-2 py-1.5">
                    <SeverityChip s={inc.severity} />
                  </td>
                  <td className="px-2 py-1.5">
                    <div className="text-slate-100">{inc.title}</div>
                    <div className="font-mono text-[10px] text-slate-500">{inc.id}</div>
                  </td>
                  <td className="px-2 py-1.5">
                    <StatusChip s={inc.status} />
                  </td>
                  <td className="px-2 py-1.5">
                    {sourceExists ? (
                      <button
                        type="button"
                        onClick={() => openNode(inc.source)}
                        className="font-mono text-[10px] text-accent-300 underline-offset-2 transition hover:text-amber-200 hover:underline"
                        title="Open source in Reference"
                      >
                        {inc.source}
                      </button>
                    ) : (
                      <span className="font-mono text-[10px] text-slate-500">{inc.source}</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 font-mono text-[10px] text-slate-400">
                    {inc.openedAt.slice(5, 16).replace('T', ' ')}
                  </td>
                  <td className="px-2 py-1.5 text-[11px] text-slate-300">{inc.owner}</td>
                  <td className="px-2 py-1.5 text-right">
                    {sourceExists && (
                      <button
                        type="button"
                        onClick={() => openLiveStreamForNode(inc.source)}
                        className="inline-flex items-center gap-1 rounded border border-accent-400/30 bg-accent-400/10 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.14em] text-accent-200 transition hover:border-accent-400/60"
                        title="Open live stream"
                      >
                        <Zap className="h-2.5 w-2.5" /> live
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SortChip({
  children,
  active,
  onClick,
}: {
  children: ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded border px-2 py-0.5 transition ${
        active
          ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
          : 'border-ink-700 bg-ink-900/60 text-slate-400 hover:text-slate-200'
      }`}
    >
      {children}
    </button>
  );
}

function SeverityChip({ s }: { s: IncidentSeverity }) {
  const map = {
    'sev-1': 'border-rose-500/40 bg-rose-500/10 text-rose-300',
    'sev-2': 'border-amber-400/40 bg-amber-400/10 text-amber-300',
    'sev-3': 'border-slate-500/40 bg-slate-500/10 text-slate-300',
  };
  return (
    <span
      className={`inline-flex rounded-full border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide ${map[s]}`}
    >
      {s.toUpperCase()}
    </span>
  );
}

function StatusChip({ s }: { s: IncidentStatus }) {
  const map: Record<IncidentStatus, string> = {
    open: 'text-rose-300',
    mitigating: 'text-amber-300',
    monitoring: 'text-accent-300',
    resolved: 'text-emerald-300',
  };
  return <span className={`text-[11px] capitalize ${map[s]}`}>{s}</span>;
}

// =============================================================================
// 10. COVERAGE RIBBON
// =============================================================================

function CoverageRibbon({ rows }: { rows: CoverageRow[] }) {
  const totals: Record<Coverage, number> = { full: 0, partial: 0, pending: 0 };
  rows.forEach((r) => (totals[r.status] += 1));

  const totalLenses = rows.length;
  const fullPct = (totals.full / totalLenses) * 100;
  const partialPct = (totals.partial / totalLenses) * 100;

  return (
    <div className="panel p-3">
      <SectionHeader
        icon={FileText}
        title="Coverage rollup"
        subtitle={`${totalLenses} consumer lenses · ${fullPct.toFixed(0)}% fully fed · ${partialPct.toFixed(
          0,
        )}% partial · click a lens to open it`}
        right={
          <div className="flex gap-3 font-mono text-[11px]">
            <span className="text-emerald-300">{totals.full} full</span>
            <span className="text-amber-300">{totals.partial} partial</span>
            <span className="text-rose-300">{totals.pending} pending</span>
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
        {rows.map((r) => (
          <CoverageCell key={r.lensId} row={r} />
        ))}
      </div>
    </div>
  );
}

function CoverageCell({ row }: { row: CoverageRow }) {
  const tone =
    row.status === 'full' ? '#10b981' : row.status === 'partial' ? '#fbbf24' : '#f87171';
  const pct = (row.feedsHealthy / row.feedsRequired) * 100;
  return (
    <Link
      to={lensPath(row.lensId)}
      className="block rounded-md border border-ink-800 bg-ink-900/50 p-2 transition hover:border-amber-400/40 hover:bg-ink-800/40"
      title={`Open ${row.title}`}
    >
      <div className="flex items-center justify-between">
        <span className="truncate text-[11px] text-slate-200">{row.short}</span>
        <span className="font-mono text-[10px]" style={{ color: tone }}>
          {row.feedsHealthy}/{row.feedsRequired}
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded bg-ink-800">
        <div className="h-1.5 rounded" style={{ width: `${pct}%`, background: tone }} />
      </div>
      <div
        className="mt-0.5 truncate text-[9px] uppercase tracking-[0.16em]"
        style={{ color: tone }}
      >
        {row.status}
      </div>
    </Link>
  );
}
