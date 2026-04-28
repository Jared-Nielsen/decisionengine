import type { Compressor, MaintenanceTask, PrescriptionCategory } from '../types';
import { compressorHealth, estimateRul, sensorStats } from './analytics';
import { FAILURE_MODES } from '../data/failureModes';

interface JobBlueprint {
  category: PrescriptionCategory;
  hours: number;
  cost: number;
  crew: number;
  parts: string[];
}

const RECIP_BLUEPRINTS: Record<string, JobBlueprint> = {
  'piston-changeout':            { category: 'piston-changeout',            hours: 28, cost: 24000, crew: 4, parts: ['piston', 'rider bands', 'rings'] },
  'valve-replacement':           { category: 'valve-replacement',           hours: 12, cost: 7800,  crew: 2, parts: ['valve plates', 'springs'] },
  'alignment-balance':           { category: 'alignment-balance',           hours: 8,  cost: 2600,  crew: 2, parts: ['shims', 'lasers'] },
  'low-emission-packing-upgrade':{ category: 'low-emission-packing-upgrade',hours: 16, cost: 18500, crew: 3, parts: ['LE packing kit', 'rod scraper'] },
};

const CENT_BLUEPRINTS: Record<string, JobBlueprint> = {
  'bearing-inspection':       { category: 'bearing-inspection',       hours: 14, cost: 11000, crew: 3, parts: ['radial bearing', 'thrust pads', 'oil sample kit'] },
  'surge-margin-recovery':    { category: 'surge-margin-recovery',    hours: 4,  cost: 1500,  crew: 1, parts: ['controller config'] },
  'rotor-balance':            { category: 'rotor-balance',            hours: 18, cost: 22500, crew: 3, parts: ['balance weights', 'analyzer'] },
  'dry-gas-seal-replacement': { category: 'dry-gas-seal-replacement', hours: 36, cost: 78000, crew: 4, parts: ['DGS cartridge', 'seal gas filters', 'isolation kit'] },
  'lube-oil-service':         { category: 'lube-oil-service',         hours: 4,  cost: 1200,  crew: 1, parts: ['oil', 'filter element'] },
};

/**
 * Generate prescriptive maintenance tasks from rule-based diagnostics tied
 * directly to the SRD §3.3.3 failure-mode library.
 */
