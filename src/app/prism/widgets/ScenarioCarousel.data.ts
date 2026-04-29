// ScenarioCarousel — three side-by-side scenarios (Base / Optimistic / Stress)
// across margin, throughput, CO2, working capital.

export type ScenarioTone = 'base' | 'optimistic' | 'stress';

export interface ScenarioKpi {
  key: 'margin' | 'throughput' | 'co2' | 'workingCapital';
  label: string;
  unit: string;
  /** Whether higher is better (used for delta colouring) */
  higherIsBetter: boolean;
  base: number;
  optimistic: number;
  stress: number;
  /** Numeric formatter */
  format: (n: number) => string;
}

export interface ScenarioColumn {
  key: ScenarioTone;
  label: string;
  description: string;
  /** One-liner summary of conditions */
  conditions: string;
}

const fmt0 = (n: number) => n.toFixed(0);
const fmt1 = (n: number) => n.toFixed(1);
const fmt2 = (n: number) => n.toFixed(2);
const fmtMoney = (n: number) => `${(n / 1e6).toFixed(1)}M`;

export const SCENARIO_COLUMNS: ScenarioColumn[] = [
  {
    key: 'base',
    label: 'Base',
    description: 'Current plan of record',
    conditions: 'Crude differentials, demand, energy prices flat',
  },
  {
    key: 'optimistic',
    label: 'Optimistic',
    description: 'Crack widens · WCS heavy long',
    conditions: 'Margins +12% · WCS-WTI -$2 · NG basis tight',
  },
  {
    key: 'stress',
    label: 'Stress',
    description: 'Hurricane + FCC unplanned',
    conditions: 'Gulf marine offline 5d · LAR FCC -30% · NG +18%',
  },
];

export const SCENARIO_TONE: Record<ScenarioTone, { ring: string; chip: string; accent: string }> = {
  base: {
    ring: 'border-ink-700',
    chip: 'bg-slate-700/60 text-slate-200',
    accent: 'text-slate-200',
  },
  optimistic: {
    ring: 'border-emerald-400/40',
    chip: 'bg-emerald-400/15 text-emerald-200',
    accent: 'text-emerald-300',
  },
  stress: {
    ring: 'border-rose-400/40',
    chip: 'bg-rose-400/15 text-rose-200',
    accent: 'text-rose-300',
  },
};

export function buildScenarioKpis(): ScenarioKpi[] {
  return [
    {
      key: 'margin',
      label: 'Margin / bbl',
      unit: '$',
      higherIsBetter: true,
      base: 14.62,
      optimistic: 17.84,
      stress: 9.21,
      format: fmt2,
    },
    {
      key: 'throughput',
      label: 'Throughput',
      unit: 'kbpd',
      higherIsBetter: true,
      base: 2842,
      optimistic: 2918,
      stress: 2418,
      format: fmt0,
    },
    {
      key: 'co2',
      label: 'CO2 / bbl',
      unit: 'kg',
      higherIsBetter: false,
      base: 39.4,
      optimistic: 37.9,
      stress: 44.1,
      format: fmt1,
    },
    {
      key: 'workingCapital',
      label: 'Working capital',
      unit: '$',
      higherIsBetter: false,
      base: 1850e6,
      optimistic: 1660e6,
      stress: 2240e6,
      format: fmtMoney,
    },
  ];
}

export function valueFor(k: ScenarioKpi, t: ScenarioTone): number {
  return t === 'base' ? k.base : t === 'optimistic' ? k.optimistic : k.stress;
}
