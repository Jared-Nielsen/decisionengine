import { useCallback, useMemo, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
  type Edge,
  type Node,
  type NodeMouseHandler,
  type EdgeMouseHandler,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Pause, Play } from 'lucide-react';
import { useReferenceManifest } from './useReferenceManifest';
import {
  DATA_SOURCE_NODE_TYPES,
  CATEGORY_STYLES,
} from './dataSources/nodes';
import { LiveFeedProvider, useLiveFeed } from './dataSources/LiveFeedContext';
import { SidePanel, type SidePanelSelection } from './dataSources/SidePanel';
import { aggregateThroughput, formatBytes, formatHz, formatNumber } from './dataSources/format';
import type { DataEdgeSpec, DataSourceSpec } from '@/projects/reference-types';

export function DataSourcesPage() {
  const { manifest } = useReferenceManifest();
  const graph = manifest.dataSources;

  return (
    <LiveFeedProvider nodes={graph.nodes}>
      <DataSourcesPageInner />
    </LiveFeedProvider>
  );
}

function DataSourcesPageInner() {
  const { manifest } = useReferenceManifest();
  const graph = manifest.dataSources;

  const [selection, setSelection] = useState<SidePanelSelection | null>(null);

  const nodesById = useMemo(() => {
    const map = new Map<string, DataSourceSpec>();
    for (const n of graph.nodes) map.set(n.id, n);
    return map;
  }, [graph.nodes]);

  // ─────────── React Flow data ───────────
  const flowNodes = useMemo<Node[]>(
    () =>
      graph.nodes.map((spec) => ({
        id: spec.id,
        type: 'dataSource',
        position: spec.position,
        data: { spec },
      })),
    [graph.nodes],
  );

  const flowEdges = useMemo<Edge[]>(() => {
    const out: Edge[] = [];
    for (const e of graph.edges) {
      const src = nodesById.get(e.source);
      const isLive = !!src?.generate;
      const stroke = isLive ? '#22d3ee' : '#475569';
      out.push({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: isLive,
        style: { stroke, strokeWidth: 1.4 },
        labelStyle: { fill: '#94a3b8', fontSize: 10 },
        labelBgStyle: { fill: '#0e1626' },
        labelBgPadding: [4, 2],
        markerEnd: { type: MarkerType.ArrowClosed, color: stroke, width: 14, height: 14 },
      });
    }
    return out;
  }, [graph.edges, nodesById]);

  // ─────────── handlers ───────────
  const handleNodeClick = useCallback<NodeMouseHandler>(
    (_, n) => {
      const spec = nodesById.get(n.id);
      if (spec) setSelection({ kind: 'node', node: spec });
    },
    [nodesById],
  );

  const handleEdgeClick = useCallback<EdgeMouseHandler>(
    (_, edge) => {
      const e = graph.edges.find((x) => x.id === edge.id);
      if (!e) return;
      const source = nodesById.get(e.source);
      const target = nodesById.get(e.target);
      if (!source || !target) return;
      setSelection({ kind: 'edge', edge: e, source, target });
    },
    [graph.edges, nodesById],
  );

  const handlePaneClick = useCallback(() => setSelection(null), []);

  // Categorise once for the summary strip + legend.
  const grouped = useMemo(() => groupNodes(graph.nodes), [graph.nodes]);

  return (
    <div className="flex h-[calc(100vh-9rem)] flex-col">
      <PageHeader />
      <SummaryStrip edges={graph.edges} grouped={grouped} />
      <Legend />
      <div className="mt-3 flex min-h-0 flex-1">
        <div className="panel relative min-h-0 flex-1 overflow-hidden">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={DATA_SOURCE_NODE_TYPES}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            onPaneClick={handlePaneClick}
            fitView
            fitViewOptions={{ padding: 0.15 }}
            proOptions={{ hideAttribution: true }}
            nodesDraggable
            nodesConnectable={false}
            minZoom={0.25}
            maxZoom={1.5}
          >
            <Background color="#1a2542" gap={22} />
            <Controls className="!bg-ink-900 !border-ink-700" showInteractive={false} />
          </ReactFlow>
        </div>
        <SidePanel selection={selection} onClose={() => setSelection(null)} />
      </div>
    </div>
  );
}

