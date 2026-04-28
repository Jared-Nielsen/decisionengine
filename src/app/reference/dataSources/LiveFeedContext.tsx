import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { DataSourceSpec } from '@/projects/reference-types';

/**
 * In-memory ring buffer + 1 Hz ticker shared between the Data Sources page and
 * any future consumer (e.g. the Compressor monitoring page). Mounted by the
 * Reference page so that subscribers can `useLiveFeed()` to read the most
 * recent samples per sensor without each subscriber having to re-spin a timer.
 */

const RING_SIZE = 30;

export interface LiveSample {
  /** Source node id (e.g. `sensor.vibration_rms`). */
  nodeId: string;
  /** Wall-clock ms when the sample was generated. */
  t: number;
  /** Result of `node.generate()`. */
  value: unknown;
  /** Monotonic counter — useful as a React key. */
  seq: number;
}

interface LiveFeedState {
  enabled: boolean;
  setEnabled: (next: boolean) => void;
  /** Total samples produced since the page was opened. */
  totalSamples: number;
  /** Per-node ring buffer (most recent last). */
  buffers: Record<string, LiveSample[]>;
  /** Latest sample per node (cheap read-out for node-level pulses). */
  latest: Record<string, LiveSample | undefined>;
}

const Ctx = createContext<LiveFeedState | null>(null);

export function LiveFeedProvider({
  nodes,
  children,
}: {
  nodes: DataSourceSpec[];
  children: ReactNode;
}) {
  const [enabled, setEnabled] = useState(true);
  const [totalSamples, setTotalSamples] = useState(0);
  const [buffers, setBuffers] = useState<Record<string, LiveSample[]>>({});
  const [latest, setLatest] = useState<Record<string, LiveSample | undefined>>({});
  const seqRef = useRef(0);

  // Re-derive the live nodes when the manifest changes.
  const liveNodes = useMemo(() => nodes.filter((n) => typeof n.generate === 'function'), [nodes]);

  useEffect(() => {
    if (!enabled || liveNodes.length === 0) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      const newLatest: Record<string, LiveSample> = {};
      setBuffers((prev) => {
        const next = { ...prev };
        for (const node of liveNodes) {
          if (!node.generate) continue;
          seqRef.current += 1;
          const sample: LiveSample = {
            nodeId: node.id,
            t,
            value: node.generate(),
            seq: seqRef.current,
          };
          const arr = (next[node.id] ?? []).concat(sample);
          if (arr.length > RING_SIZE) arr.splice(0, arr.length - RING_SIZE);
          next[node.id] = arr;
          newLatest[node.id] = sample;
        }
        return next;
      });
      setLatest((prev) => ({ ...prev, ...newLatest }));
      setTotalSamples((prev) => prev + liveNodes.length);
    }, 1000);
    return () => window.clearInterval(id);
  }, [enabled, liveNodes]);

  const value = useMemo<LiveFeedState>(
    () => ({ enabled, setEnabled, totalSamples, buffers, latest }),
    [enabled, totalSamples, buffers, latest],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLiveFeed(): LiveFeedState {
  const ctx = useContext(Ctx);
  if (!ctx) {
    throw new Error('useLiveFeed must be used inside a <LiveFeedProvider>.');
  }
  return ctx;
}

/**
 * Subscribe to a specific node's ring buffer. Stable hook signature so a panel
 * can mount/unmount cleanly and always receive recent samples.
 */
export function useNodeBuffer(nodeId: string | null): LiveSample[] {
  const ctx = useContext(Ctx);
  return useMemo(() => {
    if (!ctx || !nodeId) return [];
    return ctx.buffers[nodeId] ?? [];
  }, [ctx, nodeId]);
}

export function useLatestSample(nodeId: string): LiveSample | undefined {
  const ctx = useContext(Ctx);
  return ctx?.latest[nodeId];
}

/** Stable callback to flip the live feed. */
export function useToggleLiveFeed() {
  const ctx = useContext(Ctx);
  return useCallback(() => {
    ctx?.setEnabled(!ctx.enabled);
  }, [ctx]);
}
