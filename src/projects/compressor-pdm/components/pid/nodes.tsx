import { Handle, Position } from 'reactflow';
import type { NodeProps } from 'reactflow';
import type { HealthStatus } from '../../types';

const STATUS_RING: Record<HealthStatus, string> = {
  healthy: '#10b981',
  watch: '#22d3ee',
  degraded: '#f59e0b',
  critical: '#ef4444',
};

interface BaseData {
  tag: string;
  label: string;
  sub?: string;
  status?: HealthStatus;
  metric?: string;
}

const handleStyle = { background: '#22d3ee', width: 6, height: 6, border: 0 };

function Frame({
  width = 150,
  height = 88,
  status,
  children,
}: {
  width?: number;
  height?: number;
  status?: HealthStatus;
  children: React.ReactNode;
}) {
  const ring = status ? STATUS_RING[status] : '#243155';
  return (
    <div
      style={{
        width,
        height,
        background: '#0e1626',
        border: `1.5px solid ${ring}`,
        borderRadius: 6,
        boxShadow: status === 'critical' ? `0 0 0 2px ${ring}55` : undefined,
      }}
      className="relative flex flex-col items-center justify-center font-mono text-[10px] text-slate-100"
    >
      {children}
    </div>
  );
}

function Tag({ data }: { data: BaseData }) {
  return (
    <div className="text-center leading-tight">
      <div className="font-semibold text-white">{data.label}</div>
      <div className="text-[9px] text-slate-400">{data.tag}</div>
      {data.sub && <div className="text-[9px] text-slate-500">{data.sub}</div>}
      {data.metric && (
        <div className="mt-0.5 font-mono text-[10px] text-accent-400">{data.metric}</div>
      )}
    </div>
  );
}

/** ISA: vertical separator vessel (V-xxx). */
export function ScrubberNode({ data }: NodeProps<BaseData>) {
  return (
    <Frame width={120} height={150} status={data.status}>
      <svg width="60" height="100" viewBox="0 0 60 100">
        <rect x="14" y="14" width="32" height="72" rx="16" fill="none" stroke={data.status ? STATUS_RING[data.status] : '#94a3b8'} strokeWidth="1.5" />
        <line x1="14" y1="50" x2="46" y2="50" stroke="#475569" strokeDasharray="3 2" />
        <circle cx="22" cy="62" r="2" fill="#22d3ee" />
        <circle cx="32" cy="68" r="2" fill="#22d3ee" />
        <circle cx="40" cy="60" r="2" fill="#22d3ee" />
        {/* Top inlet stub */}
        <line x1="30" y1="14" x2="30" y2="6" stroke="#94a3b8" strokeWidth="2" />
        {/* Bottom drain */}
        <line x1="30" y1="86" x2="30" y2="94" stroke="#94a3b8" strokeWidth="2" />
      </svg>
      <Tag data={data} />
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
    </Frame>
  );
}

/** ISA-ish pulsation bottle (recip) — horizontal cylindrical drum. */
export function PulsationBottleNode({ data }: NodeProps<BaseData>) {
  return (
    <Frame width={150} height={90} status={data.status}>
      <svg width="120" height="40" viewBox="0 0 120 40">
        <rect x="10" y="10" width="100" height="20" rx="10" fill="none" stroke={data.status ? STATUS_RING[data.status] : '#94a3b8'} strokeWidth="1.5" />
        {/* Internal baffles */}
        <line x1="40" y1="12" x2="40" y2="28" stroke="#475569" />
        <line x1="80" y1="12" x2="80" y2="28" stroke="#475569" />
      </svg>
      <Tag data={data} />
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
    </Frame>
  );
}