// ───────────────────────────── header ──────────────────────────────────────

function PageHeader() {
  const { enabled, setEnabled } = useLiveFeed();
  return (
    <header className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold text-white">Data Sources</h2>
        <p className="text-sm text-slate-400">
          End-to-end data plane: external feeds and config tables on the left,
          per-channel sensor streams in the middle, transforms and UI sinks on
          the right. Click any node or edge for details.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setEnabled(!enabled)}
        className={`btn ${
          enabled
            ? 'bg-accent-500 text-ink-950 hover:bg-accent-400'
            : 'border border-ink-700 bg-ink-850 text-slate-300 hover:bg-ink-800 hover:text-white'
        }`}
        aria-pressed={enabled}
      >
        {enabled ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        Live feed {enabled ? 'on' : 'off'}
      </button>
    </header>
  );
}

// ───────────────────────────── summary strip ──────────────────────────────

function SummaryStrip({
  edges,
  grouped,
}: {
  edges: DataEdgeSpec[];
  grouped: ReturnType<typeof groupNodes>;
}) {
  const { totalSamples } = useLiveFeed();
  const ingest = useMemo(
    () => aggregateThroughput([...grouped.sensor, ...grouped.external]),
    [grouped],
  );

  const cards = [
    { label: 'Sensors', value: formatNumber(grouped.sensor.length, 0), accent: CATEGORY_STYLES.sensor.border },
    { label: 'Transforms', value: formatNumber(grouped.transform.length, 0), accent: CATEGORY_STYLES.transform.border },
    { label: 'Sinks', value: formatNumber(grouped.sink.length, 0), accent: CATEGORY_STYLES.sink.border },
    { label: 'Edges', value: formatNumber(edges.length, 0), accent: '#94a3b8' },
    {
      label: 'Aggregate ingest',
      value: formatHz(ingest.recordsPerSec),
      accent: '#22d3ee',
    },
    {
      label: 'Bandwidth',
      value: formatBytes(ingest.bytesPerSec),
      accent: '#22d3ee',
    },
    {
      label: 'Records since open',
      value: formatNumber(totalSamples, 0),
      accent: '#a78bfa',
    },
  ];
  return (
    <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {cards.map((c) => (
        <div
          key={c.label}
          className="panel flex items-center gap-2 px-3 py-2"
          style={{ borderColor: c.accent + '55' }}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: c.accent }}
          />
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">{c.label}</div>
            <div className="truncate font-mono text-sm text-white">{c.value}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ───────────────────────────── legend ──────────────────────────────────────

const LEGEND_ENTRIES: { key: keyof typeof CATEGORY_STYLES; description: string }[] = [
  { key: 'external', description: 'External feed (SCADA, LIMS, OEM)' },
  { key: 'config', description: 'Config table (versioned in code)' },
  { key: 'sensor', description: 'Live sensor stream' },
  { key: 'transform', description: 'Pure-function transform' },
  { key: 'sink', description: 'UI surface / consumer' },
];

function Legend() {
  return (
    <div className="panel flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-1.5 text-[11px] text-slate-300">
      <span className="text-[10px] uppercase tracking-wider text-slate-500">Legend</span>
      {LEGEND_ENTRIES.map(({ key, description }) => {
        const s = CATEGORY_STYLES[key];
        const Icon = s.icon;
        return (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span
              className="grid h-4 w-4 place-items-center rounded-sm"
              style={{ background: s.badge, color: s.badgeFg }}
            >
              <Icon className="h-2.5 w-2.5" />
            </span>
            <span className="text-slate-200">{s.label}</span>
            <span className="text-slate-500">— {description}</span>
          </span>
        );
      })}
    </div>
  );
}

// ───────────────────────────── helpers ─────────────────────────────────────

function groupNodes(nodes: DataSourceSpec[]) {
  const out = {
    sensor: [] as DataSourceSpec[],
    external: [] as DataSourceSpec[],
    config: [] as DataSourceSpec[],
    transform: [] as DataSourceSpec[],
    sink: [] as DataSourceSpec[],
  };
  for (const n of nodes) out[n.category].push(n);
  return out;
}
