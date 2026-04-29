import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Edge,
  type EdgeMouseHandler,
  type Node,
  type NodeMouseHandler,
  type NodeChange,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Filter, RotateCcw } from 'lucide-react';
import {
  CDF_GRAPH,
  type CdfClusterId,
  type CdfClusterSpec,
  type CdfEdgeSpec,
  type CdfNodeSpec,
  type CdfRelevance,
} from './cdfMap/data';
import {
  CDF_NODE_TYPES,
  CLUSTER_STYLES,
  RELEVANCE_DOT,
  type CdfNodeData,
} from './cdfMap/nodes';
import { CdfSidePanel, type CdfSelection } from './cdfMap/SidePanel';
import {
  clearPositions,
  loadPositions,
  savePositions,
  type CdfNodePositions,
} from './cdfMap/persistence';

const EDGE_COLOR: Record<CdfEdgeSpec['kind'], string> = {
  'link-by-id': '#64748b',
  produces:     '#22d3ee',
  queries:      '#a78bfa',
};

const EDGE_KIND_LABEL: Record<CdfEdgeSpec['kind'], string> = {
  'link-by-id': 'link by id',
  produces:     'produces',
  queries:      'queries',
};

const RELEVANT_FILTERED: ReadonlySet<CdfRelevance> = new Set<CdfRelevance>(['high', 'medium']);

export function CdfMapPage() {
  return (
    <ReactFlowProvider>
      <CdfMapPageInner />
    </ReactFlowProvider>
  );
}

function buildAllNodes(
  positions: CdfNodePositions,
  resolveAppLinks: (spec: CdfNodeSpec) => string[],
): Node<CdfNodeData>[] {
  return CDF_GRAPH.nodes.map((spec) => {
    const isHeader = spec.id.startsWith('cluster.');
    const persisted = positions[spec.id];
    return {
      id: spec.id,
      type: isHeader ? 'cdfCluster' : 'cdfResource',
      position: persisted ?? spec.position,
      data: {
        spec,
        isHeader,
        appLinkHrefs: resolveAppLinks(spec),
      },
      selectable: !isHeader,
      draggable: true,
    };
  });
}

