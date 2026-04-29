import type {
  Alert,
  Compressor,
  DriverType,
  MaintenanceTask,
  SensorKind,
  Station,
} from '../../types';
import { COMPRESSOR_TEMPLATES } from '../compressorTemplates';
import { FAILURE_MODES } from '../failureModes';
import { mapSensorUnitToCdf } from './units';
import type {
  CdfAnnotation,
  CdfAsset,
  CdfDataset,
  CdfDatapointsResponse,
  CdfDiagramAnnotation,
  CdfDiagramParseJob,
  CdfDocumentParseJob,
  CdfEntityMatch,
  CdfEntityMatchingModel,
  CdfEpochMs,
  CdfEvent,
  CdfFile,
  CdfFunction,
  CdfLabel,
  CdfRelationship,
  CdfRuleset,
  CdfRulesetVersion,
  CdfSequence,
  CdfSequenceRow,
  CdfTimeSeries,
  CdfVisionJob,
} from './types';

// FNV-1a 32-bit hash → stable positive int from any externalId. Used so demo
// data deterministically gets the same CDF numeric id across runs.
export function stableId(externalId: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < externalId.length; i++) {
    h ^= externalId.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h % 0x7fffffff;
}

const COMPONENT_NAMES_RECIP = ['cylinders', 'rod', 'crosshead', 'valves'] as const;
const COMPONENT_NAMES_CENT = ['bearings', 'impeller', 'seal'] as const;

export type ProcessEquipmentKind =
  | 'suction_scrubber'
  | 'suction_bottle'
  | 'discharge_bottle'
  | 'aftercooler'
  | 'ko_drum'
  | 'anti_surge_valve'
  | 'seal_vent';

export type StationEquipmentKind = 'inlet_header' | 'outlet_header';

// KO drum is recip-specific (liquid carry-over from positive-displacement);
// anti-surge valve and DGS vent only exist on centrifugals.
const RECIP_EQUIPMENT: ProcessEquipmentKind[] = [
  'suction_scrubber',
  'suction_bottle',
  'discharge_bottle',
  'aftercooler',
  'ko_drum',
];
const CENT_EQUIPMENT: ProcessEquipmentKind[] = [
  'suction_scrubber',
  'suction_bottle',
  'discharge_bottle',
  'aftercooler',
  'anti_surge_valve',
  'seal_vent',
];

export function processEquipmentForCompressor(c: Compressor): ProcessEquipmentKind[] {
  return c.kind === 'reciprocating' ? RECIP_EQUIPMENT : CENT_EQUIPMENT;
}

const STATION_EQUIPMENT: StationEquipmentKind[] = ['inlet_header', 'outlet_header'];

function stationExternalId(stationId: string): string {
  return `mg:station:${stationId}`;
}
function compressorExternalId(compressorId: string): string {
  return `mg:compressor:${compressorId}`;
}
function componentExternalId(compressorId: string, componentName: string): string {
  return `mg:component:${compressorId}:${componentName}`;
}
function timeseriesExternalId(compressorId: string, kind: SensorKind): string {
  return `mg:ts:${compressorId}:${kind}`;
}
function sequenceExternalId(compressorId: string, kind: SensorKind): string {
  return `mg:seq:${compressorId}:${kind}:fft`;
}
function alertEventExternalId(alertId: string): string {
  return `mg:event:alert:${alertId}`;
}
function maintenanceEventExternalId(taskId: string): string {
  return `mg:event:maint:${taskId}`;
}
function pidFileExternalId(stationId: string): string {
  return `mg:file:pid:${stationId}`;
}
function manualFileExternalId(compressorId: string): string {
  return `mg:file:manual:${compressorId}`;
}
function datasetExternalId(stationId: string): string {
  return `mg:dataset:${stationId}`;
}

export function equipmentExternalId(compressorId: string, kind: ProcessEquipmentKind): string {
  return `mg:equipment:${compressorId}:${kind}`;
}
export function stationEquipmentExternalId(
  stationId: string,
  kind: StationEquipmentKind,
): string {
  return `mg:equipment:station:${stationId}:${kind}`;
}

export type DriverKind = 'engine' | 'electric_motor' | 'gas_turbine';

export function driverExternalId(compressorId: string): string {
  return `mg:driver:${compressorId}`;
}

export function driverKindFor(driver: DriverType): DriverKind {
  if (driver === 'electric-motor') return 'electric_motor';
  if (driver.startsWith('cat-')) return 'engine';
  return 'gas_turbine';
}

const PROCESS_EQUIPMENT_LABELS: Record<ProcessEquipmentKind, string> = {
  suction_scrubber: 'Suction Scrubber',
  suction_bottle: 'Suction Pulsation Bottle',
  discharge_bottle: 'Discharge Pulsation Bottle',
  aftercooler: 'Aftercooler',
  ko_drum: 'Discharge KO Drum',
  anti_surge_valve: 'Anti-Surge Valve',
  seal_vent: 'Dry-Gas Seal Vent',
};

const STATION_EQUIPMENT_LABELS: Record<StationEquipmentKind, string> = {
  inlet_header: 'Inlet Header',
  outlet_header: 'Outlet Header',
};

// Tag pattern matches what `buildTrain` already shows on the P&ID nodes.
export function equipmentTag(compressorId: string, kind: ProcessEquipmentKind): string {
  switch (kind) {
    case 'suction_scrubber':
      return `V-101-${compressorId}`;
    case 'suction_bottle':
      return `PB-S-${compressorId}`;
    case 'discharge_bottle':
      return `PB-D-${compressorId}`;
    case 'aftercooler':
      return `E-101-${compressorId}`;
    case 'ko_drum':
      return `V-102-${compressorId}`;
    case 'anti_surge_valve':
      return `FCV-101-${compressorId}`;
    case 'seal_vent':
      return `VT-${compressorId}`;
  }
}

export function stationEquipmentTag(stationId: string, kind: StationEquipmentKind): string {
  return kind === 'inlet_header' ? `${stationId}-HDR-IN` : `${stationId}-HDR-OUT`;
}

// 4-line PRNG for deterministic per-equipment series.
function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// P&ID edge id → relationship externalId. Centralized so the P&ID component
// and the fixture builder agree on naming.
export function pidEdgeRelationshipExternalId(edgeId: string): string {
  return `mg:rel:line:${edgeId}`;
}

// epoch-ms helpers — fixture commits/updates fan out from "now" so the data
// looks current when imported.
const NOW: CdfEpochMs = Date.now();
const ONE_DAY = 24 * 60 * 60 * 1000;

function pickComponentForSensor(kind: SensorKind, compressor: Compressor): string {
  if (compressor.kind === 'reciprocating') {
    if (kind === 'rod_drop' || kind === 'rod_runout') return 'rod';
    if (kind === 'rod_packing_temp') return 'rod';
    if (kind === 'crosshead_vibration') return 'crosshead';
    if (kind === 'valve_dp') return 'valves';
    if (kind === 'cylinder_temp') return 'cylinders';
    return 'cylinders';
  }
  if (kind === 'bearing_temp' || kind === 'axial_vibration') return 'bearings';
  if (kind === 'seal_dp') return 'seal';
  return 'impeller';
}

export function datasetsFromDemo(stations: Station[]): CdfDataset[] {
  return stations.map((s) => {
    const externalId = datasetExternalId(s.id);
    return {
      id: stableId(externalId),
      externalId,
      name: `${s.name} dataset`,
      description: `Operational data scope for ${s.name} (${s.basin}).`,
      metadata: {
        region: s.region,
        basin: s.basin,
        service: s.service,
        throughputMmcfd: String(s.throughputMmcfd),
      },
      writeProtected: false,
      createdTime: NOW - 30 * ONE_DAY,
      lastUpdatedTime: NOW - ONE_DAY,
    };
  });
}

export function assetsFromDemo(stations: Station[], compressors: Compressor[]): CdfAsset[] {
  const assets: CdfAsset[] = [];

  for (const s of stations) {
    const externalId = stationExternalId(s.id);
    const id = stableId(externalId);
    const datasetId = stableId(datasetExternalId(s.id));
    assets.push({
      id,
      externalId,
      name: s.name,
      description: `${s.service} station, ${s.basin}`,
      rootId: id,
      source: 'midstream-guardian',
      labels: [{ externalId: `service:${s.service}` }],
      metadata: {
        region: s.region,
        basin: s.basin,
        throughputMmcfd: String(s.throughputMmcfd),
      },
      dataSetId: datasetId,
      createdTime: NOW - 365 * ONE_DAY,
      lastUpdatedTime: NOW - 7 * ONE_DAY,
    });
  }

  for (const c of compressors) {
    const externalId = compressorExternalId(c.id);
    const id = stableId(externalId);
    const stationXid = stationExternalId(c.stationId);
    const stationId = stableId(stationXid);
    const datasetId = stableId(datasetExternalId(c.stationId));
    assets.push({
      id,
      externalId,
      name: `${c.tag} — ${c.name}`,
      description: `${c.manufacturer} ${c.frame} ${c.kind} compressor, ${c.ratedPowerKw} kW.`,
      parentId: stationId,
      parentExternalId: stationXid,
      rootId: stationId,
      source: 'midstream-guardian',
      labels: [
        { externalId: `compressor:${c.kind}` },
        { externalId: `service:${c.service}` },
      ],
      metadata: {
        tag: c.tag,
        manufacturer: c.manufacturer,
        frame: c.frame,
        driver: c.driver,
        ratedPowerKw: String(c.ratedPowerKw),
        ratedFlowMmcfd: String(c.ratedFlowMmcfd),
        installedYear: String(c.installedYear),
      },
      dataSetId: datasetId,
      createdTime: NOW - 365 * ONE_DAY,
      lastUpdatedTime: NOW - 3 * ONE_DAY,
    });

    const componentNames =
      c.kind === 'reciprocating' ? COMPONENT_NAMES_RECIP : COMPONENT_NAMES_CENT;
    for (const componentName of componentNames) {
      const compXid = componentExternalId(c.id, componentName);
      assets.push({
        id: stableId(compXid),
        externalId: compXid,
        name: `${c.tag} ${componentName}`,
        description: `${componentName} sub-assembly of ${c.tag}.`,
        parentId: id,
        parentExternalId: externalId,
        rootId: stationId,
        source: 'midstream-guardian',
        labels: [{ externalId: `component:${componentName}` }],
        metadata: { component: componentName, parentTag: c.tag },
        dataSetId: datasetId,
        createdTime: NOW - 365 * ONE_DAY,
        lastUpdatedTime: NOW - 14 * ONE_DAY,
      });
    }

    // Process-equipment assets — siblings of sub-components, parented to the compressor.
    for (const kind of processEquipmentForCompressor(c)) {
      const eqXid = equipmentExternalId(c.id, kind);
      assets.push({
        id: stableId(eqXid),
        externalId: eqXid,
        name: `${c.tag} ${PROCESS_EQUIPMENT_LABELS[kind]}`,
        description: `${PROCESS_EQUIPMENT_LABELS[kind]} attached to ${c.tag}.`,
        parentId: id,
        parentExternalId: externalId,
        rootId: stationId,
        source: 'midstream-guardian',
        labels: [{ externalId: `equipment:${kind}` }],
        metadata: {
          kind,
          frame: c.frame,
          parentTag: c.tag,
          compressorId: c.id,
          tag: equipmentTag(c.id, kind),
        },
        dataSetId: datasetId,
        createdTime: NOW - 365 * ONE_DAY,
        lastUpdatedTime: NOW - 14 * ONE_DAY,
      });
    }

    // Driver asset — sibling of sub-components, parented to the compressor.
    const driverXid = driverExternalId(c.id);
    const driverKind = driverKindFor(c.driver);
    assets.push({
      id: stableId(driverXid),
      externalId: driverXid,
      name: `${c.tag} Driver — ${c.driver}`,
      description: `${c.driver} driver for ${c.tag}.`,
      parentId: id,
      parentExternalId: externalId,
      rootId: stationId,
      source: 'midstream-guardian',
      labels: [{ externalId: `driver:${driverKind}` }],
      metadata: {
        kind: driverKind,
        driverType: c.driver,
        parentTag: c.tag,
        compressorId: c.id,
        ratedPowerKw: String(c.ratedPowerKw),
      },
      dataSetId: datasetId,
      createdTime: NOW - 365 * ONE_DAY,
      lastUpdatedTime: NOW - 14 * ONE_DAY,
    });
  }

  // Station headers — parented to the station asset itself.
  for (const s of stations) {
    const stationXid = stationExternalId(s.id);
    const stationAssetId = stableId(stationXid);
    const datasetId = stableId(datasetExternalId(s.id));
    for (const kind of STATION_EQUIPMENT) {
      const eqXid = stationEquipmentExternalId(s.id, kind);
      assets.push({
        id: stableId(eqXid),
        externalId: eqXid,
        name: `${s.name} ${STATION_EQUIPMENT_LABELS[kind]}`,
        description: `${STATION_EQUIPMENT_LABELS[kind]} for ${s.name}.`,
        parentId: stationAssetId,
        parentExternalId: stationXid,
        rootId: stationAssetId,
        source: 'midstream-guardian',
        labels: [{ externalId: `equipment:${kind}` }],
        metadata: {
          kind,
          parentTag: s.name,
          stationId: s.id,
          tag: stationEquipmentTag(s.id, kind),
        },
        dataSetId: datasetId,
        createdTime: NOW - 365 * ONE_DAY,
        lastUpdatedTime: NOW - 14 * ONE_DAY,
      });
    }
  }

  return assets;
}

