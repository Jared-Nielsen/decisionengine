import type {
  Compressor,
  HealthStatus,
  Sensor,
  SensorKind,
  SensorReading,
} from '../types';

export interface SensorStats {
  current: number;
  min: number;
  max: number;
  mean: number;
  stdev: number;
  /** Linear-regression slope, units per day. */
  slopePerDay: number;
  /** Z-score of the most recent value vs prior history (baseline-of-2/3). */
  recentZ: number;
}

export function sensorStats(sensor: Sensor): SensorStats {
  const h = sensor.history;
  if (h.length === 0) {
    return { current: NaN, min: NaN, max: NaN, mean: NaN, stdev: 0, slopePerDay: 0, recentZ: 0 };
  }
  const values = h.map((r) => r.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  const stdev = Math.sqrt(variance);

  // Linear regression slope vs time (per day)
  const t0 = h[0].t;
  const xs = h.map((r) => (r.t - t0) / (24 * 3600 * 1000));
  const xMean = xs.reduce((a, b) => a + b, 0) / xs.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - xMean) * (values[i] - mean);
    den += (xs[i] - xMean) ** 2;
  }
  const slopePerDay = den > 0 ? num / den : 0;

  // Z-score: most recent value vs first 2/3 baseline
  const split = Math.floor((values.length * 2) / 3);
  const baseline = values.slice(0, Math.max(split, 1));
  const bMean = baseline.reduce((a, b) => a + b, 0) / baseline.length;
  const bVar = baseline.reduce((a, b) => a + (b - bMean) ** 2, 0) / baseline.length;
  const bStd = Math.sqrt(bVar) || 1e-6;
  const current = values[values.length - 1];
  const recentZ = (current - bMean) / bStd;

  return { current, min, max, mean, stdev, slopePerDay, recentZ };
}

export function statusForReading(value: number, sensor: Sensor): HealthStatus {
  const { warn, crit, higherIsWorse } = sensor.spec;
  const breach = (limit: number) => (higherIsWorse ? value >= limit : value <= limit);
  if (breach(crit)) return 'critical';
  if (breach(warn)) return 'degraded';
  return 'healthy';
}

const STATUS_RANK: Record<HealthStatus, number> = {
  healthy: 0,
  watch: 1,
  degraded: 2,
  critical: 3,
};

export function worst(a: HealthStatus, b: HealthStatus): HealthStatus {
  return STATUS_RANK[a] >= STATUS_RANK[b] ? a : b;
}

export interface CompressorHealth {
  compressorId: string;
  status: HealthStatus;
  /** 0..100, higher is healthier. */
  score: number;
  worstSensors: { sensor: SensorKind; status: HealthStatus; current: number }[];
}

export function compressorHealth(compressor: Compressor): CompressorHealth {
  const breakdown: CompressorHealth['worstSensors'] = [];
  let status: HealthStatus = 'healthy';
  let score = 100;

  for (const [k, sensor] of Object.entries(compressor.sensors) as [SensorKind, Sensor | undefined][]) {
    if (!sensor || sensor.history.length === 0) continue;
    const stats = sensorStats(sensor);
    const s = statusForReading(stats.current, sensor);
    if (s !== 'healthy') breakdown.push({ sensor: k, status: s, current: stats.current });
    status = worst(status, s);

    // Penalty: distance into the warn band, plus drift if z-score > 2
    const { warn, crit, higherIsWorse } = sensor.spec;
    const range = Math.abs(crit - warn) || 1;
    let breach = 0;
    if (higherIsWorse) breach = (stats.current - warn) / range;
    else breach = (warn - stats.current) / range;
    if (breach > 0) score -= Math.min(breach * 25, 30);
    if (Math.abs(stats.recentZ) > 2) score -= 5;
  }

  // Watch state when score has slipped but no threshold breached
  if (status === 'healthy' && score < 92) status = 'watch';
  score = Math.max(0, Math.min(100, Math.round(score)));

  breakdown.sort((a, b) => STATUS_RANK[b.status] - STATUS_RANK[a.status]);

  return { compressorId: compressor.id, status, score, worstSensors: breakdown.slice(0, 4) };
}

export interface RulPrediction {
  compressorId: string;
  sensor: SensorKind;
  /** Estimated days until value crosses critical threshold. Infinity means stable. */
  daysToCritical: number;
  daysToWarn: number;
  reason: string;
}

export function estimateRul(compressor: Compressor): RulPrediction[] {
  const out: RulPrediction[] = [];
  for (const [k, sensor] of Object.entries(compressor.sensors) as [SensorKind, Sensor | undefined][]) {
    if (!sensor || sensor.history.length < 8) continue;
    const stats = sensorStats(sensor);
    const { warn, crit, higherIsWorse } = sensor.spec;

    let dWarn = Infinity;
    let dCrit = Infinity;

    if (higherIsWorse && stats.slopePerDay > 0) {
      dWarn = (warn - stats.current) / stats.slopePerDay;
      dCrit = (crit - stats.current) / stats.slopePerDay;
    } else if (!higherIsWorse && stats.slopePerDay < 0) {
      dWarn = (stats.current - warn) / -stats.slopePerDay;
      dCrit = (stats.current - crit) / -stats.slopePerDay;
    }

    if (Number.isFinite(dCrit) && dCrit > 0 && dCrit < 365) {
      out.push({
        compressorId: compressor.id,
        sensor: k,
        daysToWarn: Math.max(0, Math.round(dWarn)),
        daysToCritical: Math.max(0, Math.round(dCrit)),
        reason: `${sensor.spec.label} drifting ${stats.slopePerDay.toFixed(3)} ${sensor.spec.unit}/day`,
      });
    }
  }
  out.sort((a, b) => a.daysToCritical - b.daysToCritical);
  return out;
}

export function downsample(history: SensorReading[], maxPoints = 240): SensorReading[] {
  if (history.length <= maxPoints) return history;
  const stride = Math.ceil(history.length / maxPoints);
  const out: SensorReading[] = [];
  for (let i = 0; i < history.length; i += stride) {
    const slice = history.slice(i, i + stride);
    const avg = slice.reduce((a, b) => a + b.value, 0) / slice.length;
    out.push({ t: slice[Math.floor(slice.length / 2)].t, value: Number(avg.toFixed(3)) });
  }
  return out;
}
