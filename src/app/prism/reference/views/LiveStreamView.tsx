import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowLeft, Pause, Play, Trash2, Zap } from 'lucide-react';
import { useReference } from '../ReferenceContext';
import { findConnector, findDataSource } from '../data-sources';
import type { LiveStreamSample } from '../types';
import { jitterPayload, mulberry32, prettyJson } from './shared';

interface LiveStreamViewProps {
  targetKind: 'node' | 'connector';
  targetId: string;
}

const TICK_MS = 700;
const ROW_TTL_MS = 10_000;
const MAX_ROWS = 24;

function hashSeed(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

interface Resolved {
  kind: 'node' | 'connector';
  name: string;
  subLabel: string;
  basePayload: unknown;
}

function resolveTarget(
  targetKind: 'node' | 'connector',
  targetId: string,
): Resolved | null {
  if (targetKind === 'node') {
    const ds = findDataSource(targetId);
    if (!ds) return null;
    let parsed: unknown;
    try {
      parsed = JSON.parse(ds.jsonSample);
    } catch {
      parsed = { ts: new Date().toISOString(), value: 0 };
    }
    return {
      kind: 'node',
      name: ds.name,
      subLabel: ds.vendor,
      basePayload: parsed,
    };
  }
  const c = findConnector(targetId);
  if (!c) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(c.jsonSample);
  } catch {
    parsed = { ts: new Date().toISOString(), value: 0 };
  }
  const fromDs = findDataSource(c.fromId);
  const toDs = findDataSource(c.toId);
  const subLabel = `${fromDs?.name ?? c.fromId} -> ${toDs?.name ?? c.toId}`;
  return {
    kind: 'connector',
    name: c.label,
    subLabel,
    basePayload: parsed,
  };
}

interface StreamRow extends LiveStreamSample {
  id: number;
  emittedAt: number;
}

// Stream-tape animations. Newest row slides DOWN from above (translateY -16 → 0),
// fades in, and gets a brief amber halo glow that decays. Old rows further down
// the tape pick up a subtle opacity decay so the bottom of the list feels like a
// receding ticker, reinforcing the "data flowing past" feel.
const STREAM_ANIMATION_CSS = `
@keyframes prism-stream-in {
  0%   { transform: translateY(-18px); opacity: 0; }
  60%  { transform: translateY(0);     opacity: 1; }
  100% { transform: translateY(0);     opacity: 1; }
}
@keyframes prism-stream-glow {
  0%   { box-shadow: inset 3px 0 0 rgba(251,191,36,0.85), 0 0 14px rgba(251,191,36,0.35); background-color: rgba(251,191,36,0.05); }
  60%  { box-shadow: inset 2px 0 0 rgba(251,191,36,0.4),  0 0 6px rgba(251,191,36,0.10); background-color: rgba(251,191,36,0.02); }
  100% { box-shadow: inset 1px 0 0 rgba(251,191,36,0.0),  0 0 0 rgba(251,191,36,0); background-color: transparent; }
}
@keyframes prism-stream-pulse {
  0%, 100% { opacity: 0.4; transform: scale(0.9); }
  50%      { opacity: 1;   transform: scale(1.15); }
}
@keyframes prism-stream-shimmer {
  0%   { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}
.prism-stream-row {
  animation: prism-stream-in 320ms cubic-bezier(0.2, 0.7, 0.2, 1) both,
             prism-stream-glow 1.4s ease-out both;
  will-change: transform, opacity;
}
.prism-stream-tape {
  /* Soft fade at the bottom so older rows recede into the tape. */
  -webkit-mask-image: linear-gradient(to bottom, black 0%, black 78%, transparent 100%);
          mask-image: linear-gradient(to bottom, black 0%, black 78%, transparent 100%);
}
.prism-stream-live-dot {
  animation: prism-stream-pulse 1.6s ease-in-out infinite;
}
.prism-stream-shimmer::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, transparent 0%, rgba(251,191,36,0.18) 50%, transparent 100%);
  transform: translateX(-100%);
  animation: prism-stream-shimmer 2.2s linear infinite;
  pointer-events: none;
}
`;

