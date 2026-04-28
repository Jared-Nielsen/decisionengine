import type { DataSourceGraph, DataSourceSpec, DataEdgeSpec } from '@/projects/reference-types';

/**
 * Compressor PdM data-source manifest.
 *
 * Models the live data plane that feeds the Midstream Guardian decision engine:
 *   external feeds + config tables + per-channel sensor streams
 *      → transforms (downsample / sensorStats / compressorHealth /
 *                     generateMaintenanceTasks / optimizeSchedule)
 *      → UI sinks (dashboard, monitoring, twin, P&ID, decisions, gantt, alerts)
 *
 * All sensor nodes carry a `generate()` function so the Reference page can
 * stream a live preview. Throughputs are sized realistically for a single
 * compressor channel: 1 Hz / ~240 B/s for a numeric sensor stream and
 * ~2 KB/sample for the FFT spectrum at 0.1 Hz.
 */

// ────────────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────────────

const COMPRESSOR_ID_POOL = ['C-101', 'C-102', 'C-201', 'C-203', 'C-301'];
const SENSOR_ID = (kind: string, n = 1) => `${kind.toUpperCase()}-${String(n).padStart(2, '0')}`;
const QUALITY_CODES = ['GOOD', 'GOOD', 'GOOD', 'GOOD', 'UNCERT'] as const;

const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];
const jitter = (mean: number, sigma: number) => {
  // Box-Muller for plausible Gaussian-ish wobble around realistic operating means.
  const u = Math.max(1e-9, Math.random());
  const v = Math.max(1e-9, Math.random());
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return Number((mean + sigma * z).toFixed(3));
};

// Standard envelope used by every numeric sensor sample.
const sensorRecord = (
  sensorId: string,
  value: number,
  unit: string,
  compressorId = pick(COMPRESSOR_ID_POOL),
) => ({
  timestamp: new Date().toISOString(),
  compressorId,
  sensorId,
  value,
  unit,
  qualityCode: pick(QUALITY_CODES),
});

const standardSensorSchema = (unit: string) => [
  { name: 'timestamp', type: 'string (ISO-8601)', description: 'Sample wall-clock time, UTC.' },
  { name: 'compressorId', type: 'string', description: 'Asset id (matches `Compressor.id`).' },
  { name: 'sensorId', type: 'string', description: 'Hardware tag for the channel.' },
  { name: 'value', type: 'number', unit, description: 'Engineering value in the unit shown.' },
  { name: 'unit', type: 'string', description: 'Engineering unit string.' },
  { name: 'qualityCode', type: 'enum', description: 'GOOD | UNCERT | BAD | MAINT — OPC-UA derived.' },
];

// ────────────────────────────────────────────────────────────────────────────
// Layout grid (L→R columns)
// ────────────────────────────────────────────────────────────────────────────

const COL = {
  external: 0,
  config: 0,
  sensor: 360,
  transform: 820,
  derived: 1180,
  sink: 1540,
};

// Vertical bands so the graph reads top→bottom by purpose.
const Y = (i: number) => 60 + i * 96;

// ────────────────────────────────────────────────────────────────────────────
// Sensor nodes (live, generate() per tick)
// ────────────────────────────────────────────────────────────────────────────

