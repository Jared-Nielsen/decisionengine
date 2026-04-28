import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Sparkles, Volume2 } from 'lucide-react';
import { useCompressorStore } from '../stores/useCompressorStore';
import { useDiagnosticClock } from '../components/diagnostics/useDiagnosticClock';
import { SeverityChip } from '../components/diagnostics/SeverityChip';
import { pvIndicatorDescriptor } from '../components/diagnostics/PVIndicatorCard';
import { performanceMapDescriptor } from '../components/diagnostics/PerformanceMap';
import { shaftOrbitDescriptor } from '../components/diagnostics/ShaftOrbit';
import { fftWaterfallDescriptor } from '../components/diagnostics/FftWaterfall';
import { speak } from '../lib/tts';
import {
  severityForStress,
  type Severity,
  SEVERITY_COLOR,
} from '../lib/diagnosticsScenarios';
import type { Compressor } from '../types';
import type { DiagnosticDescriptor, Recommendation } from '../components/diagnostics/types';

const ALL_DIAGNOSTICS: DiagnosticDescriptor[] = [
  pvIndicatorDescriptor,
  performanceMapDescriptor,
  shaftOrbitDescriptor,
  fftWaterfallDescriptor,
];

function diagnosticsForKind(kind: Compressor['kind']): DiagnosticDescriptor[] {
  return ALL_DIAGNOSTICS.filter((d) => d.applies.includes(kind));
}

const SEVERITY_TO_ALERT_SEV = {
  healthy: null,
  watch: null,
  degraded: 'warn',
  critical: 'critical',
} as const;

