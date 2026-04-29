import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Gauge,
  Thermometer,
  Wind,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { useCompressorStore } from '../stores/useCompressorStore';
import { compressorHealth, sensorStats } from '../lib/analytics';
import { KpiCard } from '../components/KpiCard';
import { HealthBadge } from '../components/HealthBadge';
import { DRIVER_LABELS } from '../data/compressorTemplates';

function fmt(value: number, digits = 1) {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(digits);
}

const SERVICE_LABEL: Record<string, string> = {
  gathering: 'Gas gathering',
  booster: 'Field booster',
  'residue-export': 'Residue export',
  'pipeline-transmission': 'Pipeline transmission',
  'processing-feed': 'Processing feed',
};

export function DashboardPage() {
  const stationId = useCompressorStore((s) => s.selectedStationId);
  const stations = useCompressorStore((s) => s.stations);
  const compressors = useCompressorStore((s) => s.compressors);
  const alerts = useCompressorStore((s) => s.alerts);

  const station = stations.find((s) => s.id === stationId);
  const stationCompressors = useMemo(
    () => compressors.filter((c) => c.stationId === stationId),
    [compressors, stationId]
  );

  const summary = useMemo(() => {
    if (stationCompressors.length === 0) {
      return { score: 0, vibration: NaN, discharge: NaN, flow: 0, efficiency: NaN, criticals: 0 };
    }
    const healths = stationCompressors.map(compressorHealth);
    const score = Math.round(healths.reduce((a, b) => a + b.score, 0) / healths.length);
    const vibVals = stationCompressors
      .map((c) => (c.sensors.vibration_rms ? sensorStats(c.sensors.vibration_rms).current : NaN))
      .filter(Number.isFinite);
    const discVals = stationCompressors
      .map((c) => (c.sensors.discharge_temp ? sensorStats(c.sensors.discharge_temp).current : NaN))
      .filter(Number.isFinite);
    const flowVals = stationCompressors.map((c) =>
      c.sensors.flow ? sensorStats(c.sensors.flow).current : 0
    );
    const effVals = stationCompressors
      .map((c) => (c.sensors.efficiency ? sensorStats(c.sensors.efficiency).current : NaN))
      .filter(Number.isFinite);
    return {
      score,
      vibration: vibVals.length ? Math.max(...vibVals) : NaN,
      discharge: discVals.length ? Math.max(...discVals) : NaN,
      flow: flowVals.reduce((a, b) => a + b, 0),
      efficiency: effVals.length ? effVals.reduce((a, b) => a + b, 0) / effVals.length : NaN,
      criticals: healths.filter((h) => h.status === 'critical').length,
    };
  }, [stationCompressors]);

  const stationAlerts = useMemo(
    () =>
      alerts.filter(
        (a) => !a.acknowledged && stationCompressors.some((c) => c.id === a.compressorId)
      ),
    [alerts, stationCompressors]
  );

  if (!station) {
    return <div className="text-slate-400">Select a station to begin.</div>;
  }

  const slaUtil = station.throughputMmcfd > 0 ? (summary.flow / station.throughputMmcfd) * 100 : 0;
  const recipCount = stationCompressors.filter((c) => c.kind === 'reciprocating').length;
  const centCount = stationCompressors.filter((c) => c.kind === 'centrifugal').length;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">{station.name}</h2>
          <p className="text-sm text-slate-400">
            {station.basin} · {station.region} · {SERVICE_LABEL[station.service] ?? station.service} ·{' '}
            {recipCount} recip / {centCount} centrifugal · SLA {station.throughputMmcfd} mmcfd
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-wider text-slate-400">Throughput vs SLA</div>
          <div className="font-mono text-2xl text-white">{fmt(slaUtil, 0)}%</div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <KpiCard
          icon={Activity}
          label="Composite Health"
          value={String(summary.score)}
          unit="/100"
          status={
            summary.score >= 90
              ? 'healthy'
              : summary.score >= 75
              ? 'watch'
              : summary.score >= 60
              ? 'degraded'
              : 'critical'
          }
          hint={`${summary.criticals} critical`}
        />
        <KpiCard
          icon={Gauge}
          label="Max Vibration"
          value={fmt(summary.vibration, 2)}
          unit="ips"
          status={summary.vibration >= 1.0 ? 'critical' : summary.vibration >= 0.5 ? 'degraded' : 'healthy'}
          hint="API 670 / ISO 20816"
        />
        <KpiCard
          icon={Thermometer}
          label="Max Discharge T"
          value={fmt(summary.discharge, 0)}
          unit="°F"
          status={
            summary.discharge >= 350 ? 'critical' : summary.discharge >= 325 ? 'degraded' : 'healthy'
          }
        />
        <KpiCard
          icon={Wind}
          label="Total Flow"
          value={fmt(summary.flow, 0)}
          unit="mmcfd"
          hint={`SLA ${station.throughputMmcfd}`}
        />
        <KpiCard
          icon={Zap}
          label="Avg Efficiency"
          value={fmt(summary.efficiency, 1)}
          unit="%"
          status={
            summary.efficiency < 70 ? 'critical' : summary.efficiency < 78 ? 'degraded' : 'healthy'
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="panel lg:col-span-2">
          <header className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
            <h3 className="text-sm font-semibold text-white">Compressors</h3>
            <Link to="../monitoring" className="text-xs text-accent-400 hover:text-accent-500">
              View monitoring →
            </Link>
          </header>
          <ul>
            {stationCompressors.map((c) => {
              const h = compressorHealth(c);
              const vib = c.sensors.vibration_rms ? sensorStats(c.sensors.vibration_rms) : undefined;
              const flow = c.sensors.flow ? sensorStats(c.sensors.flow) : undefined;
              const eff = c.sensors.efficiency ? sensorStats(c.sensors.efficiency) : undefined;
              return (
                <li key={c.id} className="border-b border-ink-700/60 last:border-b-0">
                  <Link
                    to={`../monitoring?cid=${c.id}`}
                    className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-ink-800/50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white">{c.name}</span>
                        <span className="font-mono text-xs text-slate-400">{c.tag}</span>
                        <HealthBadge status={h.status} />
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {c.manufacturer} {c.frame} · {DRIVER_LABELS[c.driver]} ·{' '}
                        {c.ratedPowerKw.toLocaleString()} kW
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-right text-xs">
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Vib (ips)</div>
                        <div className="font-mono text-slate-200">{vib ? vib.current.toFixed(2) : '—'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Flow</div>
                        <div className="font-mono text-slate-200">{flow ? flow.current.toFixed(0) : '—'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Eff %</div>
                        <div className="font-mono text-slate-200">{eff ? eff.current.toFixed(1) : '—'}</div>
                      </div>
                    </div>
                    <div className="ml-2 w-16 text-right">
                      <div className="font-mono text-lg text-white">{h.score}</div>
                      <div className="text-[10px] uppercase text-slate-500">score</div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-500" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="panel">
          <header className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
            <h3 className="text-sm font-semibold text-white">Active Alerts</h3>
            <span className="text-xs text-slate-400">{stationAlerts.length} unacked</span>
          </header>
          <ul>
            {stationAlerts.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-slate-500">All clear</li>
            )}
            {stationAlerts.map((a) => (
              <li key={a.id} className="border-b border-ink-700/60 px-4 py-3 last:border-b-0">
                <div className="flex items-start gap-2">
                  <HealthBadge
                    status={
                      a.severity === 'critical'
                        ? 'critical'
                        : a.severity === 'warn'
                        ? 'degraded'
                        : 'watch'
                    }
                  />
                  <div>
                    <div className="text-sm font-medium text-white">{a.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{a.detail}</div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
