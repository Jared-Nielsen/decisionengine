import type { FailureMode, FailureModeId } from '../types';

/**
 * Failure-mode library — direct codification of SRD §3.3.3 (v1.1 addendum).
 * Each mode lists the sensors that carry the diagnostic signal, the
 * SRD-documented action, and the threshold standard.
 */
export const FAILURE_MODES: Record<FailureModeId, FailureMode> = {
  // ───────── Reciprocating (Ariel-style) ─────────
  'rider-band-rod-drop': {
    id: 'rider-band-rod-drop',
    applies: 'reciprocating',
    name: 'Rider Band / Rod Drop',
    primarySensors: ['rod_drop', 'rod_runout', 'crosshead_vibration'],
    alertText: 'Rod drop ≥ 30 mils — rider band wear',
    dangerText: 'Rod drop ≥ 45–60 mils — piston/cylinder contact risk',
    prescription: 'piston-changeout',
    source: 'ariel',
    note: 'SRD §3.3.3: schedule piston changeout within 14 days.',
  },
  'valve-degradation': {
    id: 'valve-degradation',
    applies: 'reciprocating',
    name: 'Valve Degradation',
    primarySensors: ['valve_dp', 'cylinder_temp', 'discharge_temp'],
    alertText: 'Valve ΔP +5 psi or +15 °F valve-temp delta',
    dangerText: 'Valve ΔP +12 psi or +30 °F delta — leakage / seat wear',
    prescription: 'valve-replacement',
    source: 'API-618',
    note: 'Pair valve replacement with load-step optimization to recover throughput.',
  },
  'crosshead-frame-vib': {
    id: 'crosshead-frame-vib',
    applies: 'reciprocating',
    name: 'Crosshead / Frame Vibration',
    primarySensors: ['crosshead_vibration', 'frame_vibration', 'vibration_rms'],
    alertText: 'Overall vibration ≥ 0.5 ips RMS',
    dangerText: 'Overall vibration ≥ 1.0 ips RMS — alignment / hold-down risk',
    prescription: 'alignment-balance',
    source: 'ISO-20816-1',
  },
  'packing-leakage': {
    id: 'packing-leakage',
    applies: 'reciprocating',
    name: 'Rod-Packing Leakage',
    primarySensors: ['rod_packing_temp'],
    alertText: 'Packing temp +20 °F over baseline',
    dangerText: 'Rapid packing-temp rise — fugitive emissions',
    prescription: 'low-emission-packing-upgrade',
    source: 'ariel',
    note: 'MPLX consent-decree / LDAR priority — upgrade to low-emission packing.',
  },

  // ───────── Centrifugal (Solar-style) ─────────
  'bearing-wear': {
    id: 'bearing-wear',
    applies: 'centrifugal',
    name: 'Bearing Wear',
    primarySensors: ['vibration_rms', 'axial_vibration', 'bearing_temp'],
    alertText: 'Radial/axial vib 0.3 ips RMS or +20 °F',
    dangerText: 'Radial vibration ≥ 0.6 ips RMS',
    prescription: 'bearing-inspection',
    source: 'API-670',
  },
  'surge-choke': {
    id: 'surge-choke',
    applies: 'centrifugal',
    name: 'Surge / Choke',
    primarySensors: ['surge_margin', 'pressure_pulsation', 'efficiency', 'flow'],
    alertText: '5–10 % efficiency loss / surge margin <12 %',
    dangerText: 'Audible surge / surge margin <7 %',
    prescription: 'surge-margin-recovery',
    source: 'solar',
    note: 'Recover via speed setpoint or recycle-valve trim.',
  },
  'rotor-imbalance': {
    id: 'rotor-imbalance',
    applies: 'centrifugal',
    name: 'Rotor Imbalance',
    primarySensors: ['one_x_amplitude', 'vibration_rms'],
    alertText: '1× peak ≥ 0.4 ips',
    dangerText: '1× peak ≥ 0.8 ips — field balance / overhaul',
    prescription: 'rotor-balance',
    source: 'API-670',
  },
  'dry-gas-seal-failure': {
    id: 'dry-gas-seal-failure',
    applies: 'centrifugal',
    name: 'Dry-Gas Seal Failure',
    primarySensors: ['seal_dp', 'vibration_rms'],
    alertText: 'Seal ΔP drop > 10 psi',
    dangerText: 'Rapid leak — isolate station',
    prescription: 'dry-gas-seal-replacement',
    source: 'solar',
    note: 'Seal replacement requires station isolation per Solar service bulletin.',
  },
};

export const FAILURE_MODE_LIST: FailureMode[] = Object.values(FAILURE_MODES);