/** Compressor body — recip uses a 'C' with throws, centrifugal uses a circle. */
export function CompressorNode({ data }: NodeProps<BaseData & { kind: 'reciprocating' | 'centrifugal'; throws?: number }>) {
  const ring = data.status ? STATUS_RING[data.status] : '#22d3ee';
  return (
    <Frame width={170} height={110} status={data.status}>
      <svg width="120" height="60" viewBox="0 0 120 60">
        {data.kind === 'reciprocating' ? (
          <>
            {/* Frame box */}
            <rect x="20" y="20" width="50" height="20" rx="3" fill="none" stroke={ring} strokeWidth="1.6" />
            {/* Throws (vertical cylinders on top + bottom) */}
            {Array.from({ length: data.throws ?? 4 }).map((_, i) => {
              const x = 24 + i * (40 / (data.throws ?? 4));
              return (
                <g key={i}>
                  <rect x={x} y="6" width="6" height="14" fill={ring} opacity="0.6" />
                  <rect x={x} y="40" width="6" height="14" fill={ring} opacity="0.6" />
                </g>
              );
            })}
            {/* Crankshaft line */}
            <line x1="20" y1="30" x2="70" y2="30" stroke="#94a3b8" strokeWidth="1.4" />
            {/* Driver */}
            <rect x="80" y="22" width="30" height="16" fill="none" stroke="#fbbf24" strokeWidth="1.4" />
            <text x="95" y="34" fontSize="8" fill="#fbbf24" textAnchor="middle">M</text>
          </>
        ) : (
          <>
            {/* Volute / scroll */}
            <circle cx="55" cy="30" r="22" fill="none" stroke={ring} strokeWidth="1.6" />
            {/* Impeller blades */}
            {Array.from({ length: 8 }).map((_, i) => {
              const a = (i / 8) * Math.PI * 2;
              const x1 = 55 + Math.cos(a) * 6;
              const y1 = 30 + Math.sin(a) * 6;
              const x2 = 55 + Math.cos(a) * 16;
              const y2 = 30 + Math.sin(a) * 16;
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ring} strokeWidth="1.2" />;
            })}
            <circle cx="55" cy="30" r="5" fill={ring} opacity="0.6" />
            {/* Driver (turbine box) */}
            <rect x="86" y="20" width="28" height="20" fill="none" stroke="#dc2626" strokeWidth="1.4" />
            <text x="100" y="34" fontSize="8" fill="#dc2626" textAnchor="middle">GT</text>
          </>
        )}
      </svg>
      <Tag data={data} />
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
      <Handle type="source" position={Position.Top} id="recycle-out" style={handleStyle} />
      <Handle type="target" position={Position.Bottom} id="recycle-in" style={handleStyle} />
    </Frame>
  );
}

/** Shell-and-tube exchanger (E-xxx). */
export function ExchangerNode({ data }: NodeProps<BaseData>) {
  return (
    <Frame width={140} height={88} status={data.status}>
      <svg width="120" height="36" viewBox="0 0 120 36">
        <rect x="10" y="10" width="100" height="16" rx="8" fill="none" stroke={data.status ? STATUS_RING[data.status] : '#94a3b8'} strokeWidth="1.5" />
        {/* Tube bundle (zig-zag) */}
        <path d="M 14 18 L 30 14 L 46 22 L 62 14 L 78 22 L 94 14 L 106 18" fill="none" stroke="#22d3ee" strokeWidth="1.2" />
      </svg>
      <Tag data={data} />
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
    </Frame>
  );
}

/** ISA control valve symbol (bow-tie + actuator). */
export function ControlValveNode({ data }: NodeProps<BaseData>) {
  const ring = data.status ? STATUS_RING[data.status] : '#22d3ee';
  return (
    <Frame width={120} height={92} status={data.status}>
      <svg width="80" height="50" viewBox="0 0 80 50">
        {/* Actuator (round) */}
        <circle cx="40" cy="10" r="9" fill="none" stroke={ring} strokeWidth="1.5" />
        <line x1="40" y1="19" x2="40" y2="26" stroke={ring} strokeWidth="1.5" />
        {/* Bow-tie */}
        <polygon points="20,40 40,26 40,40" fill="none" stroke={ring} strokeWidth="1.5" />
        <polygon points="60,40 40,26 40,40" fill="none" stroke={ring} strokeWidth="1.5" />
        {/* Pipe stubs */}
        <line x1="6" y1="40" x2="20" y2="40" stroke="#94a3b8" strokeWidth="2" />
        <line x1="60" y1="40" x2="74" y2="40" stroke="#94a3b8" strokeWidth="2" />
      </svg>
      <Tag data={data} />
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
    </Frame>
  );
}

/** Header / tie-in node (rounded). */
export function HeaderNode({ data }: NodeProps<BaseData>) {
  return (
    <Frame width={130} height={72} status={data.status}>
      <Tag data={data} />
      <Handle type="target" position={Position.Left} style={handleStyle} />
      <Handle type="source" position={Position.Right} style={handleStyle} />
    </Frame>
  );
}

/** Vent / atmosphere triangle (used for dry-gas seal vent). */
export function VentNode({ data }: NodeProps<BaseData>) {
  const ring = data.status ? STATUS_RING[data.status] : '#94a3b8';
  return (
    <Frame width={110} height={72} status={data.status}>
      <svg width="60" height="34" viewBox="0 0 60 34">
        <polygon points="30,4 54,30 6,30" fill="none" stroke={ring} strokeWidth="1.5" />
      </svg>
      <Tag data={data} />
      <Handle type="target" position={Position.Left} style={handleStyle} />
    </Frame>
  );
}

export const PID_NODE_TYPES = {
  scrubber: ScrubberNode,
  pulsation: PulsationBottleNode,
  compressor: CompressorNode,
  exchanger: ExchangerNode,
  cv: ControlValveNode,
  header: HeaderNode,
  vent: VentNode,
};