export function timeSeriesFromDemo(compressors: Compressor[]): CdfTimeSeries[] {
  const out: CdfTimeSeries[] = [];
  for (const c of compressors) {
    const compressorXid = compressorExternalId(c.id);
    for (const [k, sensor] of Object.entries(c.sensors)) {
      if (!sensor) continue;
      const kind = k as SensorKind;
      const componentName = pickComponentForSensor(kind, c);
      const componentXid = componentExternalId(c.id, componentName);
      const externalId = timeseriesExternalId(c.id, kind);
      const datasetId = stableId(datasetExternalId(c.stationId));
      out.push({
        id: stableId(externalId),
        externalId,
        name: `${c.tag} ${sensor.spec.label}`,
        isString: false,
        isStep: false,
        unit: sensor.spec.unit,
        unitExternalId: mapSensorUnitToCdf(sensor.spec.unit),
        assetId: stableId(componentXid),
        dataSetId: datasetId,
        description: `${sensor.spec.label} on ${c.tag}. Threshold source: ${sensor.spec.thresholdSource}.`,
        metadata: {
          compressorId: c.id,
          compressorTag: c.tag,
          sensorKind: kind,
          group: sensor.spec.group,
          warn: String(sensor.spec.warn),
          crit: String(sensor.spec.crit),
          higherIsWorse: String(sensor.spec.higherIsWorse),
          parentCompressor: compressorXid,
        },
        securityCategories: [],
        createdTime: NOW - 365 * ONE_DAY,
        lastUpdatedTime: NOW - 60 * 1000,
      });
    }
  }
  return out;
}

export interface DatapointsOptions {
  // Cap the per-series datapoint count; CDF chunks at 100k. Demo only has ~336.
  maxPerSeries?: number;
}

export function datapointsFromDemo(
  compressors: Compressor[],
  opts: DatapointsOptions = {},
): CdfDatapointsResponse[] {
  const cap = opts.maxPerSeries ?? Infinity;
  const out: CdfDatapointsResponse[] = [];
  for (const c of compressors) {
    for (const [k, sensor] of Object.entries(c.sensors)) {
      if (!sensor) continue;
      const kind = k as SensorKind;
      const externalId = timeseriesExternalId(c.id, kind);
      const datapoints = sensor.history
        .slice(-cap)
        .map((r) => ({ timestamp: r.t, value: r.value }));
      out.push({
        id: stableId(externalId),
        externalId,
        isString: false,
        isStep: false,
        unit: sensor.spec.unit,
        unitExternalId: mapSensorUnitToCdf(sensor.spec.unit),
        datapoints,
      });
    }
  }
  return out;
}

// ────────────── Process-equipment timeseries / datapoints ──────────────

interface EquipmentSignalSpec {
  suffix: string;
  unit: string;
  description: string;
  isStep?: boolean;
}

const EQUIPMENT_SIGNALS: Record<ProcessEquipmentKind, EquipmentSignalSpec[]> = {
  suction_scrubber: [
    { suffix: 'level_in', unit: 'in', description: 'Liquid level in scrubber boot' },
    { suffix: 'dp_psi', unit: 'psi', description: 'Inlet ΔP across mist eliminator' },
    {
      suffix: 'level_high_alarm',
      unit: 'bool',
      description: 'Discrete high-level alarm',
      isStep: true,
    },
  ],
  suction_bottle: [
    { suffix: 'pressure_psi', unit: 'psi', description: 'Static suction-side pressure' },
    { suffix: 'temp_f', unit: '°F', description: 'Suction bottle skin temperature' },
    { suffix: 'pulsation_pkpk_psi', unit: 'psi', description: 'Suction pulsation pk-pk' },
  ],
  discharge_bottle: [
    { suffix: 'pressure_psi', unit: 'psi', description: 'Static discharge-side pressure' },
    { suffix: 'temp_f', unit: '°F', description: 'Discharge bottle skin temperature' },
    { suffix: 'pulsation_pkpk_psi', unit: 'psi', description: 'Discharge pulsation pk-pk' },
  ],
  aftercooler: [
    { suffix: 'inlet_temp_f', unit: '°F', description: 'Aftercooler gas inlet temp' },
    { suffix: 'outlet_temp_f', unit: '°F', description: 'Aftercooler gas outlet temp' },
    { suffix: 'fan_speed_rpm', unit: 'rpm', description: 'Cooler fan speed' },
    { suffix: 'approach_f', unit: '°F', description: 'Approach temperature (outlet − ambient)' },
  ],
  ko_drum: [
    { suffix: 'level_in', unit: 'in', description: 'Liquid level in KO drum' },
    { suffix: 'flow_mmcfd', unit: 'mmcfd', description: 'Outlet gas flow' },
    {
      suffix: 'level_high_alarm',
      unit: 'bool',
      description: 'Discrete high-level alarm',
      isStep: true,
    },
  ],
  anti_surge_valve: [
    { suffix: 'position_pct', unit: '%', description: 'Anti-surge valve position' },
    { suffix: 'recycle_flow_mmcfd', unit: 'mmcfd', description: 'Recycle gas flow' },
    { suffix: 'cycles_total', unit: 'count', description: 'Cumulative valve cycles' },
  ],
  seal_vent: [
    { suffix: 'vent_flow_slpm', unit: 'slpm', description: 'Primary seal vent flow' },
    { suffix: 'cavity_pressure_psi', unit: 'psi', description: 'Seal cavity pressure (≈ DGS ΔP)' },
  ],
};

