// Gantt bar positioning helpers for calendar year 2026

const YEAR = 2026;
const YEAR_START = new Date(`${YEAR}-01-01`).getTime();
const YEAR_END   = new Date(`${YEAR}-12-31`).getTime();
const YEAR_MS    = YEAR_END - YEAR_START + 86_400_000;

export function dateToPercent(dateStr: string): number {
  const t = new Date(dateStr).getTime();
  return Math.max(0, Math.min(100, ((t - YEAR_START) / YEAR_MS) * 100));
}

export function durationToPercent(startStr: string, finishStr: string): number {
  const s = new Date(startStr).getTime();
  const f = new Date(finishStr).getTime();
  return Math.max(0.2, ((f - s + 86_400_000) / YEAR_MS) * 100);
}

export const MONTHS_2026 = [
  { label: 'Jan', days: 31 },
  { label: 'Feb', days: 28 },
  { label: 'Mar', days: 31 },
  { label: 'Apr', days: 30 },
  { label: 'May', days: 31 },
  { label: 'Jun', days: 30 },
  { label: 'Jul', days: 31 },
  { label: 'Aug', days: 31 },
  { label: 'Sep', days: 30 },
  { label: 'Oct', days: 31 },
  { label: 'Nov', days: 30 },
  { label: 'Dec', days: 31 },
] as const;

export const TOTAL_DAYS = MONTHS_2026.reduce((s, m) => s + m.days, 0); // 365

export function todayPercent(): number {
  return dateToPercent(new Date().toISOString().slice(0, 10));
}

export function formatDateRange(start: string, finish: string): string {
  const s = new Date(start);
  const f = new Date(finish);
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  return `${s.toLocaleDateString('en-US', opts)} – ${f.toLocaleDateString('en-US', opts)}`;
}
