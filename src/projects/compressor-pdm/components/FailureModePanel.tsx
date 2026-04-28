import type { Compressor, FailureModeId, HealthStatus } from '../types';
import { FAILURE_MODES } from '../data/failureModes';
import { sensorStats, statusForReading, worst } from '../lib/analytics';
import { HealthBadge } from './HealthBadge';

/**
 * Collates the live status of each monitored failure mode by checking the
 * worst-of its primary sensors. Mirrors SRD §3.3.3.
 */
function statusForMode(compressor: Compressor, modeId: FailureModeId): { status: HealthStatus; signal?: string } {
  const mode = FAILURE_MODES[modeId];
  let status: HealthStatus = 'healthy';
  let signal: string | undefined;

  for (const sensorKind of mode.primarySensors) {
    const sensor = compressor.sensors[sensorKind];
    if (!sensor) continue;
    const stats = sensorStats(sensor);
    const s = statusForReading(stats.current, sensor);
    if (s !== 'healthy' && status === 'healthy') {
      signal = `${sensor.spec.label} ${stats.current.toFixed(2)} ${sensor.spec.unit}`;
    }
    status = worst(status, s);
  }
  return { status, signal };
}

export function FailureModePanel({ compressor }: { compressor: Compressor }) {
  const rows = (compressor.monitoredFailureModes ?? [])
    .map((id) => ({ mode: FAILURE_MODES[id], ...statusForMode(compressor, id) }))
    .filter((r) => r.mode)
    .sort((a, b) => {
      const rank: Record<HealthStatus, number> = { critical: 3, degraded: 2, watch: 1, healthy: 0 };
      return rank[b.status] - rank[a.status];
    });

  return (
    <div className="panel">
      <header className="flex items-center justify-between border-b border-ink-700 px-4 py-2.5">
        <h3 className="text-sm font-semibold text-white">Monitored failure modes</h3>
        <span className="text-[10px] uppercase tracking-wider text-slate-500">SRD §3.3.3</span>
      </header>
      <ul>
        {rows.map(({ mode, status, signal }) => (
          <li key={mode.id} className="border-b border-ink-700/60 px-4 py-2.5 last:border-b-0">
            <div className="flex items-start gap-2">
              <HealthBadge status={status} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-medium text-white">{mode.name}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">{mode.source}</span>
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {status === 'critical' || status === 'degraded' ? mode.dangerText : mode.alertText}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  signals: {mode.primarySensors.join(' · ')}
                  {signal ? ` · current: ${signal}` : ''}
                </div>
                {mode.note && (
                  <div className="mt-0.5 text-[11px] italic text-slate-500">{mode.note}</div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
