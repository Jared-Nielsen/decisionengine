// DynamicSchedule — next 7 days of cross-platform actions.

import { makeRng, pick } from './prng';

export type ScheduleCategory =
  | 'turnaround'
  | 'blend'
  | 'pipeline'
  | 'marine'
  | 'rail'
  | 'optim';

export interface ScheduleEntry {
  id: string;
  title: string;
  facility: string;
  category: ScheduleCategory;
  /** Day index 0..7 (continuous fractional days from "now") */
  startDay: number;
  /** Duration in days (>= 0.5) */
  durationDay: number;
  /** Optional risk/criticality */
  risk: 'low' | 'med' | 'high';
}

export const CATEGORY_COLOR: Record<ScheduleCategory, string> = {
  turnaround: '#fb7185', // rose — heaviest, highest risk
  blend: '#22d3ee',      // cyan
  pipeline: '#a78bfa',   // violet
  marine: '#34d399',     // emerald
  rail: '#fbbf24',       // amber
  optim: '#60a5fa',      // blue — solver/optim runs
};

export const CATEGORY_LABEL: Record<ScheduleCategory, string> = {
  turnaround: 'Turnaround',
  blend: 'Blend',
  pipeline: 'Pipeline op',
  marine: 'Marine',
  rail: 'Rail',
  optim: 'Optimizer',
};

export function buildSchedule(seed = 213): ScheduleEntry[] {
  const rng = makeRng(seed);
  const out: ScheduleEntry[] = [];

  const facilities = ['Galveston Bay', 'Garyville', 'Catlettsburg', 'Robinson', 'Detroit', 'Canton', 'St. Paul Park', 'LAR Carson', 'Anacortes', 'Mandan', 'SLC', 'El Paso'];
  const categories: ScheduleCategory[] = ['turnaround', 'blend', 'pipeline', 'marine', 'rail', 'optim'];

  // 18-22 entries — enough density to feel busy but still readable.
  const count = 20;
  for (let i = 0; i < count; i++) {
    const cat = pick(rng, categories);
    const fac = pick(rng, facilities);
    const startDay = +(rng() * 6.4).toFixed(2);
    let durationDay = 0.5;
    switch (cat) {
      case 'turnaround':
        durationDay = +(2 + rng() * 4).toFixed(2);
        break;
      case 'pipeline':
        durationDay = +(0.4 + rng() * 1.6).toFixed(2);
        break;
      case 'blend':
        durationDay = +(0.3 + rng() * 1.0).toFixed(2);
        break;
      case 'marine':
        durationDay = +(0.6 + rng() * 1.4).toFixed(2);
        break;
      case 'rail':
        durationDay = +(0.4 + rng() * 0.8).toFixed(2);
        break;
      case 'optim':
        durationDay = +(0.2 + rng() * 0.5).toFixed(2);
        break;
    }
    if (startDay + durationDay > 7) durationDay = +(7 - startDay).toFixed(2);
    if (durationDay < 0.3) durationDay = 0.3;
    const risk = rng() < 0.15 ? 'high' : rng() < 0.55 ? 'med' : 'low';
    out.push({
      id: `s${i}`,
      title: titleFor(cat, fac, rng),
      facility: fac,
      category: cat,
      startDay,
      durationDay,
      risk,
    });
  }
  // Sort by category then start so similar rows cluster.
  return out.sort((a, b) => {
    if (a.category !== b.category) return categories.indexOf(a.category) - categories.indexOf(b.category);
    return a.startDay - b.startDay;
  });
}

function titleFor(cat: ScheduleCategory, fac: string, rng: () => number): string {
  switch (cat) {
    case 'turnaround':
      return `${fac} ${pick(rng, ['CDU', 'FCC', 'Coker', 'Reformer', 'HDS'])} TA`;
    case 'blend':
      return `${fac} ${pick(rng, ['Premium', 'Diesel', 'Jet', 'RBOB'])} blend`;
    case 'pipeline':
      return `${fac} ${pick(rng, ['Mid-Valley', 'Capline', 'Wood River', 'Husky Lima'])} swing`;
    case 'marine':
      return `${fac} ${pick(rng, ['VLCC', 'Aframax', 'Suezmax', 'barge'])} arrival`;
    case 'rail':
      return `${fac} ${pick(rng, ['Bakken', 'WCS', 'RD feedstock'])} rail`;
    case 'optim':
      return `${fac} ${pick(rng, ['LP rerun', 'stochastic spin', 'what-if'])}`;
  }
}
