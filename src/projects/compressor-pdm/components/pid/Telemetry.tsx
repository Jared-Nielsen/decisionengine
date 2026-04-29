import { useMemo } from 'react';
import { X } from 'lucide-react';
import {
  getPidEdgeTelemetry,
  getPidEntityTelemetry,
  type PidEdgeTelemetry,
  type PidEntityTelemetry,
} from '../../data/cdfFixtures';
import type { CdfTimeSeries } from '../../data/cdfFixtures';
import type { HealthStatus } from '../../types';

const STATUS_COLOR: Record<HealthStatus, string> = {
  healthy: '#10b981',
  watch: '#22d3ee',
  degraded: '#f59e0b',
  critical: '#ef4444',
};

export type PidSelection =
  | { kind: 'node'; assetExternalId: string }
  | { kind: 'edge'; relationshipExternalId: string };

interface PanelProps {
  selection: PidSelection | null;
  onClose: () => void;
}

export function PidTelemetryPanel({ selection, onClose }: PanelProps) {
  const data = useMemo(() => {
    if (!selection) return null;
    if (selection.kind === 'node') {
      return { kind: 'node' as const, payload: getPidEntityTelemetry(selection.assetExternalId) };
    }
    return { kind: 'edge' as const, payload: getPidEdgeTelemetry(selection.relationshipExternalId) };
  }, [selection]);

  return (
    <aside className="ml-3 flex h-full w-80 shrink-0 flex-col overflow-hidden rounded-md border border-ink-700 bg-ink-900">
      <header className="flex items-center justify-between border-b border-ink-700 px-3 py-2">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400">Telemetry</div>
          <div className="text-[10px] text-slate-500">Synthesized from CDF fixtures.</div>
        </div>
        {selection && (
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-ink-800 hover:text-white"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </header>
      <div className="flex-1 overflow-y-auto px-3 py-3 text-slate-200">
        {!selection && <EmptyState />}
        {selection && data?.kind === 'node' && <NodeBody data={data.payload} />}
        {selection && data?.kind === 'edge' && <EdgeBody data={data.payload} />}
      </div>
    </aside>
  );
}

function EmptyState() {
  return (
    <div className="text-xs text-slate-400">
      Click any equipment node or pipeline segment to inspect its CDF-modeled assets, time series,
      events, and relationships.
    </div>
  );
}

function NodeBody({ data }: { data: PidEntityTelemetry | null }) {
  if (!data) return <div className="text-xs text-slate-400">No CDF entity for this node.</div>;
  const { asset, timeSeries, events, relationships } = data;
  const tag = asset.metadata?.tag ?? asset.name;
  const status = aggregateStatus(timeSeries);

  return (
    <div className="space-y-3 text-xs">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: STATUS_COLOR[status] }}
          />
          <span className="font-semibold text-white">{asset.name}</span>
        </div>
        <div className="font-mono text-[10px] text-slate-400">{tag}</div>
        <div className="break-all font-mono text-[9px] text-slate-500">{asset.externalId}</div>
      </div>

      <Section title={`Time series · ${timeSeries.length}`}>
        {timeSeries.length === 0 ? (
          <div className="text-slate-500">No series wired.</div>
        ) : (
          <ul className="space-y-1.5">
            {timeSeries.map((s) => (
              <li key={s.ts.externalId} className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-slate-200">{s.ts.metadata?.signal ?? s.ts.name}</div>
                  <div className="truncate text-[10px] text-slate-500">{s.ts.description}</div>
                </div>
                <MiniSpark values={s.series.slice(-50).map((d) => d.value)} />
                <div className="w-16 text-right font-mono text-[10px] text-accent-400">
                  {formatLatest(s.latest?.value, s.ts.unit)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Events · ${events.length}`}>
        {events.length === 0 ? (
          <div className="text-slate-500">No events.</div>
        ) : (
          <ul className="space-y-1">
            {events.slice(0, 3).map((e) => (
              <li key={e.externalId} className="rounded bg-ink-800/60 p-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    {e.type}
                    {e.subtype ? ` · ${e.subtype}` : ''}
                  </span>
                  <span className="font-mono text-[9px] text-slate-500">
                    {e.startTime ? formatTime(e.startTime) : ''}
                  </span>
                </div>
                <div className="mt-0.5 line-clamp-2 text-slate-200">{e.description}</div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={`Relationships · ${relationships.length}`}>
        {relationships.length === 0 ? (
          <div className="text-slate-500">None.</div>
        ) : (
          <ul className="space-y-1 font-mono text-[10px]">
            {relationships.slice(0, 8).map((r) => {
              const isSource = r.sourceExternalId === asset.externalId;
              const other = isSource ? r.targetExternalId : r.sourceExternalId;
              return (
                <li key={r.externalId} className="flex items-center gap-1 text-slate-300">
                  <span className="text-slate-500">{isSource ? 'out →' : '← in '}</span>
                  <span className="truncate">{other}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </div>
  );
}

function EdgeBody({ data }: { data: PidEdgeTelemetry | null }) {
  if (!data) return <div className="text-xs text-slate-400">No relationship for this edge.</div>;
  const { rel, source, target, flowSeries } = data;
  const md = rel.metadata ?? {};
  const lineTag = md.lineTag ?? rel.externalId.split(':').pop();
  const latest = flowSeries?.series.length
    ? flowSeries.series[flowSeries.series.length - 1]
    : undefined;

  return (
    <div className="space-y-3 text-xs">
      <div className="space-y-1">
        <div className="font-semibold text-white">Pipe segment</div>
        <div className="font-mono text-[10px] text-slate-400">{lineTag}</div>
      </div>

      <Section title="Endpoints">
        <div className="space-y-1 font-mono text-[10px] text-slate-300">
          <div className="flex items-start gap-1">
            <span className="text-slate-500">from</span>
            <span className="break-all">{source?.name ?? rel.sourceExternalId}</span>
          </div>
          <div className="flex items-start gap-1">
            <span className="text-slate-500">to</span>
            <span className="break-all">{target?.name ?? rel.targetExternalId}</span>
          </div>
        </div>
      </Section>

      <Section title="Specification">
        <dl className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono text-[10px]">
          <dt className="text-slate-500">Service</dt>
          <dd className="text-slate-200">{md.service ?? '—'}</dd>
          <dt className="text-slate-500">Phase</dt>
          <dd className="text-slate-200">{md.phase ?? '—'}</dd>
          <dt className="text-slate-500">Size</dt>
          <dd className="text-slate-200">{md.lineSizeInches ? `${md.lineSizeInches}"` : '—'}</dd>
          <dt className="text-slate-500">Design</dt>
          <dd className="text-slate-200">
            {md.designPressurePsi ? `${md.designPressurePsi} psi` : '—'}
          </dd>
        </dl>
      </Section>

      <Section title="Flow">
        {flowSeries ? (
          <div className="flex items-center gap-2">
            <MiniSpark values={flowSeries.series.slice(-50).map((d) => d.value)} />
            <div className="font-mono text-[10px] text-accent-400">
              {formatLatest(latest?.value, flowSeries.ts.unit)}
            </div>
          </div>
        ) : (
          <div className="text-slate-500">No flow series wired to this line.</div>
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1">
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{title}</div>
      {children}
    </section>
  );
}

export function MiniSpark({ values }: { values: number[] }) {
  if (values.length < 2) {
    return <svg width={60} height={16} aria-hidden />;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = 60 / (values.length - 1);
  const points = values
    .map((v, i) => {
      const x = i * stepX;
      const y = 16 - ((v - min) / range) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width={60} height={16} aria-hidden>
      <polyline points={points} fill="none" stroke="#22d3ee" strokeWidth={1.2} />
    </svg>
  );
}

function aggregateStatus(timeSeries: PidEntityTelemetry['timeSeries']): HealthStatus {
  // Conservative: bool-step alarms with a 1 latch as critical, otherwise healthy.
  // Sub-component / compressor health is computed elsewhere.
  for (const s of timeSeries) {
    if (s.ts.isStep && s.latest && s.latest.value >= 1) return 'critical';
  }
  return 'healthy';
}

function formatLatest(v: number | undefined, unit: string | undefined): string {
  if (v === undefined || Number.isNaN(v)) return '—';
  const abs = Math.abs(v);
  const fmt = abs >= 100 ? v.toFixed(0) : abs >= 10 ? v.toFixed(1) : v.toFixed(2);
  return unit ? `${fmt} ${unit}` : fmt;
}

function formatTime(t: number): string {
  const d = new Date(t);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Local re-import for module typing — keeps the file self-contained.
export type { CdfTimeSeries };
