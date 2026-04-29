import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type Quarter = 1 | 2 | 3 | 4;

export interface QuarterSelection {
  year: number;
  quarter: Quarter;
}

interface QuarterContextValue extends QuarterSelection {
  /** Stable string key — useful for framer-motion keys. */
  key: string;
  setYear(year: number): void;
  setQuarter(q: Quarter): void;
  setSelection(sel: QuarterSelection): void;
  /**
   * Deterministic PRNG seed derived from (baseSeed, year, quarter).
   * Pages pass their existing seed as `baseSeed` so each quarter renders
   * a stable but distinct dataset.
   */
  seedFor(baseSeed: number): number;
}

const Ctx = createContext<QuarterContextValue | null>(null);

function currentSelection(): QuarterSelection {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth(); // 0-11
  const quarter = (Math.floor(month / 3) + 1) as Quarter;
  return { year, quarter };
}

export function QuarterProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<QuarterSelection>(() => currentSelection());

  const setYear = useCallback(
    (year: number) => setSelection((s) => ({ ...s, year })),
    [],
  );
  const setQuarter = useCallback(
    (q: Quarter) => setSelection((s) => ({ ...s, quarter: q })),
    [],
  );

  const value = useMemo<QuarterContextValue>(() => {
    const key = `${selection.year}-Q${selection.quarter}`;
    const seedFor = (baseSeed: number) => {
      // Mix the year (12 bits) and quarter (3 bits) into the high bits while
      // preserving the base seed in the low bits — keeps determinism stable.
      const yMix = (selection.year & 0xfff) * 0x1000;
      const qMix = (selection.quarter & 0x7) * 0x100;
      return (baseSeed ^ yMix ^ qMix) >>> 0;
    };
    return {
      ...selection,
      key,
      setYear,
      setQuarter,
      setSelection,
      seedFor,
    };
  }, [selection, setYear, setQuarter]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useQuarter(): QuarterContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) {
    // Fallback to current quarter so a page can render outside the provider
    // (eg in unit tests). The setters become no-ops.
    const now = currentSelection();
    return {
      ...now,
      key: `${now.year}-Q${now.quarter}`,
      setYear: () => undefined,
      setQuarter: () => undefined,
      setSelection: () => undefined,
      seedFor: (s: number) => s,
    };
  }
  return ctx;
}
