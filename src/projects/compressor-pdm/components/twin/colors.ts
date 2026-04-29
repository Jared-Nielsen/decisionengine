import type { HealthStatus, Sensor } from '../../types';
import { sensorStats } from '../../lib/analytics';

export const STATUS_COLOR: Record<HealthStatus, string> = {
  healthy: '#10b981',
  watch: '#22d3ee',
  degraded: '#f59e0b',
  critical: '#ef4444',
};

export function statusForSensor(sensor: Sensor | undefined): HealthStatus {
  if (!sensor) return 'healthy';
  const s = sensorStats(sensor);
  const { warn, crit, higherIsWorse } = sensor.spec;
  if (higherIsWorse) {
    if (s.current >= crit) return 'critical';
    if (s.current >= warn) return 'degraded';
  } else {
    if (s.current <= crit) return 'critical';
    if (s.current <= warn) return 'degraded';
  }
  if (Math.abs(s.recentZ) > 2) return 'watch';
  return 'healthy';
}

export function colorForSensor(sensor: Sensor | undefined): string {
  return STATUS_COLOR[statusForSensor(sensor)];
}