function CdfMapPageInner() {
  const location = useLocation();
  const projectId = useMemo(() => {
    const m = location.pathname.match(/^\/p\/([^/]+)/);
    return m?.[1] ?? '';
  }, [location.pathname]);

  const [selection, setSelection] = useState<CdfSelection | null>(null);
  const [activeClusters, setActiveClusters] = useState<Set<CdfClusterId>>(
    () => new Set(CDF_GRAPH.clusters.map((c) => c.id)),
  );
  const [showAll, setShowAll] = useState(false);

  const clustersById = useMemo(() => {
    const m = new Map<CdfClusterId, CdfClusterSpec>();
    for (const c of CDF_GRAPH.clusters) m.set(c.id, c);
    return m;
  }, []);

  const nodesById = useMemo(() => {
    const m = new Map<string, CdfNodeSpec>();
    for (const n of CDF_GRAPH.nodes) m.set(n.id, n);
    return m;
  }, []);

  const resolveAppLinks = useCallback(
    (spec: CdfNodeSpec) =>
      (spec.appLinks ?? []).map((l) =>
        projectId ? `/p/${projectId}/${l.to}` : `/${l.to}`,
      ),
    [projectId],
  );

  const initialNodes = useMemo(
    () => buildAllNodes(loadPositions(), resolveAppLinks),
    // resolveAppLinks depends only on projectId; initial-load only — subsequent appLink changes flow through the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [allNodes, setAllNodes, onNodesChangeBase] =
    useNodesState<CdfNodeData>(initialNodes);
  const { fitView } = useReactFlow();

  useEffect(() => {
    setAllNodes((prev) =>
      prev.map((n) => {
        const spec = nodesById.get(n.id);
        if (!spec) return n;
        return {
          ...n,
          data: { ...n.data, appLinkHrefs: resolveAppLinks(spec) },
        };
      }),
    );
  }, [nodesById, resolveAppLinks, setAllNodes]);

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChangeBase(changes);
      // drag-end only — avoid writing on every frame
      const shouldPersist = changes.some(
        (c) => c.type === 'position' && c.dragging === false,
      );
      if (!shouldPersist) return;
      setAllNodes((current) => {
        const snapshot: CdfNodePositions = {};
        for (const n of current) snapshot[n.id] = { x: n.position.x, y: n.position.y };
        savePositions(snapshot);
        return current;
      });
    },
    [onNodesChangeBase, setAllNodes],
  );

  const visibleNodeIds = useMemo(() => {
    const out = new Set<string>();
    for (const n of CDF_GRAPH.nodes) {
      if (!activeClusters.has(n.cluster)) continue;
      // Default scope is the D1 (Compressor PdM) engine — toggle off to see the full CDF surface.
      if (!showAll && !n.id.startsWith('cluster.') && !RELEVANT_FILTERED.has(n.relevantTo)) continue;
      out.add(n.id);
    }
    return out;
  }, [activeClusters, showAll]);

  const flowNodes = useMemo<Node<CdfNodeData>[]>(
    () => allNodes.filter((n) => visibleNodeIds.has(n.id)),
    [allNodes, visibleNodeIds],
  );

  const handleReset = useCallback(() => {
    clearPositions();
    setAllNodes((prev) =>
      prev.map((n) => {
        const spec = nodesById.get(n.id);
        if (!spec) return n;
        return { ...n, position: { ...spec.position } };
      }),
    );
    // defer to next tick so the new positions are committed before fitView measures
    window.setTimeout(() => fitView({ padding: 0.18 }), 0);
  }, [fitView, nodesById, setAllNodes]);

  const flowEdges = useMemo<Edge[]>(() => {
    const out: Edge[] = [];
    for (const e of CDF_GRAPH.edges) {
      if (!visibleNodeIds.has(e.source) || !visibleNodeIds.has(e.target)) continue;
      const stroke = EDGE_COLOR[e.kind];
      out.push({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: e.kind !== 'link-by-id',
        style: { stroke, strokeWidth: 1.4 },
        labelStyle: { fill: '#94a3b8', fontSize: 10 },
        labelBgStyle: { fill: '#0e1626' },
        labelBgPadding: [4, 2],
        markerEnd: { type: MarkerType.ArrowClosed, color: stroke, width: 14, height: 14 },
      });
    }
    return out;
  }, [visibleNodeIds]);

  const handleNodeClick = useCallback<NodeMouseHandler>(
    (_, n) => {
      const spec = nodesById.get(n.id);
      if (!spec) return;
      if (spec.id.startsWith('cluster.')) return;
      const cluster = clustersById.get(spec.cluster);
      if (!cluster) return;
      setSelection({
        kind: 'node',
        node: spec,
        cluster,
        appLinkHrefs: resolveAppLinks(spec),
      });
    },
    [clustersById, nodesById, resolveAppLinks],
  );

  const handleEdgeClick = useCallback<EdgeMouseHandler>(
    (_, edge) => {
      const e = CDF_GRAPH.edges.find((x) => x.id === edge.id);
      if (!e) return;
      const source = nodesById.get(e.source);
      const target = nodesById.get(e.target);
      if (!source || !target) return;
      setSelection({ kind: 'edge', edge: e, source, target });
    },
    [nodesById],
  );

  const handlePaneClick = useCallback(() => setSelection(null), []);

  const toggleCluster = useCallback((id: CdfClusterId) => {
    setActiveClusters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const stats = useMemo(() => computeStats(activeClusters, showAll), [activeClusters, showAll]);

  return (
    <div className="flex h-[calc(100vh-9rem)] flex-col">
      <PageHeader
        showAll={showAll}
        onToggleShowAll={() => setShowAll((v) => !v)}
        activeClusters={activeClusters}
        onToggleCluster={toggleCluster}
        onSetAllClusters={(v) =>
          setActiveClusters(v ? new Set(CDF_GRAPH.clusters.map((c) => c.id)) : new Set())
        }
        onResetLayout={handleReset}
      />
      <SummaryStrip stats={stats} />
      <Legend />
      <div className="mt-3 flex min-h-0 flex-1">
        <div className="panel relative min-h-0 flex-1 overflow-hidden">
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            onNodesChange={handleNodesChange}
            nodeTypes={CDF_NODE_TYPES}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            onPaneClick={handlePaneClick}
            fitView
            fitViewOptions={{ padding: 0.18 }}
            proOptions={{ hideAttribution: true }}
            nodesDraggable
            nodesConnectable={false}
            minZoom={0.15}
            maxZoom={1.5}
          >
            <Background color="#1a2542" gap={22} />
            <Controls className="!bg-ink-900 !border-ink-700" showInteractive={false} />
          </ReactFlow>
        </div>
        <CdfSidePanel selection={selection} onClose={() => setSelection(null)} />
      </div>
    </div>
  );
}

// ───────────────────────────── header ──────────────────────────────────────

function PageHeader({
  showAll,
  onToggleShowAll,
  activeClusters,
  onToggleCluster,
  onSetAllClusters,
  onResetLayout,
}: {
  showAll: boolean;
  onToggleShowAll: () => void;
  activeClusters: Set<CdfClusterId>;
  onToggleCluster: (id: CdfClusterId) => void;
  onSetAllClusters: (v: boolean) => void;
  onResetLayout: () => void;
}) {
  const allOn = activeClusters.size === CDF_GRAPH.clusters.length;
  return (
    <header className="mb-3 space-y-2">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Cognite CDF Map</h2>
          <p className="text-sm text-slate-400">
            Defaults to the D1 Compressor PdM scope (only CDF resources relevant to this
            engine). Toggle <span className="text-slate-200">Show all</span> to expose the
            full CDF surface — useful when planning future engines or integrations. Click a
            node to see endpoints and where it surfaces in this app.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetLayout}
            className="btn border border-ink-700 bg-ink-850 text-slate-300 hover:bg-ink-800 hover:text-white"
            title="Restore default node positions"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset layout
          </button>
          <button
            type="button"
            onClick={onToggleShowAll}
            className={`btn ${
              showAll
                ? 'bg-accent-500 text-ink-950 hover:bg-accent-400'
                : 'border border-ink-700 bg-ink-850 text-slate-300 hover:bg-ink-800 hover:text-white'
            }`}
            aria-pressed={showAll}
            title={showAll ? 'Showing all CDF resources' : 'Showing only D1-relevant resources'}
          >
            <Filter className="h-3.5 w-3.5" />
            {showAll ? 'Show all' : 'D1-relevant only'}
          </button>
        </div>
      </div>
      <div className="panel flex flex-wrap items-center gap-1.5 px-3 py-1.5">
        <span className="text-[10px] uppercase tracking-wider text-slate-500">Clusters</span>
        <button
          type="button"
          onClick={() => onSetAllClusters(!allOn)}
          className="pill border border-ink-700 bg-ink-850 text-[10px] text-slate-300 hover:bg-ink-800"
        >
          {allOn ? 'Hide all' : 'Show all'}
        </button>
        {CDF_GRAPH.clusters.map((c) => {
          const on = activeClusters.has(c.id);
          const style = CLUSTER_STYLES[c.id];
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onToggleCluster(c.id)}
              aria-pressed={on}
              className="pill text-[10px] transition-colors"
              style={{
                background: on ? style.badge : 'transparent',
                color: on ? style.badgeFg : '#94a3b8',
                border: `1px solid ${on ? style.border : '#334155'}`,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: style.border }}
              />
              {c.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}

// ───────────────────────────── summary strip ──────────────────────────────

interface Stats {
  perCluster: Record<CdfClusterId, { nodes: number; endpoints: number }>;
  totalNodes: number;
  totalEndpoints: number;
  d1RelevantCount: number;
}

function computeStats(activeClusters: Set<CdfClusterId>, showAll: boolean): Stats {
  const per = {} as Record<CdfClusterId, { nodes: number; endpoints: number }>;
  for (const c of CDF_GRAPH.clusters) per[c.id] = { nodes: 0, endpoints: 0 };
  let totalNodes = 0;
  let totalEndpoints = 0;
  let d1RelevantCount = 0;
  for (const n of CDF_GRAPH.nodes) {
    if (n.id.startsWith('cluster.')) continue;
    if (!activeClusters.has(n.cluster)) continue;
    if (!showAll && !RELEVANT_FILTERED.has(n.relevantTo)) continue;
    per[n.cluster].nodes += 1;
    per[n.cluster].endpoints += n.endpointCount;
    totalNodes += 1;
    totalEndpoints += n.endpointCount;
    if (RELEVANT_FILTERED.has(n.relevantTo)) d1RelevantCount += 1;
  }
  return { perCluster: per, totalNodes, totalEndpoints, d1RelevantCount };
}

function SummaryStrip({ stats }: { stats: Stats }) {
  const cards = [
    { label: 'Resources', value: String(stats.totalNodes), accent: '#94a3b8' },
    { label: 'Endpoints', value: String(stats.totalEndpoints), accent: '#22d3ee' },
    { label: 'D1-relevant', value: String(stats.d1RelevantCount), accent: '#22c55e' },
    { label: 'Clusters', value: String(CDF_GRAPH.clusters.length), accent: '#a78bfa' },
    { label: 'Edges', value: String(CDF_GRAPH.edges.length), accent: '#f59e0b' },
  ];
  const top = topClusters(stats);
  return (
    <div className="mb-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-8">
      {cards.map((c) => (
        <div
          key={c.label}
          className="panel flex items-center gap-2 px-3 py-2"
          style={{ borderColor: c.accent + '55' }}
        >
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c.accent }} />
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">{c.label}</div>
            <div className="truncate font-mono text-sm text-white">{c.value}</div>
          </div>
        </div>
      ))}
      {top.map((t) => (
        <div
          key={t.id}
          className="panel flex items-center gap-2 px-3 py-2"
          style={{ borderColor: CLUSTER_STYLES[t.id].border + '55' }}
        >
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: CLUSTER_STYLES[t.id].border }}
          />
          <div className="min-w-0">
            <div className="truncate text-[10px] uppercase tracking-wider text-slate-500">
              {t.label}
            </div>
            <div className="truncate font-mono text-sm text-white">
              {t.nodes} · {t.endpoints} ep
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function topClusters(stats: Stats) {
  return CDF_GRAPH.clusters
    .map((c) => ({
      id: c.id,
      label: c.label,
      nodes: stats.perCluster[c.id].nodes,
      endpoints: stats.perCluster[c.id].endpoints,
    }))
    .filter((c) => c.nodes > 0)
    .sort((a, b) => b.endpoints - a.endpoints)
    .slice(0, 3);
}

// ───────────────────────────── legend ──────────────────────────────────────

function Legend() {
  return (
    <div className="panel flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-1.5 text-[11px] text-slate-300">
      <span className="text-[10px] uppercase tracking-wider text-slate-500">Legend</span>
      <span className="text-slate-500">D1 fit</span>
      {(['high', 'medium', 'low', 'none'] as const).map((r) => {
        const d = RELEVANCE_DOT[r];
        return (
          <span key={r} className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: d.color, boxShadow: `0 0 6px ${d.color}66` }}
            />
            <span className="text-slate-300">{d.label}</span>
          </span>
        );
      })}
      <span className="mx-1 h-3 w-px bg-ink-700" />
      <span className="text-slate-500">Edges</span>
      {(['link-by-id', 'produces', 'queries'] as const).map((k) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-6 rounded" style={{ background: EDGE_COLOR[k] }} />
          <span className="text-slate-300">{EDGE_KIND_LABEL[k]}</span>
        </span>
      ))}
    </div>
  );
}
