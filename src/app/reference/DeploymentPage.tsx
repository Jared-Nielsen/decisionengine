import { memo, useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileCode2,
  Network,
  Rocket,
  X,
} from 'lucide-react';
import {
  DEPLOYMENT_BY_ID,
  DEPLOYMENT_TARGETS,
  type DeploymentAsset,
  type DeploymentBoundary,
  type DeploymentCategory,
  type DeploymentTarget,
} from './deployment/data';

// ─── Category styles (match iac-generator ArchitecturePage) ───────────────────

interface CategoryStyle {
  border: string;
  bg: string;
  badge: string;
  badgeFg: string;
  label: string;
}

const CATEGORY_STYLES: Record<DeploymentCategory, CategoryStyle> = {
  compute:   { border: '#3b82f6', bg: 'rgba(59,130,246,0.08)',  badge: '#1e3a8a', badgeFg: '#93c5fd', label: 'Compute' },
  network:   { border: '#8b5cf6', bg: 'rgba(139,92,246,0.08)',  badge: '#3b0764', badgeFg: '#c4b5fd', label: 'Network' },
  data:      { border: '#10b981', bg: 'rgba(16,185,129,0.08)',  badge: '#064e3b', badgeFg: '#6ee7b7', label: 'Data' },
  analytics: { border: '#f59e0b', bg: 'rgba(245,158,11,0.08)',  badge: '#78350f', badgeFg: '#fcd34d', label: 'Analytics' },
  ml:        { border: '#a78bfa', bg: 'rgba(167,139,250,0.08)', badge: '#4c1d95', badgeFg: '#ddd6fe', label: 'ML' },
  security:  { border: '#ef4444', bg: 'rgba(239,68,68,0.08)',   badge: '#7f1d1d', badgeFg: '#fca5a5', label: 'Security' },
  devops:    { border: '#f97316', bg: 'rgba(249,115,22,0.08)',  badge: '#7c2d12', badgeFg: '#fdba74', label: 'DevOps' },
  messaging: { border: '#eab308', bg: 'rgba(234,179,8,0.08)',   badge: '#713f12', badgeFg: '#fde68a', label: 'Messaging' },
  identity:  { border: '#ec4899', bg: 'rgba(236,72,153,0.08)',  badge: '#831843', badgeFg: '#f9a8d4', label: 'Identity' },
};

// ─── Diagram nodes ────────────────────────────────────────────────────────────

const NODE_WIDTH = 205;
const handleStyle = { width: 6, height: 6, border: 0 } as const;

function ServiceNodeImpl({ data, selected }: NodeProps<{ asset: DeploymentAsset }>) {
  const a = data.asset;
  const s = CATEGORY_STYLES[a.category];
  return (
    <div
      style={{
        width: NODE_WIDTH,
        background: '#0e1626',
        backgroundImage: `linear-gradient(180deg, ${s.bg}, transparent)`,
        border: `1.5px solid ${s.border}`,
        borderRadius: 7,
        boxShadow: selected ? `0 0 0 2px ${s.border}99, 0 0 18px ${s.border}44` : undefined,
        transition: 'box-shadow 200ms ease-out',
      }}
      className="px-2.5 py-2 text-left"
    >
      <Handle type="target" position={Position.Left}  style={{ ...handleStyle, background: s.border }} />
      <div className="flex items-center gap-1.5">
        <span
          className="grid h-5 w-5 shrink-0 place-items-center rounded text-[8px] font-bold"
          style={{ background: s.badge, color: s.badgeFg }}
        >
          {s.label.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold leading-tight text-white" style={{ fontSize: 11 }}>
            {a.label}
          </div>
          <div className="truncate font-mono leading-tight text-slate-400" style={{ fontSize: 9 }}>
            {a.serviceType}
          </div>
        </div>
      </div>
      {a.sku && (
        <div className="mt-1 font-mono text-slate-500" style={{ fontSize: 9 }}>
          {a.sku}
        </div>
      )}
      <Handle type="source" position={Position.Right} style={{ ...handleStyle, background: s.border }} />
    </div>
  );
}
const ServiceNode = memo(ServiceNodeImpl);

function BoundaryNodeImpl({ data }: NodeProps<{ spec: DeploymentBoundary }>) {
  const b = data.spec;
  const isRg = b.kind === 'rg';
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: isRg ? 'rgba(30,41,59,0.45)' : 'rgba(15,23,42,0.25)',
        border: `1.5px ${isRg ? 'solid' : 'dashed'} ${isRg ? '#475569' : '#334155'}`,
        borderRadius: isRg ? 12 : 6,
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 6,
          left: 8,
          color: isRg ? '#94a3b8' : '#64748b',
          fontSize: 10,
          fontFamily: 'monospace',
          fontWeight: 600,
          lineHeight: 1.3,
          whiteSpace: 'nowrap',
        }}
      >
        {b.label}
        {b.sublabel && <span style={{ fontWeight: 400, opacity: 0.65, marginLeft: 4 }}>{b.sublabel}</span>}
      </div>
    </div>
  );
}
const BoundaryNode = memo(BoundaryNodeImpl);

