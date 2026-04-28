import type {
  Alert,
  Compressor,
  CompressorFrame,
  Sensor,
  SensorKind,
  Station,
} from '../types';
import { SENSOR_SPECS } from './sensorSpecs';
import { COMPRESSOR_TEMPLATES } from './compressorTemplates';

const HOUR = 60 * 60 * 1000;

function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface SeriesShape {
  base: number;
  noise: number;
  /** Linear drift per day. */
  drift?: number;
  /** Saturation toward `base + degradeTarget` over `degradeDays`. */
  degrade?: { target: number; days: number };
  /** Slow sine swing amplitude. */
  swing?: number;
}

function makeSeries(spec: SeriesShape, hours: number, rand: () => number) {
  const now = Date.now();
  const out: { t: number; value: number }[] = [];
  for (let h = hours; h >= 0; h--) {
    const t = now - h * HOUR;
    const days = h / 24;
    let v = spec.base;
    if (spec.drift) v += spec.drift * (hours / 24 - days);
    if (spec.swing) v += spec.swing * Math.sin((h / 6) * Math.PI);
    if (spec.degrade) {
      const elapsed = hours / 24 - days;
      const k = 1 - Math.exp(-elapsed / spec.degrade.days);
      v += spec.degrade.target * k;
    }
    v += (rand() - 0.5) * 2 * spec.noise;
    out.push({ t, value: Number(v.toFixed(3)) });
  }
  return out;
}

function makeSensor(kind: SensorKind, shape: SeriesShape, hours: number, rand: () => number): Sensor {
  return { spec: SENSOR_SPECS[kind], history: makeSeries(shape, hours, rand) };
}

/**
 * FFT spectrum centered around running speed, with optional 1×, 2×, 3× and
 * sub-synchronous peaks (surge precursor).
 */
function makeFftSpectrum(rand: () => number, runningHz: number, peaks: { hz: number; mag: number }[]) {
  const freqs: number[] = [];
  const mags: number[] = [];
  const N = 256;
  const fmax = Math.max(runningHz * 4, 200);
  for (let i = 0; i < N; i++) {
    const f = (i * fmax) / N;
    freqs.push(Number(f.toFixed(2)));
    let m = 0.02 + rand() * 0.025;
    for (const p of peaks) {
      const sigma = Math.max(0.7, runningHz * 0.04);
      m += p.mag * Math.exp(-((f - p.hz) ** 2) / (2 * sigma * sigma));
    }
    mags.push(Number(m.toFixed(4)));
  }
  return { freqs, mags, runningHz };
}

interface CompressorRecipe {
  id: string;
  stationId: string;
  name: string;
  tag: string;
  frame: CompressorFrame;
  installedYear: number;
  /** Per-sensor degradation profile. */
  profile: Partial<Record<SensorKind, SeriesShape>>;
  fftPeaks?: { hz: number; mag: number }[];
  /** Running speed Hz for FFT chart (recip ≈ 16.6 Hz @ 1000 rpm; centrifugal much higher). */
  runningHz: number;
  seed: number;
}

