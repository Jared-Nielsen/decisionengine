import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useQuarter } from '../quarter/QuarterContext';
import { buildRefineryKpis, type Kpi } from '../pages/Analytics.data';
import { MPC_REFINERIES } from './RefineryContext';

// Base seed must match Analytics.tsx so data is consistent with fleet benchmark.
const BASE_SEED = 0xa11774;

interface RefineryDataContextValue {
  /** Pre-computed KPIs for a specific refinery. Returns fleet KPIs if id unknown. */
  getKpis(refineryId: string): Kpi[];
}

const Ctx = createContext<RefineryDataContextValue | null>(null);

/**
 * Eagerly computes KPI datasets for all 13 MPC refineries on mount and
 * whenever the selected quarter changes. Data is cached in Analytics.data so
 * subsequent calls to getKpis() are O(1) map lookups.
 *
 * Must be nested inside QuarterProvider.
 */
export function RefineryDataProvider({ children }: { children: ReactNode }) {
  const { seedFor } = useQuarter();
  const quarterSeed = seedFor(BASE_SEED);

  // Build all 13 refinery datasets synchronously — pure PRNG, no I/O.
  const kpiMap = useMemo(() => {
    const map = new Map<string, Kpi[]>();
    for (const r of MPC_REFINERIES) {
      map.set(r.id, buildRefineryKpis(r.id, quarterSeed));
    }
    return map;
  }, [quarterSeed]);

  const value = useMemo<RefineryDataContextValue>(
    () => ({ getKpis: (id) => kpiMap.get(id) ?? [] }),
    [kpiMap],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRefineryData(): RefineryDataContextValue {
  const ctx = useContext(Ctx);
  // Outside provider (tests / popout without provider) — return empty safely.
  return ctx ?? { getKpis: () => [] };
}