export function generateMaintenanceTasks(compressors: Compressor[]): MaintenanceTask[] {
  const tasks: MaintenanceTask[] = [];

  for (const c of compressors) {
    const health = compressorHealth(c);
    const ruls = estimateRul(c);

    if (c.kind === 'reciprocating') {
      // Rider band / rod drop
      const rod = c.sensors.rod_drop;
      if (rod && sensorStats(rod).current >= rod.spec.warn) {
        const stats = sensorStats(rod);
        const days = ruls.find((r) => r.sensor === 'rod_drop')?.daysToCritical ?? 14;
        const bp = RECIP_BLUEPRINTS['piston-changeout'];
        tasks.push({
          id: `${c.id}-rod`,
          compressorId: c.id,
          failureMode: 'rider-band-rod-drop',
          action: stats.current >= rod.spec.crit
            ? 'Pull cylinder, piston changeout (rider bands + rings)'
            : 'Schedule piston changeout',
          category: bp.category,
          estimatedHours: bp.hours,
          estimatedCostUsd: bp.cost,
          crew: bp.crew,
          partsRequired: bp.parts,
          recommendedInDays: Math.max(1, Math.min(days - 3, 14)),
          failureWindowDays: days,
          rationale: `${FAILURE_MODES['rider-band-rod-drop'].name}: rod drop ${stats.current.toFixed(0)} mils (warn ${rod.spec.warn} / crit ${rod.spec.crit}); slope ${stats.slopePerDay.toFixed(2)} mils/day.`,
        });
      }

      // Valve degradation
      const valve = c.sensors.valve_dp;
      if (valve) {
        const stats = sensorStats(valve);
        if (stats.current >= valve.spec.warn || stats.slopePerDay > 0.15) {
          const days = ruls.find((r) => r.sensor === 'valve_dp')?.daysToCritical ?? 30;
          const bp = RECIP_BLUEPRINTS['valve-replacement'];
          tasks.push({
            id: `${c.id}-valve`,
            compressorId: c.id,
            failureMode: 'valve-degradation',
            action: 'Valve replacement + load-step optimization',
            category: bp.category,
            estimatedHours: bp.hours,
            estimatedCostUsd: bp.cost,
            crew: bp.crew,
            partsRequired: bp.parts,
            recommendedInDays: Math.max(1, Math.min(days - 5, 30)),
            failureWindowDays: days,
            rationale: `${FAILURE_MODES['valve-degradation'].name}: ΔP ${stats.current.toFixed(1)} psi, drift ${stats.slopePerDay.toFixed(2)} psi/day.`,
          });
        }
      }

      // Crosshead / frame vibration
      const cross = c.sensors.crosshead_vibration ?? c.sensors.frame_vibration ?? c.sensors.vibration_rms;
      if (cross) {
        const stats = sensorStats(cross);
        if (stats.current >= cross.spec.warn || Math.abs(stats.recentZ) > 2.5) {
          const bp = RECIP_BLUEPRINTS['alignment-balance'];
          tasks.push({
            id: `${c.id}-align`,
            compressorId: c.id,
            failureMode: 'crosshead-frame-vib',
            action: 'Alignment / hold-down audit + FFT review',
            category: bp.category,
            estimatedHours: bp.hours,
            estimatedCostUsd: bp.cost,
            crew: bp.crew,
            partsRequired: bp.parts,
            recommendedInDays: 5,
            failureWindowDays: 30,
            rationale: `${FAILURE_MODES['crosshead-frame-vib'].name}: ${stats.current.toFixed(2)} ips RMS (warn ${cross.spec.warn} / crit ${cross.spec.crit}); z-score ${stats.recentZ.toFixed(1)}.`,
          });
        }
      }

      // Packing leakage (LDAR / consent-decree priority)
      const pack = c.sensors.rod_packing_temp;
      if (pack) {
        const stats = sensorStats(pack);
        if (stats.current >= pack.spec.warn || stats.slopePerDay > 0.5) {
          const bp = RECIP_BLUEPRINTS['low-emission-packing-upgrade'];
          tasks.push({
            id: `${c.id}-packing`,
            compressorId: c.id,
            failureMode: 'packing-leakage',
            action: 'Low-emission rod packing upgrade',
            category: bp.category,
            estimatedHours: bp.hours,
            estimatedCostUsd: bp.cost,
            crew: bp.crew,
            partsRequired: bp.parts,
            recommendedInDays: 10,
            failureWindowDays: 30,
            rationale: `${FAILURE_MODES['packing-leakage'].name}: packing temp ${stats.current.toFixed(0)} °F, drift ${stats.slopePerDay.toFixed(2)} °F/day. ${FAILURE_MODES['packing-leakage'].note}`,
          });
        }
      }
    } else {
      // Bearing wear
      const bear = c.sensors.bearing_temp;
      const axial = c.sensors.axial_vibration;
      if (bear) {
        const stats = sensorStats(bear);
        const axialBad = axial ? sensorStats(axial).current >= axial.spec.warn : false;
        if (stats.slopePerDay > 0.3 || stats.current >= bear.spec.warn || axialBad) {
          const days = ruls.find((r) => r.sensor === 'bearing_temp')?.daysToCritical ?? 21;
          const bp = CENT_BLUEPRINTS['bearing-inspection'];
          tasks.push({
            id: `${c.id}-bearing`,
            compressorId: c.id,
            failureMode: 'bearing-wear',
            action: 'Bearing inspection + lube sample',
            category: bp.category,
            estimatedHours: bp.hours,
            estimatedCostUsd: bp.cost,
            crew: bp.crew,
            partsRequired: bp.parts,
            recommendedInDays: Math.max(1, Math.min(days - 2, 14)),
            failureWindowDays: days,
            rationale: `${FAILURE_MODES['bearing-wear'].name}: bearing temp ${stats.current.toFixed(0)} °F; drift ${stats.slopePerDay.toFixed(2)} °F/day.`,
          });
        }
      }

      // Surge / choke
      const surge = c.sensors.surge_margin;
      if (surge) {
        const stats = sensorStats(surge);
        if (stats.current <= surge.spec.warn) {
          const bp = CENT_BLUEPRINTS['surge-margin-recovery'];
          tasks.push({
            id: `${c.id}-surge`,
            compressorId: c.id,
            failureMode: 'surge-choke',
            action: 'Surge-margin recovery (speed setpoint + recycle valve trim)',
            category: bp.category,
            estimatedHours: bp.hours,
            estimatedCostUsd: bp.cost,
            crew: bp.crew,
            partsRequired: bp.parts,
            recommendedInDays: 2,
            failureWindowDays: 14,
            rationale: `${FAILURE_MODES['surge-choke'].name}: surge margin ${stats.current.toFixed(1)} %.`,
          });
        }
      }

      // Rotor imbalance (1×)
      const oneX = c.sensors.one_x_amplitude;
      if (oneX) {
        const stats = sensorStats(oneX);
        if (stats.current >= oneX.spec.warn) {
          const bp = CENT_BLUEPRINTS['rotor-balance'];
          tasks.push({
            id: `${c.id}-balance`,
            compressorId: c.id,
            failureMode: 'rotor-imbalance',
            action: stats.current >= oneX.spec.crit ? 'Rotor overhaul (balance + inspect)' : 'Field rotor balance',
            category: bp.category,
            estimatedHours: bp.hours,
            estimatedCostUsd: bp.cost,
            crew: bp.crew,
            partsRequired: bp.parts,
            recommendedInDays: 7,
            failureWindowDays: 30,
            rationale: `${FAILURE_MODES['rotor-imbalance'].name}: 1× peak ${stats.current.toFixed(2)} ips.`,
          });
        }
      }

      // Dry-gas seal
      const seal = c.sensors.seal_dp;
      if (seal) {
        const stats = sensorStats(seal);
        if (stats.current <= seal.spec.warn) {
          const bp = CENT_BLUEPRINTS['dry-gas-seal-replacement'];
          tasks.push({
            id: `${c.id}-dgs`,
            compressorId: c.id,
            failureMode: 'dry-gas-seal-failure',
            action: 'Dry-gas seal replacement (station isolation)',
            category: bp.category,
            estimatedHours: bp.hours,
            estimatedCostUsd: bp.cost,
            crew: bp.crew,
            partsRequired: bp.parts,
            recommendedInDays: 5,
            failureWindowDays: 21,
            rationale: `${FAILURE_MODES['dry-gas-seal-failure'].name}: seal ΔP ${stats.current.toFixed(0)} psi (warn ${seal.spec.warn}).`,
          });
        }
      }
    }

    if (health.status === 'critical') {
      const bp = RECIP_BLUEPRINTS['piston-changeout']; // major-overhaul placeholder reuses recip blueprint envelope
      tasks.push({
        id: `${c.id}-overhaul`,
        compressorId: c.id,
        action: 'Schedule major overhaul window',
        category: bp.category,
        estimatedHours: 120,
        estimatedCostUsd: 95000,
        crew: 6,
        partsRequired: ['major-overhaul kit'],
        recommendedInDays: 21,
        failureWindowDays: 60,
        rationale: `Composite health score ${health.score}; multiple parameters in alarm.`,
      });
    }
  }

  return tasks.sort((a, b) => a.failureWindowDays - b.failureWindowDays);
}
