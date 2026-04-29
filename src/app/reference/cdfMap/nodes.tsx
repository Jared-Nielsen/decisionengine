import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import { ExternalLink } from 'lucide-react';
import type { CdfClusterId, CdfNodeSpec, CdfRelevance } from './data';

const handleStyle = { background: '#475569', width: 6, height: 6, border: 0 } as const;

export interface CdfNodeData {
  spec: CdfNodeSpec;
  isHeader: boolean;
  /** Resolved (project-scoped) href per app link, in the order spec.appLinks lists them. */
  appLinkHrefs: string[];
}

interface ClusterStyle {
  border: string;
  glow: string;
  bg: string;
  badge: string;
  badgeFg: string;
}

export const CLUSTER_STYLES: Record<CdfClusterId, ClusterStyle> = {
  'industrial-core': {
    border: '#22d3ee',
    glow: 'rgba(34, 211, 238, 0.55)',
    bg: 'rgba(34, 211, 238, 0.08)',
    badge: '#155e75',
    badgeFg: '#67e8f9',
  },
  contextualization: {
    border: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.55)',
    bg: 'rgba(245, 158, 11, 0.08)',
    badge: '#78350f',
    badgeFg: '#fbbf24',
  },
  documents: {
    border: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.55)',
    bg: 'rgba(251, 191, 36, 0.08)',
    badge: '#7c2d12',
    badgeFg: '#fde68a',
  },
  'data-modeling': {
    border: '#a78bfa',
    glow: 'rgba(167, 139, 250, 0.55)',
    bg: 'rgba(167, 139, 250, 0.08)',
    badge: '#4c1d95',
    badgeFg: '#c4b5fd',
  },
  streaming: {
    border: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.55)',
    bg: 'rgba(56, 189, 248, 0.08)',
    badge: '#075985',
    badgeFg: '#7dd3fc',
  },
  compute: {
    border: '#34d399',
    glow: 'rgba(52, 211, 153, 0.55)',
    bg: 'rgba(52, 211, 153, 0.08)',
    badge: '#064e3b',
    badgeFg: '#6ee7b7',
  },
  ai: {
    border: '#f472b6',
    glow: 'rgba(244, 114, 182, 0.55)',
    bg: 'rgba(244, 114, 182, 0.08)',
    badge: '#831843',
    badgeFg: '#f9a8d4',
  },
  rules: {
    border: '#fb7185',
    glow: 'rgba(251, 113, 133, 0.55)',
    bg: 'rgba(251, 113, 133, 0.08)',
    badge: '#881337',
    badgeFg: '#fda4af',
  },
  identity: {
    border: '#94a3b8',
    glow: 'rgba(148, 163, 184, 0.45)',
    bg: 'rgba(148, 163, 184, 0.08)',
    badge: '#334155',
    badgeFg: '#cbd5e1',
  },
  other: {
    border: '#64748b',
    glow: 'rgba(100, 116, 139, 0.45)',
    bg: 'rgba(100, 116, 139, 0.06)',
    badge: '#1e293b',
    badgeFg: '#94a3b8',
  },
  'digital-twin': {
    border: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.55)',
    bg: 'rgba(251, 191, 36, 0.08)',
    badge: '#78350f',
    badgeFg: '#fcd34d',
  },
};

export const RELEVANCE_DOT: Record<CdfRelevance, { color: string; label: string }> = {
  high:   { color: '#22c55e', label: 'High D1 fit' },
  medium: { color: '#facc15', label: 'Medium D1 fit' },
  low:    { color: '#94a3b8', label: 'Low D1 fit' },
  none:   { color: '#475569', label: 'Out of scope' },
};

const NODE_WIDTH = 220;

function CdfHeaderNodeImpl({ data }: NodeProps<CdfNodeData>) {
  const { spec } = data;
  const style = CLUSTER_STYLES[spec.cluster];
  return (
    <div
      style={{
        width: NODE_WIDTH,
        background: '#0e1626',
        backgroundImage: `linear-gradient(180deg, ${style.bg}, transparent)`,
        border: `1.5px dashed ${style.border}`,
        borderRadius: 10,
        boxShadow: `0 0 18px ${style.glow}`,
      }}
      className="px-3 py-2 text-left"
    >
      <div className="text-[10px] uppercase tracking-wider" style={{ color: style.badgeFg }}>
        Cluster
      </div>
      <div className="text-sm font-semibold leading-tight text-white">{spec.label}</div>
      <div className="mt-0.5 text-[11px] leading-snug text-slate-400">{spec.summary}</div>
    </div>
  );
}

function CdfResourceNodeImpl({ data, selected }: NodeProps<CdfNodeData>) {
  const { spec, appLinkHrefs } = data;
  const style = CLUSTER_STYLES[spec.cluster];
  const dot = RELEVANCE_DOT[spec.relevantTo];
  const links = (spec.appLinks ?? []).slice(0, 2);

  return (
    <div
      style={{
        width: NODE_WIDTH,
        background: '#0e1626',
        backgroundImage: `linear-gradient(180deg, ${style.bg}, transparent)`,
        border: `1.5px solid ${style.border}`,
        borderRadius: 8,
        boxShadow: selected
          ? `0 0 0 2px ${style.glow}, 0 0 24px ${style.glow}`
          : undefined,
        transition: 'box-shadow 200ms ease-out',
      }}
      className="relative px-3 py-2 text-left text-slate-100"
    >
      <div className="flex items-start gap-2">
        <span
          className="grid h-5 shrink-0 items-center rounded px-1.5 text-[9px] font-semibold uppercase tracking-wider"
          style={{ background: style.badge, color: style.badgeFg }}
        >
          §{spec.section ?? '—'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12px] font-semibold leading-tight text-white">
            {spec.label}
          </div>
          <div className="font-mono text-[10px] leading-tight text-slate-500">
            {spec.endpointCount} endpoint{spec.endpointCount === 1 ? '' : 's'}
          </div>
        </div>
        <span
          title={dot.label}
          className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ background: dot.color, boxShadow: `0 0 6px ${dot.color}66` }}
        />
      </div>

      {links.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {links.map((l, i) => (
            <span
              key={`${l.to}-${l.label}`}
              className="inline-flex max-w-full items-center gap-1 rounded border border-ink-600 bg-ink-850 px-1.5 py-0.5 text-[10px] text-slate-300"
              title={appLinkHrefs[i]}
            >
              <ExternalLink className="h-2.5 w-2.5 text-accent-400" />
              <span className="truncate">{l.label}</span>
            </span>
          ))}
        </div>
      )}

      <Handle type="target" position={Position.Top} style={handleStyle} id="t" />
      <Handle type="source" position={Position.Bottom} style={handleStyle} id="b" />
      <Handle type="target" position={Position.Left} style={handleStyle} id="l" />
      <Handle type="source" position={Position.Right} style={handleStyle} id="r" />
    </div>
  );
}

const CdfHeaderNode = memo(CdfHeaderNodeImpl);
const CdfResourceNode = memo(CdfResourceNodeImpl);

export const CDF_NODE_TYPES = {
  cdfResource: CdfResourceNode,
  cdfCluster: CdfHeaderNode,
};
