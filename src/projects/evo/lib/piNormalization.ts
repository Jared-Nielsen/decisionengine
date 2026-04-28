// Algorithm 1: PI Tag Normalization & Quality Filtering (Silo 2 SRD §6, Algo 1)
import type { PITag } from '../types';

export interface PITagMetadata {
  tagName: string;
  minPhysical: number;
  maxPhysical: number;
  piUnit: string;
  targetUnit: string;
  tagIntervalSeconds: number;
}

export interface NormalizationResult {
  accepted: PITag[];
  rejected: Array<{ tag: Partial<PITag>; reason: string }>;
  flagged: PITag[];
}

export interface QualityReject {
  tagName: string;
  value: number;
  timestamp: string;
  reason: 'BAD_QUALITY' | 'OUT_OF_RANGE' | 'STALE';
}

const PHYSICAL_RANGES: Record<string, { min: number; max: number }> = {
  FLOW:      { min: 0,     max: 700000 },
  TEMP:      { min: -50,   max: 1800 },
  PRESS:     { min: -14.7, max: 3500 },
  LEVEL:     { min: 0,     max: 100 },
  QUALITY:   { min: 0,     max: 10000 },
  VIBRATION: { min: 0,     max: 20 },
  CURRENT:   { min: 0,     max: 5000 },
  EFFICIENCY:{ min: 0,     max: 100 },
  POSITION:  { min: 0,     max: 100 },
};

// Step 3: unit conversions (SRD §6 Algo 1)
export function convertUnit(value: number, fromUnit: string, toUnit: string): number {
  if (fromUnit === toUnit) return value;
  if (fromUnit === 'MBPD' && toUnit === 'BPD') return value * 1000;
  if (fromUnit === '°C'   && toUnit === '°F')  return value * 9 / 5 + 32;
  if (fromUnit === 'kPa'  && toUnit === 'PSIG') return value / 6.89476 - 14.696;
  if (fromUnit === 'm³/h' && toUnit === 'BPD')  return value * 150.95;
  return value;
}

// Rolling z-score state per tag
const rollingWindows = new Map<string, number[]>();

function rollingZScore(tagName: string, value: number, windowSize = 60): number {
  const w = rollingWindows.get(tagName) ?? [];
  w.push(value);
  if (w.length > windowSize) w.shift();
  rollingWindows.set(tagName, w);
  if (w.length < 5) return 0;
  const mean = w.reduce((a, b) => a + b, 0) / w.length;
  const std = Math.sqrt(w.map(x => (x - mean) ** 2).reduce((a, b) => a + b, 0) / w.length);
  if (std === 0) return 0;
  return Math.abs(value - mean) / std;
}

const lastAccepted = new Map<string, { timestamp: string; value: number }>();

export function normalizeTag(
  raw: PITag,
  meta?: Partial<PITagMetadata>,
): { result: PITag | null; reject?: QualityReject } {
  // Step 1: Quality gate
  if (raw.quality === 'Bad') {
    return { result: null, reject: { tagName: raw.tagName, value: raw.value, timestamp: raw.timestamp, reason: 'BAD_QUALITY' } };
  }

  const range = PHYSICAL_RANGES[raw.measureType] ?? { min: -Infinity, max: Infinity };
  const min = meta?.minPhysical ?? range.min;
  const max = meta?.maxPhysical ?? range.max;

  // Step 2: Range gate
  if (raw.value < min || raw.value > max) {
    return { result: null, reject: { tagName: raw.tagName, value: raw.value, timestamp: raw.timestamp, reason: 'OUT_OF_RANGE' } };
  }

  // Step 3: Unit normalization
  const normalizedValue = meta?.piUnit && meta?.targetUnit
    ? convertUnit(raw.value, meta.piUnit, meta.targetUnit)
    : raw.value;

  const tag: PITag = { ...raw, value: normalizedValue };

  // Step 4: Stale detection
  const last = lastAccepted.get(raw.tagName);
  if (last) {
    const ageSec = (new Date(raw.timestamp).getTime() - new Date(last.timestamp).getTime()) / 1000;
    const interval = meta?.tagIntervalSeconds ?? 60;
    if (ageSec > 2 * interval && raw.value === last.value && raw.quality === 'Good') {
      tag.isStale = true;
    }
  }
  lastAccepted.set(raw.tagName, { timestamp: raw.timestamp, value: normalizedValue });

  // Step 5: Outlier detection
  const z = rollingZScore(raw.tagName, normalizedValue);
  if (z > 5) {
    tag.outlierZ = parseFloat(z.toFixed(2));
  }

  if (raw.quality === 'Uncertain') {
    tag.qualityFlag = 'Uncertain';
  }

  return { result: tag };
}

export function normalizeTagBatch(tags: PITag[], metas?: Map<string, PITagMetadata>): NormalizationResult {
  const accepted: PITag[] = [];
  const rejected: NormalizationResult['rejected'] = [];
  const flagged: PITag[] = [];

  for (const tag of tags) {
    const { result, reject } = normalizeTag(tag, metas?.get(tag.tagName));
    if (!result) {
      if (reject) rejected.push({ tag, reason: reject.reason });
    } else {
      if (result.isStale || result.outlierZ || result.qualityFlag) {
        flagged.push(result);
      } else {
        accepted.push(result);
      }
    }
  }

  return { accepted, rejected, flagged };
}
