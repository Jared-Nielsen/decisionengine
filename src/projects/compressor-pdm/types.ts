export type CompressorKind = 'reciprocating' | 'centrifugal';

export type ArielFrame = 'JGC/4' | 'JGH/4' | 'JGD/4' | 'JGE/4' | 'JGC/6';
export type SolarFrame = 'Mars-90' | 'Mars-100' | 'Titan-130' | 'Titan-250' | 'Taurus-60' | 'Taurus-70';
export type CompressorFrame = ArielFrame | SolarFrame;

export type DriverType =
  | 'cat-g3606'
  | 'cat-g3608'
  | 'cat-g3612'
  | 'cat-g3616'
  | 'electric-motor'
  | 'solar-mars-100'
  | 'solar-mars-90'
  | 'solar-titan-130'
  | 'solar-titan-250'
  | 'solar-taurus-60'
  | 'solar-taurus-70';

export type ServiceType =
  | 'gathering'
  | 'booster'
  | 'residue-export'
  | 'pipeline-transmission'
  | 'processing-feed';

export type HealthStatus = 'healthy' | 'watch' | 'degraded' | 'critical';

export type SensorKind =
  // Mechanical / vibration
  | 'vibration_rms'           // ips RMS — overall casing vibration
  | 'frame_vibration'         // ips RMS — recip frame
  | 'crosshead_vibration'     // ips RMS — recip crosshead guide
  | 'axial_vibration'         // ips RMS — centrifugal axial / thrust proxy
  | 'one_x_amplitude'         // ips — 1× synchronous (rotor imbalance indicator)
  // Rod / packing (recip)
  | 'rod_drop'                // mils — rider band wear
  | 'rod_runout'              // mils — rod position deviation
  | 'rod_packing_temp'        // °F — packing case temp
  // Process temps
  | 'bearing_temp'            // °F
  | 'cylinder_temp'           // °F
  | 'discharge_temp'          // °F
  // Pressures
  | 'suction_pressure'        // psi
  | 'discharge_pressure'      // psi
  | 'valve_dp'                // psi — across suction/discharge valve set
  | 'pressure_pulsation'      // psi pk-pk — surge precursor
  // Centrifugal
  | 'seal_dp'                 // psi — dry-gas seal differential
  | 'surge_margin'            // % — distance from surge line
  // Performance
  | 'rpm'
  | 'flow'                    // mmcfd
  | 'efficiency';             // % polytropic

export type ThresholdSource = 'API-670' | 'ISO-20816-1' | 'API-618' | 'ariel' | 'solar' | 'OEM';

export interface SensorSpec {
  kind: SensorKind;
  label: string;
  unit: string;
  /** Optional alternate display unit (e.g., mm/s for ips). */
  altUnit?: string;
  /** Conversion factor: value * altUnitFactor = altUnit value. */
  altUnitFactor?: number;
  /** Sensor group for UI sectioning. */
  group: 'mechanical' | 'process' | 'performance';
  /** Alert threshold (per SRD §3.3.3 / API 670 / ISO 20816 / Ariel / Solar). */
  warn: number;
  /** Danger / critical threshold. */
  crit: number;
  /** True if higher values are worse. */
  higherIsWorse: boolean;
  /** Citation for the thresholds. */
  thresholdSource: ThresholdSource;
}

export interface SensorReading {
  t: number; // epoch ms
  value: number;
}

export interface FftSpectrum {
  freqs: number[];
  mags: number[];
  /** Running speed (Hz) — used to highlight 1×, 2×, 3× orders. */
  runningHz?: number;
}

export interface Sensor {
  spec: SensorSpec;
  history: SensorReading[];
  spectrum?: FftSpectrum;
}

export type FailureModeId =
  // Reciprocating
  | 'rider-band-rod-drop'
  | 'valve-degradation'
  | 'crosshead-frame-vib'
  | 'packing-leakage'
  // Centrifugal
  | 'bearing-wear'
  | 'surge-choke'
  | 'rotor-imbalance'
  | 'dry-gas-seal-failure';

export interface FailureMode {
  id: FailureModeId;
  applies: CompressorKind;
  name: string;
  /** Sensors that, in combination, indicate this mode. */
  primarySensors: SensorKind[];
  /** Plain-English alert/danger summary for the UI. */
  alertText: string;
  dangerText: string;
  /** Prescriptive action category (drives the optimization model). */
  prescription: PrescriptionCategory;
  /** Reference standard. */
  source: ThresholdSource;
  /** One-line MPLX context (e.g., "consent-decree priority"). */
  note?: string;
}

export type PrescriptionCategory =
  | 'piston-changeout'
  | 'valve-replacement'
  | 'alignment-balance'
  | 'low-emission-packing-upgrade'
  | 'bearing-inspection'
  | 'surge-margin-recovery'
  | 'rotor-balance'
  | 'dry-gas-seal-replacement'
  | 'lube-oil-service';

export interface CompressorTemplate {
  /** Frame designation, e.g., "JGC/6". */
  frame: CompressorFrame;
  manufacturer: 'Ariel' | 'Solar Turbines';
  kind: CompressorKind;
  /** Number of throws (recip) or stages (centrifugal). */
  throwsOrStages: number;
  defaultDriver: DriverType;
  /** Service window (rpm). */
  rpmRange: [number, number];
  /** Typical rated power, kW. */
  ratedPowerKw: number;
  /** Typical rated flow, mmcfd. */
  ratedFlowMmcfd: number;
  /** Sensor channels equipped on this template. */
  sensors: SensorKind[];
  /** Failure modes monitored. */
  failureModes: FailureModeId[];
  /** Marketing description used in UI. */
  description: string;
}

export interface Compressor {
  id: string;
  stationId: string;
  name: string;
  tag: string;
  kind: CompressorKind;
  manufacturer: 'Ariel' | 'Solar Turbines' | 'Sundyne' | 'Baker Hughes' | 'Siemens';
  frame: CompressorFrame;
  driver: DriverType;
  ratedPowerKw: number;
  ratedFlowMmcfd: number;
  rpmRange: [number, number];
  installedYear: number;
  service: ServiceType;
  /** Active failure-mode IDs the unit is configured to monitor. */
  monitoredFailureModes: FailureModeId[];
  sensors: Partial<Record<SensorKind, Sensor>>;
}

export interface Station {
  id: string;
  name: string;
  region: string;
  basin: string;
  /** SLA throughput in mmcfd. */
  throughputMmcfd: number;
  /** Operating mode: gathering, processing, or transmission booster. */
  service: ServiceType;
  compressorIds: string[];
}

export type AlertSeverity = 'info' | 'warn' | 'critical';

export interface Alert {
  id: string;
  t: number;
  compressorId: string;
  sensor?: SensorKind;
  failureMode?: FailureModeId;
  severity: AlertSeverity;
  title: string;
  detail: string;
  acknowledged: boolean;
}

export interface MaintenanceTask {
  id: string;
  compressorId: string;
  failureMode?: FailureModeId;
  action: string;
  category: PrescriptionCategory;
  estimatedHours: number;
  estimatedCostUsd: number;
  /** Days from now when the action is recommended. */
  recommendedInDays: number;
  /** Days from now when failure is expected if not addressed. */
  failureWindowDays: number;
  rationale: string;
  /** Crew size required. */
  crew: number;
  /** Parts blocking the job. */
  partsRequired: string[];
}