export function DiagnosticsPage() {
  const stationId = useCompressorStore((s) => s.selectedStationId);
  const compressors = useCompressorStore((s) => s.compressors);
  const addAlert = useCompressorStore((s) => s.addAlert);

  const stationCompressors = useMemo(
    () => compressors.filter((c) => c.stationId === stationId),
    [compressors, stationId]
  );

  const [unitId, setUnitId] = useState<string | undefined>(stationCompressors[0]?.id);
  const compressor = stationCompressors.find((c) => c.id === unitId) ?? stationCompressors[0];

  // Reset selected diagnostic when the unit kind changes.
  const diagnostics = useMemo(
    () => (compressor ? diagnosticsForKind(compressor.kind) : []),
    [compressor]
  );
  const [diagId, setDiagId] = useState<string>(diagnostics[0]?.id ?? '');
  useEffect(() => {
    if (!diagnostics.find((d) => d.id === diagId)) {
      setDiagId(diagnostics[0]?.id ?? '');
    }
  }, [diagnostics, diagId]);
  const diagnostic = diagnostics.find((d) => d.id === diagId) ?? diagnostics[0];

  const [running, setRunning] = useState(true);
  const phase = useDiagnosticClock(running);
  const severity: Severity = severityForStress(phase.stress);

  // Dispatch a single alert per phase entry into degraded/critical, scoped by
  // unit + diagnostic. We track the last severity we posted so we don't spam.
  const lastSeverityRef = useRef<Severity>('healthy');
  useEffect(() => {
    if (!compressor || !diagnostic) return;
    const prev = lastSeverityRef.current;
    if (severity !== prev) {
      const sev = SEVERITY_TO_ALERT_SEV[severity];
      if (sev) {
        const rec = diagnostic.recommend({ phase, severity, compressor });
        addAlert({
          id: `diag-${compressor.id}-${diagnostic.id}-${Date.now()}`,
          t: Date.now(),
          compressorId: compressor.id,
          severity: sev,
          title: `[${diagnostic.label}] ${rec.headline}`,
          detail: rec.findings.join(' '),
          acknowledged: false,
        });
      }
      lastSeverityRef.current = severity;
    }
  }, [severity, compressor, diagnostic, addAlert, phase]);

  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);

  if (!compressor) {
    return <div className="text-slate-400">No compressors in this station.</div>;
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-semibold text-white">Diagnostics</h2>
        <div className="ml-2 flex flex-wrap gap-1 rounded-md border border-ink-700 bg-ink-900 p-0.5">
          {stationCompressors.map((c) => (
            <button
              key={c.id}
              onClick={() => setUnitId(c.id)}
              className={`rounded px-3 py-1 text-xs ${
                c.id === compressor.id ? 'bg-ink-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
              title={`${c.manufacturer} ${c.frame}`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <SeverityChip severity={severity} />
        <span className="text-[11px] uppercase tracking-wider text-slate-500">
          phase <span className="text-slate-200">{phase.phase}</span> · cycle{' '}
          <span className="font-mono text-slate-200">{(phase.cycleProgress * 100).toFixed(0)}%</span>
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setRunning((v) => !v)}
            className={`btn ${running ? 'border border-ink-700 bg-ink-850 text-slate-200 hover:bg-ink-800' : 'bg-accent-500 text-ink-950 hover:bg-accent-400'}`}
            aria-pressed={!running}
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Pause' : 'Resume'}
          </button>
          <button
            onClick={() => setRecommendation(diagnostic.recommend({ phase, severity, compressor }))}
            className="btn-primary"
            title="Generate engineer-grade analysis from current state"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Recommend
          </button>
        </div>
      </header>

      {/* Diagnostic tabs (filtered by kind) */}
      <div className="flex flex-wrap gap-2 border-b border-ink-700 pb-2">
        {diagnostics.map((d) => {
          const active = d.id === diagnostic.id;
          return (
            <button
              key={d.id}
              onClick={() => setDiagId(d.id)}
              className={`rounded-md border px-3 py-1.5 text-left text-xs transition-colors ${
                active
                  ? 'border-accent-500/50 bg-accent-500/10 text-white'
                  : 'border-ink-700 bg-ink-900 text-slate-300 hover:bg-ink-800 hover:text-white'
              }`}
              style={active ? { boxShadow: `0 0 0 1px ${SEVERITY_COLOR[severity]}55` } : undefined}
            >
              <div className="font-medium">{d.label}</div>
              <div className="text-[11px] text-slate-400">{d.subtitle}</div>
            </button>
          );
        })}
        {diagnostics.length === 0 && (
          <span className="text-sm text-slate-400">No diagnostic diagrams configured for this kind.</span>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>{diagnostic && diagnostic.render({ compressor, phase, severity })}</div>

        <div className="space-y-3">
          <div className="panel p-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-500">Scenario timeline</div>
            <PhaseTimeline cycleProgress={phase.cycleProgress} />
            <p className="mt-2 text-[11px] text-slate-400">
              Telemetry vacillates through Nominal → Warn → Critical → Recovery on a {Math.round(24)} s loop.
              Crossing into Warn or Critical pushes an alert into the global feed.
            </p>
          </div>

          {recommendation ? (
            <RecommendationCard rec={recommendation} severity={severity} compressorName={compressor.name} />
          ) : (
            <div className="panel p-3 text-sm text-slate-400">
              Press <span className="font-mono">Recommend</span> for a practical analysis of the
              current diagnostic frame. Pause the loop first if you want to inspect a steady-state
              snapshot.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PhaseTimeline({ cycleProgress }: { cycleProgress: number }) {
  const phases: { name: string; color: string }[] = [
    { name: 'Nominal',  color: '#10b981' },
    { name: 'Warn',     color: '#22d3ee' },
    { name: 'Critical', color: '#ef4444' },
    { name: 'Recovery', color: '#f59e0b' },
  ];
  return (
    <div className="mt-2">
      <div className="relative h-3 w-full overflow-hidden rounded-full bg-ink-850">
        <div className="absolute inset-y-0 left-0 flex w-full">
          {phases.map((p) => (
            <div key={p.name} className="h-full flex-1 opacity-70" style={{ background: p.color }} />
          ))}
        </div>
        <div
          className="absolute top-0 h-3 w-0.5 bg-white"
          style={{ left: `${cycleProgress * 100}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        {phases.map((p) => (
          <span key={p.name} className="font-mono">{p.name}</span>
        ))}
      </div>
    </div>
  );
}

function RecommendationCard({
  rec,
  severity,
  compressorName,
}: {
  rec: Recommendation;
  severity: Severity;
  compressorName: string;
}) {
  return (
    <div className="panel p-3">
      <div className="flex items-baseline justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-accent-400" />
          <span className="text-[10px] uppercase tracking-wider text-slate-500">Recommendation</span>
        </div>
        <SeverityChip severity={severity} />
      </div>
      <h3 className="mt-2 text-sm font-semibold text-white">{rec.headline}</h3>
      <ul className="mt-2 space-y-1 text-xs text-slate-300">
        {rec.findings.map((f, i) => (
          <li key={i} className="flex gap-1.5">
            <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-accent-400" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <div className="mt-2 rounded-md border border-accent-500/30 bg-accent-500/10 p-2 text-xs text-accent-200">
        <div className="text-[10px] uppercase tracking-wider text-accent-400">Action</div>
        <div className="mt-0.5 text-slate-100">{rec.action}</div>
      </div>
      {rec.citation && (
        <div className="mt-2 text-[11px] text-slate-500">
          Reference: <span className="font-mono text-slate-300">{rec.citation}</span>
        </div>
      )}
      <div className="mt-2 flex justify-end">
        <button
          onClick={() => speak(`${compressorName}. ${rec.headline}. ${rec.action}`)}
          className="btn-ghost text-[11px]"
          title="Speak recommendation"
        >
          <Volume2 className="h-3 w-3" />
          Speak
        </button>
      </div>
    </div>
  );
}