export function LiveStreamView({ targetKind, targetId }: LiveStreamViewProps) {
  const { openDataSources } = useReference();
  const resolved = useMemo(() => resolveTarget(targetKind, targetId), [targetKind, targetId]);

  const [rows, setRows] = useState<StreamRow[]>([]);
  const [paused, setPaused] = useState(false);
  const [stats, setStats] = useState<{ totalEmitted: number; startedAt: number }>({
    totalEmitted: 0,
    startedAt: Date.now(),
  });

  const rngRef = useRef<() => number>(() => 0);
  const rowIdRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const baseRef = useRef<unknown>(null);

  // Reset PRNG and stats whenever the target changes.
  useEffect(() => {
    rngRef.current = mulberry32(hashSeed(`${targetKind}:${targetId}`));
    rowIdRef.current = 0;
    baseRef.current = resolved?.basePayload ?? { ts: new Date().toISOString(), value: 0 };
    setRows([]);
    setStats({ totalEmitted: 0, startedAt: Date.now() });
  }, [targetKind, targetId, resolved]);

  // Tick loop.
  useEffect(() => {
    if (paused || !resolved) return;
    const id = window.setInterval(() => {
      const rng = rngRef.current;
      const base = baseRef.current;
      const next = jitterPayload(base, rng);
      const ts = new Date().toISOString();
      const payload = JSON.stringify(next, null, 2);
      const row: StreamRow = {
        id: ++rowIdRef.current,
        ts,
        payload,
        emittedAt: Date.now(),
      };
      setRows((prev) => {
        const now = Date.now();
        const fresh = prev.filter((r) => now - r.emittedAt < ROW_TTL_MS);
        const combined = [row, ...fresh];
        return combined.slice(0, MAX_ROWS);
      });
      setStats((s) => ({ ...s, totalEmitted: s.totalEmitted + 1 }));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [paused, resolved]);

  // GC stale rows even when paused so TTL is consistent.
  useEffect(() => {
    const id = window.setInterval(() => {
      setRows((prev) => {
        const now = Date.now();
        const fresh = prev.filter((r) => now - r.emittedAt < ROW_TTL_MS);
        return fresh.length === prev.length ? prev : fresh;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-scroll to top when a new row arrives (newest first).
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [rows]);

  const elapsedSec = Math.max(0.001, (Date.now() - stats.startedAt) / 1000);
  const msgsPerSec = stats.totalEmitted / elapsedSec;

  const clear = () => {
    setRows([]);
    setStats({ totalEmitted: 0, startedAt: Date.now() });
  };

  if (!resolved) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={openDataSources}
          className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-200"
        >
          <ArrowLeft className="h-3 w-3" />
          Back
        </button>
        <div className="rounded-lg border border-dashed border-ink-700 bg-ink-900/50 p-4 text-xs text-slate-500">
          Could not resolve {targetKind}{' '}
          <span className="font-mono text-amber-300">{targetId}</span>.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <style>{STREAM_ANIMATION_CSS}</style>
      <button
        type="button"
        onClick={openDataSources}
        className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-200"
      >
        <ArrowLeft className="h-3 w-3" />
        Back
      </button>

      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-amber-300" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
            Live stream · {resolved.kind}
          </span>
          {!paused && (
            <span
              className="prism-stream-live-dot inline-block h-1.5 w-1.5 rounded-full bg-emerald-400"
              aria-hidden
            />
          )}
        </div>
        <div className="text-base font-semibold text-slate-100">{resolved.name}</div>
        <div className="text-[11px] text-slate-500">{resolved.subLabel}</div>
      </header>

      <div className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden rounded-md border border-ink-700 bg-ink-950/40 px-3 py-2">
        {!paused && (
          <span aria-hidden className="prism-stream-shimmer pointer-events-none absolute inset-0" />
        )}
        <div className="relative flex items-center gap-3 text-[11px]">
          <div className="flex items-center gap-1.5">
            <Activity className="h-3 w-3 text-emerald-400" />
            <span className="text-slate-400">throughput</span>
            <span className="font-mono text-emerald-300">{msgsPerSec.toFixed(2)}/s</span>
          </div>
          <div className="text-slate-400">
            total <span className="font-mono text-slate-200">{stats.totalEmitted}</span>
          </div>
          <div className="text-slate-400">
            buffer <span className="font-mono text-slate-200">{rows.length}</span>
          </div>
        </div>
        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1 text-[10px] text-slate-300 hover:border-amber-400/40 hover:text-amber-200"
          >
            {paused ? (
              <>
                <Play className="h-3 w-3" /> Resume
              </>
            ) : (
              <>
                <Pause className="h-3 w-3" /> Pause
              </>
            )}
          </button>
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1 text-[10px] text-slate-300 hover:border-red-400/40 hover:text-red-300"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="prism-stream-tape h-[420px] overflow-auto rounded-lg border border-ink-700 bg-ink-950/60"
      >
        {rows.length === 0 && (
          <div className="flex h-full items-center justify-center px-4 py-6 text-center text-[11px] text-slate-500">
            {paused
              ? 'Stream paused. Resume to start receiving samples.'
              : 'Listening for samples…'}
          </div>
        )}
        <ul className="divide-y divide-ink-800">
          {rows.map((row, idx) => {
            // Older rows fade gradually toward the bottom of the tape so
            // they visually "scroll past" even when the buffer is below the
            // mask-cutoff.
            const ageOpacity = Math.max(0.55, 1 - idx * 0.018);
            return (
              <li
                key={row.id}
                className="prism-stream-row relative px-3 py-2"
                style={{ opacity: ageOpacity }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-amber-300/90">{row.ts}</span>
                  <span className="font-mono text-[9px] text-slate-600">#{row.id}</span>
                </div>
                <pre className="mt-1 line-clamp-3 overflow-hidden whitespace-pre-wrap font-mono text-[10.5px] leading-snug text-slate-300">
                  {snippet(row.payload)}
                </pre>
              </li>
            );
          })}
        </ul>
      </div>

      {rows.length > 0 && (
        <details className="rounded-md border border-ink-700 bg-ink-950/40">
          <summary className="cursor-pointer px-3 py-2 text-[10px] uppercase tracking-wider text-slate-400 hover:text-amber-200">
            Latest full payload
          </summary>
          <pre className="max-h-72 overflow-auto px-3 py-2 font-mono text-[10.5px] leading-snug text-slate-300">
            {prettyJson(rows[0].payload)}
          </pre>
        </details>
      )}
    </div>
  );
}

/** Slice a JSON string to ~3 lines for the row preview. */
function snippet(payload: string): string {
  const lines = payload.split('\n');
  if (lines.length <= 3) return payload;
  return lines.slice(0, 3).join('\n') + '\n  …';
}
