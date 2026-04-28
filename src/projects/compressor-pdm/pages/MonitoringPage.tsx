import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, FileJson } from 'lucide-react';
import { useCompressorStore } from '../stores/useCompressorStore';
import { TimeSeriesChart } from '../components/TimeSeriesChart';
import { FftChart } from '../components/FftChart';
import { HealthBadge } from '../components/HealthBadge';
import { Nameplate } from '../components/Nameplate';
import { FailureModePanel } from '../components/FailureModePanel';
import { compressorHealth, estimateRul } from '../lib/analytics';
import type { Sensor, SensorKind } from '../types';

const GROUPS: Array<{ title: string; group: 'mechanical' | 'process' | 'performance' }> = [
  { title: 'Mechanical', group: 'mechanical' },
  { title: 'Process', group: 'process' },
  { title: 'Performance', group: 'performance' },
];

const ORDERED_KINDS: SensorKind[] = [
  'vibration_rms',
  'frame_vibration',
  'crosshead_vibration',
  'axial_vibration',
  'one_x_amplitude',
  'rod_drop',
  'rod_runout',
  'rod_packing_temp',
  'bearing_temp',
  'cylinder_temp',
  'discharge_temp',
  'suction_pressure',
  'discharge_pressure',
  'valve_dp',
  'pressure_pulsation',
  'seal_dp',
  'surge_margin',
  'rpm',
  'flow',
  'efficiency',
];

function downloadFile(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function MonitoringPage() {
  const [params, setParams] = useSearchParams();
  const stationId = useCompressorStore((s) => s.selectedStationId);
  const compressors = useCompressorStore((s) => s.compressors);
  const exportJson = useCompressorStore((s) => s.exportJson);
  const exportCsv = useCompressorStore((s) => s.exportCsv);

  const stationCompressors = useMemo(
    () => compressors.filter((c) => c.stationId === stationId),
    [compressors, stationId]
  );

  const cidParam = params.get('cid');
  const compressor = useMemo(
    () => stationCompressors.find((c) => c.id === cidParam) ?? stationCompressors[0],
    [stationCompressors, cidParam]
  );

  useEffect(() => {
    if (compressor && cidParam !== compressor.id) {
      setParams({ cid: compressor.id }, { replace: true });
    }
  }, [compressor, cidParam, setParams]);

  if (!compressor) {
    return <div className="text-slate-400">No compressors in this station.</div>;
  }

  const health = compressorHealth(compressor);
  const ruls = estimateRul(compressor).slice(0, 4);

  const sensorsByGroup = useMemo(() => {
    const out: Record<'mechanical' | 'process' | 'performance', [SensorKind, Sensor][]> = {
      mechanical: [],
      process: [],
      performance: [],
    };
    for (const k of ORDERED_KINDS) {
      const s = compressor.sensors[k];
      if (!s?.spec) continue;
      const group = s.spec.group;
      if (group && out[group]) out[group].push([k, s]);
    }
    return out;
  }, [compressor]);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold text-white">Monitoring</h2>
        <div className="ml-2 flex flex-wrap gap-1 rounded-md border border-ink-700 bg-ink-900 p-0.5">
          {stationCompressors.map((c) => (
            <button
              key={c.id}
              onClick={() => setParams({ cid: c.id })}
              className={`rounded px-3 py-1 text-xs ${
                c.id === compressor.id ? 'bg-ink-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title={`${c.manufacturer} ${c.frame}`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <HealthBadge status={health.status} />
        <span className="font-mono text-sm text-slate-300">score {health.score}</span>
        <div className="ml-auto flex gap-2">
          <button
            onClick={() => downloadFile(`${compressor.id}-dataset.json`, exportJson(), 'application/json')}
            className="btn-ghost text-xs"
          >
            <FileJson className="h-3.5 w-3.5" /> JSON
          </button>
          <button
            onClick={() => downloadFile(`${compressor.id}-vibration.csv`, exportCsv(compressor.id, 'vibration_rms'), 'text/csv')}
            className="btn-ghost text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Vib CSV
          </button>
        </div>
      </header>

      <Nameplate compressor={compressor} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {ruls.length > 0 && (
            <div className="panel p-3">
              <div className="mb-2 text-xs uppercase tracking-wider text-slate-400">Predicted RUL</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {ruls.map((r) => (
                  <div key={r.sensor} className="rounded-md border border-ink-700 bg-ink-850 p-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-slate-400">{r.sensor}</span>
                      <span className="font-mono text-sm text-white">{r.daysToCritical}d</span>
                    </div>
                    <div className="text-[11px] text-slate-500">{r.reason}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {GROUPS.map(({ title, group }) => {
            const entries = sensorsByGroup[group];
            if (entries.length === 0) return null;
            return (
              <section key={group}>
                <h3 className="mb-2 text-xs uppercase tracking-wider text-slate-400">{title}</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {entries.map(([k, sensor]) => (
                    <TimeSeriesChart key={k} sensor={sensor} />
                  ))}
                </div>
              </section>
            );
          })}

          {compressor.sensors.vibration_rms?.spectrum && (
            <FftChart sensor={compressor.sensors.vibration_rms} />
          )}
        </div>

        <div className="space-y-4">
          <FailureModePanel compressor={compressor} />
        </div>
      </div>
    </div>
  );
}
