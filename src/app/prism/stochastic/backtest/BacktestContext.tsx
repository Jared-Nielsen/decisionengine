// =============================================================================
// BacktestContext  —  app-wide access to the backtest dataset.
//
// Mounts once at the prism-shell level (in PrismLayout). Lazy-loads the
// dataset from IDB on first render and keeps the result in state. Exposes
// helpers for the dataset, fleet aggregate, and the per-solver aggregate
// map. Any page can subscribe via `useBacktest()`.
// =============================================================================
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  aggregateBySolver,
  aggregateFleet,
  type SolverAggregate,
} from './aggregate';
import { loadOrSynthDataset, regenerateDataset } from './store';
import type { BacktestDataset } from './types';

interface BacktestContextValue {
  loading: boolean;
  dataset: BacktestDataset | null;
  fleet: ReturnType<typeof aggregateFleet> | null;
  bySolver: Map<string, SolverAggregate>;
  /** Force regenerate (clears IDB and re-synths). Useful for an admin button. */
  regenerate: () => Promise<void>;
}

const Ctx = createContext<BacktestContextValue | null>(null);

const EMPTY_AGG = new Map<string, SolverAggregate>();

export function BacktestProvider({ children }: { children: ReactNode }) {
  const [dataset, setDataset] = useState<BacktestDataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadOrSynthDataset()
      .then((d) => {
        if (!cancelled) {
          setDataset(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const bySolver = useMemo(
    () =>
      dataset
        ? aggregateBySolver(
            dataset.deployments,
            dataset.meta.windowStartIso,
            dataset.meta.windowEndIso,
          )
        : EMPTY_AGG,
    [dataset],
  );

  const fleet = useMemo(
    () => (dataset ? aggregateFleet(dataset.deployments) : null),
    [dataset],
  );

  const regenerate = useCallback(async () => {
    setLoading(true);
    const fresh = await regenerateDataset();
    setDataset(fresh);
    setLoading(false);
  }, []);

  const value = useMemo<BacktestContextValue>(
    () => ({ loading, dataset, fleet, bySolver, regenerate }),
    [loading, dataset, fleet, bySolver, regenerate],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBacktest(): BacktestContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useBacktest must be used inside <BacktestProvider>');
  return ctx;
}

/** Single-solver subscription helper. */
export function useSolverBacktest(solverSlug: string): SolverAggregate | null {
  const { bySolver } = useBacktest();
  return bySolver.get(solverSlug) ?? null;
}