const RECIPES: CompressorRecipe[] = [
  // ── STN-A: North Ridge Gathering Station, Permian-adjacent (recip-heavy) ──
  {
    id: 'C-01',
    stationId: 'STN-A',
    name: 'Unit 1',
    tag: 'STN-A-K-101',
    frame: 'JGC/4',
    installedYear: 2014,
    seed: 11,
    runningHz: 16.6,
    profile: {
      vibration_rms: { base: 0.32, noise: 0.04, swing: 0.03 },
      frame_vibration: { base: 0.30, noise: 0.04 },
      crosshead_vibration: { base: 0.28, noise: 0.04 },
      rod_drop: { base: 11, noise: 1.5 },
      rod_runout: { base: 3, noise: 0.7 },
      rod_packing_temp: { base: 168, noise: 2 },
      cylinder_temp: { base: 240, noise: 4 },
      discharge_temp: { base: 305, noise: 4 },
      suction_pressure: { base: 305, noise: 4 },
      discharge_pressure: { base: 980, noise: 8 },
      valve_dp: { base: 2.8, noise: 0.4 },
      rpm: { base: 1000, noise: 4 },
      flow: { base: 24, noise: 0.4 },
      efficiency: { base: 84, noise: 0.4 },
    },
    fftPeaks: [
      { hz: 16.6, mag: 0.18 },
      { hz: 33.2, mag: 0.10 },
    ],
  },
  {
    id: 'C-02',
    stationId: 'STN-A',
    name: 'Unit 2',
    tag: 'STN-A-K-102',
    frame: 'JGC/6',
    installedYear: 2012,
    seed: 22,
    runningHz: 16.6,
    profile: {
      // Walk-up rod drop scenario: 12 → 47 mils + rising packing temp + valve ΔP creep
      vibration_rms: { base: 0.42, noise: 0.06, degrade: { target: 0.30, days: 30 } },
      frame_vibration: { base: 0.38, noise: 0.05, degrade: { target: 0.18, days: 30 } },
      crosshead_vibration: { base: 0.36, noise: 0.05, degrade: { target: 0.32, days: 30 } },
      rod_drop: { base: 14, noise: 1.5, degrade: { target: 35, days: 30 } },
      rod_runout: { base: 5, noise: 0.7, degrade: { target: 6, days: 30 } },
      rod_packing_temp: { base: 178, noise: 3, degrade: { target: 38, days: 30 } },
      cylinder_temp: { base: 252, noise: 4, degrade: { target: 18, days: 30 } },
      discharge_temp: { base: 312, noise: 5, degrade: { target: 12, days: 30 } },
      suction_pressure: { base: 300, noise: 4 },
      discharge_pressure: { base: 990, noise: 9 },
      valve_dp: { base: 4.2, noise: 0.5, degrade: { target: 9, days: 30 } },
      rpm: { base: 1000, noise: 4 },
      flow: { base: 36, noise: 0.5, degrade: { target: -4, days: 30 } },
      efficiency: { base: 81, noise: 0.5, degrade: { target: -4, days: 30 } },
    },
    fftPeaks: [
      { hz: 16.6, mag: 0.32 },
      { hz: 33.2, mag: 0.42 },
      { hz: 49.8, mag: 0.18 },
    ],
  },
  {
    id: 'C-03',
    stationId: 'STN-A',
    name: 'Unit 3',
    tag: 'STN-A-K-103',
    frame: 'JGH/4',
    installedYear: 2018,
    seed: 33,
    runningHz: 16.6,
    profile: {
      vibration_rms: { base: 0.28, noise: 0.03 },
      frame_vibration: { base: 0.26, noise: 0.03 },
      crosshead_vibration: { base: 0.24, noise: 0.03 },
      rod_drop: { base: 8, noise: 1.0 },
      rod_runout: { base: 2.5, noise: 0.5 },
      rod_packing_temp: { base: 162, noise: 2 },
      cylinder_temp: { base: 235, noise: 3 },
      discharge_temp: { base: 298, noise: 3 },
      suction_pressure: { base: 312, noise: 4 },
      discharge_pressure: { base: 970, noise: 7 },
      valve_dp: { base: 2.4, noise: 0.4 },
      rpm: { base: 1000, noise: 3 },
      flow: { base: 18, noise: 0.3 },
    },
    fftPeaks: [{ hz: 16.6, mag: 0.14 }],
  },
  {
    id: 'C-04',
    stationId: 'STN-A',
    name: 'Unit 4',
    tag: 'STN-A-K-104',
    frame: 'JGD/4',
    installedYear: 2022,
    seed: 44,
    runningHz: 16.6,
    profile: {
      // Electric-motor unit, rising packing temp (LDAR alert)
      vibration_rms: { base: 0.26, noise: 0.03 },
      frame_vibration: { base: 0.22, noise: 0.03 },
      rod_drop: { base: 10, noise: 1.0 },
      rod_packing_temp: { base: 175, noise: 3, degrade: { target: 32, days: 25 } },
      cylinder_temp: { base: 240, noise: 3 },
      discharge_temp: { base: 300, noise: 3 },
      suction_pressure: { base: 308, noise: 3 },
      discharge_pressure: { base: 975, noise: 7 },
      valve_dp: { base: 2.2, noise: 0.3 },
      rpm: { base: 1100, noise: 5 },
      flow: { base: 14, noise: 0.3 },
    },
    fftPeaks: [{ hz: 18.3, mag: 0.16 }],
  },

  // ── STN-B: South Loop Pipeline Booster, Marcellus (centrifugal-heavy) ──
  {
    id: 'C-05',
    stationId: 'STN-B',
    name: 'Unit A',
    tag: 'STN-B-K-201',
    frame: 'Mars-100',
    installedYear: 2016,
    seed: 55,
    runningHz: 158, // ~9500 rpm
    profile: {
      // Healthy Mars 100
      vibration_rms: { base: 0.28, noise: 0.03, swing: 0.02 },
      axial_vibration: { base: 0.18, noise: 0.03 },
      one_x_amplitude: { base: 0.22, noise: 0.03 },
      bearing_temp: { base: 158, noise: 2, swing: 1 },
      discharge_temp: { base: 285, noise: 3 },
      suction_pressure: { base: 410, noise: 6 },
      discharge_pressure: { base: 1080, noise: 9 },
      pressure_pulsation: { base: 2.4, noise: 0.4 },
      seal_dp: { base: 92, noise: 2 },
      surge_margin: { base: 22, noise: 1.5 },
      rpm: { base: 9100, noise: 18 },
      flow: { base: 132, noise: 2 },
      efficiency: { base: 82, noise: 0.5 },
    },
    fftPeaks: [
      { hz: 158, mag: 0.20 },
      { hz: 316, mag: 0.10 },
    ],
  },
  {
    id: 'C-06',
    stationId: 'STN-B',
    name: 'Unit B',
    tag: 'STN-B-K-202',
    frame: 'Mars-100',
    installedYear: 2015,
    seed: 66,
    runningHz: 152,
    profile: {
      // Surge-prone + rotor-imbalance Mars 100: 1× rises, surge margin shrinks
      vibration_rms: { base: 0.34, noise: 0.05, swing: 0.06, degrade: { target: 0.22, days: 20 } },
      axial_vibration: { base: 0.22, noise: 0.04, degrade: { target: 0.10, days: 20 } },
      one_x_amplitude: { base: 0.30, noise: 0.05, degrade: { target: 0.20, days: 20 } },
      bearing_temp: { base: 168, noise: 3, degrade: { target: 12, days: 20 } },
      discharge_temp: { base: 295, noise: 4, degrade: { target: 6, days: 20 } },
      suction_pressure: { base: 405, noise: 8, swing: 4 },
      discharge_pressure: { base: 1090, noise: 12, swing: 6 },
      pressure_pulsation: { base: 4.0, noise: 0.8, degrade: { target: 5, days: 20 } },
      seal_dp: { base: 88, noise: 3, degrade: { target: -8, days: 20 } },
      surge_margin: { base: 16, noise: 1.5, degrade: { target: -7, days: 20 } },
      rpm: { base: 9050, noise: 25, swing: 30 },
      flow: { base: 118, noise: 4, swing: 5, degrade: { target: -10, days: 20 } },
      efficiency: { base: 79, noise: 0.6, degrade: { target: -5, days: 20 } },
    },
    fftPeaks: [
      { hz: 152, mag: 0.55 }, // dominant 1× — imbalance
      { hz: 304, mag: 0.18 },
      { hz: 76, mag: 0.30 }, // sub-synchronous surge
    ],
  },
  {
    id: 'C-07',
    stationId: 'STN-B',
    name: 'Unit C',
    tag: 'STN-B-K-203',
    frame: 'Titan-130',
    installedYear: 2019,
    seed: 77,
    runningHz: 148,
    profile: {
      vibration_rms: { base: 0.24, noise: 0.03 },
      axial_vibration: { base: 0.16, noise: 0.03 },
      one_x_amplitude: { base: 0.18, noise: 0.03 },
      bearing_temp: { base: 152, noise: 2 },
      discharge_temp: { base: 280, noise: 3 },
      suction_pressure: { base: 420, noise: 6 },
      discharge_pressure: { base: 1110, noise: 10 },
      pressure_pulsation: { base: 2.0, noise: 0.4 },
      seal_dp: { base: 95, noise: 2 },
      surge_margin: { base: 24, noise: 1.5 },
      rpm: { base: 8900, noise: 18 },
      flow: { base: 168, noise: 2 },
      efficiency: { base: 84, noise: 0.4 },
    },
    fftPeaks: [
      { hz: 148, mag: 0.17 },
      { hz: 296, mag: 0.08 },
    ],
  },
  {
    id: 'C-08',
    stationId: 'STN-B',
    name: 'Unit D',
    tag: 'STN-B-K-204',
    frame: 'Taurus-70',
    installedYear: 2017,
    seed: 88,
    runningHz: 220,
    profile: {
      // Bearing-wear scenario: bearing temp + axial vibration drift
      vibration_rms: { base: 0.28, noise: 0.03, degrade: { target: 0.10, days: 22 } },
      axial_vibration: { base: 0.20, noise: 0.04, degrade: { target: 0.18, days: 22 } },
      one_x_amplitude: { base: 0.22, noise: 0.04 },
      bearing_temp: { base: 162, noise: 3, degrade: { target: 22, days: 22 } },
      discharge_temp: { base: 278, noise: 3 },
      suction_pressure: { base: 415, noise: 5 },
      discharge_pressure: { base: 1100, noise: 9 },
      pressure_pulsation: { base: 2.5, noise: 0.4 },
      seal_dp: { base: 90, noise: 2 },
      surge_margin: { base: 20, noise: 1.5 },
      rpm: { base: 13200, noise: 22 },
      flow: { base: 88, noise: 1.6 },
      efficiency: { base: 81, noise: 0.5 },
    },
    fftPeaks: [
      { hz: 220, mag: 0.26 },
      { hz: 440, mag: 0.12 },
    ],
  },
];

