import { useMemo } from 'react';
import type { Sensor } from '../types';
import { downsample, sensorStats } from '../lib/analytics';

interface Props {
  sensor: Sensor;
  height?: number;
}

export function TimeSeriesChart({ sensor, height = 180 }: Props) {
  const { path, areaPath, xs, vMin, vMax, warnY, critY, lastX, lastY } = useMemo(() => {
    const data = downsample(sensor.history, 240);
    const ts = data.map((d) => d.t);
    const vs = data.map((d) => d.value);
    const tMin = ts[0];
    const tMax = ts[ts.length - 1];
    let vMin = Math.min(...vs, sensor.spec.warn, sensor.spec.crit);
    let vMax = Math.max(...vs, sensor.spec.warn, sensor.spec.crit);
    const pad = (vMax - vMin) * 0.1 || 1;
    vMin -= pad;
    vMax += pad;

    const W = 1000;
    const H = 200;
    const px = (t: number) => ((t - tMin) / Math.max(1, tMax - tMin)) * W;
    const py = (v: number) => H - ((v - vMin) / Math.max(1e-6, vMax - vMin)) * H;

    const xs = ts.map(px);
    const ys = vs.map(py);
    const path = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${ys[i].toFixed(2)}`).join(' ');
    const areaPath = `${path} L${xs[xs.length - 1].toFixed(2)} ${H} L${xs[0].toFixed(2)} ${H} Z`;
    return {
      path,
      areaPath,
      xs,
      ys,
      vMin,
      vMax,
      warnY: py(sensor.spec.warn),
      critY: py(sensor.spec.crit),
      lastX: xs[xs.length - 1],
      lastY: ys[ys.length - 1],
    };
  }, [sensor]);

  const stats = sensorStats(sensor);

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-400">{sensor.spec.label}</div>
          <div className="font-mono text-lg text-white">
            {stats.current.toFixed(2)}
            <span className="ml-1 text-xs text-slate-400">{sensor.spec.unit}</span>
          </div>
        </div>
        <div className="text-right text-[11px] text-slate-400">
          <div>μ {stats.mean.toFixed(2)} σ {stats.stdev.toFixed(2)}</div>
          <div>slope {stats.slopePerDay.toFixed(3)} / day</div>
        </div>
      </div>
      <svg
        viewBox="0 0 1000 200"
        preserveAspectRatio="none"
        width="100%"
        height={height}
        role="img"
        aria-label={`${sensor.spec.label} time series`}
      >
        <defs>
          <linearGradient id={`grad-${sensor.spec.kind}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(34, 211, 238)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="rgb(34, 211, 238)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1000" height="200" fill="rgba(7,11,20,0.4)" />
        {/* Threshold zones */}
        {sensor.spec.higherIsWorse ? (
          <>
            <rect x="0" y="0" width="1000" height={Math.max(0, critY)} fill="rgba(239,68,68,0.08)" />
            <rect x="0" y={critY} width="1000" height={Math.max(0, warnY - critY)} fill="rgba(245,158,11,0.06)" />
          </>
        ) : (
          <>
            <rect x="0" y={critY} width="1000" height={Math.max(0, 200 - critY)} fill="rgba(239,68,68,0.08)" />
            <rect x="0" y={warnY} width="1000" height={Math.max(0, critY - warnY)} fill="rgba(245,158,11,0.06)" />
          </>
        )}
        <line x1="0" x2="1000" y1={warnY} y2={warnY} stroke="rgba(245,158,11,0.6)" strokeDasharray="4 4" strokeWidth="1" />
        <line x1="0" x2="1000" y1={critY} y2={critY} stroke="rgba(239,68,68,0.6)" strokeDasharray="4 4" strokeWidth="1" />

        <path d={areaPath} fill={`url(#grad-${sensor.spec.kind})`} />
        <path d={path} fill="none" stroke="rgb(34, 211, 238)" strokeWidth="1.6" />
        {xs.length > 0 && <circle cx={lastX} cy={lastY} r="3" fill="rgb(34, 211, 238)" />}
      </svg>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
        <span>{vMin.toFixed(1)}</span>
        <span>warn {sensor.spec.warn} / crit {sensor.spec.crit}</span>
        <span>{vMax.toFixed(1)}</span>
      </div>
    </div>
  );
}
