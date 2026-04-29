import { Workflow, Zap } from 'lucide-react';
import { useReference } from '../ReferenceContext';
import { findConnector, findDataSource } from '../data-sources';
import { prettyJson } from './shared';

interface ConnectorDetailViewProps {
  connectorId: string;
}

export function ConnectorDetailView({ connectorId }: ConnectorDetailViewProps) {
  const { openNode, openLiveStreamForConnector } = useReference();
  const c = findConnector(connectorId);
  if (!c) {
    return (
      <div className="rounded-lg border border-dashed border-ink-700 bg-ink-900/50 p-4 text-xs text-slate-500">
        No connector registered with id{' '}
        <span className="font-mono text-amber-300">{connectorId}</span>.
      </div>
    );
  }
  const fromDs = findDataSource(c.fromId);
  const toDs = findDataSource(c.toId);

  return (
    <section className="space-y-3 rounded-xl border border-ink-700 bg-ink-950/40 p-3">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Workflow className="h-3.5 w-3.5 text-accent-400" />
            <span className="text-sm font-semibold text-slate-100">{c.label}</span>
          </div>
          <div className="mt-0.5 font-mono text-[10px] text-slate-500">{c.id}</div>
        </div>
        <button
          type="button"
          onClick={() => openLiveStreamForConnector(c.id)}
          className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-[10px] font-medium text-amber-200 transition hover:border-amber-400/60 hover:bg-amber-400/20"
        >
          <Zap className="h-3 w-3" />
          Live stream
        </button>
      </header>

      <div className="flex items-center justify-between gap-2 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1.5 text-[11px]">
        <button
          type="button"
          onClick={() => openNode(c.fromId)}
          disabled={!fromDs}
          className="min-w-0 flex-1 truncate text-left text-slate-200 hover:text-amber-200 disabled:text-slate-500"
        >
          {fromDs ? fromDs.name : c.fromId}
        </button>
        <span className="font-mono text-amber-400">-&gt;</span>
        <button
          type="button"
          onClick={() => openNode(c.toId)}
          disabled={!toDs}
          className="min-w-0 flex-1 truncate text-right text-slate-200 hover:text-amber-200 disabled:text-slate-500"
        >
          {toDs ? toDs.name : c.toId}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full border border-accent-400/40 bg-accent-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-accent-400">
          {c.format}
        </span>
        <span className="rounded-md border border-ink-700 bg-ink-900/60 px-2 py-0.5 font-mono text-[10px] text-slate-400">
          {c.frequency}
        </span>
        {c.eventDriven && (
          <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-300">
            event-driven
          </span>
        )}
        <span className="rounded-md border border-ink-700 bg-ink-900/60 px-2 py-0.5 font-mono text-[10px] text-slate-400">
          ~{c.payloadKbAvg.toFixed(1)} KB
        </span>
      </div>

      {c.notes && (
        <blockquote className="border-l-2 border-amber-400/40 bg-ink-900/40 px-3 py-2 text-[11px] text-slate-300">
          {c.notes}
        </blockquote>
      )}

      <div>
        <div className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
          JSON sample
        </div>
        <pre className="max-h-72 overflow-auto rounded-md border border-ink-700 bg-ink-950/80 px-3 py-2 font-mono text-[10.5px] leading-snug text-slate-300">
          {prettyJson(c.jsonSample)}
        </pre>
      </div>
    </section>
  );
}
