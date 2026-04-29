import { memo, useCallback, useMemo, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  type Edge,
  type Node,
  type NodeMouseHandler,
  type NodeProps,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { BLUEPRINTS } from '../data/blueprints';
import {
  ARCH_BY_BLUEPRINT_ID,
  type AzureCategory,
  type ServiceNodeSpec,
  type BoundaryNodeSpec,
} from '../data/architectures';

// ─── Category styles ──────────────────────────────────────────────────────────

interface CategoryStyle {
  border: string;
  bg: string;
  badge: string;
  badgeFg: string;
  label: string;
}

const CATEGORY_STYLES: Record<AzureCategory, CategoryStyle> = {
  iot:       { border: '#06b6d4', bg: 'rgba(6,182,212,0.08)',   badge: '#164e63', badgeFg: '#67e8f9', label: 'IoT' },
  compute:   { border: '#3b82f6', bg: 'rgba(59,130,246,0.08)',  badge: '#1e3a8a', badgeFg: '#93c5fd', label: 'Compute' },
  network:   { border: '#8b5cf6', bg: 'rgba(139,92,246,0.08)',  badge: '#3b0764', badgeFg: '#c4b5fd', label: 'Network' },
  data:      { border: '#10b981', bg: 'rgba(16,185,129,0.08)',  badge: '#064e3b', badgeFg: '#6ee7b7', label: 'Data' },
  analytics: { border: '#f59e0b', bg: 'rgba(245,158,11,0.08)',  badge: '#78350f', badgeFg: '#fcd34d', label: 'Analytics' },
  ml:        { border: '#a78bfa', bg: 'rgba(167,139,250,0.08)', badge: '#4c1d95', badgeFg: '#ddd6fe', label: 'ML' },
  security:  { border: '#ef4444', bg: 'rgba(239,68,68,0.08)',   badge: '#7f1d1d', badgeFg: '#fca5a5', label: 'Security' },
  devops:    { border: '#f97316', bg: 'rgba(249,115,22,0.08)',  badge: '#7c2d12', badgeFg: '#fdba74', label: 'DevOps' },
  digital:   { border: '#6366f1', bg: 'rgba(99,102,241,0.08)',  badge: '#312e81', badgeFg: '#a5b4fc', label: 'Digital' },
  messaging: { border: '#eab308', bg: 'rgba(234,179,8,0.08)',   badge: '#713f12', badgeFg: '#fde68a', label: 'Messaging' },
  identity:  { border: '#ec4899', bg: 'rgba(236,72,153,0.08)',  badge: '#831843', badgeFg: '#f9a8d4', label: 'Identity' },
};

// ─── Boundary styles ──────────────────────────────────────────────────────────

const BOUNDARY_STYLES = {
  rg:     { border: '#475569', bg: 'rgba(30,41,59,0.5)',    labelColor: '#94a3b8', dashed: false },
  vnet:   { border: '#1d4ed8', bg: 'rgba(29,78,216,0.05)', labelColor: '#93c5fd', dashed: true  },
  subnet: { border: '#1e40af', bg: 'rgba(30,64,175,0.04)', labelColor: '#60a5fa', dashed: true  },
  region: { border: '#334155', bg: 'rgba(15,23,42,0.25)',  labelColor: '#64748b', dashed: false },
};

// ─── Boundary node component ──────────────────────────────────────────────────

function BoundaryNodeImpl({ data }: NodeProps<{ spec: BoundaryNodeSpec }>) {
  const { spec } = data;
  const s = BOUNDARY_STYLES[spec.boundaryKind];
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: s.bg,
        border: `1.5px ${s.dashed ? 'dashed' : 'solid'} ${s.border}`,
        borderRadius: spec.boundaryKind === 'region' ? 12 : 6,
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 6,
          left: 8,
          color: s.labelColor,
          fontSize: 10,
          fontFamily: 'monospace',
          fontWeight: 600,
          lineHeight: 1.3,
          whiteSpace: 'nowrap',
        }}
      >
        {spec.label}
        {spec.sublabel && (
          <span style={{ fontWeight: 400, opacity: 0.65, marginLeft: 4 }}>
            {spec.sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

const BoundaryNode = memo(BoundaryNodeImpl);

// ─── Service node component ───────────────────────────────────────────────────

const NODE_WIDTH = 205;
const handleStyle = { width: 6, height: 6, border: 0 } as const;

function ServiceNodeImpl({ data, selected }: NodeProps<{ spec: ServiceNodeSpec }>) {
  const { spec } = data;
  const s = CATEGORY_STYLES[spec.category];
  return (
    <div
      style={{
        width: NODE_WIDTH,
        background: '#0e1626',
        backgroundImage: `linear-gradient(180deg, ${s.bg}, transparent)`,
        border: `1.5px solid ${s.border}`,
        borderRadius: 7,
        boxShadow: selected
          ? `0 0 0 2px ${s.border}99, 0 0 18px ${s.border}44`
          : undefined,
        transition: 'box-shadow 200ms ease-out',
      }}
      className="px-2.5 py-2 text-left"
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{ ...handleStyle, background: s.border }}
      />
      <div className="flex items-center gap-1.5">
        <span
          className="grid h-5 w-5 shrink-0 place-items-center rounded text-[8px] font-bold"
          style={{ background: s.badge, color: s.badgeFg }}
        >
          {s.label.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div
            className="truncate font-semibold leading-tight text-white"
            style={{ fontSize: 11 }}
          >
            {spec.label}
          </div>
          <div
            className="truncate font-mono leading-tight text-slate-400"
            style={{ fontSize: 9 }}
          >
            {spec.serviceType}
          </div>
        </div>
      </div>
      {spec.sku && (
        <div className="mt-1 font-mono text-slate-500" style={{ fontSize: 9 }}>
          {spec.sku}
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={{ ...handleStyle, background: s.border }}
      />
    </div>
  );
}

const ServiceNode = memo(ServiceNodeImpl);

const NODE_TYPES = { service: ServiceNode, boundary: BoundaryNode };

// ─── Main page ────────────────────────────────────────────────────────────────

export function ArchitecturePage() {
  const [bpId, setBpId] = useState(BLUEPRINTS[0].id);
  const [selectedSpec, setSelectedSpec] = useState<ServiceNodeSpec | null>(null);

  const arch = ARCH_BY_BLUEPRINT_ID[bpId];
  const bp = BLUEPRINTS.find((b) => b.id === bpId)!;

  // Boundaries first so services render on top.
  const flowNodes = useMemo<Node[]>(() => {
    if (!arch) return [];
    const boundaries = arch.nodes.filter((n) => n.kind === 'boundary') as BoundaryNodeSpec[];
    const services = arch.nodes.filter((n) => n.kind === 'service') as ServiceNodeSpec[];
    return [
      ...boundaries.map((n) => ({
        id: n.id,
        type: 'boundary' as const,
        position: n.position,
        style: { width: n.width, height: n.height },
        data: { spec: n },
        draggable: false,
        selectable: false,
      })),
      ...services.map((n) => ({
        id: n.id,
        type: 'service' as const,
        position: n.position,
        data: { spec: n },
      })),
    ];
  }, [arch]);

  const flowEdges = useMemo<Edge[]>(() => {
    if (!arch) return [];
    return arch.edges.map((e) => {
      const color = e.dashed ? '#475569' : '#22d3ee';
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: !e.dashed && e.animated !== false,
        style: {
          stroke: color,
          strokeWidth: 1.3,
          ...(e.dashed ? { strokeDasharray: '4 3' } : {}),
        },
        labelStyle: { fill: '#94a3b8', fontSize: 9 },
        labelBgStyle: { fill: '#0e1626' },
        labelBgPadding: [4, 2] as [number, number],
        markerEnd: e.dashed
          ? undefined
          : { type: MarkerType.ArrowClosed, color, width: 12, height: 12 },
      };
    });
  }, [arch]);

  const handleNodeClick = useCallback<NodeMouseHandler>(
    (_, n) => {
      const spec = arch?.nodes.find((x) => x.id === n.id);
      if (spec?.kind === 'service') setSelectedSpec(spec);
    },
    [arch],
  );

  const handlePaneClick = useCallback(() => setSelectedSpec(null), []);

  const handleBpChange = (id: string) => {
    setBpId(id);
    setSelectedSpec(null);
  };

  return (
    <div className="flex h-[calc(100vh-9rem)] flex-col gap-2">
      <header>
        <h2 className="text-xl font-semibold text-white">Architecture Visualizer</h2>
        <p className="text-sm text-slate-400">
          Azure topology for each blueprint — resource groups, VNets, subnets, and services. Click
          any service node for configuration details.
        </p>
      </header>

      {/* Blueprint selector */}
      <div className="flex flex-wrap items-center gap-1.5">
        {BLUEPRINTS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => handleBpChange(b.id)}
            className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
              b.id === bpId
                ? 'border border-amber-500/40 bg-amber-500/15 text-amber-300'
                : 'border border-ink-700 bg-ink-850 text-slate-400 hover:bg-ink-800 hover:text-white'
            }`}
          >
            BP{b.num}
          </button>
        ))}
        <span className="ml-1 text-sm font-medium text-white">{bp.name}</span>
        <code className="ml-1 font-mono text-[10px] text-slate-500">{bp.module}</code>
      </div>

      {/* Legend */}
      <div className="panel flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
        <span className="text-[10px] uppercase tracking-wider text-slate-500">Categories</span>
        {(Object.entries(CATEGORY_STYLES) as [AzureCategory, CategoryStyle][]).map(([cat, s]) => (
          <span key={cat} className="inline-flex items-center gap-1 text-[10px]">
            <span
              className="inline-block h-2 w-2 rounded-sm"
              style={{ background: s.border }}
            />
            <span className="text-slate-300">{s.label}</span>
          </span>
        ))}
        <span className="ml-2 inline-flex items-center gap-1 text-[10px] text-slate-400">
          <span className="inline-block h-px w-4 border-t border-dashed border-slate-500" />
          Diagnostics
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
          <span className="inline-block h-px w-4 border-t-2 border-cyan-400" />
          Data flow
        </span>
      </div>

      {/* Canvas + side panel */}
      <div className="flex min-h-0 flex-1 gap-3">
        <div className="panel relative min-h-0 flex-1 overflow-hidden">
          <ReactFlow
            key={bpId}
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={NODE_TYPES}
            onNodeClick={handleNodeClick}
            onPaneClick={handlePaneClick}
            fitView
            fitViewOptions={{ padding: 0.08 }}
            proOptions={{ hideAttribution: true }}
            nodesConnectable={false}
            minZoom={0.12}
            maxZoom={2}
          >
            <Background color="#1a2542" gap={22} />
            <Controls className="!bg-ink-900 !border-ink-700" showInteractive={false} />
          </ReactFlow>
        </div>

        <AnimatePresence>
          {selectedSpec && (
            <motion.aside
              key={selectedSpec.id}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 20, opacity: 0 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="panel flex w-[300px] shrink-0 flex-col overflow-hidden"
            >
              <header className="flex items-center justify-between border-b border-ink-700 px-4 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">
                  Service detail
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSpec(null)}
                  className="rounded-md p-1 text-slate-400 hover:bg-ink-800 hover:text-white"
                  aria-label="Close panel"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>
              <ServiceDetail spec={selectedSpec} />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Service detail panel ─────────────────────────────────────────────────────

function ServiceDetail({ spec }: { spec: ServiceNodeSpec }) {
  const s = CATEGORY_STYLES[spec.category];
  return (
    <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span
            className="pill text-[10px]"
            style={{ background: s.badge, color: s.badgeFg }}
          >
            {s.label}
          </span>
          {spec.sku && (
            <span className="pill bg-ink-800 text-[10px] text-slate-400">{spec.sku}</span>
          )}
        </div>
        <h3 className="text-base font-semibold text-white">{spec.label}</h3>
        <p className="font-mono text-[11px] text-slate-500">{spec.serviceType}</p>
      </div>

      {spec.details && spec.details.length > 0 && (
        <section>
          <h4 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Configuration
          </h4>
          <ul className="space-y-1">
            {spec.details.map((d, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="mt-0.5 shrink-0 text-[10px] text-accent-400">·</span>
                <span className="text-[11px] leading-snug text-slate-300">{d}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