const STATION_SIGNALS: Record<StationEquipmentKind, EquipmentSignalSpec[]> = {
  inlet_header: [
    { suffix: 'pressure_psi', unit: 'psi', description: 'Header inlet pressure' },
    { suffix: 'temp_f', unit: '°F', description: 'Header inlet temperature' },
    { suffix: 'flow_mmcfd', unit: 'mmcfd', description: 'Header inlet flow (sum of compressors)' },
  ],
  outlet_header: [
    { suffix: 'pressure_psi', unit: 'psi', description: 'Header outlet pressure' },
    { suffix: 'flow_mmcfd', unit: 'mmcfd', description: 'Header outlet flow (sum of compressors)' },
  ],
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

interface TimeGrid {
  t: number[];
  source: 'discharge_pressure' | 'suction_pressure' | 'flow' | 'fallback';
}

function pickTimeGrid(c: Compressor): TimeGrid {
  if (c.sensors.discharge_pressure?.history.length) {
    return {
      t: c.sensors.discharge_pressure.history.map((r) => r.t),
      source: 'discharge_pressure',
    };
  }
  if (c.sensors.suction_pressure?.history.length) {
    return {
      t: c.sensors.suction_pressure.history.map((r) => r.t),
      source: 'suction_pressure',
    };
  }
  if (c.sensors.flow?.history.length) {
    return { t: c.sensors.flow.history.map((r) => r.t), source: 'flow' };
  }
  // Last-resort hourly grid covering ~14 days.
  const now = Date.now();
  const t: number[] = [];
  for (let h = 14 * 24; h >= 0; h--) t.push(now - h * 60 * 60 * 1000);
  return { t, source: 'fallback' };
}

function readingsValueAt(
  history: { t: number; value: number }[] | undefined,
  index: number,
): number | undefined {
  if (!history || history.length === 0) return undefined;
  if (index < history.length) return history[index].value;
  return history[history.length - 1].value;
}

function buildEquipmentSeries(
  c: Compressor,
  kind: ProcessEquipmentKind,
  signal: EquipmentSignalSpec,
  grid: TimeGrid,
): { timestamp: number; value: number }[] {
  const seed = stableId(`${equipmentExternalId(c.id, kind)}:${signal.suffix}`);
  const rand = mulberry32(seed);
  // Frame-driven scale: bigger machines move bigger volumes / bigger pulsations.
  const powerScale = c.ratedPowerKw / 6000;

  const out: { timestamp: number; value: number }[] = [];
  for (let i = 0; i < grid.t.length; i++) {
    const t = grid.t[i];
    let v = 0;
    switch (kind) {
      case 'suction_scrubber': {
        if (signal.suffix === 'level_in') {
          v = 6 + 1.4 * Math.sin(i / 18) + (rand() - 0.5) * 0.6;
        } else if (signal.suffix === 'dp_psi') {
          v = 1.2 + 0.4 * Math.sin(i / 24) + (rand() - 0.5) * 0.25;
        } else {
          v = 6 + 1.4 * Math.sin(i / 18) > 9 ? 1 : 0;
        }
        break;
      }
      case 'suction_bottle': {
        if (signal.suffix === 'pressure_psi') {
          v = readingsValueAt(c.sensors.suction_pressure?.history, i) ?? 280;
        } else if (signal.suffix === 'temp_f') {
          const base =
            (readingsValueAt(c.sensors.discharge_temp?.history, i) ?? 220) - 80;
          v = base + (rand() - 0.5) * 4;
        } else {
          v = 2.4 * powerScale + (rand() - 0.5) * 0.6 + Math.abs(Math.sin(i / 13)) * 0.8;
        }
        break;
      }
      case 'discharge_bottle': {
        if (signal.suffix === 'pressure_psi') {
          v = readingsValueAt(c.sensors.discharge_pressure?.history, i) ?? 980;
        } else if (signal.suffix === 'temp_f') {
          v = readingsValueAt(c.sensors.discharge_temp?.history, i) ?? 240;
        } else {
          v = 3.2 * powerScale + (rand() - 0.5) * 0.7 + Math.abs(Math.sin(i / 11)) * 1.1;
        }
        break;
      }
      case 'aftercooler': {
        const inlet = readingsValueAt(c.sensors.discharge_temp?.history, i) ?? 240;
        // Centrifugals see more approach (gas turbine driver dumps more heat into ambient).
        const approach = c.kind === 'centrifugal' ? 28 : 22;
        if (signal.suffix === 'inlet_temp_f') {
          v = inlet;
        } else if (signal.suffix === 'outlet_temp_f') {
          v = inlet - (inlet - 95) * 0.7 + (rand() - 0.5) * 2.5;
        } else if (signal.suffix === 'fan_speed_rpm') {
          v = 1100 + 200 * Math.sin(i / 30) + (rand() - 0.5) * 40;
        } else {
          v = approach + (rand() - 0.5) * 3;
        }
        break;
      }
      case 'ko_drum': {
        if (signal.suffix === 'level_in') {
          v = 4 + 1.1 * Math.sin(i / 22) + (rand() - 0.5) * 0.5;
        } else if (signal.suffix === 'flow_mmcfd') {
          v = readingsValueAt(c.sensors.flow?.history, i) ?? c.ratedFlowMmcfd * 0.85;
        } else {
          v = 4 + 1.1 * Math.sin(i / 22) > 5.6 ? 1 : 0;
        }
        break;
      }
      case 'anti_surge_valve': {
        if (signal.suffix === 'position_pct') {
          const surge = readingsValueAt(c.sensors.surge_margin?.history, i) ?? 18;
          v = clamp(40 - surge * 2, 0, 100);
        } else if (signal.suffix === 'recycle_flow_mmcfd') {
          const surge = readingsValueAt(c.sensors.surge_margin?.history, i) ?? 18;
          const pos = clamp(40 - surge * 2, 0, 100) / 100;
          v = pos * c.ratedFlowMmcfd * 0.25 + (rand() - 0.5) * 0.4;
        } else {
          // Cumulative cycles — monotonic, scaled by the time grid index.
          v = Math.floor(120 + i * 0.7 + rand() * 4);
        }
        break;
      }
      case 'seal_vent': {
        if (signal.suffix === 'vent_flow_slpm') {
          v = 4 + 1.4 * Math.sin(i / 17) + (rand() - 0.5) * 0.7 + powerScale * 0.6;
        } else {
          v = readingsValueAt(c.sensors.seal_dp?.history, i) ?? 60;
        }
        break;
      }
    }
    out.push({ timestamp: t, value: Number(v.toFixed(3)) });
  }
  return out;
}

export function equipmentTimeSeriesFromDemo(
  stations: Station[],
  compressors: Compressor[],
): CdfTimeSeries[] {
  const out: CdfTimeSeries[] = [];
  for (const c of compressors) {
    const datasetId = stableId(datasetExternalId(c.stationId));
    for (const kind of processEquipmentForCompressor(c)) {
      const eqXid = equipmentExternalId(c.id, kind);
      const eqAssetId = stableId(eqXid);
      for (const sig of EQUIPMENT_SIGNALS[kind]) {
        const externalId = `mg:ts:eq:${c.id}:${kind}:${sig.suffix}`;
        out.push({
          id: stableId(externalId),
          externalId,
          name: `${c.tag} ${PROCESS_EQUIPMENT_LABELS[kind]} ${sig.suffix}`,
          isString: false,
          isStep: sig.isStep ?? false,
          unit: sig.unit,
          unitExternalId: mapSensorUnitToCdf(sig.unit),
          assetId: eqAssetId,
          dataSetId: datasetId,
          description: sig.description,
          metadata: {
            compressorId: c.id,
            equipmentKind: kind,
            tag: equipmentTag(c.id, kind),
            signal: sig.suffix,
          },
          securityCategories: [],
          createdTime: NOW - 365 * ONE_DAY,
          lastUpdatedTime: NOW - 60 * 1000,
        });
      }
    }
  }
  for (const s of stations) {
    const datasetId = stableId(datasetExternalId(s.id));
    for (const kind of STATION_EQUIPMENT) {
      const eqXid = stationEquipmentExternalId(s.id, kind);
      const eqAssetId = stableId(eqXid);
      for (const sig of STATION_SIGNALS[kind]) {
        const externalId = `mg:ts:eq:station:${s.id}:${kind}:${sig.suffix}`;
        out.push({
          id: stableId(externalId),
          externalId,
          name: `${s.name} ${STATION_EQUIPMENT_LABELS[kind]} ${sig.suffix}`,
          isString: false,
          isStep: sig.isStep ?? false,
          unit: sig.unit,
          unitExternalId: mapSensorUnitToCdf(sig.unit),
          assetId: eqAssetId,
          dataSetId: datasetId,
          description: sig.description,
          metadata: {
            stationId: s.id,
            equipmentKind: kind,
            tag: stationEquipmentTag(s.id, kind),
            signal: sig.suffix,
          },
          securityCategories: [],
          createdTime: NOW - 365 * ONE_DAY,
          lastUpdatedTime: NOW - 60 * 1000,
        });
      }
    }
  }
  return out;
}

export function equipmentDatapointsFromDemo(
  stations: Station[],
  compressors: Compressor[],
): CdfDatapointsResponse[] {
  const out: CdfDatapointsResponse[] = [];
  for (const c of compressors) {
    const grid = pickTimeGrid(c);
    for (const kind of processEquipmentForCompressor(c)) {
      for (const sig of EQUIPMENT_SIGNALS[kind]) {
        const externalId = `mg:ts:eq:${c.id}:${kind}:${sig.suffix}`;
        const datapoints = buildEquipmentSeries(c, kind, sig, grid);
        out.push({
          id: stableId(externalId),
          externalId,
          isString: false,
          isStep: sig.isStep ?? false,
          unit: sig.unit,
          unitExternalId: mapSensorUnitToCdf(sig.unit),
          datapoints,
        });
      }
    }
  }
  for (const s of stations) {
    const stationCompressors = compressors.filter((c) => c.stationId === s.id);
    if (stationCompressors.length === 0) continue;
    // Use the first compressor's grid as the canonical station grid.
    const grid = pickTimeGrid(stationCompressors[0]);
    for (const kind of STATION_EQUIPMENT) {
      for (const sig of STATION_SIGNALS[kind]) {
        const externalId = `mg:ts:eq:station:${s.id}:${kind}:${sig.suffix}`;
        const datapoints: { timestamp: number; value: number }[] = [];
        const seed = stableId(`${externalId}`);
        const rand = mulberry32(seed);
        for (let i = 0; i < grid.t.length; i++) {
          const t = grid.t[i];
          let v = 0;
          if (sig.suffix === 'flow_mmcfd') {
            v = stationCompressors.reduce(
              (sum, c) => sum + (readingsValueAt(c.sensors.flow?.history, i) ?? c.ratedFlowMmcfd * 0.8),
              0,
            );
            if (kind === 'inlet_header') v *= 1.02; // inlet slightly higher than outlet (recycle losses)
          } else if (sig.suffix === 'pressure_psi') {
            if (kind === 'inlet_header') {
              const sample =
                stationCompressors.reduce(
                  (sum, c) => sum + (readingsValueAt(c.sensors.suction_pressure?.history, i) ?? 280),
                  0,
                ) / stationCompressors.length;
              v = sample + (rand() - 0.5) * 1.5;
            } else {
              const sample =
                stationCompressors.reduce(
                  (sum, c) => sum + (readingsValueAt(c.sensors.discharge_pressure?.history, i) ?? 980),
                  0,
                ) / stationCompressors.length;
              v = sample + (rand() - 0.5) * 3;
            }
          } else if (sig.suffix === 'temp_f') {
            v = 95 + 8 * Math.sin(i / 30) + (rand() - 0.5) * 2.5;
          }
          datapoints.push({ timestamp: t, value: Number(v.toFixed(3)) });
        }
        out.push({
          id: stableId(externalId),
          externalId,
          isString: false,
          isStep: sig.isStep ?? false,
          unit: sig.unit,
          unitExternalId: mapSensorUnitToCdf(sig.unit),
          datapoints,
        });
      }
    }
  }
  return out;
}

// ────────────── Sub-component, driver, and gas-quality signals ──────────────

interface RichSignalSpec {
  suffix: string;
  unit: string;
  description: string;
  isStep?: boolean;
  // baseline value for the synthetic series.
  base: number;
  // sinusoidal amplitude for natural oscillation.
  amp: number;
  // total drift across the window (added linearly), positive or negative.
  drift: number;
  // additive noise scale (uniform around 0).
  noise: number;
  // optional per-period (in samples) for the sinusoid; defaults to ~36.
  period?: number;
}

// Generic deterministic series generator for the new catalogs. Stays self-
// contained so adding a new signal only needs a spec entry.
function buildRichSeries(
  externalId: string,
  spec: RichSignalSpec,
  grid: TimeGrid,
): { timestamp: number; value: number }[] {
  const rand = mulberry32(stableId(externalId));
  const period = spec.period ?? 36;
  const n = grid.t.length || 1;
  const out: { timestamp: number; value: number }[] = [];
  for (let i = 0; i < grid.t.length; i++) {
    const t = grid.t[i];
    const phase = (i / period) * Math.PI * 2;
    const driftPart = spec.drift * (i / Math.max(1, n - 1));
    const noisePart = (rand() - 0.5) * 2 * spec.noise;
    let v = spec.base + spec.amp * Math.sin(phase) + driftPart + noisePart;
    if (spec.isStep) v = v >= spec.base ? 1 : 0;
    out.push({ timestamp: t, value: Number(v.toFixed(3)) });
  }
  return out;
}

// Multiplicity helpers — each entry produces a {label, suffix} pair so the
// caller can stamp throw/stage/bearing/seal numbers into externalIds and names.
interface Multiplicity {
  label: string;
  suffix: string;
}

function throwsForCompressor(c: Compressor): Multiplicity[] {
  const tmpl = COMPRESSOR_TEMPLATES[c.frame];
  const n = tmpl?.throwsOrStages ?? 4;
  const out: Multiplicity[] = [];
  for (let i = 1; i <= n; i++) out.push({ label: `throw ${i}`, suffix: `throw-${i}` });
  return out;
}
function stagesForCompressor(c: Compressor): Multiplicity[] {
  const tmpl = COMPRESSOR_TEMPLATES[c.frame];
  const n = tmpl?.throwsOrStages ?? 1;
  const out: Multiplicity[] = [];
  for (let i = 1; i <= n; i++) out.push({ label: `stage ${i}`, suffix: `stage-${i}` });
  return out;
}
const BEARING_POSITIONS: Multiplicity[] = [
  { label: 'DE', suffix: 'de' },
  { label: 'NDE', suffix: 'nde' },
  { label: 'thrust', suffix: 'thrust' },
];
const SEAL_POSITIONS: Multiplicity[] = [
  { label: 'primary', suffix: 'primary' },
  { label: 'secondary', suffix: 'secondary' },
];
const VALVE_POSITIONS: Multiplicity[] = [
  { label: 'suction', suffix: 'suc' },
  { label: 'discharge', suffix: 'dis' },
];

// Catalog builders return per-position spec arrays so per-throw/per-stage scaling
// can vary slightly with index (mimics real machines where throw 1 ≠ throw 4).
function recipCylinderSpecs(c: Compressor, throwIdx: number): RichSignalSpec[] {
  const dischargeBase = c.sensors.discharge_pressure?.history.at(-1)?.value ?? 980;
  const suctionBase = c.sensors.suction_pressure?.history.at(-1)?.value ?? 280;
  const stageJitter = 1 + throwIdx * 0.04;
  return [
    {
      suffix: 'peak_pressure_psi',
      unit: 'psi',
      description: `Cylinder peak pressure on throw ${throwIdx + 1}`,
      base: dischargeBase * 1.06 * stageJitter,
      amp: 14,
      drift: 8,
      noise: 6,
    },
    {
      suffix: 'mean_pressure_psi',
      unit: 'psi',
      description: `Cylinder mean indicated pressure on throw ${throwIdx + 1}`,
      base: (dischargeBase + suctionBase) / 2,
      amp: 7,
      drift: 4,
      noise: 3,
    },
    {
      suffix: 'head_end_temp_f',
      unit: '°F',
      description: `Head-end gas temperature on throw ${throwIdx + 1}`,
      base: 245 + throwIdx * 1.3,
      amp: 6,
      drift: 4,
      noise: 2,
    },
    {
      suffix: 'crank_end_temp_f',
      unit: '°F',
      description: `Crank-end gas temperature on throw ${throwIdx + 1}`,
      base: 232 + throwIdx * 1.3,
      amp: 5,
      drift: 3,
      noise: 2,
    },
    {
      suffix: 'compression_ratio',
      unit: 'ratio',
      description: `Cylinder compression ratio on throw ${throwIdx + 1}`,
      base: dischargeBase / Math.max(1, suctionBase),
      amp: 0.05,
      drift: -0.04,
      noise: 0.02,
    },
    {
      suffix: 'piston_position_deg',
      unit: 'deg',
      description: `Piston crank-angle proxy on throw ${throwIdx + 1}`,
      base: 180,
      amp: 178,
      drift: 0,
      noise: 1,
      period: 8,
    },
  ];
}

function recipRodSpecs(throwIdx: number): RichSignalSpec[] {
  return [
    {
      suffix: 'rod_load_compression_lbf',
      unit: 'lbf',
      description: `Rod compression load on throw ${throwIdx + 1}`,
      base: 38000 - throwIdx * 800,
      amp: 1500,
      drift: 600,
      noise: 400,
    },
    {
      suffix: 'rod_load_tension_lbf',
      unit: 'lbf',
      description: `Rod tension load on throw ${throwIdx + 1}`,
      base: -32000 + throwIdx * 600,
      amp: 1300,
      drift: -500,
      noise: 350,
    },
    {
      suffix: 'rod_reversal_deg',
      unit: 'deg',
      description: `Rod load reversal angle on throw ${throwIdx + 1}`,
      base: 65,
      amp: 4,
      drift: -2,
      noise: 1,
    },
    {
      suffix: 'packing_leak_scfh',
      unit: 'scfh',
      description: `Packing case leak rate on throw ${throwIdx + 1}`,
      base: 9 + throwIdx * 0.4,
      amp: 1.5,
      drift: 2.4,
      noise: 0.6,
    },
    {
      suffix: 'packing_temp_f',
      unit: '°F',
      description: `Packing case temperature on throw ${throwIdx + 1}`,
      base: 165 + throwIdx * 2,
      amp: 6,
      drift: 4,
      noise: 1.5,
    },
  ];
}

function recipCrossheadSpecs(throwIdx: number): RichSignalSpec[] {
  return [
    {
      suffix: 'vibration_x_ips',
      unit: 'ips',
      description: `Crosshead X-direction vibration on throw ${throwIdx + 1}`,
      base: 0.18 + throwIdx * 0.01,
      amp: 0.04,
      drift: 0.02,
      noise: 0.02,
    },
    {
      suffix: 'vibration_y_ips',
      unit: 'ips',
      description: `Crosshead Y-direction vibration on throw ${throwIdx + 1}`,
      base: 0.16 + throwIdx * 0.01,
      amp: 0.05,
      drift: 0.025,
      noise: 0.02,
    },
    {
      suffix: 'pin_temp_f',
      unit: '°F',
      description: `Crosshead pin temperature on throw ${throwIdx + 1}`,
      base: 175 + throwIdx * 1.5,
      amp: 5,
      drift: 3,
      noise: 1.2,
    },
    {
      suffix: 'shoe_clearance_mils',
      unit: 'mils',
      description: `Crosshead shoe clearance on throw ${throwIdx + 1}`,
      base: 8 + throwIdx * 0.3,
      amp: 0.4,
      drift: 0.6,
      noise: 0.2,
    },
  ];
}

function recipValveSpecs(throwIdx: number, position: Multiplicity): RichSignalSpec[] {
  const isSuction = position.suffix === 'suc';
  return [
    {
      suffix: `valve_temp_${position.suffix}_f`,
      unit: '°F',
      description: `${position.label} valve temperature on throw ${throwIdx + 1}`,
      base: isSuction ? 145 + throwIdx * 1.4 : 235 + throwIdx * 1.6,
      amp: 4,
      drift: 3,
      noise: 1.5,
    },
    {
      suffix: `flutter_index_${position.suffix}`,
      unit: 'ratio',
      description: `${position.label} valve flutter index on throw ${throwIdx + 1}`,
      base: 0.22 + throwIdx * 0.01,
      amp: 0.05,
      drift: 0.03,
      noise: 0.02,
    },
    {
      suffix: `impact_g_${position.suffix}`,
      unit: 'g',
      description: `${position.label} valve seat impact on throw ${throwIdx + 1}`,
      base: 9 + throwIdx * 0.4,
      amp: 1.4,
      drift: 1.2,
      noise: 0.6,
    },
    {
      suffix: `lift_mils_${position.suffix}`,
      unit: 'mils',
      description: `${position.label} valve lift on throw ${throwIdx + 1}`,
      base: isSuction ? 95 : 88,
      amp: 3,
      drift: -2,
      noise: 1,
    },
  ];
}

function centBearingSpecs(position: Multiplicity, isThrust: boolean): RichSignalSpec[] {
  return [
    {
      suffix: `vibration_x_ips_${position.suffix}`,
      unit: 'ips',
      description: `${position.label} bearing X vibration`,
      base: isThrust ? 0.08 : 0.12,
      amp: 0.025,
      drift: 0.015,
      noise: 0.012,
    },
    {
      suffix: `vibration_y_ips_${position.suffix}`,
      unit: 'ips',
      description: `${position.label} bearing Y vibration`,
      base: isThrust ? 0.08 : 0.13,
      amp: 0.03,
      drift: 0.018,
      noise: 0.012,
    },
    {
      suffix: `temperature_f_${position.suffix}`,
      unit: '°F',
      description: `${position.label} bearing pad temperature`,
      base: isThrust ? 195 : 175,
      amp: 4,
      drift: 3,
      noise: 1.5,
    },
    {
      suffix: `axial_position_mils_${position.suffix}`,
      unit: 'mils',
      description: `${position.label} axial position`,
      base: isThrust ? 14 : 6,
      amp: 1.2,
      drift: 0.6,
      noise: 0.3,
    },
    {
      suffix: `shaft_eccentricity_mils_${position.suffix}`,
      unit: 'mils',
      description: `${position.label} shaft eccentricity`,
      base: 1.6,
      amp: 0.4,
      drift: 0.25,
      noise: 0.15,
    },
  ];
}

function centImpellerSpecs(stageIdx: number, c: Compressor): RichSignalSpec[] {
  const flowBase = c.ratedFlowMmcfd * 17000;
  return [
    {
      suffix: 'one_x_ips',
      unit: 'ips',
      description: `1× synchronous amplitude on stage ${stageIdx + 1}`,
      base: 0.11 + stageIdx * 0.01,
      amp: 0.03,
      drift: 0.02,
      noise: 0.012,
    },
    {
      suffix: 'two_x_ips',
      unit: 'ips',
      description: `2× synchronous amplitude on stage ${stageIdx + 1}`,
      base: 0.06 + stageIdx * 0.005,
      amp: 0.02,
      drift: 0.01,
      noise: 0.008,
    },
    {
      suffix: 'polytropic_head_kj_kg',
      unit: 'kJ/kg',
      description: `Polytropic head on stage ${stageIdx + 1}`,
      base: 90 - stageIdx * 4,
      amp: 3,
      drift: -2,
      noise: 1.2,
    },
    {
      suffix: 'efficiency_pct',
      unit: '%',
      description: `Stage polytropic efficiency on stage ${stageIdx + 1}`,
      base: 78 - stageIdx * 1.5,
      amp: 1.2,
      drift: -1.4,
      noise: 0.6,
    },
    {
      suffix: 'inlet_flow_acfm',
      unit: 'acfm',
      description: `Inlet actual flow on stage ${stageIdx + 1}`,
      base: flowBase * (1 - stageIdx * 0.18),
      amp: flowBase * 0.02,
      drift: -flowBase * 0.01,
      noise: flowBase * 0.01,
    },
    {
      suffix: 'discharge_flow_acfm',
      unit: 'acfm',
      description: `Discharge actual flow on stage ${stageIdx + 1}`,
      base: flowBase * (0.82 - stageIdx * 0.18),
      amp: flowBase * 0.018,
      drift: -flowBase * 0.008,
      noise: flowBase * 0.009,
    },
  ];
}

function centSealSpecs(position: Multiplicity): RichSignalSpec[] {
  const isPrimary = position.suffix === 'primary';
  return [
    {
      suffix: `primary_pressure_psi_${position.suffix}`,
      unit: 'psi',
      description: `${position.label} seal primary cavity pressure`,
      base: isPrimary ? 980 : 60,
      amp: isPrimary ? 12 : 4,
      drift: isPrimary ? -6 : 2,
      noise: isPrimary ? 3 : 1.2,
    },
    {
      suffix: `secondary_pressure_psi_${position.suffix}`,
      unit: 'psi',
      description: `${position.label} seal secondary cavity pressure`,
      base: isPrimary ? 60 : 14,
      amp: 3,
      drift: 1.4,
      noise: 1,
    },
    {
      suffix: `cavity_temp_f_${position.suffix}`,
      unit: '°F',
      description: `${position.label} seal cavity temperature`,
      base: 165,
      amp: 4,
      drift: 2,
      noise: 1.4,
    },
    {
      suffix: `vent_flow_slpm_${position.suffix}`,
      unit: 'slpm',
      description: `${position.label} seal vent flow`,
      base: isPrimary ? 4.5 : 0.8,
      amp: 0.6,
      drift: 0.4,
      noise: 0.25,
    },
    {
      suffix: `co2_ppm_${position.suffix}`,
      unit: 'ppm',
      description: `${position.label} seal vent CO2 concentration`,
      base: 25,
      amp: 4,
      drift: 6,
      noise: 1.5,
    },
  ];
}

// ────────────── Driver telemetry catalogs ──────────────

function engineDriverSpecs(c: Compressor): RichSignalSpec[] {
  const rpmMid = (c.rpmRange[0] + c.rpmRange[1]) / 2;
  return [
    {
      suffix: 'lube_oil_pressure_psi',
      unit: 'psi',
      description: 'Engine lube oil pressure',
      base: 65,
      amp: 3,
      drift: -2,
      noise: 1,
    },
    {
      suffix: 'lube_oil_temp_f',
      unit: '°F',
      description: 'Engine lube oil temperature',
      base: 195,
      amp: 5,
      drift: 3,
      noise: 1.5,
    },
    {
      suffix: 'jacket_water_temp_f',
      unit: '°F',
      description: 'Engine jacket water temperature',
      base: 185,
      amp: 4,
      drift: 2,
      noise: 1.2,
    },
    {
      suffix: 'exhaust_stack_temp_f',
      unit: '°F',
      description: 'Engine exhaust stack temperature',
      base: 845,
      amp: 30,
      drift: 18,
      noise: 12,
    },
    {
      suffix: 'fuel_rate_scfh',
      unit: 'scfh',
      description: 'Engine fuel gas consumption rate',
      base: c.ratedPowerKw * 8.5,
      amp: c.ratedPowerKw * 0.4,
      drift: c.ratedPowerKw * 0.2,
      noise: c.ratedPowerKw * 0.15,
    },
    {
      suffix: 'nox_ppm',
      unit: 'ppm',
      description: 'Engine NOx emissions',
      base: 0.65,
      amp: 0.1,
      drift: 0.05,
      noise: 0.04,
    },
    {
      suffix: 'ignition_timing_deg',
      unit: 'deg',
      description: 'Engine ignition timing advance',
      base: 18,
      amp: 1.2,
      drift: 0.6,
      noise: 0.4,
    },
    {
      suffix: 'manifold_pressure_inhg',
      unit: 'inHg',
      description: 'Engine intake manifold pressure',
      base: 38,
      amp: 2,
      drift: -1,
      noise: 0.8,
    },
    {
      suffix: 'engine_rpm',
      unit: 'rpm',
      description: 'Engine speed',
      base: rpmMid,
      amp: rpmMid * 0.02,
      drift: 0,
      noise: rpmMid * 0.005,
    },
  ];
}

function turbineDriverSpecs(c: Compressor): RichSignalSpec[] {
  return [
    {
      suffix: 't1_temp_f',
      unit: '°F',
      description: 'Turbine T1 (compressor inlet) temperature',
      base: 95,
      amp: 8,
      drift: 4,
      noise: 2,
    },
    {
      suffix: 't3_temp_f',
      unit: '°F',
      description: 'Turbine T3 (combustor inlet) temperature',
      base: 670,
      amp: 18,
      drift: 8,
      noise: 6,
    },
    {
      suffix: 't5_temp_f',
      unit: '°F',
      description: 'Turbine T5 (exhaust) temperature',
      base: 990,
      amp: 30,
      drift: 18,
      noise: 10,
    },
    {
      suffix: 'fuel_pressure_psi',
      unit: 'psi',
      description: 'Turbine fuel header pressure',
      base: 280,
      amp: 8,
      drift: -3,
      noise: 3,
    },
    {
      suffix: 'air_inlet_temp_f',
      unit: '°F',
      description: 'Turbine air inlet temperature',
      base: 78,
      amp: 12,
      drift: 6,
      noise: 3,
    },
    {
      suffix: 'compressor_discharge_pressure_psia',
      unit: 'psia',
      description: 'Gas-generator compressor discharge pressure',
      base: 165,
      amp: 6,
      drift: -2,
      noise: 2,
    },
    {
      suffix: 'gen_speed_rpm',
      unit: 'rpm',
      description: 'Gas generator speed',
      base: 14500,
      amp: 250,
      drift: 0,
      noise: 90,
    },
    {
      suffix: 'power_turbine_speed_rpm',
      unit: 'rpm',
      description: 'Power turbine speed',
      base: (c.rpmRange[0] + c.rpmRange[1]) / 2,
      amp: 200,
      drift: 0,
      noise: 60,
    },
    {
      suffix: 'vibration_overall_ips',
      unit: 'ips',
      description: 'Turbine overall casing vibration',
      base: 0.13,
      amp: 0.03,
      drift: 0.02,
      noise: 0.012,
    },
  ];
}

function motorDriverSpecs(c: Compressor): RichSignalSpec[] {
  const rpmMid = (c.rpmRange[0] + c.rpmRange[1]) / 2;
  const ratedKw = c.ratedPowerKw;
  return [
    {
      suffix: 'winding_temp_a_f',
      unit: '°F',
      description: 'Stator winding A temperature',
      base: 215,
      amp: 5,
      drift: 4,
      noise: 1.5,
    },
    {
      suffix: 'winding_temp_b_f',
      unit: '°F',
      description: 'Stator winding B temperature',
      base: 217,
      amp: 5,
      drift: 4,
      noise: 1.5,
    },
    {
      suffix: 'winding_temp_c_f',
      unit: '°F',
      description: 'Stator winding C temperature',
      base: 213,
      amp: 5,
      drift: 4,
      noise: 1.5,
    },
    {
      suffix: 'bearing_temp_de_f',
      unit: '°F',
      description: 'Drive-end bearing temperature',
      base: 175,
      amp: 4,
      drift: 3,
      noise: 1.2,
    },
    {
      suffix: 'bearing_temp_nde_f',
      unit: '°F',
      description: 'Non-drive-end bearing temperature',
      base: 172,
      amp: 4,
      drift: 3,
      noise: 1.2,
    },
    {
      suffix: 'current_amps',
      unit: 'A',
      description: 'Stator current (line average)',
      base: ratedKw * 0.42,
      amp: ratedKw * 0.02,
      drift: ratedKw * 0.01,
      noise: ratedKw * 0.012,
    },
    {
      suffix: 'voltage_v',
      unit: 'V',
      description: 'Stator voltage',
      base: 4160,
      amp: 25,
      drift: -10,
      noise: 12,
    },
    {
      suffix: 'power_kw',
      unit: 'kW',
      description: 'Shaft power',
      base: ratedKw * 0.86,
      amp: ratedKw * 0.03,
      drift: ratedKw * 0.01,
      noise: ratedKw * 0.012,
    },
    {
      suffix: 'power_factor',
      unit: 'ratio',
      description: 'Power factor',
      base: 0.92,
      amp: 0.01,
      drift: -0.01,
      noise: 0.005,
    },
    {
      suffix: 'motor_rpm',
      unit: 'rpm',
      description: 'Motor shaft speed',
      base: rpmMid,
      amp: rpmMid * 0.005,
      drift: 0,
      noise: rpmMid * 0.002,
    },
  ];
}

function driverSpecsFor(c: Compressor): RichSignalSpec[] {
  const k = driverKindFor(c.driver);
  if (k === 'engine') return engineDriverSpecs(c);
  if (k === 'gas_turbine') return turbineDriverSpecs(c);
  return motorDriverSpecs(c);
}

// ────────────── Station gas-quality catalog ──────────────

const STATION_GAS_QUALITY_SPECS: RichSignalSpec[] = [
  {
    suffix: 'methane_pct',
    unit: '%',
    description: 'Inlet gas methane composition',
    base: 87,
    amp: 1.4,
    drift: -0.6,
    noise: 0.4,
  },
  {
    suffix: 'co2_pct',
    unit: '%',
    description: 'Inlet gas CO2 composition',
    base: 1.4,
    amp: 0.25,
    drift: 0.18,
    noise: 0.08,
  },
  {
    suffix: 'h2s_ppm',
    unit: 'ppm',
    description: 'Inlet gas H2S concentration',
    base: 6,
    amp: 1.4,
    drift: 1.2,
    noise: 0.6,
  },
  {
    suffix: 'n2_pct',
    unit: '%',
    description: 'Inlet gas nitrogen composition',
    base: 1.1,
    amp: 0.18,
    drift: 0.05,
    noise: 0.06,
  },
  {
    suffix: 'c2_plus_pct',
    unit: '%',
    description: 'Inlet gas C2+ liquids fraction',
    base: 9.5,
    amp: 0.7,
    drift: 0.5,
    noise: 0.25,
  },
  {
    suffix: 'molecular_weight',
    unit: 'g/mol',
    description: 'Inlet gas molecular weight',
    base: 18.4,
    amp: 0.25,
    drift: 0.12,
    noise: 0.07,
  },
  {
    suffix: 'gross_heating_value_btu_scf',
    unit: 'BTU/scf',
    description: 'Inlet gas gross heating value',
    base: 1085,
    amp: 14,
    drift: 8,
    noise: 4,
  },
  {
    suffix: 'dew_point_water_f',
    unit: '°F',
    description: 'Inlet gas water dew point',
    base: 28,
    amp: 4,
    drift: 3,
    noise: 1.2,
  },
  {
    suffix: 'dew_point_hydrocarbon_f',
    unit: '°F',
    description: 'Inlet gas hydrocarbon dew point',
    base: 18,
    amp: 5,
    drift: 4,
    noise: 1.4,
  },
  {
    suffix: 'gas_specific_gravity',
    unit: 'ratio',
    description: 'Inlet gas specific gravity',
    base: 0.66,
    amp: 0.012,
    drift: 0.008,
    noise: 0.004,
  },
  {
    suffix: 'inlet_separator_water_bpd',
    unit: 'bpd',
    description: 'Inlet separator produced water rate',
    base: 18,
    amp: 4,
    drift: 6,
    noise: 2,
  },
];

// ────────────── Aggregated builders for the new catalogs ──────────────

interface RichSignalEntry {
  externalId: string;
  spec: RichSignalSpec;
  assetId: number;
  assetExternalId: string;
  name: string;
  metadata: Record<string, string>;
  dataSetId: number;
}

function collectRichEntries(
  stations: Station[],
  compressors: Compressor[],
): RichSignalEntry[] {
  const entries: RichSignalEntry[] = [];
  for (const c of compressors) {
    const datasetId = stableId(datasetExternalId(c.stationId));
    if (c.kind === 'reciprocating') {
      const throws = throwsForCompressor(c);
      // cylinders, rod, crosshead — each per-throw.
      for (let idx = 0; idx < throws.length; idx++) {
        const th = throws[idx];
        const cylinderXid = componentExternalId(c.id, 'cylinders');
        const rodXid = componentExternalId(c.id, 'rod');
        const crossheadXid = componentExternalId(c.id, 'crosshead');
        const valvesXid = componentExternalId(c.id, 'valves');
        for (const sp of recipCylinderSpecs(c, idx)) {
          const externalId = `mg:ts:${c.id}:cylinders:${th.suffix}:${sp.suffix}`;
          entries.push({
            externalId,
            spec: sp,
            assetId: stableId(cylinderXid),
            assetExternalId: cylinderXid,
            name: `${c.tag} cylinders ${th.label} ${sp.suffix}`,
            metadata: {
              compressorId: c.id,
              componentName: 'cylinders',
              throw: th.suffix,
              signal: sp.suffix,
              parentCompressor: compressorExternalId(c.id),
            },
            dataSetId: datasetId,
          });
        }
        for (const sp of recipRodSpecs(idx)) {
          const externalId = `mg:ts:${c.id}:rod:${th.suffix}:${sp.suffix}`;
          entries.push({
            externalId,
            spec: sp,
            assetId: stableId(rodXid),
            assetExternalId: rodXid,
            name: `${c.tag} rod ${th.label} ${sp.suffix}`,
            metadata: {
              compressorId: c.id,
              componentName: 'rod',
              throw: th.suffix,
              signal: sp.suffix,
              parentCompressor: compressorExternalId(c.id),
            },
            dataSetId: datasetId,
          });
        }
        for (const sp of recipCrossheadSpecs(idx)) {
          const externalId = `mg:ts:${c.id}:crosshead:${th.suffix}:${sp.suffix}`;
          entries.push({
            externalId,
            spec: sp,
            assetId: stableId(crossheadXid),
            assetExternalId: crossheadXid,
            name: `${c.tag} crosshead ${th.label} ${sp.suffix}`,
            metadata: {
              compressorId: c.id,
              componentName: 'crosshead',
              throw: th.suffix,
              signal: sp.suffix,
              parentCompressor: compressorExternalId(c.id),
            },
            dataSetId: datasetId,
          });
        }
        for (const pos of VALVE_POSITIONS) {
          for (const sp of recipValveSpecs(idx, pos)) {
            const externalId = `mg:ts:${c.id}:valves:${th.suffix}:${sp.suffix}`;
            entries.push({
              externalId,
              spec: sp,
              assetId: stableId(valvesXid),
              assetExternalId: valvesXid,
              name: `${c.tag} valves ${th.label} ${pos.label} ${sp.suffix}`,
              metadata: {
                compressorId: c.id,
                componentName: 'valves',
                throw: th.suffix,
                valvePosition: pos.suffix,
                signal: sp.suffix,
                parentCompressor: compressorExternalId(c.id),
              },
              dataSetId: datasetId,
            });
          }
        }
      }
    } else {
      // Centrifugal: bearings (DE/NDE/thrust), impeller (per-stage), seal (primary/secondary).
      const bearingsXid = componentExternalId(c.id, 'bearings');
      const impellerXid = componentExternalId(c.id, 'impeller');
      const sealXid = componentExternalId(c.id, 'seal');
      for (const pos of BEARING_POSITIONS) {
        const isThrust = pos.suffix === 'thrust';
        for (const sp of centBearingSpecs(pos, isThrust)) {
          const externalId = `mg:ts:${c.id}:bearings:${sp.suffix}`;
          entries.push({
            externalId,
            spec: sp,
            assetId: stableId(bearingsXid),
            assetExternalId: bearingsXid,
            name: `${c.tag} bearings ${pos.label} ${sp.suffix}`,
            metadata: {
              compressorId: c.id,
              componentName: 'bearings',
              bearingPosition: pos.suffix,
              signal: sp.suffix,
              parentCompressor: compressorExternalId(c.id),
            },
            dataSetId: datasetId,
          });
        }
      }
      const stages = stagesForCompressor(c);
      for (let idx = 0; idx < stages.length; idx++) {
        const st = stages[idx];
        for (const sp of centImpellerSpecs(idx, c)) {
          const externalId = `mg:ts:${c.id}:impeller:${st.suffix}:${sp.suffix}`;
          entries.push({
            externalId,
            spec: sp,
            assetId: stableId(impellerXid),
            assetExternalId: impellerXid,
            name: `${c.tag} impeller ${st.label} ${sp.suffix}`,
            metadata: {
              compressorId: c.id,
              componentName: 'impeller',
              stage: st.suffix,
              signal: sp.suffix,
              parentCompressor: compressorExternalId(c.id),
            },
            dataSetId: datasetId,
          });
        }
      }
      for (const pos of SEAL_POSITIONS) {
        for (const sp of centSealSpecs(pos)) {
          const externalId = `mg:ts:${c.id}:seal:${sp.suffix}`;
          entries.push({
            externalId,
            spec: sp,
            assetId: stableId(sealXid),
            assetExternalId: sealXid,
            name: `${c.tag} seal ${pos.label} ${sp.suffix}`,
            metadata: {
              compressorId: c.id,
              componentName: 'seal',
              sealPosition: pos.suffix,
              signal: sp.suffix,
              parentCompressor: compressorExternalId(c.id),
            },
            dataSetId: datasetId,
          });
        }
      }
    }

    // Driver telemetry — engine / gas turbine / motor.
    const driverXid = driverExternalId(c.id);
    const driverKind = driverKindFor(c.driver);
    for (const sp of driverSpecsFor(c)) {
      const externalId = `mg:ts:${c.id}:driver:${sp.suffix}`;
      entries.push({
        externalId,
        spec: sp,
        assetId: stableId(driverXid),
        assetExternalId: driverXid,
        name: `${c.tag} driver ${sp.suffix}`,
        metadata: {
          compressorId: c.id,
          componentName: 'driver',
          driverKind,
          driverType: c.driver,
          signal: sp.suffix,
          parentCompressor: compressorExternalId(c.id),
        },
        dataSetId: datasetId,
      });
    }
  }

  // Station gas-quality on inlet header.
  for (const s of stations) {
    const inletXid = stationEquipmentExternalId(s.id, 'inlet_header');
    const datasetId = stableId(datasetExternalId(s.id));
    for (const sp of STATION_GAS_QUALITY_SPECS) {
      const externalId = `mg:ts:eq:station:${s.id}:inlet_header:gas:${sp.suffix}`;
      entries.push({
        externalId,
        spec: sp,
        assetId: stableId(inletXid),
        assetExternalId: inletXid,
        name: `${s.name} inlet ${sp.suffix}`,
        metadata: {
          stationId: s.id,
          equipmentKind: 'inlet_header',
          category: 'gas_quality',
          signal: sp.suffix,
        },
        dataSetId: datasetId,
      });
    }
  }

  return entries;
}

export function richTimeSeriesFromDemo(
  stations: Station[],
  compressors: Compressor[],
): CdfTimeSeries[] {
  const entries = collectRichEntries(stations, compressors);
  return entries.map((e) => ({
    id: stableId(e.externalId),
    externalId: e.externalId,
    name: e.name,
    isString: false,
    isStep: e.spec.isStep ?? false,
    unit: e.spec.unit,
    unitExternalId: mapSensorUnitToCdf(e.spec.unit),
    assetId: e.assetId,
    dataSetId: e.dataSetId,
    description: e.spec.description,
    metadata: e.metadata,
    securityCategories: [],
    createdTime: NOW - 365 * ONE_DAY,
    lastUpdatedTime: NOW - 60 * 1000,
  }));
}

export function richDatapointsFromDemo(
  stations: Station[],
  compressors: Compressor[],
): CdfDatapointsResponse[] {
  const entries = collectRichEntries(stations, compressors);
  // Cache per-compressor / per-station grids so we don't re-pick for every signal.
  const compGridById = new Map<string, TimeGrid>();
  for (const c of compressors) compGridById.set(c.id, pickTimeGrid(c));
  const stationGridById = new Map<string, TimeGrid>();
  for (const s of stations) {
    const stationCompressors = compressors.filter((c) => c.stationId === s.id);
    if (stationCompressors.length > 0) {
      stationGridById.set(s.id, pickTimeGrid(stationCompressors[0]));
    }
  }
  const out: CdfDatapointsResponse[] = [];
  for (const e of entries) {
    const compressorId = e.metadata.compressorId;
    const stationId = e.metadata.stationId;
    const grid = compressorId
      ? compGridById.get(compressorId)
      : stationId
        ? stationGridById.get(stationId)
        : undefined;
    if (!grid) continue;
    const datapoints = buildRichSeries(e.externalId, e.spec, grid);
    out.push({
      id: stableId(e.externalId),
      externalId: e.externalId,
      isString: false,
      isStep: e.spec.isStep ?? false,
      unit: e.spec.unit,
      unitExternalId: mapSensorUnitToCdf(e.spec.unit),
      datapoints,
    });
  }
  return out;
}

// ────────────── Process-edge relationships (P&ID lines) ──────────────

interface PidEdgeBlueprint {
  edgeId: string;
  sourceXid: string;
  targetXid: string;
  service: 'process' | 'recycle' | 'vent';
}

function blueprintsForCompressor(c: Compressor): PidEdgeBlueprint[] {
  const id = c.id;
  const scrubber = equipmentExternalId(id, 'suction_scrubber');
  const sucBottle = equipmentExternalId(id, 'suction_bottle');
  const compressor = compressorExternalId(id);
  const dischBottle = equipmentExternalId(id, 'discharge_bottle');
  const cooler = equipmentExternalId(id, 'aftercooler');
  const inletHdr = stationEquipmentExternalId(c.stationId, 'inlet_header');
  const outletHdr = stationEquipmentExternalId(c.stationId, 'outlet_header');

  const out: PidEdgeBlueprint[] = [];
  out.push({ edgeId: `${id}-e1`, sourceXid: inletHdr, targetXid: scrubber, service: 'process' });
  out.push({ edgeId: `${id}-e2`, sourceXid: scrubber, targetXid: sucBottle, service: 'process' });
  out.push({ edgeId: `${id}-e3`, sourceXid: sucBottle, targetXid: compressor, service: 'process' });
  out.push({ edgeId: `${id}-e4`, sourceXid: compressor, targetXid: dischBottle, service: 'process' });
  out.push({ edgeId: `${id}-e5`, sourceXid: dischBottle, targetXid: cooler, service: 'process' });

  if (c.kind === 'reciprocating') {
    const ko = equipmentExternalId(id, 'ko_drum');
    out.push({ edgeId: `${id}-e6`, sourceXid: cooler, targetXid: ko, service: 'process' });
    out.push({ edgeId: `${id}-e7`, sourceXid: ko, targetXid: outletHdr, service: 'process' });
  } else {
    const cv = equipmentExternalId(id, 'anti_surge_valve');
    const vent = equipmentExternalId(id, 'seal_vent');
    out.push({ edgeId: `${id}-e7`, sourceXid: cooler, targetXid: outletHdr, service: 'process' });
    out.push({ edgeId: `${id}-e8`, sourceXid: cooler, targetXid: cv, service: 'recycle' });
    out.push({ edgeId: `${id}-e9`, sourceXid: cv, targetXid: sucBottle, service: 'recycle' });
    out.push({ edgeId: `${id}-vent`, sourceXid: compressor, targetXid: vent, service: 'vent' });
  }
  return out;
}

function lineSizeInches(c: Compressor, service: PidEdgeBlueprint['service']): number {
  // 12" header at 60 mmcfd ≈ industry rule of thumb. Recycle/vent are smaller.
  const base = service === 'process' ? 12 : service === 'recycle' ? 6 : 2;
  const scale = Math.cbrt(c.ratedFlowMmcfd / 60);
  return Math.max(2, Math.round(base * scale));
}

function designPressurePsi(c: Compressor, service: PidEdgeBlueprint['service']): number {
  if (service === 'vent') return 50;
  if (service === 'recycle') return Math.max(1100, c.ratedPowerKw / 4);
  return Math.max(1200, c.ratedPowerKw / 3.5);
}

export function pidEdgeRelationshipsFromDemo(
  _stations: Station[],
  compressors: Compressor[],
): CdfRelationship[] {
  const out: CdfRelationship[] = [];
  for (const c of compressors) {
    const datasetId = stableId(datasetExternalId(c.stationId));
    for (const bp of blueprintsForCompressor(c)) {
      const externalId = pidEdgeRelationshipExternalId(bp.edgeId);
      const lineTag = `L-${bp.edgeId}`;
      const size = lineSizeInches(c, bp.service);
      const designPsi = designPressurePsi(c, bp.service);
      out.push({
        externalId,
        sourceExternalId: bp.sourceXid,
        sourceType: 'asset',
        targetExternalId: bp.targetXid,
        targetType: 'asset',
        confidence: 0.99,
        dataSetId: datasetId,
        labels: [{ externalId: `line:${bp.service}` }],
        startTime: NOW - 365 * ONE_DAY,
        createdTime: NOW - 365 * ONE_DAY,
        lastUpdatedTime: NOW - 30 * ONE_DAY,
        metadata: {
          lineTag,
          lineSizeInches: String(size),
          designPressurePsi: String(designPsi),
          service: bp.service,
          phase: 'gas',
          edgeId: bp.edgeId,
        },
      });
    }
  }
  return out;
}

export interface SequencesBundle {
  sequences: CdfSequence[];
  rows: Record<string, CdfSequenceRow[]>;
}

export function sequencesFromDemo(compressors: Compressor[]): SequencesBundle {
  const sequences: CdfSequence[] = [];
  const rows: Record<string, CdfSequenceRow[]> = {};
  for (const c of compressors) {
    for (const [k, sensor] of Object.entries(c.sensors)) {
      if (!sensor || !sensor.spectrum) continue;
      const kind = k as SensorKind;
      const externalId = sequenceExternalId(c.id, kind);
      const compXid = compressorExternalId(c.id);
      const datasetId = stableId(datasetExternalId(c.stationId));
      sequences.push({
        id: stableId(externalId),
        externalId,
        name: `${c.tag} ${sensor.spec.label} FFT`,
        description: `FFT spectrum derived from ${sensor.spec.label} channel on ${c.tag}.`,
        assetId: stableId(compXid),
        dataSetId: datasetId,
        metadata: {
          sensorKind: kind,
          runningHz: String(sensor.spectrum.runningHz ?? 0),
          binCount: String(sensor.spectrum.freqs.length),
        },
        columns: [
          {
            externalId: 'frequency_hz',
            name: 'Frequency',
            valueType: 'DOUBLE',
            metadata: { unit: 'Hz' },
            createdTime: NOW - 90 * ONE_DAY,
            lastUpdatedTime: NOW - 90 * ONE_DAY,
          },
          {
            externalId: 'magnitude',
            name: 'Magnitude',
            valueType: 'DOUBLE',
            metadata: { unit: sensor.spec.unit },
            createdTime: NOW - 90 * ONE_DAY,
            lastUpdatedTime: NOW - 90 * ONE_DAY,
          },
          {
            externalId: 'phase_deg',
            name: 'Phase',
            valueType: 'DOUBLE',
            metadata: { unit: 'deg' },
            createdTime: NOW - 90 * ONE_DAY,
            lastUpdatedTime: NOW - 90 * ONE_DAY,
          },
        ],
        createdTime: NOW - 90 * ONE_DAY,
        lastUpdatedTime: NOW - ONE_DAY,
      });
      const seqRows: CdfSequenceRow[] = sensor.spectrum.freqs.map((f, i) => ({
        rowNumber: i,
        // phase isn't carried in the demo spectrum — fixture fills with NaN to
        // mark it absent rather than fabricating a value.
        values: [f, sensor.spectrum!.mags[i] ?? 0, Number.NaN],
      }));
      rows[externalId] = seqRows;
    }
  }
  return { sequences, rows };
}

export function eventsFromDemo(
  alerts: Alert[],
  maintenance: MaintenanceTask[],
  compressors: Compressor[],
): CdfEvent[] {
  const out: CdfEvent[] = [];
  const compressorIndex = new Map(compressors.map((c) => [c.id, c]));

  for (const a of alerts) {
    const c = compressorIndex.get(a.compressorId);
    const compXid = compressorExternalId(a.compressorId);
    const externalId = alertEventExternalId(a.id);
    const datasetId = c ? stableId(datasetExternalId(c.stationId)) : undefined;
    out.push({
      id: stableId(externalId),
      externalId,
      dataSetId: datasetId,
      startTime: a.t,
      type: 'alert',
      subtype: a.severity,
      description: `${a.title} — ${a.detail}`,
      metadata: {
        compressorId: a.compressorId,
        sensor: a.sensor ?? '',
        failureMode: a.failureMode ?? '',
        severity: a.severity,
        acknowledged: String(a.acknowledged),
        title: a.title,
      },
      assetIds: [stableId(compXid)],
      source: 'midstream-guardian:rule-engine',
      createdTime: a.t,
      lastUpdatedTime: a.t + 60 * 1000,
    });
  }

  for (const m of maintenance) {
    const c = compressorIndex.get(m.compressorId);
    const compXid = compressorExternalId(m.compressorId);
    const externalId = maintenanceEventExternalId(m.id);
    const datasetId = c ? stableId(datasetExternalId(c.stationId)) : undefined;
    const start = NOW + m.recommendedInDays * ONE_DAY;
    const end = start + m.estimatedHours * 60 * 60 * 1000;
    out.push({
      id: stableId(externalId),
      externalId,
      dataSetId: datasetId,
      startTime: start,
      endTime: end,
      type: 'maintenance',
      subtype: m.category,
      description: `${m.action} — ${m.rationale}`,
      metadata: {
        compressorId: m.compressorId,
        failureMode: m.failureMode ?? '',
        category: m.category,
        estimatedHours: String(m.estimatedHours),
        estimatedCostUsd: String(m.estimatedCostUsd),
        crew: String(m.crew),
        partsRequired: m.partsRequired.join('|'),
        recommendedInDays: String(m.recommendedInDays),
        failureWindowDays: String(m.failureWindowDays),
      },
      assetIds: [stableId(compXid)],
      source: 'midstream-guardian:decision-engine',
      createdTime: NOW - 1 * ONE_DAY,
      lastUpdatedTime: NOW - 1 * ONE_DAY,
    });
  }

  return out;
}

export function filesFromDemo(stations: Station[], compressors: Compressor[]): CdfFile[] {
  const out: CdfFile[] = [];
  const manualByFrame = new Map<string, string>();

  for (const s of stations) {
    const stationXid = stationExternalId(s.id);
    const externalId = pidFileExternalId(s.id);
    const datasetId = stableId(datasetExternalId(s.id));
    const stationCompressors = compressors.filter((c) => c.stationId === s.id);
    out.push({
      id: stableId(externalId),
      externalId,
      name: `${s.id}-PID-rev3.pdf`,
      source: 'midstream-guardian:engineering',
      mimeType: 'application/pdf',
      metadata: {
        documentType: 'P&ID',
        revision: '3',
        station: s.name,
      },
      assetIds: [
        stableId(stationXid),
        ...stationCompressors.map((c) => stableId(compressorExternalId(c.id))),
      ],
      dataSetId: datasetId,
      sourceCreatedTime: NOW - 220 * ONE_DAY,
      sourceModifiedTime: NOW - 30 * ONE_DAY,
      uploaded: true,
      uploadedTime: NOW - 30 * ONE_DAY,
      createdTime: NOW - 30 * ONE_DAY,
      lastUpdatedTime: NOW - 30 * ONE_DAY,
      labels: [{ externalId: 'document:pid' }],
    });
  }

  for (const c of compressors) {
    const key = `${c.manufacturer}:${c.frame}`;
    if (manualByFrame.has(key)) continue;
    const externalId = manualFileExternalId(`${c.manufacturer}-${c.frame}`.replace(/\s+/g, '-'));
    manualByFrame.set(key, externalId);
    const datasetId = stableId(datasetExternalId(c.stationId));
    const safeName = `${c.manufacturer}-${c.frame}-Service-Manual.pdf`.replace(/\s+/g, '-');
    out.push({
      id: stableId(externalId),
      externalId,
      name: safeName,
      source: 'midstream-guardian:oem-library',
      mimeType: 'application/pdf',
      metadata: {
        documentType: 'service-manual',
        manufacturer: c.manufacturer,
        frame: c.frame,
      },
      assetIds: [stableId(compressorExternalId(c.id))],
      dataSetId: datasetId,
      sourceCreatedTime: NOW - 700 * ONE_DAY,
      sourceModifiedTime: NOW - 200 * ONE_DAY,
      uploaded: true,
      uploadedTime: NOW - 60 * ONE_DAY,
      createdTime: NOW - 60 * ONE_DAY,
      lastUpdatedTime: NOW - 60 * ONE_DAY,
      labels: [{ externalId: 'document:manual' }],
    });
  }

  return out;
}

export function relationshipsFromDemo(
  alerts: Alert[],
  maintenance: MaintenanceTask[],
  stations: Station[],
  compressors: Compressor[],
): CdfRelationship[] {
  const out: CdfRelationship[] = [];

  // Alert → recommended maintenance task. Match by failureMode + compressor.
  for (const a of alerts) {
    const m = maintenance.find(
      (t) => t.compressorId === a.compressorId && t.failureMode === a.failureMode,
    );
    if (!m) continue;
    const sourceXid = alertEventExternalId(a.id);
    const targetXid = maintenanceEventExternalId(m.id);
    out.push({
      externalId: `mg:rel:alert-maint:${a.id}->${m.id}`,
      sourceExternalId: sourceXid,
      sourceType: 'event',
      targetExternalId: targetXid,
      targetType: 'event',
      startTime: a.t,
      confidence: 0.97,
      labels: [{ externalId: 'relation:alert-prescribes-task' }],
      createdTime: NOW - ONE_DAY,
      lastUpdatedTime: NOW - ONE_DAY,
    });
  }

  // Time series → component asset. One per sensor.
  for (const c of compressors) {
    for (const [k, sensor] of Object.entries(c.sensors)) {
      if (!sensor) continue;
      const kind = k as SensorKind;
      const tsXid = timeseriesExternalId(c.id, kind);
      const componentName = pickComponentForSensor(kind, c);
      const componentXid = componentExternalId(c.id, componentName);
      out.push({
        externalId: `mg:rel:ts-component:${c.id}:${kind}`,
        sourceExternalId: tsXid,
        sourceType: 'timeSeries',
        targetExternalId: componentXid,
        targetType: 'asset',
        confidence: 0.92,
        labels: [{ externalId: 'relation:senses' }],
        createdTime: NOW - 90 * ONE_DAY,
        lastUpdatedTime: NOW - 90 * ONE_DAY,
      });
    }
  }

  // P&ID file → station asset.
  for (const s of stations) {
    out.push({
      externalId: `mg:rel:pid-station:${s.id}`,
      sourceExternalId: pidFileExternalId(s.id),
      sourceType: 'file',
      targetExternalId: stationExternalId(s.id),
      targetType: 'asset',
      confidence: 1.0,
      labels: [{ externalId: 'relation:documents' }],
      createdTime: NOW - 30 * ONE_DAY,
      lastUpdatedTime: NOW - 30 * ONE_DAY,
    });
  }

  return out;
}

export function labelsFromDemo(): CdfLabel[] {
  const out: CdfLabel[] = [];
  const severities: Array<'critical' | 'warn' | 'info'> = ['critical', 'warn', 'info'];
  for (const s of severities) {
    out.push({
      externalId: `severity:${s}`,
      name: `Severity: ${s}`,
      description: `Alert severity ${s}.`,
      createdTime: NOW - 200 * ONE_DAY,
    });
  }
  for (const fm of Object.values(FAILURE_MODES)) {
    out.push({
      externalId: `failureMode:${fm.id}`,
      name: fm.name,
      description: fm.alertText,
      createdTime: NOW - 200 * ONE_DAY,
    });
  }
  for (const k of ['reciprocating', 'centrifugal'] as const) {
    out.push({
      externalId: `compressor:${k}`,
      name: `${k} compressor`,
      createdTime: NOW - 200 * ONE_DAY,
    });
  }
  const services = [
    'gathering',
    'booster',
    'residue-export',
    'pipeline-transmission',
    'processing-feed',
  ];
  for (const s of services) {
    out.push({
      externalId: `service:${s}`,
      name: `Service: ${s}`,
      createdTime: NOW - 200 * ONE_DAY,
    });
  }
  out.push(
    {
      externalId: 'document:pid',
      name: 'P&ID',
      description: 'Piping & instrumentation diagram.',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'document:manual',
      name: 'Service manual',
      description: 'OEM service / overhaul manual.',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'relation:alert-prescribes-task',
      name: 'Alert prescribes task',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'relation:senses',
      name: 'Senses',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'relation:documents',
      name: 'Documents',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'component:cylinders',
      name: 'Cylinders',
      createdTime: NOW - 200 * ONE_DAY,
    },
    { externalId: 'component:rod', name: 'Rod', createdTime: NOW - 200 * ONE_DAY },
    {
      externalId: 'component:crosshead',
      name: 'Crosshead',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'component:valves',
      name: 'Valves',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'component:bearings',
      name: 'Bearings',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'component:impeller',
      name: 'Impeller',
      createdTime: NOW - 200 * ONE_DAY,
    },
    { externalId: 'component:seal', name: 'Seal', createdTime: NOW - 200 * ONE_DAY },
  );
  return out;
}

export function annotationsFromDemo(stations: Station[], compressors: Compressor[]): CdfAnnotation[] {
  const out: CdfAnnotation[] = [];
  let i = 0;
  for (const s of stations) {
    const fileId = stableId(pidFileExternalId(s.id));
    const stationCompressors = compressors.filter((c) => c.stationId === s.id);
    for (const c of stationCompressors.slice(0, 3)) {
      const compXid = compressorExternalId(c.id);
      const xMin = 120 + (i % 4) * 180;
      const yMin = 200 + Math.floor(i / 4) * 140;
      out.push({
        id: stableId(`mg:annot:${s.id}:${c.id}`),
        status: 'approved',
        annotationType: 'diagrams.AssetLink',
        annotatedResourceType: 'file',
        annotatedResourceId: fileId,
        source: 'midstream-guardian:diagram-parser',
        data: {
          assetRef: { externalId: compXid },
          text: c.tag,
          textRegion: {
            xMin,
            yMin,
            xMax: xMin + 96,
            yMax: yMin + 28,
          },
          pageNumber: 1,
        },
        creatingApp: 'midstream-guardian',
        creatingAppVersion: '0.1.0',
        creatingUser: 'pdm@midstream-guardian',
        createdTime: NOW - 30 * ONE_DAY,
        lastUpdatedTime: NOW - 30 * ONE_DAY,
      });
      i += 1;
    }
  }
  return out;
}

export interface EntityMatchingBundle {
  model: CdfEntityMatchingModel;
  predictions: CdfEntityMatch[];
}

export function entityMatchingFromDemo(compressors: Compressor[]): EntityMatchingBundle {
  const externalId = 'mg:em:tag-to-asset:v1';
  const model: CdfEntityMatchingModel = {
    id: stableId(externalId),
    externalId,
    name: 'Tag → Asset matcher',
    status: 'Completed',
    featureType: 'bigram-extra-tokenizers',
    classifier: 'randomforest',
    isSupervised: true,
    createdTime: NOW - 14 * ONE_DAY,
  };

  const predictions: CdfEntityMatch[] = [];
  for (const c of compressors.slice(0, 4)) {
    const tagBase = c.tag.replace(/-/g, '_');
    if (c.kind === 'reciprocating') {
      predictions.push({
        source: { name: `${tagBase}_VIB_X`, sourceSystem: 'historian' },
        target: {
          externalId: timeseriesExternalId(c.id, 'vibration_rms'),
          name: `${c.tag} Vibration (overall)`,
        },
        score: 0.96,
      });
      if (c.sensors.rod_drop) {
        predictions.push({
          source: { name: `${tagBase}_RDP`, sourceSystem: 'historian' },
          target: {
            externalId: timeseriesExternalId(c.id, 'rod_drop'),
            name: `${c.tag} Rod drop`,
          },
          score: 0.94,
        });
      }
    } else {
      predictions.push({
        source: { name: `${tagBase}_BRG_T`, sourceSystem: 'historian' },
        target: {
          externalId: timeseriesExternalId(c.id, 'bearing_temp'),
          name: `${c.tag} Bearing temp`,
        },
        score: 0.93,
      });
      if (c.sensors.surge_margin) {
        predictions.push({
          source: { name: `${tagBase}_SURGE_MARG`, sourceSystem: 'historian' },
          target: {
            externalId: timeseriesExternalId(c.id, 'surge_margin'),
            name: `${c.tag} Surge margin`,
          },
          score: 0.89,
        });
      }
    }
  }

  return { model, predictions };
}

export function diagramParseJobsFromDemo(
  stations: Station[],
  compressors: Compressor[],
): CdfDiagramParseJob[] {
  const out: CdfDiagramParseJob[] = [];
  for (const s of stations) {
    const fileId = stableId(pidFileExternalId(s.id));
    const stationCompressors = compressors.filter((c) => c.stationId === s.id);
    const annotations: CdfDiagramAnnotation[] = stationCompressors.map((c, i) => {
      const xMin = 120 + (i % 4) * 180;
      const yMin = 200 + Math.floor(i / 4) * 140;
      return {
        text: c.tag,
        confidence: 0.9 + (i % 10) * 0.005,
        boundingBox: { xMin, yMin, xMax: xMin + 96, yMax: yMin + 28 },
        region: {
          page: 1,
          shape: 'rectangle',
          vertices: [
            { x: xMin, y: yMin },
            { x: xMin + 96, y: yMin },
            { x: xMin + 96, y: yMin + 28 },
            { x: xMin, y: yMin + 28 },
          ],
        },
        entities: [{ externalId: compressorExternalId(c.id), resourceType: 'asset' }],
      };
    });
    out.push({
      jobId: stableId(`mg:dp-job:${s.id}`),
      status: 'Completed',
      items: [
        {
          fileId,
          fileExternalId: pidFileExternalId(s.id),
          annotations,
        },
      ],
      createdTime: NOW - 30 * ONE_DAY,
      statusTime: NOW - 30 * ONE_DAY + 5 * 60 * 1000,
    });
  }
  return out;
}

export function documentParseJobsFromDemo(compressors: Compressor[]): CdfDocumentParseJob[] {
  const ariel = compressors.find((c) => c.manufacturer === 'Ariel');
  if (!ariel) return [];
  const externalId = manualFileExternalId(`Ariel-${ariel.frame}`.replace(/\s+/g, '-'));
  return [
    {
      jobId: stableId(`mg:doc-job:${ariel.frame}`),
      status: 'Completed',
      items: [
        {
          fileId: stableId(externalId),
          fileExternalId: externalId,
          pageCount: 412,
          passages: [
            {
              page: 14,
              section: '3.4 Rider Band Inspection',
              text:
                'Rider bands shall be inspected when rod drop exceeds 30 mils. Replace if drop exceeds 45 mils or visible scoring is observed on the cylinder bore.',
            },
            {
              page: 47,
              section: '5.2 Valve Service',
              text:
                'Suction and discharge valves should be replaced when valve ΔP exceeds the load-step baseline by 5 psi sustained over 24 hours.',
            },
            {
              page: 88,
              section: '7.1 Packing Replacement',
              text:
                'Low-emission packing kits reduce rod-packing leakage. Install when packing-case temperature exceeds 200 °F or after 8000 hours of service.',
            },
          ],
        },
      ],
      createdTime: NOW - 60 * ONE_DAY,
    },
  ];
}

export function visionJobsFromDemo(compressors: Compressor[]): CdfVisionJob[] {
  const c = compressors[0];
  if (!c) return [];
  const fileExternalId = `mg:file:nameplate:${c.id}`;
  return [
    {
      jobId: stableId(`mg:vision-job:${c.id}`),
      status: 'Completed',
      items: [
        {
          fileId: stableId(fileExternalId),
          fileExternalId,
          annotations: [
            {
              type: 'ocr',
              text: c.manufacturer,
              confidence: 0.99,
              boundingBox: { xMin: 40, yMin: 30, xMax: 220, yMax: 70 },
            },
            {
              type: 'ocr',
              text: `Frame ${c.frame}`,
              confidence: 0.97,
              boundingBox: { xMin: 40, yMin: 80, xMax: 260, yMax: 120 },
            },
            {
              type: 'ocr',
              text: `${c.ratedPowerKw} kW`,
              confidence: 0.95,
              boundingBox: { xMin: 40, yMin: 130, xMax: 200, yMax: 170 },
            },
            {
              type: 'asset_link',
              confidence: 0.91,
              boundingBox: { xMin: 40, yMin: 30, xMax: 260, yMax: 170 },
            },
          ],
        },
      ],
      createdTime: NOW - 14 * ONE_DAY,
    },
  ];
}

export function functionsFromDemo(): CdfFunction[] {
  const list: Array<Pick<CdfFunction, 'externalId' | 'name' | 'description'>> = [
    {
      externalId: 'mg-fft-bandpass',
      name: 'mg-fft-bandpass',
      description: 'Compute 1×/2×/3× band amplitudes from a vibration FFT sequence.',
    },
    {
      externalId: 'mg-rul-estimator',
      name: 'mg-rul-estimator',
      description: 'Estimate days-to-critical for each monitored channel.',
    },
    {
      externalId: 'mg-schedule-optimizer',
      name: 'mg-schedule-optimizer',
      description: 'Solve the maintenance window MILP across the fleet.',
    },
  ];
  return list.map((f, i) => ({
    id: stableId(f.externalId),
    externalId: f.externalId,
    name: f.name,
    description: f.description,
    fileId: stableId(`mg:file:fn:${f.externalId}`),
    runtime: 'py311',
    status: 'Ready',
    owner: 'pdm@midstream-guardian',
    createdTime: NOW - (30 + i * 5) * ONE_DAY,
  }));
}

export interface RulesetsBundle {
  rulesets: CdfRuleset[];
  versions: CdfRulesetVersion[];
}

export function rulesetsFromDemo(): RulesetsBundle {
  const externalId = 'mg-rod-drop-rule';
  const rulesets: CdfRuleset[] = [
    {
      externalId,
      name: 'Rod-drop / rider-band rule',
      description:
        'Codifies SRD §3.3.3 rod-drop logic: warn at 30 mils, schedule piston changeout within 14 days at crit (45–60 mils).',
      createdTime: NOW - 90 * ONE_DAY,
      lastUpdatedTime: NOW - 14 * ONE_DAY,
    },
  ];
  const versions: CdfRulesetVersion[] = [
    {
      externalId,
      version: 1,
      publishedBy: 'pdm@midstream-guardian',
      createdTime: NOW - 14 * ONE_DAY,
      rules: [
        {
          id: 'rod-drop-warn',
          description: 'Rod drop crosses warn threshold.',
          severity: 'warn',
          when: 'timeseries.kind == "rod_drop" AND latest.value >= spec.warn',
          then: 'emit Event{type=alert,subtype=warn,failureMode=rider-band-rod-drop}',
        },
        {
          id: 'rod-drop-crit',
          description: 'Rod drop crosses critical threshold — schedule piston changeout in <=14 days.',
          severity: 'critical',
          when: 'timeseries.kind == "rod_drop" AND latest.value >= spec.crit',
          then:
            'emit Event{type=maintenance,subtype=piston-changeout,recommendedInDays=min(daysToCritical-3,14)}',
        },
      ],
    },
  ];
  return { rulesets, versions };
}
