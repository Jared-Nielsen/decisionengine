import { useMemo, useState } from 'react';
import { Database, Workflow } from 'lucide-react';
import { useReference } from '../ReferenceContext';
import { DATA_SOURCES } from '../data-sources';
import type { DataQualityMetric, DataSource, SystemKind } from '../types';
import { SYSTEM_KIND_META } from './shared';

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

export function DataSourcesListView() {
  const { openDiagram, openNode, view, openDataSources } = useReference();
  const [activeKinds, setActiveKinds] = useState<Set<SystemKind>>(new Set());

  const scopeIds =
    view.kind === 'data-sources' && view.filterSourceIds
      ? new Set(view.filterSourceIds)
      : null;
  const scopeLabel =
    view.kind === 'data-sources' ? view.scopeLabel : undefined;

  const scopedSources = useMemo(
    () => (scopeIds ? DATA_SOURCES.filter((d) => scopeIds.has(d.id)) : DATA_SOURCES),
    [scopeIds],
  );

  const allKinds = useMemo(() => {
    const set = new Set<SystemKind>();
    for (const ds of scopedSources) set.add(ds.kind);
    return Array.from(set).sort((a, b) =>
      SYSTEM_KIND_META[a].label.localeCompare(SYSTEM_KIND_META[b].label),
    );
  }, [scopedSources]);

  const filtered = useMemo(() => {
    if (activeKinds.size === 0) return scopedSources;
    return scopedSources.filter((d) => activeKinds.has(d.kind));
  }, [scopedSources, activeKinds]);

  const toggleKind = (k: SystemKind) => {
    setActiveKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-md border border-accent-400/30 bg-accent-400/10 p-1.5 text-accent-400">
            <Database className="h-4 w-4" />
          </div>
          <div>
            <div className="text-base font-semibold text-slate-100">
              Data Sources
              {scopeLabel && (
                <span className="ml-2 text-[11px] font-medium text-amber-200">
                  · {scopeLabel}
                </span>
              )}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              {scopedSources.length} of {DATA_SOURCES.length} source
              {DATA_SOURCES.length === 1 ? '' : 's'}
              {scopeIds ? ' linked to this visualization' : ' registered'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {scopeIds && (
            <button
              type="button"
              onClick={openDataSources}
              className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-900/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-amber-400/40 hover:text-amber-200"
              title="Show all registered sources"
            >
              View all
            </button>
          )}
          <button
            type="button"
            onClick={openDiagram}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-200 transition hover:border-amber-400/60 hover:bg-amber-400/20"
          >
            <Workflow className="h-3.5 w-3.5" />
            Show diagram
          </button>
        </div>
      </header>

      {allKinds.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {allKinds.map((k) => {
            const meta = SYSTEM_KIND_META[k];
            const isActive = activeKinds.has(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => toggleKind(k)}
                className="rounded-full border px-2 py-0.5 text-[10px] font-medium transition"
                style={{
                  borderColor: isActive ? meta.color : '#243155',
                  background: isActive ? `${meta.color}22` : 'transparent',
                  color: isActive ? meta.color : '#94a3b8',
                }}
              >
                {meta.label}
              </button>
            );
          })}
          {activeKinds.size > 0 && (
            <button
              type="button"
              onClick={() => setActiveKinds(new Set())}
              className="rounded-full border border-ink-700 px-2 py-0.5 text-[10px] text-slate-500 hover:text-amber-200"
            >
              clear
            </button>
          )}
        </div>
      )}

      {filtered.length === 0 && (
        <div className="rounded-lg border border-dashed border-ink-700 bg-ink-900/50 p-6 text-center text-xs text-slate-500">
          {DATA_SOURCES.length === 0
            ? 'No data sources have been registered yet.'
            : 'No sources match the active filters.'}
        </div>
      )}

      <ul className="space-y-2">
        {filtered.map((ds) => (
          <li key={ds.id}>
            <DataSourceCard ds={ds} onOpen={() => openNode(ds.id)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function DataSourceCard({ ds, onOpen }: { ds: DataSource; onOpen: () => void }) {
  const meta = SYSTEM_KIND_META[ds.kind];
  const topMetrics = ds.qualityMetrics.slice(0, 3);
  const integrationKeys = ds.integrationDetails
    ? (Object.keys(ds.integrationDetails) as SystemKind[])
    : [];

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group block w-full rounded-xl border border-ink-700 bg-ink-950/40 p-3 text-left transition hover:border-amber-400/40 hover:bg-ink-900/60"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-slate-100 group-hover:text-amber-100">
              {ds.name}
            </span>
            <span
              className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
              style={{ background: `${meta.color}22`, color: meta.color }}
            >
              {meta.label}
            </span>
          </div>
          <div className="mt-0.5 truncate text-[11px] text-slate-500">{ds.vendor}</div>
        </div>
        <span className="flex-shrink-0 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-0.5 font-mono text-[10px] text-slate-400">
          {ds.freshness}
        </span>
      </div>

      <p className="mt-2 line-clamp-2 text-[11px] leading-snug text-slate-400">{ds.description}</p>

      {topMetrics.length > 0 && (
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {topMetrics.map((m) => (
            <div
              key={m.label}
              className="rounded-md border border-ink-700/60 bg-ink-900/40 px-2 py-1"
            >
              <div className="text-[9px] uppercase tracking-wider text-slate-500">{m.label}</div>
              <div className={`mt-0.5 font-mono text-[11px] ${qualityToneClass(m.tone)}`}>
                {m.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {integrationKeys.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {integrationKeys.map((k) => {
            const km = SYSTEM_KIND_META[k];
            return (
              <span
                key={k}
                className="rounded-full border px-1.5 py-0.5 text-[9px]"
                style={{ borderColor: `${km.color}55`, color: km.color }}
              >
                {km.label}
              </span>
            );
          })}
        </div>
      )}
    </button>
  );
}
