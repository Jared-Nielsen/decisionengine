import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export interface RefineryMeta {
  id: string;
  name: string;
  short: string;
  state: string;
  region: 'Gulf Coast' | 'Midwest' | 'West Coast' | 'Mid-Continent';
  capacity: string;
}

export const MPC_REFINERIES: RefineryMeta[] = [
  // Gulf Coast
  { id: 'refinery-galveston-bay',   name: 'Galveston Bay',  short: 'GB',  state: 'TX', region: 'Gulf Coast',    capacity: '593,000 bpd' },
  { id: 'refinery-garyville',       name: 'Garyville',      short: 'GVL', state: 'LA', region: 'Gulf Coast',    capacity: '596,000 bpd' },
  // Midwest
  { id: 'refinery-catlettsburg',    name: 'Catlettsburg',   short: 'CAT', state: 'KY', region: 'Midwest',       capacity: '291,000 bpd' },
  { id: 'refinery-robinson',        name: 'Robinson',        short: 'ROB', state: 'IL', region: 'Midwest',       capacity: '253,000 bpd' },
  { id: 'refinery-detroit',         name: 'Detroit',         short: 'DET', state: 'MI', region: 'Midwest',       capacity: '140,000 bpd' },
  { id: 'refinery-canton',          name: 'Canton',          short: 'CAN', state: 'OH', region: 'Midwest',       capacity: '102,000 bpd' },
  { id: 'refinery-st-paul-park',    name: 'St. Paul Park',  short: 'SPP', state: 'MN', region: 'Midwest',       capacity: '105,000 bpd' },
  { id: 'refinery-mandan',          name: 'Mandan',          short: 'MAN', state: 'ND', region: 'Midwest',       capacity: '71,000 bpd' },
  // West Coast
  { id: 'refinery-los-angeles',     name: 'Los Angeles',    short: 'LAR', state: 'CA', region: 'West Coast',    capacity: '365,000 bpd' },
  { id: 'refinery-anacortes',       name: 'Anacortes',      short: 'ANA', state: 'WA', region: 'West Coast',    capacity: '119,000 bpd' },
  { id: 'refinery-martinez',        name: 'Martinez RFF',   short: 'MTZ', state: 'CA', region: 'West Coast',    capacity: '730 MMgpy RD' },
  { id: 'refinery-salt-lake-city',  name: 'Salt Lake City', short: 'SLC', state: 'UT', region: 'West Coast',    capacity: '58,000 bpd' },
  // Mid-Continent
  { id: 'refinery-el-paso',         name: 'El Paso',         short: 'ELP', state: 'TX', region: 'Mid-Continent', capacity: '133,000 bpd' },
];

export const REGION_ORDER: RefineryMeta['region'][] = [
  'Gulf Coast',
  'Midwest',
  'West Coast',
  'Mid-Continent',
];

const DEFAULT_REFINERY_ID = 'refinery-galveston-bay';
const STORAGE_KEY = 'prism.refinery.selected';

interface RefineryContextValue {
  refinery: RefineryMeta;
  setRefineryId(id: string): void;
}

const Ctx = createContext<RefineryContextValue | null>(null);

export function RefineryProvider({ children }: { children: ReactNode }) {
  const [refineryId, setRefineryIdState] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_REFINERY_ID;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return MPC_REFINERIES.some((r) => r.id === stored) ? (stored as string) : DEFAULT_REFINERY_ID;
  });

  const setRefineryId = useCallback((id: string) => {
    setRefineryIdState(id);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, id);
    }
  }, []);

  const value = useMemo<RefineryContextValue>(() => {
    const refinery = MPC_REFINERIES.find((r) => r.id === refineryId) ?? MPC_REFINERIES[0];
    return { refinery, setRefineryId };
  }, [refineryId, setRefineryId]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRefinery(): RefineryContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) {
    return {
      refinery: MPC_REFINERIES[0],
      setRefineryId: () => undefined,
    };
  }
  return ctx;
}
