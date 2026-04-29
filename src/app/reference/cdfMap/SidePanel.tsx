import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronDown, ChevronRight, ExternalLink, X } from 'lucide-react';
import type { CdfClusterSpec, CdfEdgeSpec, CdfNodeSpec } from './data';
import { CLUSTER_STYLES, RELEVANCE_DOT } from './nodes';
import {
  getCdfSampleByNodeId,
  type CdfFixtureSample,
} from '../../../projects/compressor-pdm/data/cdfFixtures';

export type CdfSelection =
  | { kind: 'node'; node: CdfNodeSpec; cluster: CdfClusterSpec; appLinkHrefs: string[] }
  | {
      kind: 'edge';
      edge: CdfEdgeSpec;
      source: CdfNodeSpec;
      target: CdfNodeSpec;
    };

interface Props {
  selection: CdfSelection | null;
  onClose: () => void;
}

export function CdfSidePanel({ selection, onClose }: Props) {
  return (
    <AnimatePresence>
      {selection && (
        <motion.aside
          key={panelKey(selection)}
          initial={{ x: 24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 24, opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="panel ml-3 flex h-full w-[380px] shrink-0 flex-col overflow-hidden"
        >
          <header className="flex items-center justify-between border-b border-ink-700 px-4 py-2.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-400">
              {selection.kind === 'node' ? 'Resource detail' : 'Edge detail'}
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
              <NodeDetail
                node={selection.node}
                cluster={selection.cluster}
                appLinkHrefs={selection.appLinkHrefs}
              />
            ) : (
              <EdgeDetail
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

function panelKey(s: CdfSelection) {
  return s.kind === 'node' ? `node:${s.node.id}` : `edge:${s.edge.id}`;
}

function NodeDetail({
  node,
  cluster,
  appLinkHrefs,
}: {
  node: CdfNodeSpec;
  cluster: CdfClusterSpec;
  appLinkHrefs: string[];
}) {
  const style = CLUSTER_STYLES[node.cluster];
  const dot = RELEVANCE_DOT[node.relevantTo];
  const links = node.appLinks ?? [];

  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="pill"
            style={{ background: style.badge, color: style.badgeFg }}
          >
            {cluster.label}
          </span>
          <span className="pill bg-ink-800 text-slate-300">
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: dot.color }}
            />
            {dot.label}
          </span>
          <span className="pill bg-ink-800 text-slate-400">
            §{node.section ?? cluster.section}
          </span>
        </div>
        <h3 className="text-base font-semibold text-white">{node.label}</h3>
        <p className="font-mono text-[11px] text-slate-500">{node.id}</p>
        <p className="text-sm leading-snug text-slate-300">{node.summary}</p>
      </header>

      <Stat label="Endpoints in this resource" value={String(node.endpointCount)} />

      {node.primaryEndpoints.length > 0 && (
        <section>
          <SectionHeader>Primary endpoints</SectionHeader>
          <ul className="space-y-1">
            {node.primaryEndpoints.map((ep) => (
              <li
                key={ep}
                className="rounded-md border border-ink-700 bg-ink-850 px-2 py-1 font-mono text-[11px] text-slate-200"
              >
                {ep}
              </li>
            ))}
          </ul>
        </section>
      )}

      {links.length > 0 && (
        <section>
          <SectionHeader>Open in this app</SectionHeader>
          <ul className="space-y-1">
            {links.map((l, i) => (
              <li key={`${l.to}-${l.label}`}>
                <Link
                  to={appLinkHrefs[i]}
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
      )}

      <SynthesizedSample nodeId={node.id} />
    </div>
  );
}

function SynthesizedSample({ nodeId }: { nodeId: string }) {
  const [open, setOpen] = useState(true);
  let fixture: CdfFixtureSample | null = null;
  try {
    fixture = getCdfSampleByNodeId(nodeId);
  } catch {
    fixture = null;
  }
  if (!fixture || fixture.sample === null || fixture.sample === undefined) return null;

  return (
    <section>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mb-1.5 flex w-full items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200"
      >
        {open ? (
          <ChevronDown className="h-3 w-3" />
        ) : (
          <ChevronRight className="h-3 w-3" />
        )}
        Synthesized sample
      </button>
      {open && (
        <div className="space-y-2">
          <div className="rounded-md border border-ink-700 bg-ink-850 px-2 py-1 font-mono text-[11px] text-slate-200">
            {fixture.envelope}
          </div>
          <div className="text-[11px] text-slate-400">
            {fixture.count} {fixture.count === 1 ? 'record' : 'records'} available
          </div>
          <pre
            className="max-h-[28rem] overflow-auto whitespace-pre-wrap rounded border border-ink-700 bg-ink-950/60 p-2 font-mono text-[11px] text-slate-200"
          >
            {safeStringify(fixture.sample)}
          </pre>
          <p className="text-[10px] leading-snug text-slate-500">
            Synthesized from local demo data — schema mirrors CDF v1; values are illustrative.
          </p>
        </div>
      )}
    </section>
  );
}

function safeStringify(value: unknown): string {
  return JSON.stringify(
    value,
    (_k, v) => (typeof v === 'number' && Number.isNaN(v) ? 'NaN' : v),
    2,
  );
}

function EdgeDetail({
  edge,
  source,
  target,
}: {
  edge: CdfEdgeSpec;
  source: CdfNodeSpec;
  target: CdfNodeSpec;
}) {
  return (
    <div className="space-y-4">
      <header className="space-y-2">
        <span className="pill bg-ink-800 text-slate-300">{edgeKindLabel(edge.kind)}</span>
        <h3 className="text-sm font-semibold text-white">
          {source.label}
          <span className="px-1 text-slate-500">→</span>
          {target.label}
        </h3>
        <p className="font-mono text-[11px] text-slate-500">{edge.id}</p>
        <p className="text-sm leading-snug text-slate-300">{edge.describes}</p>
      </header>

      <section>
        <SectionHeader>Endpoints</SectionHeader>
        <div className="grid grid-cols-1 gap-2">
          <EndpointCard role="source" node={source} />
          <EndpointCard role="target" node={target} />
        </div>
      </section>
    </div>
  );
}

function EndpointCard({ role, node }: { role: 'source' | 'target'; node: CdfNodeSpec }) {
  const s = CLUSTER_STYLES[node.cluster];
  return (
    <div
      className="flex items-center gap-2 rounded-md border bg-ink-850 px-2.5 py-1.5"
      style={{ borderColor: s.border + '88' }}
    >
      <span
        className="grid h-5 shrink-0 items-center rounded px-1.5 text-[9px] font-semibold uppercase tracking-wider"
        style={{ background: s.badge, color: s.badgeFg }}
      >
        §{node.section ?? '—'}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-wider text-slate-500">{role}</div>
        <div className="truncate text-xs text-white">{node.label}</div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="font-mono text-sm text-slate-100">{value}</div>
    </div>
  );
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
      {children}
    </h4>
  );
}

function edgeKindLabel(kind: CdfEdgeSpec['kind']) {
  switch (kind) {
    case 'link-by-id': return 'link by id';
    case 'produces':   return 'produces';
    case 'queries':    return 'queries';
  }
}