const sensorNodes: DataSourceSpec[] = [
  {
    id: 'sensor.vibration_rms',
    category: 'sensor',
    label: 'Vibration (overall RMS)',
    description:
      'Casing-mounted accelerometer integrated to ips RMS. API 670 channel — primary indicator for crosshead/frame issues and bearing wear.',
    schema: standardSensorSchema('ips'),
    sampleJson: sensorRecord(SENSOR_ID('VIB', 1), 0.42, 'ips', 'C-101'),
    throughput: { recordsPerSec: 1, bytesPerSec: 240 },
    consumedBy: ['transform.downsample', 'transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(0) },
    generate: () => sensorRecord(SENSOR_ID('VIB', 1), jitter(0.42, 0.05), 'ips', 'C-101'),
  },
  {
    id: 'sensor.rod_drop',
    category: 'sensor',
    label: 'Rod drop',
    description:
      'Proximitor measuring vertical rod displacement at the packing case. Trends rider-band wear on reciprocating frames.',
    schema: standardSensorSchema('mils'),
    sampleJson: sensorRecord(SENSOR_ID('RD', 1), 22.4, 'mils', 'C-101'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(1) },
    generate: () => sensorRecord(SENSOR_ID('RD', 1), jitter(22.4, 0.6), 'mils', 'C-101'),
  },
  {
    id: 'sensor.valve_dp',
    category: 'sensor',
    label: 'Valve ΔP',
    description:
      'Differential pressure across suction/discharge valve sets. Rising ΔP under steady load → valve degradation.',
    schema: standardSensorSchema('psi'),
    sampleJson: sensorRecord(SENSOR_ID('VDP', 1), 3.1, 'psi', 'C-102'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(2) },
    generate: () => sensorRecord(SENSOR_ID('VDP', 1), jitter(3.1, 0.3), 'psi', 'C-102'),
  },
  {
    id: 'sensor.bearing_temp',
    category: 'sensor',
    label: 'Bearing temp',
    description:
      'RTD on radial / thrust bearing housings. Co-monitored with vibration to confirm bearing wear vs. lube starvation.',
    schema: standardSensorSchema('°F'),
    sampleJson: sensorRecord(SENSOR_ID('BT', 1), 162.5, '°F', 'C-201'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(3) },
    generate: () => sensorRecord(SENSOR_ID('BT', 1), jitter(162.5, 0.8), '°F', 'C-201'),
  },
  {
    id: 'sensor.suction_pressure',
    category: 'sensor',
    label: 'Suction pressure',
    description:
      'Process pressure on the suction header. Used in head/efficiency math and as a guard for low-suction trips.',
    schema: standardSensorSchema('psi'),
    sampleJson: sensorRecord(SENSOR_ID('PT', 1), 285, 'psi', 'C-201'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(4) },
    generate: () => sensorRecord(SENSOR_ID('PT', 1), jitter(285, 1.5), 'psi', 'C-201'),
  },
  {
    id: 'sensor.discharge_pressure',
    category: 'sensor',
    label: 'Discharge pressure',
    description:
      'Process pressure on the discharge header. Combined with suction pressure to compute compression ratio and head.',
    schema: standardSensorSchema('psi'),
    sampleJson: sensorRecord(SENSOR_ID('PT', 2), 1075, 'psi', 'C-201'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(5) },
    generate: () => sensorRecord(SENSOR_ID('PT', 2), jitter(1075, 4), 'psi', 'C-201'),
  },
  {
    id: 'sensor.surge_margin',
    category: 'sensor',
    label: 'Surge margin',
    description:
      'Computed in the unit controller from the surge map (head vs. inlet flow). Below 12% triggers anti-surge action.',
    schema: standardSensorSchema('%'),
    sampleJson: sensorRecord(SENSOR_ID('SM', 1), 18.2, '%', 'C-301'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(6) },
    generate: () => sensorRecord(SENSOR_ID('SM', 1), jitter(18.2, 0.4), '%', 'C-301'),
  },
  {
    id: 'sensor.seal_dp',
    category: 'sensor',
    label: 'Dry-gas seal ΔP',
    description:
      'Differential between primary seal gas supply and process. A sharp drop → primary seal failure.',
    schema: standardSensorSchema('psi'),
    sampleJson: sensorRecord(SENSOR_ID('DGS', 1), 72, 'psi', 'C-301'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(7) },
    generate: () => sensorRecord(SENSOR_ID('DGS', 1), jitter(72, 0.7), 'psi', 'C-301'),
  },
  {
    id: 'sensor.rod_packing_temp',
    category: 'sensor',
    label: 'Rod packing temp',
    description:
      'Temperature inside the packing case. A persistent +20 °F shift over baseline indicates packing leakage / fugitive emissions.',
    schema: standardSensorSchema('°F'),
    sampleJson: sensorRecord(SENSOR_ID('PKT', 1), 178, '°F', 'C-102'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(8) },
    generate: () => sensorRecord(SENSOR_ID('PKT', 1), jitter(178, 0.6), '°F', 'C-102'),
  },
  {
    id: 'sensor.flow',
    category: 'sensor',
    label: 'Flow',
    description:
      'Compensated mass flow from a discharge orifice or ultrasonic meter, expressed in mmcfd at standard conditions.',
    schema: standardSensorSchema('mmcfd'),
    sampleJson: sensorRecord(SENSOR_ID('FT', 1), 32.4, 'mmcfd', 'C-101'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(9) },
    generate: () => sensorRecord(SENSOR_ID('FT', 1), jitter(32.4, 0.4), 'mmcfd', 'C-101'),
  },
  {
    id: 'sensor.efficiency',
    category: 'sensor',
    label: 'Polytropic efficiency',
    description:
      'Computed in the unit controller from suction/discharge state and gas composition; trended for performance loss.',
    schema: standardSensorSchema('%'),
    sampleJson: sensorRecord(SENSOR_ID('EFF', 1), 81.6, '%', 'C-201'),
    throughput: { recordsPerSec: 1, bytesPerSec: 232 },
    consumedBy: ['transform.sensorStats', 'transform.compressorHealth'],
    position: { x: COL.sensor, y: Y(10) },
    generate: () => sensorRecord(SENSOR_ID('EFF', 1), jitter(81.6, 0.3), '%', 'C-201'),
  },
  {
    id: 'sensor.fft_spectrum',
    category: 'sensor',
    label: 'FFT spectrum',
    description:
      'Velocity-FFT block from the protection system: 0–1 kHz, 1024 lines, refreshed every ~10 s. Drives 1×/2×/3× peak detection.',
    schema: [
      { name: 'timestamp', type: 'string (ISO-8601)', description: 'Block timestamp.' },
      { name: 'compressorId', type: 'string', description: 'Asset id.' },
      { name: 'sensorId', type: 'string', description: 'Source channel hardware tag.' },
      { name: 'runningHz', type: 'number', unit: 'Hz', description: 'Shaft running speed used to colour orders.' },
      { name: 'freqs', type: 'number[]', unit: 'Hz', description: '1024-bin frequency axis (0–1000 Hz).' },
      { name: 'mags', type: 'number[]', unit: 'ips', description: 'Velocity magnitude per bin.' },
    ],
    sampleJson: {
      timestamp: new Date().toISOString(),
      compressorId: 'C-201',
      sensorId: SENSOR_ID('FFT', 1),
      runningHz: 16.8,
      freqs: [0, 1, 2, '… (1024 bins, 0–1000 Hz)'],
      mags: [0.001, 0.012, 0.018, '… 1×, 2×, 3× peaks visible'],
    },
    throughput: { recordsPerSec: 0.1, bytesPerSec: 2048 },
    consumedBy: ['sink.fft_chart'],
    position: { x: COL.sensor, y: Y(11) },
    generate: () => ({
      timestamp: new Date().toISOString(),
      compressorId: 'C-201',
      sensorId: SENSOR_ID('FFT', 1),
      runningHz: Number((16.8 + (Math.random() - 0.5) * 0.05).toFixed(3)),
      // Compact preview: peak magnitudes at 1×, 2×, 3× orders only.
      peaks: {
        '1x': Number((0.18 + (Math.random() - 0.5) * 0.02).toFixed(3)),
        '2x': Number((0.07 + (Math.random() - 0.5) * 0.01).toFixed(3)),
        '3x': Number((0.03 + (Math.random() - 0.5) * 0.01).toFixed(3)),
      },
      qualityCode: 'GOOD',
    }),
  },
];

// ────────────────────────────────────────────────────────────────────────────
// External feeds
// ────────────────────────────────────────────────────────────────────────────

const externalNodes: DataSourceSpec[] = [
  {
    id: 'external.scada_historian',
    category: 'external',
    label: 'SCADA Historian feed',
    description:
      'OSIsoft PI / AVEVA historian replay over OPC-UA. Backfill window for cold-start, plus 1 Hz live tags.',
    schema: [
      { name: 'tag', type: 'string', description: 'PI tag path, e.g. STATION01.C-101.VIB-01.PV.' },
      { name: 'timestamp', type: 'string (ISO-8601)', description: 'Server-side timestamp.' },
      { name: 'value', type: 'number | string', description: 'Native PV.' },
      { name: 'qualityCode', type: 'enum', description: 'OPC-UA quality.' },
      { name: 'unit', type: 'string', description: 'Engineering unit.' },
    ],
    sampleJson: {
      tag: 'STATION01.C-101.VIB-01.PV',
      timestamp: new Date().toISOString(),
      value: 0.42,
      qualityCode: 'GOOD',
      unit: 'ips',
    },
    throughput: { recordsPerSec: 18, bytesPerSec: 4320 },
    consumedBy: [
      'sensor.vibration_rms',
      'sensor.rod_drop',
      'sensor.valve_dp',
      'sensor.bearing_temp',
      'sensor.suction_pressure',
      'sensor.discharge_pressure',
      'sensor.surge_margin',
      'sensor.seal_dp',
      'sensor.rod_packing_temp',
      'sensor.flow',
      'sensor.efficiency',
    ],
    position: { x: COL.external, y: Y(0) },
  },
  {
    id: 'external.lims_lube_oil',
    category: 'external',
    label: 'LIMS lube-oil samples',
    description:
      'Lab Information Management System push: ICP-MS wear-metal results + viscosity from quarterly lube samples.',
    schema: [
      { name: 'sampleId', type: 'string', description: 'LIMS sample identifier.' },
      { name: 'compressorId', type: 'string', description: 'Asset id.' },
      { name: 'pulledAt', type: 'string (ISO-8601)', description: 'Sample-pull time.' },
      { name: 'fe_ppm', type: 'number', unit: 'ppm', description: 'Iron wear metal.' },
      { name: 'cu_ppm', type: 'number', unit: 'ppm', description: 'Copper wear metal.' },
      { name: 'cr_ppm', type: 'number', unit: 'ppm', description: 'Chromium wear metal.' },
      { name: 'visc_cst', type: 'number', unit: 'cSt @ 100°C', description: 'Kinematic viscosity.' },
      { name: 'tan', type: 'number', unit: 'mgKOH/g', description: 'Total acid number.' },
    ],
    sampleJson: {
      sampleId: 'LIMS-2026-04-1182',
      compressorId: 'C-201',
      pulledAt: '2026-04-21T10:14:00Z',
      fe_ppm: 14,
      cu_ppm: 3,
      cr_ppm: 1,
      visc_cst: 14.2,
      tan: 0.18,
    },
    throughput: { recordsPerSec: 0.0001, bytesPerSec: 8 },
    consumedBy: ['transform.compressorHealth'],
    position: { x: COL.external, y: Y(2) },
  },
  {
    id: 'external.oem_bulletins',
    category: 'external',
    label: 'OEM service bulletin RSS',
    description:
      'Ariel + Solar Turbines service-bulletin feeds. Cross-referenced against installed frames to surface mandatory inspections.',
    schema: [
      { name: 'bulletinId', type: 'string', description: 'OEM-issued id.' },
      { name: 'oem', type: 'enum', description: 'ariel | solar.' },
      { name: 'frames', type: 'string[]', description: 'Affected frame designations.' },
      { name: 'severity', type: 'enum', description: 'info | recommended | mandatory.' },
      { name: 'title', type: 'string', description: 'Bulletin title.' },
      { name: 'link', type: 'string', description: 'OEM portal URL.' },
      { name: 'publishedAt', type: 'string (ISO-8601)', description: 'Publication time.' },
    ],
    sampleJson: {
      bulletinId: 'SOLAR-SB-2026-014',
      oem: 'solar',
      frames: ['Mars-100', 'Titan-130'],
      severity: 'recommended',
      title: 'Dry-gas seal cartridge inspection — fleet-wide',
      link: 'https://mysolar.cat.com/bulletins/SB-2026-014',
      publishedAt: '2026-04-12T09:00:00Z',
    },
    throughput: { recordsPerSec: 0.00005, bytesPerSec: 4 },
    consumedBy: ['transform.generateMaintenanceTasks'],
    position: { x: COL.external, y: Y(4) },
  },
];

// ────────────────────────────────────────────────────────────────────────────
// Config tables (static, version-controlled)
// ────────────────────────────────────────────────────────────────────────────

const configNodes: DataSourceSpec[] = [
  {
    id: 'config.sensor_specs',
    category: 'config',
    label: 'SENSOR_SPECS',
    description:
      'Per-channel alarm thresholds, units, and citations. API 670 / ISO 20816-1 / API 618 / OEM tables.',
    schema: [
      { name: 'kind', type: 'SensorKind', description: 'Stable enum used in code & UI.' },
      { name: 'unit', type: 'string', description: 'Native engineering unit.' },
      { name: 'warn', type: 'number', description: 'Warn threshold.' },
      { name: 'crit', type: 'number', description: 'Critical threshold.' },
      { name: 'higherIsWorse', type: 'boolean', description: 'Direction of the alarm band.' },
      { name: 'thresholdSource', type: 'string', description: 'Citation: API 670 / ISO 20816-1 / Ariel / Solar / OEM.' },
    ],
    sampleJson: {
      kind: 'vibration_rms',
      label: 'Vibration (overall)',
      unit: 'ips',
      group: 'mechanical',
      warn: 0.5,
      crit: 1.0,
      higherIsWorse: true,
      thresholdSource: 'API-670',
    },
    consumedBy: ['transform.compressorHealth', 'transform.generateMaintenanceTasks'],
    position: { x: COL.config, y: Y(6) },
  },
  {
    id: 'config.failure_modes',
    category: 'config',
    label: 'FAILURE_MODES',
    description:
      'Failure-mode → primary-sensor map and prescriptive action category. Direct codification of SRD §3.3.3.',
    schema: [
      { name: 'id', type: 'FailureModeId', description: 'Stable id (e.g. rider-band-rod-drop).' },
      { name: 'applies', type: 'enum', description: 'reciprocating | centrifugal.' },
      { name: 'primarySensors', type: 'SensorKind[]', description: 'Sensors that carry the diagnostic.' },
      { name: 'prescription', type: 'enum', description: 'Maintenance action category.' },
      { name: 'source', type: 'string', description: 'Citing standard.' },
    ],
    sampleJson: {
      id: 'rider-band-rod-drop',
      applies: 'reciprocating',
      primarySensors: ['rod_drop', 'rod_runout', 'crosshead_vibration'],
      alertText: 'Rod drop ≥ 30 mils — rider band wear',
      dangerText: 'Rod drop ≥ 45–60 mils — piston/cylinder contact risk',
      prescription: 'piston-changeout',
      source: 'ariel',
    },
    consumedBy: ['transform.generateMaintenanceTasks'],
    position: { x: COL.config, y: Y(8) },
  },
  {
    id: 'config.compressor_templates',
    category: 'config',
    label: 'COMPRESSOR_TEMPLATES',
    description:
      'Pre-configured Ariel & Solar frame templates: throws/stages, rpm range, rated power/flow, sensor channels, monitored failure modes.',
    schema: [
      { name: 'frame', type: 'string', description: 'Frame id (e.g. JGC/6, Mars-100).' },
      { name: 'manufacturer', type: 'enum', description: 'Ariel | Solar Turbines.' },
      { name: 'kind', type: 'enum', description: 'reciprocating | centrifugal.' },
      { name: 'throwsOrStages', type: 'number', description: 'Throws (recip) or stages (centrifugal).' },
      { name: 'ratedPowerKw', type: 'number', unit: 'kW', description: 'Rated power.' },
      { name: 'ratedFlowMmcfd', type: 'number', unit: 'mmcfd', description: 'Rated flow.' },
      { name: 'sensors', type: 'SensorKind[]', description: 'Channels equipped on this template.' },
      { name: 'failureModes', type: 'FailureModeId[]', description: 'Modes monitored by default.' },
    ],
    sampleJson: {
      frame: 'JGC/6',
      manufacturer: 'Ariel',
      kind: 'reciprocating',
      throwsOrStages: 6,
      defaultDriver: 'cat-g3612',
      rpmRange: [900, 1200],
      ratedPowerKw: 2200,
      ratedFlowMmcfd: 38,
      sensors: ['vibration_rms', 'rod_drop', 'rod_packing_temp', 'valve_dp', 'discharge_pressure'],
      failureModes: ['rider-band-rod-drop', 'valve-degradation', 'crosshead-frame-vib', 'packing-leakage'],
    },
    consumedBy: ['transform.compressorHealth', 'transform.generateMaintenanceTasks'],
    position: { x: COL.config, y: Y(10) },
  },
];

// ────────────────────────────────────────────────────────────────────────────
// Transform nodes
// ────────────────────────────────────────────────────────────────────────────

const transformNodes: DataSourceSpec[] = [
  {
    id: 'transform.downsample',
    category: 'transform',
    label: 'downsample()',
    description:
      'Stride-mean reducer that converts a high-density history into ≤240 plottable points. Implemented at lib/analytics.ts → downsample().',
    schema: [
      { name: 'in', type: 'SensorReading[]', description: 'Original {t, value} samples.' },
      { name: 'maxPoints', type: 'number', description: 'Output cap (default 240).' },
      { name: 'out', type: 'SensorReading[]', description: 'Stride-mean reduced series.' },
    ],
    sampleJson: {
      in: '[{ t: 1714294800000, value: 0.41 }, … 8640 samples …]',
      maxPoints: 240,
      out: '[{ t: 1714294920000, value: 0.418 }, … 240 samples]',
    },
    throughput: { recordsPerSec: 240, bytesPerSec: 7680 },
    consumedBy: ['sink.monitoring_chart'],
    position: { x: COL.transform, y: Y(1) },
  },
  {
    id: 'transform.sensorStats',
    category: 'transform',
    label: 'sensorStats()',
    description:
      'Per-channel descriptors: current/min/max/mean/stdev, slope-per-day (linear regression vs. t), and z-score of the latest sample vs. the 2/3 baseline window.',
    schema: [
      { name: 'current', type: 'number', description: 'Latest value.' },
      { name: 'min/max/mean/stdev', type: 'number', description: 'Window summary.' },
      { name: 'slopePerDay', type: 'number', description: 'Regression slope, units/day — drives RUL.' },
      { name: 'recentZ', type: 'number', description: 'Z-score vs. baseline — drift detector.' },
    ],
    sampleJson: {
      current: 0.42,
      min: 0.31,
      max: 0.49,
      mean: 0.39,
      stdev: 0.04,
      slopePerDay: 0.011,
      recentZ: 1.6,
    },
    throughput: { recordsPerSec: 11, bytesPerSec: 1056 },
    consumedBy: ['transform.compressorHealth', 'sink.dashboard_kpi', 'sink.monitoring_chart'],
    position: { x: COL.transform, y: Y(4) },
  },
  {
    id: 'transform.compressorHealth',
    category: 'transform',
    label: 'compressorHealth()',
    description:
      'Aggregates per-sensor stats into a 0–100 health score and a worst-of-channels status (healthy / watch / degraded / critical).',
    schema: [
      { name: 'compressorId', type: 'string', description: 'Asset id.' },
      { name: 'status', type: 'HealthStatus', description: 'Worst-of-channels overall status.' },
      { name: 'score', type: 'number', description: '0–100 (higher is healthier).' },
      { name: 'worstSensors', type: 'array', description: 'Top-4 channels driving the score.' },
    ],
    sampleJson: {
      compressorId: 'C-101',
      status: 'degraded',
      score: 71,
      worstSensors: [
        { sensor: 'rod_drop', status: 'degraded', current: 34.2 },
        { sensor: 'valve_dp', status: 'watch', current: 4.8 },
      ],
    },
    throughput: { recordsPerSec: 1, bytesPerSec: 320 },
    consumedBy: [
      'transform.generateMaintenanceTasks',
      'sink.dashboard_kpi',
      'sink.twin_highlights',
      'sink.pid_overlay',
      'sink.alerts_tts',
    ],
    position: { x: COL.derived, y: Y(4) },
  },
  {
    id: 'transform.generateMaintenanceTasks',
    category: 'transform',
    label: 'generateMaintenanceTasks()',
    description:
      'Rule-based decision engine: walks each compressor, applies SRD §3.3.3 rules to produce prescriptive MaintenanceTask records with cost / hours / crew / parts blueprints and an RUL-driven recommended start day.',
    schema: [
      { name: 'id', type: 'string', description: 'Task id (`{compressorId}-{rule}`).' },
      { name: 'compressorId', type: 'string', description: 'Asset id.' },
      { name: 'failureMode', type: 'FailureModeId', description: 'Driving mode.' },
      { name: 'action', type: 'string', description: 'Plain-English action.' },
      { name: 'category', type: 'PrescriptionCategory', description: 'Job blueprint key.' },
      { name: 'estimatedHours', type: 'number', unit: 'h', description: 'Crew-hours.' },
      { name: 'estimatedCostUsd', type: 'number', unit: 'USD', description: 'Bill of materials + labour.' },
      { name: 'recommendedInDays', type: 'number', unit: 'd', description: 'Days from now to start.' },
      { name: 'failureWindowDays', type: 'number', unit: 'd', description: 'Days from now to predicted failure.' },
      { name: 'partsRequired', type: 'string[]', description: 'Critical parts (procurement gating).' },
    ],
    sampleJson: {
      id: 'C-101-rod',
      compressorId: 'C-101',
      failureMode: 'rider-band-rod-drop',
      action: 'Schedule piston changeout',
      category: 'piston-changeout',
      estimatedHours: 28,
      estimatedCostUsd: 24000,
      crew: 4,
      partsRequired: ['piston', 'rider bands', 'rings'],
      recommendedInDays: 9,
      failureWindowDays: 12,
      rationale: 'Rider Band / Rod Drop: rod drop 34 mils (warn 30 / crit 50); slope 0.42 mils/day.',
    },
    throughput: { recordsPerSec: 0.05, bytesPerSec: 64 },
    consumedBy: ['transform.optimizeSchedule', 'sink.decisions_list'],
    position: { x: COL.derived, y: Y(7) },
  },
  {
    id: 'transform.optimizeSchedule',
    category: 'transform',
    label: 'optimizeSchedule()',
    description:
      'Mixed-integer scheduler over the maintenance backlog. Uses HiGHS WASM when available with a greedy fallback, honouring max concurrent outages, daily crew-hour caps, and total budget.',
    schema: [
      { name: 'schedule', type: 'ScheduledTask[]', description: 'Per-task startDay + durationDays.' },
      { name: 'totalCost', type: 'number', unit: 'USD', description: 'Sum of selected task costs.' },
      { name: 'totalHours', type: 'number', unit: 'h', description: 'Sum of crew-hours.' },
      { name: 'solverUsed', type: 'enum', description: 'highs | greedy.' },
      { name: 'notes', type: 'string[]', description: 'Solver / heuristic notes.' },
    ],
    sampleJson: {
      schedule: [
        { taskId: 'C-101-rod', compressorId: 'C-101', startDay: 9, durationDays: 4 },
        { taskId: 'C-201-bearing', compressorId: 'C-201', startDay: 14, durationDays: 2 },
      ],
      totalCost: 35000,
      totalHours: 42,
      solverUsed: 'highs',
      notes: ['Within budget (USD 50000).', 'Concurrent outages cap = 1.'],
    },
    throughput: { recordsPerSec: 0.02, bytesPerSec: 32 },
    consumedBy: ['sink.maintenance_gantt'],
    position: { x: COL.derived, y: Y(10) },
  },
];

// ────────────────────────────────────────────────────────────────────────────
// Sink nodes (UI surfaces)
// ────────────────────────────────────────────────────────────────────────────

const sinkNodes: DataSourceSpec[] = [
  {
    id: 'sink.dashboard_kpi',
    category: 'sink',
    label: 'Dashboard · KPI cards',
    description:
      'Fleet-level KPI strip on the Dashboard: # critical / degraded / watch units, mean health score, top failure modes.',
    schema: [
      { name: 'fleetSize', type: 'number', description: 'Compressor count.' },
      { name: 'critical/degraded/watch/healthy', type: 'number', description: 'Buckets by status.' },
      { name: 'meanScore', type: 'number', description: 'Average health score.' },
    ],
    sampleJson: { fleetSize: 12, critical: 1, degraded: 3, watch: 4, healthy: 4, meanScore: 81 },
    consumedBy: ['/p/compressor-pdm/dashboard'],
    position: { x: COL.sink, y: Y(0) },
  },
  {
    id: 'sink.monitoring_chart',
    category: 'sink',
    label: 'Monitoring · time-series',
    description:
      'Per-sensor TimeSeriesChart on the Monitoring page with warn/crit guides and sparkline ribbons.',
    schema: [
      { name: 'sensorKind', type: 'SensorKind', description: 'Channel id.' },
      { name: 'series', type: '{t,value}[]', description: 'Downsampled (≤240 pts).' },
      { name: 'warn/crit', type: 'number', description: 'Threshold guide lines.' },
    ],
    sampleJson: {
      sensorKind: 'vibration_rms',
      series: '[{t: 1714294920000, value: 0.418}, …]',
      warn: 0.5,
      crit: 1.0,
    },
    consumedBy: ['/p/compressor-pdm/monitoring'],
    position: { x: COL.sink, y: Y(2) },
  },
  {
    id: 'sink.fft_chart',
    category: 'sink',
    label: 'Monitoring · FFT chart',
    description:
      'Velocity-FFT visualization with 1×/2×/3× order markers from running speed. Used for rotor-imbalance diagnosis.',
    schema: [
      { name: 'freqs', type: 'number[]', description: 'Bin centres (Hz).' },
      { name: 'mags', type: 'number[]', description: 'Magnitude (ips).' },
      { name: 'runningHz', type: 'number', description: 'Order-marker reference.' },
    ],
    sampleJson: { runningHz: 16.8, peaks: { '1x': 0.18, '2x': 0.07, '3x': 0.03 } },
    consumedBy: ['/p/compressor-pdm/monitoring'],
    position: { x: COL.sink, y: Y(4) },
  },
  {
    id: 'sink.twin_highlights',
    category: 'sink',
    label: '3D Twin · highlights',
    description:
      'Component-level health overlay on the 3D twin (CompressorTwin3D): bearings / rods / valves coloured by worst-channel status.',
    schema: [
      { name: 'compressorId', type: 'string', description: 'Asset id.' },
      { name: 'highlights', type: 'array', description: 'Component → status pairs.' },
    ],
    sampleJson: {
      compressorId: 'C-101',
      highlights: [
        { component: 'rod-throw-1', status: 'degraded' },
        { component: 'discharge-valve-2', status: 'watch' },
      ],
    },
    consumedBy: ['/p/compressor-pdm/twin'],
    position: { x: COL.sink, y: Y(6) },
  },
  {
    id: 'sink.pid_overlay',
    category: 'sink',
    label: 'P&ID · overlays',
    description:
      'Status colour ring + live metric on each compressor / scrubber / cooler symbol on the P&ID train diagram.',
    schema: [
      { name: 'nodeId', type: 'string', description: 'P&ID node id.' },
      { name: 'status', type: 'HealthStatus', description: 'Drives ring colour.' },
      { name: 'metric', type: 'string', description: 'Inline metric (e.g. "score 71").' },
    ],
    sampleJson: { nodeId: 'C-101-K', status: 'degraded', metric: 'score 71' },
    consumedBy: ['/p/compressor-pdm/diagram'],
    position: { x: COL.sink, y: Y(8) },
  },
  {
    id: 'sink.decisions_list',
    category: 'sink',
    label: 'Decisions list',
    description:
      'Prescriptive task cards on the Decisions page — failure mode, RUL, cost, hours, parts, "load into demo" runner.',
    schema: [
      { name: 'task', type: 'MaintenanceTask', description: 'Materialised task record.' },
      { name: 'rationale', type: 'string', description: 'Why this task fires now.' },
    ],
    sampleJson: {
      task: 'MaintenanceTask record (see generateMaintenanceTasks output)',
      rationale: 'rod_drop slope 0.42 mils/day → crit in 12 d',
    },
    consumedBy: ['/p/compressor-pdm/decisions'],
    position: { x: COL.sink, y: Y(10) },
  },
  {
    id: 'sink.maintenance_gantt',
    category: 'sink',
    label: 'Maintenance · Gantt',
    description:
      'Optimised schedule rendered as a Gantt with crew-hour and budget summaries on the Maintenance page.',
    schema: [
      { name: 'taskId', type: 'string', description: 'Task id.' },
      { name: 'startDay', type: 'number', description: 'Days from horizon start.' },
      { name: 'durationDays', type: 'number', description: 'Outage length.' },
    ],
    sampleJson: { taskId: 'C-101-rod', startDay: 9, durationDays: 4 },
    consumedBy: ['/p/compressor-pdm/maintenance'],
    position: { x: COL.sink, y: Y(12) },
  },
  {
    id: 'sink.alerts_tts',
    category: 'sink',
    label: 'Alerts · bell + TTS',
    description:
      'Top-bar AlertsBell and (optional) speech-synthesis announcer for new critical events.',
    schema: [
      { name: 'severity', type: 'enum', description: 'info | warn | critical.' },
      { name: 'title', type: 'string', description: 'Headline.' },
      { name: 'detail', type: 'string', description: 'Body, used as TTS payload.' },
    ],
    sampleJson: {
      severity: 'critical',
      title: 'C-101 rod drop critical',
      detail: 'Rod drop 51 mils — pull cylinder for piston changeout.',
    },
    consumedBy: ['/p/compressor-pdm/dashboard', '/p/compressor-pdm/decisions'],
    position: { x: COL.sink, y: Y(14) },
  },
];

// ────────────────────────────────────────────────────────────────────────────
// Edges
// ────────────────────────────────────────────────────────────────────────────

const numericSensorIds = [
  'sensor.vibration_rms',
  'sensor.rod_drop',
  'sensor.valve_dp',
  'sensor.bearing_temp',
  'sensor.suction_pressure',
  'sensor.discharge_pressure',
  'sensor.surge_margin',
  'sensor.seal_dp',
  'sensor.rod_packing_temp',
  'sensor.flow',
  'sensor.efficiency',
];

const HZ_LABEL = '1 Hz · 240 B/s';

const scadaEdges: DataEdgeSpec[] = numericSensorIds.map((id, i) => ({
  id: `edge.scada→${id}`,
  source: 'external.scada_historian',
  target: id,
  label: HZ_LABEL,
  describes: 'OPC-UA tag mapped to engineering channel.',
  payload: {
    tag: `STATION01.${id.split('.')[1].toUpperCase()}.PV`,
    timestamp: new Date().toISOString(),
    value: '<numeric>',
    qualityCode: 'GOOD',
  },
  throughput: { recordsPerSec: 1, bytesPerSec: 240 },
  // Slight stagger label so 11 parallel edges visually disambiguate.
  ...(i === 0 ? {} : {}),
}));

const sensorToTransformEdges: DataEdgeSpec[] = [
  // Numeric sensors → downsample (only the ones plotted on monitoring)
  ...numericSensorIds.map((id) => ({
    id: `edge.${id}→downsample`,
    source: id,
    target: 'transform.downsample',
    label: HZ_LABEL,
    describes: 'Raw history streamed into the downsampler for chart rendering.',
    payload: { in: '{t, value}[]', maxPoints: 240 },
    throughput: { recordsPerSec: 1, bytesPerSec: 240 },
  })),
  // Numeric sensors → sensorStats
  ...numericSensorIds.map((id) => ({
    id: `edge.${id}→stats`,
    source: id,
    target: 'transform.sensorStats',
    label: HZ_LABEL,
    describes: 'Sensor reading consumed by the per-channel statistics reducer.',
    payload: { current: '<num>', mean: '<num>', stdev: '<num>', slopePerDay: '<num>' },
    throughput: { recordsPerSec: 1, bytesPerSec: 240 },
  })),
];

const fftEdges: DataEdgeSpec[] = [
  {
    id: 'edge.fft→fft_chart',
    source: 'sensor.fft_spectrum',
    target: 'sink.fft_chart',
    label: '0.1 Hz · 2 KB/s',
    describes: '1024-line velocity-FFT block streamed straight to the FFT chart.',
    payload: { runningHz: 16.8, peaks: { '1x': 0.18, '2x': 0.07, '3x': 0.03 } },
    throughput: { recordsPerSec: 0.1, bytesPerSec: 2048 },
  },
];

const configEdges: DataEdgeSpec[] = [
  {
    id: 'edge.sensor_specs→health',
    source: 'config.sensor_specs',
    target: 'transform.compressorHealth',
    describes: 'Threshold + direction lookup for status classification.',
    payload: { warn: 0.5, crit: 1.0, higherIsWorse: true },
  },
  {
    id: 'edge.sensor_specs→tasks',
    source: 'config.sensor_specs',
    target: 'transform.generateMaintenanceTasks',
    describes: 'Threshold + direction lookup used inside rule firing.',
  },
  {
    id: 'edge.failure_modes→tasks',
    source: 'config.failure_modes',
    target: 'transform.generateMaintenanceTasks',
    describes: 'Failure-mode → primary-sensor & prescription mapping.',
  },
  {
    id: 'edge.templates→health',
    source: 'config.compressor_templates',
    target: 'transform.compressorHealth',
    describes: 'Frame template (which channels are equipped).',
  },
  {
    id: 'edge.templates→tasks',
    source: 'config.compressor_templates',
    target: 'transform.generateMaintenanceTasks',
    describes: 'Frame template gates which failure modes are evaluated.',
  },
];

const externalToTransformEdges: DataEdgeSpec[] = [
  {
    id: 'edge.lims→health',
    source: 'external.lims_lube_oil',
    target: 'transform.compressorHealth',
    label: 'quarterly',
    describes: 'Wear-metal trends fold into health-score penalties.',
    payload: { fe_ppm: 14, cu_ppm: 3, cr_ppm: 1 },
    throughput: { recordsPerSec: 0.0001, bytesPerSec: 8 },
  },
  {
    id: 'edge.bulletins→tasks',
    source: 'external.oem_bulletins',
    target: 'transform.generateMaintenanceTasks',
    label: 'event-driven',
    describes: 'Mandatory inspections injected into the task backlog.',
    payload: { bulletinId: 'SOLAR-SB-2026-014', severity: 'recommended' },
  },
];

const internalTransformEdges: DataEdgeSpec[] = [
  {
    id: 'edge.stats→health',
    source: 'transform.sensorStats',
    target: 'transform.compressorHealth',
    label: '11 ch · 1 Hz',
    describes: 'Per-channel stats roll up into the unit health score.',
    payload: { current: 0.42, slopePerDay: 0.011, recentZ: 1.6 },
    throughput: { recordsPerSec: 11, bytesPerSec: 1056 },
  },
  {
    id: 'edge.health→tasks',
    source: 'transform.compressorHealth',
    target: 'transform.generateMaintenanceTasks',
    label: '1 Hz',
    describes: 'Health snapshot drives rule firing for prescriptive tasks.',
    payload: { compressorId: 'C-101', status: 'degraded', score: 71 },
    throughput: { recordsPerSec: 1, bytesPerSec: 320 },
  },
  {
    id: 'edge.tasks→optimize',
    source: 'transform.generateMaintenanceTasks',
    target: 'transform.optimizeSchedule',
    label: 'on backlog change',
    describes: 'Backlog of MaintenanceTask records is the optimiser input.',
    payload: { tasks: '[MaintenanceTask, …]' },
    throughput: { recordsPerSec: 0.05, bytesPerSec: 64 },
  },
];

const transformToSinkEdges: DataEdgeSpec[] = [
  {
    id: 'edge.downsample→monitoring',
    source: 'transform.downsample',
    target: 'sink.monitoring_chart',
    label: '≤240 pts',
    describes: 'Plot-ready series for TimeSeriesChart.',
    payload: { series: '[{t, value}, …]' },
  },
  {
    id: 'edge.stats→dashboard',
    source: 'transform.sensorStats',
    target: 'sink.dashboard_kpi',
    label: 'roll-up',
    describes: 'Per-channel stats feed the Dashboard KPI cards.',
  },
  {
    id: 'edge.stats→monitoring',
    source: 'transform.sensorStats',
    target: 'sink.monitoring_chart',
    describes: 'Threshold guides + current readout overlaid on the chart.',
  },
  {
    id: 'edge.health→dashboard',
    source: 'transform.compressorHealth',
    target: 'sink.dashboard_kpi',
    label: '1 Hz',
    describes: 'Status counters + mean health score for the KPI strip.',
  },
  {
    id: 'edge.health→twin',
    source: 'transform.compressorHealth',
    target: 'sink.twin_highlights',
    describes: 'Per-component highlight colours driven by worst-channel status.',
  },
  {
    id: 'edge.health→pid',
    source: 'transform.compressorHealth',
    target: 'sink.pid_overlay',
    describes: 'Ring colour + inline metric on each P&ID symbol.',
  },
  {
    id: 'edge.health→alerts',
    source: 'transform.compressorHealth',
    target: 'sink.alerts_tts',
    describes: 'Status transitions raise alerts and (optionally) speak via TTS.',
  },
  {
    id: 'edge.tasks→decisions',
    source: 'transform.generateMaintenanceTasks',
    target: 'sink.decisions_list',
    label: 'on backlog change',
    describes: 'Materialised tasks rendered as decision cards.',
  },
  {
    id: 'edge.optimize→gantt',
    source: 'transform.optimizeSchedule',
    target: 'sink.maintenance_gantt',
    label: 'on solve',
    describes: 'Optimised schedule rendered as a Gantt with crew + budget rollups.',
  },
];

// ────────────────────────────────────────────────────────────────────────────
// Final graph
// ────────────────────────────────────────────────────────────────────────────

export const dataSources: DataSourceGraph = {
  nodes: [...externalNodes, ...configNodes, ...sensorNodes, ...transformNodes, ...sinkNodes],
  edges: [
    ...scadaEdges,
    ...sensorToTransformEdges,
    ...fftEdges,
    ...configEdges,
    ...externalToTransformEdges,
    ...internalTransformEdges,
    ...transformToSinkEdges,
  ],
};
