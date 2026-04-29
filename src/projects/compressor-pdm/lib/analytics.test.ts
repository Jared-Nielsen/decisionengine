import { describe, it, expect } from 'vitest';
import { sensorStats, statusForReading, compressorHealth, estimateRul } from './analytics';
import type { Compressor, Sensor, SensorReading } from '../types';
import { SENSOR_SPECS } from '../data/sensorSpecs';

const HOUR = 3600 * 1000;

function linearReadings(start: number, slopePerDay: number, hours: number): SensorReading[] {
  const out: SensorReading[] = [];
  const now = Date.now();
  for (let h = hours; h >= 0; h--) {
    const t = now - h * HOUR;
    const days = (hours - h) / 24;
    out.push({ t, value: start + slopePerDay * days });
  }
  return out;
}

describe('sensorStats', () => {
  it('reports a positive slope for a rising series', () => {
    const sensor: Sensor = {
      spec: SENSOR_SPECS.vibration_rms,
      history: linearReadings(0.2, 0.02, 48),
    };
    const s = sensorStats(sensor);
    expect(s.slopePerDay).toBeGreaterThan(0.005);
    expect(s.current).toBeGreaterThan(s.min);
  });

  it('handles flat data without throwing', () => {
    const sensor: Sensor = {
      spec: SENSOR_SPECS.bearing_temp,
      history: linearReadings(150, 0, 24),
    };
    const s = sensorStats(sensor);
    expect(s.slopePerDay).toBeCloseTo(0, 5);
    expect(s.stdev).toBeCloseTo(0, 5);
  });
});

describe('statusForReading', () => {
  const sensor: Sensor = { spec: SENSOR_SPECS.vibration_rms, history: [] };

  it('flags critical when above critical threshold (1.0 ips)', () => {
    expect(statusForReading(1.2, sensor)).toBe('critical');
  });
  it('flags degraded between warn (0.5) and critical (1.0)', () => {
    expect(statusForReading(0.7, sensor)).toBe('degraded');
  });
  it('returns healthy below warn', () => {
    expect(statusForReading(0.3, sensor)).toBe('healthy');
  });

  it('inverts comparison when higher is better', () => {
    const eff: Sensor = { spec: SENSOR_SPECS.efficiency, history: [] };
    expect(statusForReading(60, eff)).toBe('critical');
    expect(statusForReading(75, eff)).toBe('degraded');
    expect(statusForReading(90, eff)).toBe('healthy');
  });

  it('uses Ariel rod-drop thresholds (30 / 50 mils)', () => {
    const rod: Sensor = { spec: SENSOR_SPECS.rod_drop, history: [] };
    expect(statusForReading(20, rod)).toBe('healthy');
    expect(statusForReading(35, rod)).toBe('degraded');
    expect(statusForReading(55, rod)).toBe('critical');
  });
});

function makeCompressor(rodSlope: number): Compressor {
  return {
    id: 'TEST',
    stationId: 'S',
    name: 'Test',
    tag: 'STN-TEST-K-001',
    kind: 'reciprocating',
    manufacturer: 'Ariel',
    frame: 'JGC/4',
    driver: 'cat-g3608',
    ratedPowerKw: 1500,
    ratedFlowMmcfd: 25,
    rpmRange: [900, 1200],
    installedYear: 2020,
    service: 'gathering',
    monitoredFailureModes: ['rider-band-rod-drop'],
    sensors: {
      rod_drop: { spec: SENSOR_SPECS.rod_drop, history: linearReadings(10, rodSlope, 240) },
    },
  };
}

describe('compressorHealth + RUL', () => {
  it('returns healthy for stable readings', () => {
    const h = compressorHealth(makeCompressor(0));
    expect(h.status).toBe('healthy');
    expect(h.score).toBeGreaterThanOrEqual(95);
  });

  it('predicts a finite days-to-critical for a rising rod-drop series', () => {
    const ruls = estimateRul(makeCompressor(2)); // mils/day
    const rod = ruls.find((r) => r.sensor === 'rod_drop');
    expect(rod).toBeDefined();
    expect(rod!.daysToCritical).toBeGreaterThan(0);
    expect(rod!.daysToCritical).toBeLessThan(60);
  });
});