const NODE_TYPES = { service: ServiceNode, boundary: BoundaryNode };

// ─── Page ─────────────────────────────────────────────────────────────────────

export function DeploymentPage() {
  const [selectedId, setSelectedId] = useState<string>(DEPLOYMENT_TARGETS[0]?.id ?? '');
  const [view, setView] = useState<'list' | 'diagram'>('list');
  const target = DEPLOYMENT_BY_ID[selectedId];

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-semibold text-white">Deployment</h2>
        <p className="text-sm text-slate-400">
          Targets the portal can be deployed against. Each entry maps to an IaC blueprint
          (<code className="font-mono text-[11px] text-slate-300">.bicep</code>{' '}
          +&nbsp;<code className="font-mono text-[11px] text-slate-300">.tf</code>) under the
          IaC Generator. The Diagram view renders the components declared in the Terraform recipe.
        </p>
      </header>

      {/* Target picker */}
      <div className="flex flex-wrap items-center gap-2">
        {DEPLOYMENT_TARGETS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setSelectedId(t.id);
              setView('list');
            }}
            className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition-colors ${
              t.id === selectedId
                ? 'border-accent-500/50 bg-accent-500/10 text-white'
                : 'border-ink-700 bg-ink-850 text-slate-300 hover:bg-ink-800 hover:text-white'
            }`}
          >
            <Rocket className="h-3.5 w-3.5 text-accent-400" />
            <span className="font-medium">{t.name}</span>
            {t.codename && (
              <span className="text-[11px] italic text-slate-500">{t.codename}</span>
            )}
          </button>
        ))}
      </div>

      {target && (
        <>
          {/* Header strip + view toggle */}
          <section className="panel space-y-2 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-white">
                  {target.name}
                  {target.codename && (
                    <span className="ml-2 text-[12px] font-normal italic text-slate-400">
                      {target.codename}
                    </span>
                  )}
                </h3>
                <p className="mt-1 text-[13px] leading-snug text-slate-300">{target.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    view === 'list'
                      ? 'border-accent-500/40 bg-accent-500/15 text-accent-200'
                      : 'border-ink-700 bg-ink-850 text-slate-400 hover:bg-ink-800 hover:text-white'
                  }`}
                >
                  Assets
                </button>
                <button
                  type="button"
                  onClick={() => setView('diagram')}
                  className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    view === 'diagram'
                      ? 'border-accent-500/40 bg-accent-500/15 text-accent-200'
                      : 'border-ink-700 bg-ink-850 text-slate-400 hover:bg-ink-800 hover:text-white'
                  }`}
                >
                  <Network className="h-3 w-3" />
                  Diagram
                </button>
              </div>
            </div>

            {/* Recipe paths */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-ink-700 pt-2 text-[11px]">
              <span className="text-[10px] uppercase tracking-wider text-slate-500">Recipe</span>
              <RecipePath label="Bicep"     path={target.recipe.bicep} />
              <RecipePath label="Terraform" path={target.recipe.terraform} />
              <Link
                to="/p/iac-generator/blueprints"
                className="ml-auto flex items-center gap-1 text-accent-400 hover:underline"
              >
                <ExternalLink className="h-3 w-3" />
                Open in IaC Generator
              </Link>
            </div>
          </section>

          {view === 'list' ? (
            <AssetList target={target} />
          ) : (
            <DiagramView target={target} onBack={() => setView('list')} />
          )}
        </>
      )}
    </div>
  );
}

function RecipePath({ label, path }: { label: string; path: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <FileCode2 className="h-3 w-3 text-slate-500" />
      <span className="text-slate-400">{label}:</span>
      <code className="font-mono text-[10px] text-slate-300">{path}</code>
    </span>
  );
}

// ─── List view — grouped by terraform section ─────────────────────────────────

function AssetList({ target }: { target: DeploymentTarget }) {
  // Preserve section order as declared in data.ts.
  const sections = useMemo(() => {
    const map = new Map<string, DeploymentAsset[]>();
    for (const a of target.assets) {
      if (!map.has(a.section)) map.set(a.section, []);
      map.get(a.section)!.push(a);
    }
    return [...map.entries()];
  }, [target]);

  return (
    <div className="space-y-2">
      {sections.map(([section, assets]) => (
        <SectionGroup key={section} title={section} assets={assets} />
      ))}
    </div>
  );
}

function SectionGroup({ title, assets }: { title: string; assets: DeploymentAsset[] }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="panel overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 border-b border-ink-700 px-3 py-2 text-left hover:bg-ink-800/50"
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
        )}
        <span className="text-sm font-medium text-white">{title}</span>
        <span className="ml-auto text-[11px] text-slate-500">{assets.length} asset{assets.length === 1 ? '' : 's'}</span>
      </button>
      {open && (
        <ul className="divide-y divide-ink-700/60">
          {assets.map((a) => (
            <AssetRow key={a.id} asset={a} />
          ))}
        </ul>
      )}
    </section>
  );
}

function AssetRow({ asset }: { asset: DeploymentAsset }) {
  const s = CATEGORY_STYLES[asset.category];
  return (
    <li className="px-3 py-2.5">
      <div className="flex items-start gap-2.5">
        <span
          className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded text-[8px] font-bold"
          style={{ background: s.badge, color: s.badgeFg }}
        >
          {s.label.slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-[13px] font-medium text-white">{asset.label}</span>
            <code className="font-mono text-[10px] text-slate-500">{asset.serviceType}</code>
            {asset.sku && (
              <span className="pill bg-ink-800 text-[10px] text-slate-400">{asset.sku}</span>
            )}
          </div>
          {asset.details.length > 0 && (
            <ul className="mt-1 space-y-0.5">
              {asset.details.map((d, i) => (
                <li key={i} className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-400">
                  <span className="mt-0.5 shrink-0 text-accent-400">·</span>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
}

// ─── Diagram view ─────────────────────────────────────────────────────────────

function DiagramView({ target, onBack }: { target: DeploymentTarget; onBack: () => void }) {
  const [selected, setSelected] = useState<DeploymentAsset | null>(null);

  const flowNodes = useMemo<Node[]>(() => {
    return [
      ...target.boundaries.map((b) => ({
        id: b.id,
        type: 'boundary' as const,
        position: b.position,
        style: { width: b.width, height: b.height },
        data: { spec: b },
        draggable: false,
        selectable: false,
      })),
      ...target.assets.map((a) => ({
        id: a.id,
        type: 'service' as const,
        position: a.position,
        data: { asset: a },
      })),
    ];
  }, [target]);

  const flowEdges = useMemo<Edge[]>(() => {
    return target.edges.map((e) => {
      const color = e.dashed ? '#475569' : '#22d3ee';
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: !e.dashed,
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
  }, [target]);

  const handleNodeClick = useCallback<NodeMouseHandler>(
    (_, n) => {
      const a = target.assets.find((x) => x.id === n.id);
      if (a) setSelected(a);
    },
    [target],
  );

  return (
    <div className="flex h-[calc(100vh-18rem)] min-h-[520px] flex-col gap-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-ink-800 hover:text-white"
        >
          <ArrowLeft className="h-3 w-3" />
          Back to assets
        </button>
        <span className="text-[11px] text-slate-500">
          Components shown match the Terraform recipe ({target.assets.length} resources, {target.edges.length} flows).
        </span>
      </div>

      {/* Legend */}
      <div className="panel flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
        <span className="text-[10px] uppercase tracking-wider text-slate-500">Categories</span>
        {(Object.entries(CATEGORY_STYLES) as [DeploymentCategory, CategoryStyle][]).map(([cat, s]) => (
          <span key={cat} className="inline-flex items-center gap-1 text-[10px]">
            <span className="inline-block h-2 w-2 rounded-sm" style={{ background: s.border }} />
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

      <div className="flex min-h-0 flex-1 gap-3">
        <div className="panel relative min-h-0 flex-1 overflow-hidden">
          <ReactFlow
            key={target.id}
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={NODE_TYPES}
            onNodeClick={handleNodeClick}
            onPaneClick={() => setSelected(null)}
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
          {selected && (
            <motion.aside
              key={selected.id}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 20, opacity: 0 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="panel flex w-[300px] shrink-0 flex-col overflow-hidden"
            >
              <header className="flex items-center justify-between border-b border-ink-700 px-4 py-2.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">Asset detail</span>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-md p-1 text-slate-400 hover:bg-ink-800 hover:text-white"
                  aria-label="Close panel"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>
              <AssetDetail asset={selected} />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function AssetDetail({ asset }: { asset: DeploymentAsset }) {
  const s = CATEGORY_STYLES[asset.category];
  return (
    <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="pill text-[10px]" style={{ background: s.badge, color: s.badgeFg }}>
            {s.label}
          </span>
          {asset.sku && <span className="pill bg-ink-800 text-[10px] text-slate-400">{asset.sku}</span>}
        </div>
        <h3 className="text-base font-semibold text-white">{asset.label}</h3>
        <p className="font-mono text-[11px] text-slate-500">{asset.serviceType}</p>
        <p className="text-[10px] uppercase tracking-wider text-slate-500">{asset.section}</p>
      </div>

      {asset.details.length > 0 && (
        <section>
          <h4 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Configuration
          </h4>
          <ul className="space-y-1">
            {asset.details.map((d, i) => (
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
