import { describe, it, expect } from 'vitest';
import { greedySchedule } from './optimization';
import type { MaintenanceTask } from '../types';

const tasks: MaintenanceTask[] = [
  {
    id: 'a',
    compressorId: 'C-01',
    action: 'valve replacement',
    category: 'valve-replacement',
    estimatedHours: 10,
    estimatedCostUsd: 6500,
    recommendedInDays: 5,
    failureWindowDays: 12,
    rationale: 'test',
    crew: 2,
    partsRequired: ['valve plates'],
    failureMode: 'valve-degradation',
  },
  {
    id: 'b',
    compressorId: 'C-02',
    action: 'piston changeout',
    category: 'piston-changeout',
    estimatedHours: 18,
    estimatedCostUsd: 14000,
    recommendedInDays: 7,
    failureWindowDays: 14,
    rationale: 'test',
    crew: 4,
    partsRequired: ['piston', 'rider bands'],
    failureMode: 'rider-band-rod-drop',
  },
];

describe('greedySchedule', () => {
  it('respects max concurrent outages', () => {
    const result = greedySchedule(tasks, {
      maxConcurrentOutages: 1,
      crewHoursPerDay: 16,
      budgetUsd: 50_000,
      horizonDays: 30,
    });
    expect(result.schedule).toHaveLength(2);
    // No overlapping days under capacity 1
    const days = new Map<number, number>();
    for (const s of result.schedule) {
      for (let d = s.startDay; d < s.startDay + s.durationDays; d++) {
        days.set(d, (days.get(d) ?? 0) + 1);
      }
    }
    for (const v of days.values()) expect(v).toBeLessThanOrEqual(1);
  });

  it('skips tasks that exceed budget', () => {
    const result = greedySchedule(tasks, {
      maxConcurrentOutages: 2,
      crewHoursPerDay: 16,
      budgetUsd: 7000,
      horizonDays: 30,
    });
    expect(result.schedule.length).toBeLessThan(tasks.length);
    expect(result.notes.some((n) => n.includes('over budget'))).toBe(true);
  });
});
