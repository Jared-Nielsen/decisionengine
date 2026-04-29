import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import {
  Activity,
  Cloud,
  Cog,
  Database,
  GaugeCircle,
  Hammer,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import type { DataSourceCategory, DataSourceSpec } from '@/projects/reference-types';
import { useLatestSample } from './LiveFeedContext';

const handleStyle = { background: '#22d3ee', width: 6, height: 6, border: 0 } as const;

interface NodeData {
  spec: DataSourceSpec;
}

interface CategoryStyle {
  border: string;
  ring: string;
  bg: string;
  badge: string;
  badgeFg: string;
  icon: LucideIcon;
  label: string;
}

export const CATEGORY_STYLES: Record<DataSourceCategory, CategoryStyle> = {
  sensor: {
    border: '#22d3ee',
    ring: 'rgba(34, 211, 238, 0.55)',
    bg: 'rgba(34, 211, 238, 0.08)',
    badge: '#155e75',
    badgeFg: '#67e8f9',
    icon: Activity,
    label: 'Sensor',
  },
  external: {
    border: '#f59e0b',
    ring: 'rgba(245, 158, 11, 0.55)',
    bg: 'rgba(245, 158, 11, 0.08)',
    badge: '#78350f',
    badgeFg: '#fbbf24',
    icon: Cloud,
    label: 'External',
  },
  config: {
    border: '#64748b',
    ring: 'rgba(148, 163, 184, 0.45)',
    bg: 'rgba(100, 116, 139, 0.10)',
    badge: '#334155',
    badgeFg: '#cbd5e1',
    icon: Database,
    label: 'Config',
  },
  transform: {
    border: '#a78bfa',
    ring: 'rgba(167, 139, 250, 0.55)',
    bg: 'rgba(167, 139, 250, 0.10)',
    badge: '#4c1d95',
    badgeFg: '#c4b5fd',
    icon: Cog,
    label: 'Transform',
  },
  sink: {
    border: '#10b981',
    ring: 'rgba(16, 185, 129, 0.55)',
    bg: 'rgba(16, 185, 129, 0.10)',
    badge: '#064e3b',
    badgeFg: '#6ee7b7',
    icon: Hammer,
    label: 'Sink',
  },
};

const NODE_WIDTH = 220;
const NODE_HEIGHT = 76;

function DataSourceNodeImpl({ data, selected }: NodeProps<NodeData>) {
  const { spec } = data;
  const style = CATEGORY_STYLES[spec.category];
  const Icon = style.icon;
  const latest = useLatestSample(spec.id);
  const hasLive = typeof spec.generate === 'function';

  // Flash the outline briefly after the most recent sample arrives.
  const pulseActive = hasLive && latest && Date.now() - latest.t < 900;

  return (
    <div
      style={{
        width: NODE_WIDTH,
        minHeight: NODE_HEIGHT,
        background: '#0e1626',
        backgroundImage: `linear-gradient(180deg, ${style.bg}, transparent)`,
        border: `1.5px solid ${style.border}`,
        borderRadius: 8,
        boxShadow: selected
          ? `0 0 0 2px ${style.ring}, 0 0 24px ${style.ring}`
          : pulseActive
            ? `0 0 0 2px ${style.ring}`
            : undefined,
        transition: 'box-shadow 250ms ease-out',
      }}
      className="relative px-3 py-2 text-left text-slate-100"
    >
      <div className="flex items-center gap-2">
        <span
          className="grid h-6 w-6 shrink-0 place-items-center rounded-md"
          style={{ background: style.badge, color: style.badgeFg }}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12px] font-semibold leading-tight text-white">
            {spec.label}
          </div>
          <div className="truncate font-mono text-[10px] leading-tight text-slate-400">
            {spec.id}
          </div>
        </div>
        {hasLive && (
          <span
            title="Live source"
            className="grid h-5 w-5 place-items-center rounded-full border border-accent-500/40 bg-accent-500/10"
          >
            <Sparkles className="h-3 w-3 text-accent-400" />
          </span>
        )}
      </div>

      {spec.throughput && (
        <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-400">
          <GaugeCircle className="h-3 w-3 text-slate-500" />
          <span className="font-mono">
            {formatHz(spec.throughput.recordsPerSec)} · {formatBytes(spec.throughput.bytesPerSec)}
          </span>
        </div>
      )}

      <Handle type="target" position={Position.Left} style={handleStyle} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
    </div>
  );
}

export const DataSourceNode = memo(DataSourceNodeImpl);

export const DATA_SOURCE_NODE_TYPES = {
  dataSource: DataSourceNode,
};

// ─────────────────────── formatters used by the node card ──────────────────

function formatHz(rps: number) {
  if (rps >= 1) return `${Math.round(rps)} Hz`;
  if (rps >= 0.01) return `${rps.toFixed(2)} Hz`;
  if (rps > 0) return `${(rps * 60).toFixed(2)}/min`;
  return '—';
}

function formatBytes(bps: number) {
  if (bps >= 1_000_000) return `${(bps / 1_000_000).toFixed(2)} MB/s`;
  if (bps >= 1_000) return `${(bps / 1_000).toFixed(1)} KB/s`;
  return `${Math.round(bps)} B/s`;
}
