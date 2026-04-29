import type { SystemKind } from '../types';

/** Color and label hint for each SystemKind, for chips and pills. */
export const SYSTEM_KIND_META: Record<SystemKind, { label: string; color: string }> = {
  'pi-af': { label: 'PI AF', color: '#22d3ee' },
  'cognite-cdf': { label: 'CDF', color: '#a78bfa' },
  'sap-erp': { label: 'SAP ERP', color: '#60a5fa' },
  flowcal: { label: 'Flowcal', color: '#34d399' },
  tips: { label: 'TIPS', color: '#fbbf24' },
  sirion: { label: 'Sirion', color: '#f472b6' },
  'argus-platts': { label: 'Argus / Platts', color: '#fb923c' },
  'lab-lims': { label: 'Lab LIMS', color: '#94e2b6' },
  apc: { label: 'APC', color: '#38bdf8' },
  mes: { label: 'MES', color: '#c084fc' },
  edw: { label: 'EDW', color: '#818cf8' },
  eventhubs: { label: 'Event Hubs', color: '#f87171' },
  'rest-api': { label: 'REST', color: '#facc15' },
  other: { label: 'Other', color: '#94a3b8' },
};

/**
 * Defensive JSON pretty-print. If the source string isn't valid JSON, fall back
 * to the raw string instead of throwing.
 */
export function prettyJson(raw: string): string {
  if (!raw) return '';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

/**
 * Mulberry32 PRNG — deterministic, fast, fine for telemetry mocking. Seeded
 * with a 32-bit unsigned integer.
 */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Recursively walk an object/array and tweak numeric leaf values by ±jitter
 * fraction. Returns a structurally identical clone with mutated numbers.
 */
export function jitterPayload<T>(value: T, rng: () => number, jitter = 0.04): T {
  if (Array.isArray(value)) {
    return value.map((v) => jitterPayload(v, rng, jitter)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === 'ts' || k === 'timestamp' || k === 'time') {
        out[k] = new Date().toISOString();
      } else {
        out[k] = jitterPayload(v, rng, jitter);
      }
    }
    return out as unknown as T;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return value;
    if (Number.isInteger(value) && Math.abs(value) < 1000) {
      // Keep small integers as integers, only nudge occasionally.
      const nudge = rng() < 0.3 ? (rng() < 0.5 ? -1 : 1) : 0;
      return (value + nudge) as unknown as T;
    }
    const delta = (rng() * 2 - 1) * jitter;
    const next = value * (1 + delta);
    // Preserve approximate decimal scale.
    const abs = Math.abs(value);
    const decimals = abs >= 100 ? 1 : abs >= 10 ? 2 : abs >= 1 ? 3 : 4;
    return Number(next.toFixed(decimals)) as unknown as T;
  }
  return value;
}
