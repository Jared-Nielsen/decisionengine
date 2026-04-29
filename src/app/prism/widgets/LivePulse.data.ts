// Deterministic synthetic data for the LivePulse widget.
// Six headline KPIs that pulse on the wall, each with a 24-point sparkline
// and a small drift used to animate the "current" value every few seconds.

import { makeRng } from './prng';

export type PulseStatus = 'ok' | 'warn' | 'danger';
export type Trend = 'up' | 'down' | 'flat';

export interface PulseMetric {
  key: string;
  label: string;
  /** Numeric base value rendered through `format` */
  base: number;
  /** Drift envelope applied per tick (added/subtracted from base) */
  drift: number;
  /** Whether "up" is good (green) or bad (red) */
  goodDirection: 'up' | 'down';
  unit: string;
  /** Optional explicit prefix, e.g. '$' */
  prefix?: string;
  /** Status used to colour the chip and the trend arrow */
  status: PulseStatus;
  spark: number[];
  /** Recent delta (signed %) shown alongside the value */
  delta: number;
  /** Numeric formatter for the headline value */
  format: (n: number) => string;
}

const fmt0 = (n: number) => n.toFixed(0);
const fmt1 = (n: number) => n.toFixed(1);
const fmt2 = (n: number) => n.toFixed(2);

function spark(rng: () => number, start: number, drift: number, vol: number, n = 24): number[] {
  const out: number[] = [];
  let v = start;
  for (let i = 0; i < n; i++) {
    v += drift + (rng() - 0.5) * vol;
    out.push(v);
  }
  return out;
}

export function buildPulseMetrics(seed = 17): PulseMetric[] {
  const rng = makeRng(seed);
  return [
    {
      key: 'throughput',
      label: 'Throughput',
      base: 2842,
      drift: 14,
      goodDirection: 'up',
      unit: 'kbpd',
      status: 'ok',
      spark: spark(rng, 2790, 1.6, 22),
      delta: +1.8,
      format: fmt0,
    },
    {
      key: 'margin',
      label: 'Margin / bbl',
      base: 14.62,
      drift: 0.18,
      goodDirection: 'up',
      unit: '/bbl',
      prefix: '$',
      status: 'ok',
      spark: spark(rng, 13.4, 0.04, 0.28),
      delta: +3.4,
      format: fmt2,
    },
    {
      key: 'alerts',
      label: 'Alerts open',
      base: 17,
      drift: 1,
      goodDirection: 'down',
      unit: '',
      status: 'warn',
      spark: spark(rng, 22, -0.18, 1.4),
      delta: -8.6,
      format: fmt0,
    },
    {
      key: 'energy',
      label: 'Energy intensity',
      base: 348,
      drift: 2,
      goodDirection: 'down',
      unit: 'MJ/bbl',
      status: 'ok',
      spark: spark(rng, 360, -0.4, 2.2),
      delta: -1.2,
      format: fmt0,
    },
    {
      key: 'on-spec',
      label: 'On-spec',
      base: 98.7,
      drift: 0.05,
      goodDirection: 'up',
      unit: '%',
      status: 'ok',
      spark: spark(rng, 97.6, 0.04, 0.22),
      delta: +0.4,
      format: fmt1,
    },
    {
      key: 'co2',
      label: 'CO2 / bbl',
      base: 39.4,
      drift: 0.12,
      goodDirection: 'down',
      unit: 'kg',
      status: 'warn',
      spark: spark(rng, 41.2, -0.06, 0.32),
      delta: -2.1,
      format: fmt1,
    },
  ];
}

/** Compute a pulse-driven jittered value for a given metric & tick. */
export function pulseValue(m: PulseMetric, tick: number): number {
  // Smooth periodic jitter using a deterministic sine-of-time-of-tick.
  const phase = (tick * 0.6) + (m.key.length * 0.7);
  return m.base + Math.sin(phase) * m.drift;
}

export function trendOf(spark: number[]): Trend {
  if (spark.length < 2) return 'flat';
  const last = spark[spark.length - 1];
  const prev = spark[spark.length - 2];
  const d = last - prev;
  if (Math.abs(d) < 1e-3) return 'flat';
  return d > 0 ? 'up' : 'down';
}