const STATIONS_RAW: Omit<Station, 'compressorIds'>[] = [
  {
    id: 'STN-A',
    name: 'North Ridge Gathering',
    region: 'Reeves County, TX',
    basin: 'Permian',
    throughputMmcfd: 95,
    service: 'gathering',
  },
  {
    id: 'STN-B',
    name: 'South Loop Booster',
    region: 'Washington County, PA',
    basin: 'Marcellus / Utica',
    throughputMmcfd: 520,
    service: 'pipeline-transmission',
  },
];

export function buildDemoDataset(historyHours = 24 * 14) {
  const compressors: Compressor[] = RECIPES.map((r) => {
    const tpl = COMPRESSOR_TEMPLATES[r.frame];
    const rand = mulberry32(r.seed);
    const sensors: Compressor['sensors'] = {};
    for (const [k, shape] of Object.entries(r.profile) as [SensorKind, SeriesShape][]) {
      sensors[k] = makeSensor(k, shape, historyHours, rand);
    }
    if (sensors.vibration_rms && r.fftPeaks) {
      sensors.vibration_rms.spectrum = makeFftSpectrum(rand, r.runningHz, r.fftPeaks);
    }
    return {
      id: r.id,
      stationId: r.stationId,
      name: r.name,
      tag: r.tag,
      kind: tpl.kind,
      manufacturer: tpl.manufacturer,
      frame: tpl.frame,
      driver: tpl.defaultDriver,
      ratedPowerKw: tpl.ratedPowerKw,
      ratedFlowMmcfd: tpl.ratedFlowMmcfd,
      rpmRange: tpl.rpmRange,
      installedYear: r.installedYear,
      service: r.stationId === 'STN-A' ? 'gathering' : 'pipeline-transmission',
      monitoredFailureModes: tpl.failureModes,
      sensors,
    };
  });

  const stations: Station[] = STATIONS_RAW.map((s) => ({
    ...s,
    compressorIds: compressors.filter((c) => c.stationId === s.id).map((c) => c.id),
  }));

  const now = Date.now();
  const alerts: Alert[] = [
    {
      id: 'A-1',
      t: now - 1 * HOUR,
      compressorId: 'C-02',
      sensor: 'rod_drop',
      failureMode: 'rider-band-rod-drop',
      severity: 'critical',
      title: 'Rider-band wear / rod drop on Unit 2 (JGC/6)',
      detail:
        'Rod drop walked from 14 → 47 mils over 14 days. SRD §3.3.3 danger band 45–60 mils. Schedule piston changeout within 14 days.',
      acknowledged: false,
    },
    {
      id: 'A-2',
      t: now - 4 * HOUR,
      compressorId: 'C-06',
      sensor: 'one_x_amplitude',
      failureMode: 'rotor-imbalance',
      severity: 'warn',
      title: 'Rotor 1× rising on Unit B (Mars 100)',
      detail:
        '1× synchronous peak 0.50 ips, surge margin 9 %. Recommend field balance + recycle-valve trim review.',
      acknowledged: false,
    },
    {
      id: 'A-3',
      t: now - 8 * HOUR,
      compressorId: 'C-08',
      sensor: 'bearing_temp',
      failureMode: 'bearing-wear',
      severity: 'warn',
      title: 'Bearing temperature drift on Unit D (Taurus 70)',
      detail: 'Drift +18 °F over 7 days; verify oil flow / cooler ΔT and pull a lube sample.',
      acknowledged: true,
    },
    {
      id: 'A-4',
      t: now - 12 * HOUR,
      compressorId: 'C-04',
      sensor: 'rod_packing_temp',
      failureMode: 'packing-leakage',
      severity: 'warn',
      title: 'Packing temp climb on Unit 4 (JGD/4)',
      detail:
        'Packing-case temp +24 °F over baseline. MPLX consent-decree priority — consider low-emission packing upgrade.',
      acknowledged: false,
    },
  ];

  return { stations, compressors, alerts };
}
