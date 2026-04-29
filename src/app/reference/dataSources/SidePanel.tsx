import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, Copy, ExternalLink, Pause, Play, X } from 'lucide-react';
import type { DataEdgeSpec, DataSourceSpec } from '@/projects/reference-types';
import { CATEGORY_STYLES } from './nodes';
import { useNodeBuffer, useLiveFeed, type LiveSample } from './LiveFeedContext';
import { formatBytes, formatHz, formatNumber } from './format';

export type SidePanelSelection =
  | { kind: 'node'; node: DataSourceSpec }
  | { kind: 'edge'; edge: DataEdgeSpec; source: DataSourceSpec; target: DataSourceSpec };

interface Props {
  selection: SidePanelSelection | null;
  onClose: () => void;
}

export function SidePanel({ selection, onClose }: Props) {
  return (
    <AnimatePresence>
      {selection && (
        <motion.aside
          key={panelKey(selection)}
          initial={{ x: 24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 24, opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="panel ml-3 flex h-full w-[360px] shrink-0 flex-col overflow-hidden"
        >
          <header className="flex items-center justify-between border-b border-ink-700 px-4 py-2.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-400">
              {selection.kind === 'node' ? 'Node detail' : 'Edge detail'}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-slate-400 hover:bg-ink-800 hover:text-white"
              aria-label="Close panel"
            >
              <X className="h-4 w-4" />
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-4 py-3">
            {selection.kind === 'node' ? (
              <NodePanel node={selection.node} />
            ) : (
              <EdgePanel
                edge={selection.edge}
                source={selection.source}
                target={selection.target}
              />
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function panelKey(s: SidePanelSelection) {
  return s.kind === 'node' ? `node:${s.node.id}` : `edge:${s.edge.id}`;
}

// ───────────────────────────── Node panel ──────────────────────────────────

function NodePanel({ node }: { node: DataSourceSpec }) {
  const style = CATEGORY_STYLES[node.category];
  const buffer = useNodeBuffer(node.id);
  const { enabled } = useLiveFeed();
  const [streamSample, setStreamSample] = useState<unknown>(node.sampleJson);

  // While the panel is open and the live feed is on, stream the latest sample.
  useEffect(() => {
    if (!enabled || !node.generate) {
      setStreamSample(node.sampleJson);
      return;
    }
    setStreamSample(node.generate());
    const id = window.setInterval(() => {
      setStreamSample(node.generate?.() ?? node.sampleJson);
    }, 1000);
    return () => window.clearInterval(id);
  }, [node, enabled]);

  const Icon = style.icon;

  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <span
            className="pill"
            style={{ background: style.badge, color: style.badgeFg }}
          >
            <Icon className="h-3 w-3" />
            {style.label}
          </span>
          {typeof node.generate === 'function' && (
            <span className="pill bg-accent-500/15 text-accent-400">
              {enabled ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              live
            </span>
          )}
        </div>
        <h3 className="text-base font-semibold text-white">{node.label}</h3>
        <p className="font-mono text-[11px] text-slate-500">{node.id}</p>
        <p className="text-sm leading-snug text-slate-300">{node.description}</p>
        {node.throughput && (
          <ThroughputStrip
            recordsPerSec={node.throughput.recordsPerSec}
            bytesPerSec={node.throughput.bytesPerSec}
          />
        )}
      </header>

      {typeof node.generate === 'function' && buffer.length > 0 && (
        <RecentSamples buffer={buffer} />
      )}

      <SampleJsonBlock value={streamSample} />

      {node.schema.length > 0 && <SchemaTable fields={node.schema} />}

      {node.category === 'sink' && <SinkLinks node={node} />}
    </div>
  );
}

function ThroughputStrip({
  recordsPerSec,
  bytesPerSec,
}: {
  recordsPerSec: number;
  bytesPerSec: number;
}) {
  const samplesPerMin = recordsPerSec * 60;
  const mbPerDay = (bytesPerSec * 86400) / 1_000_000;
  return (
    <div className="grid grid-cols-2 gap-2">
      <Stat label="rate" value={formatHz(recordsPerSec)} />
      <Stat label="bandwidth" value={formatBytes(bytesPerSec)} />
      <Stat label="samples/min" value={formatNumber(samplesPerMin)} />
      <Stat label="MB/day" value={formatNumber(mbPerDay, 2)} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="font-mono text-xs text-slate-100">{value}</div>
    </div>
  );
}

function RecentSamples({ buffer }: { buffer: LiveSample[] }) {
  const recent = buffer.slice(-5).reverse();
  return (
    <section>
      <SectionHeader>Recent samples</SectionHeader>
      <ul className="space-y-1">
        {recent.map((s) => (
          <li
            key={s.seq}
            className="flex items-start gap-2 rounded-md border border-ink-700 bg-ink-850 px-2 py-1 font-mono text-[10px] text-slate-300"
          >
            <span className="shrink-0 text-slate-500">
              {new Date(s.t).toISOString().slice(11, 19)}
            </span>
            <span className="min-w-0 flex-1 truncate">{compactInline(s.value)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SchemaTable({
  fields,
}: {
  fields: DataSourceSpec['schema'];
}) {
  return (
    <section>
      <SectionHeader>Schema</SectionHeader>
      <div className="overflow-hidden rounded-md border border-ink-700">
        <table className="w-full table-fixed text-left text-[11px]">
          <thead className="bg-ink-850 text-[10px] uppercase tracking-wider text-slate-500">
            <tr>
              <th className="w-[34%] px-2 py-1.5 font-medium">field</th>
              <th className="w-[26%] px-2 py-1.5 font-medium">type</th>
              <th className="px-2 py-1.5 font-medium">description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-700">
            {fields.map((f) => (
              <tr key={f.name} className="align-top">
                <td className="px-2 py-1.5 font-mono text-slate-200">{f.name}</td>
                <td className="px-2 py-1.5 font-mono text-slate-400">
                  {f.type}
                  {f.unit ? <span className="text-slate-500"> · {f.unit}</span> : null}
                </td>
                <td className="px-2 py-1.5 text-slate-300">{f.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SampleJsonBlock({ value }: { value: unknown }) {
  const text = useMemo(() => safeStringify(value), [value]);
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      // Clipboard access may be blocked (e.g. file://) — silently no-op.
    }
  };

  return (
    <section>
      <div className="mb-1.5 flex items-center justify-between">
        <SectionHeader noMargin>Sample JSON</SectionHeader>
        <button
          type="button"
          onClick={onCopy}
          className="btn-ghost h-6 !py-0.5 !text-[10px]"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      <pre className="panel max-h-[260px] overflow-auto px-3 py-2 font-mono text-[11px] leading-snug text-slate-200">
        {text}
      </pre>
    </section>
  );
}

const SINK_LINKS: { match: (id: string) => boolean; href: string; label: string }[] = [
  { match: (id) => id === 'sink.dashboard_kpi', href: '/dashboard', label: 'Dashboard' },
  { match: (id) => id === 'sink.monitoring_chart', href: '/monitoring', label: 'Monitoring' },
  { match: (id) => id === 'sink.fft_chart', href: '/monitoring', label: 'Monitoring · FFT' },
  { match: (id) => id === 'sink.twin_highlights', href: '/twin', label: '3D Twin' },
  { match: (id) => id === 'sink.pid_overlay', href: '/diagram', label: 'P&ID Diagram' },
  { match: (id) => id === 'sink.decisions_list', href: '/decisions', label: 'Decisions' },
  { match: (id) => id === 'sink.maintenance_gantt', href: '/maintenance', label: 'Maintenance Gantt' },
  { match: (id) => id === 'sink.alerts_tts', href: '/dashboard', label: 'Dashboard (alerts bell)' },
];

function SinkLinks({ node }: { node: DataSourceSpec }) {
  // Resolve the active project id off the URL so links stay project-scoped.
  const m = window.location.pathname.match(/^\/p\/([^/]+)/);
  const projectId = m?.[1] ?? '';
  const direct = (node.consumedBy ?? []).filter((c) => c.startsWith('/p/'));
  const heuristic = SINK_LINKS.filter((l) => l.match(node.id)).map((l) => ({
    href: `/p/${projectId}${l.href}`,
    label: l.label,
  }));
  // Prefer explicit `/p/...` consumedBy entries, fall back to heuristic by id.
  const links = direct.length > 0
    ? direct.map((href) => ({
        href,
        label: href.replace(`/p/${projectId}/`, '') || href,
      }))
    : heuristic;

  if (links.length === 0) return null;
  return (
    <section>
      <SectionHeader>Where this is shown</SectionHeader>
      <ul className="space-y-1">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              to={l.href}
              className="panel panel-hover group flex items-center gap-2 px-2.5 py-1.5 text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5 text-accent-400" />
              <span className="flex-1 truncate text-slate-200">{l.label}</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-500 group-hover:translate-x-0.5 group-hover:text-accent-400" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ───────────────────────────── Edge panel ──────────────────────────────────

function EdgePanel({
  edge,
  source,
  target,
}: {
  edge: DataEdgeSpec;
  source: DataSourceSpec;
  target: DataSourceSpec;
}) {
  const tp = edge.throughput ?? source.throughput;
  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <span className="pill bg-ink-800 text-slate-300">edge</span>
        <h3 className="text-sm font-semibold text-white">
          {source.label}
          <span className="px-1 text-slate-500">→</span>
          {target.label}
        </h3>
        <p className="font-mono text-[11px] text-slate-500">{edge.id}</p>
        <p className="text-sm leading-snug text-slate-300">{edge.describes}</p>
      </header>

      {tp && (
        <ThroughputStrip
          recordsPerSec={tp.recordsPerSec}
          bytesPerSec={tp.bytesPerSec}
        />
      )}

      <section>
        <SectionHeader>Endpoints</SectionHeader>
        <div className="grid grid-cols-1 gap-2">
          <EndpointCard role="source" node={source} />
          <EndpointCard role="target" node={target} />
        </div>
      </section>

      <SampleJsonBlock value={edge.payload ?? { describes: edge.describes }} />
    </div>
  );
}

function EndpointCard({ role, node }: { role: 'source' | 'target'; node: DataSourceSpec }) {
  const s = CATEGORY_STYLES[node.category];
  const Icon = s.icon;
  return (
    <div
      className="flex items-center gap-2 rounded-md border bg-ink-850 px-2.5 py-1.5"
      style={{ borderColor: s.border + '88' }}
    >
      <span
        className="grid h-6 w-6 place-items-center rounded-md"
        style={{ background: s.badge, color: s.badgeFg }}
      >
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-wider text-slate-500">{role}</div>
        <div className="truncate text-xs text-white">{node.label}</div>
      </div>
    </div>
  );
}

// ───────────────────────────── shared ──────────────────────────────────────

function SectionHeader({
  children,
  noMargin,
}: {
  children: React.ReactNode;
  noMargin?: boolean;
}) {
  return (
    <h4
      className={`${noMargin ? '' : 'mb-1.5'} text-[10px] font-semibold uppercase tracking-wider text-slate-400`}
    >
      {children}
    </h4>
  );
}

export function safeStringify(v: unknown) {
  try {
    return JSON.stringify(v, null, 2);
  } catch {
    return String(v);
  }
}

function compactInline(v: unknown) {
  try {
    const s = JSON.stringify(v);
    return s && s.length > 90 ? s.slice(0, 90) + '…' : s ?? String(v);
  } catch {
    return String(v);
  }
}
