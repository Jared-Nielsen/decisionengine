import type { Sensor } from '../types';

/**
 * FFT spectrum with 1×, 2×, 3× synchronous order markers when the running
 * frequency is known. Highlights peak bin in amber. Useful for diagnosing
 * imbalance (1× dominant), misalignment (2×), and looseness (3×).
 */
export function FftChart({ sensor }: { sensor: Sensor }) {
  const spec = sensor.spectrum;
  if (!spec) {
    return (
      <div className="panel grid h-40 place-items-center p-3 text-sm text-slate-500">
        No spectrum data
      </div>
    );
  }
  const W = 1000;
  const H = 220;
  const max = Math.max(...spec.mags) || 1;
  const fmax = spec.freqs[spec.freqs.length - 1] || 1;
  const px = (f: number) => (f / fmax) * W;
  const peakIdx = spec.mags.reduce((acc, v, i) => (v > spec.mags[acc] ? i : acc), 0);

  const orders = spec.runningHz
    ? [
        { x: 1, hz: spec.runningHz, color: '#22d3ee', label: '1×' },
        { x: 2, hz: spec.runningHz * 2, color: '#a78bfa', label: '2×' },
        { x: 3, hz: spec.runningHz * 3, color: '#f472b6', label: '3×' },
      ].filter((o) => o.hz <= fmax)
    : [];

  const barWidth = W / spec.freqs.length;

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">FFT Spectrum (vibration)</div>
          {spec.runningHz && (
            <div className="text-[11px] text-slate-500">
              running speed {spec.runningHz.toFixed(1)} Hz · {(spec.runningHz * 60).toFixed(0)} rpm
            </div>
          )}
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          peak {spec.freqs[peakIdx].toFixed(1)} Hz · {spec.mags[peakIdx].toFixed(2)} {sensor.spec.unit}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={200}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Horizontal gridlines */}
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1="0" x2={W} y1={H - g * (H - 8)} y2={H - g * (H - 8)} stroke="#1a2542" />
        ))}
        {/* Order markers */}
        {orders.map((o) => (
          <g key={o.label}>
            <line x1={px(o.hz)} x2={px(o.hz)} y1="6" y2={H} stroke={o.color} strokeOpacity="0.55" strokeDasharray="4 3" />
            <text x={px(o.hz) + 3} y="14" fontSize="10" fill={o.color}>{o.label}</text>
          </g>
        ))}
        {spec.mags.map((m, i) => {
          const h = (m / max) * (H - 8);
          const isPeak = i === peakIdx;
          return (
            <rect
              key={i}
              x={i * barWidth}
              y={H - h}
              width={Math.max(1, barWidth - 0.5)}
              height={h}
              fill={isPeak ? '#f59e0b' : '#22d3ee'}
              opacity={isPeak ? 0.95 : 0.7}
            />
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
        <span>0 Hz</span>
        <span>{(fmax / 2).toFixed(0)} Hz</span>
        <span>{fmax.toFixed(0)} Hz</span>
      </div>
    </div>
  );
}
