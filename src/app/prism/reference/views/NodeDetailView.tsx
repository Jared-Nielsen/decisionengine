import { Activity, Zap } from 'lucide-react';
import { useReference } from '../ReferenceContext';
import { findDataSource } from '../data-sources';
import type { DataQualityMetric, SystemKind } from '../types';
import { SYSTEM_KIND_META, prettyJson } from './shared';

function qualityToneClass(tone?: DataQualityMetric['tone']): string {
  switch (tone) {
    case 'ok':
      return 'text-emerald-300';
    case 'warn':
      return 'text-amber-300';
    case 'danger':
      return 'text-red-300';
    default:
      return 'text-slate-300';
  }
}

interface NodeDetailViewProps {
  nodeId: string;
}

export function NodeDetailView({ nodeId }: NodeDetailViewProps) {
  const { openLiveStreamForNode } = useReference();
  const ds = findDataSource(nodeId);
  if (!ds) {
    return (
      <div className="rounded-lg border border-dashed border-ink-700 bg-ink-900/50 p-4 text-xs text-slate-500">
        No data source registered with id <span className="font-mono text-amber-300">{nodeId}</span>.
      </div>
    );
  }
  const meta = SYSTEM_KIND_META[ds.kind];
  const integrationKeys = ds.integrationDetails
    ? (Object.keys(ds.integrationDetails) as SystemKind[])
    : [];

  return (
    <section className="space-y-3 rounded-xl border border-ink-700 bg-ink-950/40 p-3">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-accent-400" />
            <span className="text-sm font-semibold text-slate-100">{ds.name}</span>
            <span
              className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
              style={{ background: `${meta.color}22`, color: meta.color }}
            >
              {meta.label}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">{ds.vendor}</div>
        </div>
        <button
          type="button"
          onClick={() => openLiveStreamForNode(ds.id)}
          className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[10px] font-medium text-amber-200 transition hover:border-amber-400/60 hover:bg-amber-400/20"
        >
          <Zap className="h-3 w-3" />
          Live stream
        </button>
      </header>

      <p className="text-[11px] leading-snug text-slate-300">{ds.description}</p>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-md border border-ink-700 bg-ink-900/60 px-2 py-0.5 font-mono text-[10px] text-slate-400">
          freshness · {ds.freshness}
        </span>
        {ds.schema && (
          <span className="rounded-md border border-ink-700 bg-ink-900/60 px-2 py-0.5 font-mono text-[10px] text-slate-400">
            schema · {ds.schema}
          </span>
        )}
        {ds.group && (
          <span className="rounded-md border border-ink-700 bg-ink-900/60 px-2 py-0.5 font-mono text-[10px] text-slate-400">
            group · {ds.group}
          </span>
        )}
      </div>

      {ds.qualityMetrics.length > 0 && (
        <div>
          <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
            Quality metrics
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ds.qualityMetrics.map((m) => (
              <div
                key={m.label}
                className="rounded-md border border-ink-700/60 bg-ink-900/40 px-2 py-1"
              >
                <div className="text-[9px] uppercase tracking-wider text-slate-500">
                  {m.label}
                </div>
                <div className={`mt-0.5 font-mono text-[11px] ${qualityToneClass(m.tone)}`}>
                  {m.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {integrationKeys.length > 0 && ds.integrationDetails && (
        <div>
          <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
            Integration cross-references
          </div>
          <ul className="space-y-1.5">
            {integrationKeys.map((k) => {
              const detail = ds.integrationDetails?.[k];
              if (!detail) return null;
              const km = SYSTEM_KIND_META[k];
              return (
                <li
                  key={k}
                  className="rounded-md border border-ink-700/60 bg-ink-900/40 p-2"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                      style={{ background: `${km.color}22`, color: km.color }}
                    >
                      {km.label}
                    </span>
                    <span className="break-all font-mono text-[10px] text-slate-300">
                      {detail.resource}
                    </span>
                  </div>
                  {detail.notes && (
                    <div className="mt-1 text-[10.5px] text-slate-400">{detail.notes}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div>
        <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
          JSON sample
        </div>
        <pre className="max-h-72 overflow-auto rounded-md border border-ink-700 bg-ink-950/80 px-3 py-2 font-mono text-[10.5px] leading-snug text-slate-300">
          {prettyJson(ds.jsonSample)}
        </pre>
      </div>
    </section>
  );
}
