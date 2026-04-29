/**
 * Refinery 3D digital-twin layout (PRISM Digital Twin & Closed-Loop
 * Execution feature). Renders ~280 components across ~20 process units
 * arranged on a worst-case-complexity refinery plot plan.
 *
 * Coordinate system (right-handed, Y up, units = meters at 1:1 plot
 * scale):
 *   - X axis runs west → east
 *   - Z axis runs north → south
 *   - Y axis is height
 *
 * Every record carries `cogniteNodeId` pointing at one of the
 * digital-twin equipment-class nodes added to `cdfMap/data.ts`.
 *
 * Telemetry envelopes are deterministic (mulberry32) so reloads are
 * stable.
 */

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32) — same shape as other intelligence prototypes
// ---------------------------------------------------------------------------
function mulberry32(seed: number) {
  let t = seed >>> 0;
  return function rand() {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(0xdeed7e1);
const rng = () => rand();
const between = (a: number, b: number) => a + rng() * (b - a);
const round = (n: number, p = 2) => Math.round(n * 10 ** p) / 10 ** p;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export type EquipmentKind =
  | 'tower'        // tall vertical cylinder (towers / columns)
  | 'drum'         // horizontal cylinder
  | 'reactor'      // tall thick vertical (slightly different proportions)
  | 'exchanger'    // small clustered box
  | 'fired-heater' // wide square stack with flue stack
  | 'tank-vert'    // short wide cylinder (storage tank)
  | 'tank-sphere'  // sphere
  | 'pump'         // small low box
  | 'compressor'   // medium box on skid
  | 'cooling-cell' // box with fan disc on top
  | 'flare'        // very tall thin tower w/ tip
  | 'building'     // generic box (control / lab)
  | 'pipe-rack'    // long thin box
  | 'stack'        // tall thin cylinder (chimney / SRU stack)
  | 'analyzer'     // small instrument cabinet
  | 'electrical'   // transformer / MCC / generator block
  | 'misc';

export type SubsystemId =
  | 'CDU' | 'VDU' | 'Coker' | 'FCC' | 'HCR' | 'CCR' | 'NHT' | 'DHT' | 'GHT'
  | 'Alky' | 'Iso' | 'SRU' | 'Amine' | 'SWS' | 'H2' | 'Cogen' | 'Tank'
  | 'Marine' | 'Rack' | 'Flare' | 'WW' | 'CT' | 'Elec' | 'Air' | 'N2' | 'FW'
  | 'Ctrl' | 'Lab';

export type LayerId = 'process' | 'utilities' | 'storage' | 'pipe-rack' | 'lighting';

export interface Equipment {
  id: string;
  cogniteNodeId: string;       // join key into cdfMap/data.ts (digital-twin cluster)
  label: string;
  kind: EquipmentKind;
  subsystem: SubsystemId;
  subsystemLabel: string;
  layer: LayerId;
  // Position (center of footprint) in meters.
  x: number; y: number; z: number;
  // Bounding-box dimensions in meters (width=X, height=Y, depth=Z).
  // For cylinder primitives w === d are radii*2.
  w: number; h: number; d: number;
  color: string;
  kpiTags: string[];           // canonical telemetry signal types
  // Telemetry envelope used by the live side panel.
  envelope: {
    temperature?: { min: number; max: number; unit: string };
    pressure?:    { min: number; max: number; unit: string };
    vibration?:   { min: number; max: number; unit: string };
    flow?:        { min: number; max: number; unit: string };
  };
}

export interface SubsystemBlock {
  id: SubsystemId;
  label: string;
  color: string;
  bbox: { x0: number; z0: number; x1: number; z1: number };
}

export interface RefineryLayout {
  /** Plot extents (m). */
  extent: { x0: number; z0: number; x1: number; z1: number };
  subsystems: SubsystemBlock[];
  equipment: Equipment[];
}

// ---------------------------------------------------------------------------
// Subsystem blocks (rough plot-plan footprints)
// Plot extents: 540m east-west × 360m north-south.
// ---------------------------------------------------------------------------
const SUBSYSTEMS: SubsystemBlock[] = [
  { id: 'CDU',   label: 'Crude Distillation',     color: '#22d3ee', bbox: { x0: -260, z0:  -60, x1: -180, z1:   30 } },
  { id: 'VDU',   label: 'Vacuum Distillation',    color: '#06b6d4', bbox: { x0: -180, z0:  -60, x1: -130, z1:   30 } },
  { id: 'Coker', label: 'Delayed Coker',          color: '#f97316', bbox: { x0: -130, z0:  -60, x1:  -70, z1:   30 } },
  { id: 'FCC',   label: 'FCC',                    color: '#ef4444', bbox: { x0:  -70, z0:  -60, x1:    0, z1:   30 } },
  { id: 'HCR',   label: 'Hydrocracker',           color: '#a855f7', bbox: { x0:    0, z0:  -60, x1:   60, z1:   30 } },
  { id: 'CCR',   label: 'Catalytic Reformer',     color: '#8b5cf6', bbox: { x0:   60, z0:  -60, x1:  120, z1:   30 } },
  { id: 'NHT',   label: 'Naphtha HT',             color: '#84cc16', bbox: { x0:  120, z0:  -60, x1:  170, z1:  -10 } },
  { id: 'DHT',   label: 'Distillate HT',          color: '#65a30d', bbox: { x0:  120, z0:  -10, x1:  170, z1:   30 } },
  { id: 'GHT',   label: 'FCC Gasoline HT',        color: '#16a34a', bbox: { x0:  170, z0:  -60, x1:  220, z1:   30 } },
  { id: 'Alky',  label: 'Alkylation',             color: '#db2777', bbox: { x0:  220, z0:  -60, x1:  260, z1:   30 } },
  { id: 'Iso',   label: 'Isomerization',          color: '#e11d48', bbox: { x0:  260, z0:  -60, x1:  300, z1:   30 } },
  { id: 'SRU',   label: 'Sulfur Recovery',        color: '#f59e0b', bbox: { x0:  140, z0:   60, x1:  220, z1:  120 } },
  { id: 'Amine', label: 'Amine Treating',         color: '#fbbf24', bbox: { x0:  220, z0:   60, x1:  280, z1:  120 } },
  { id: 'SWS',   label: 'Sour Water Stripper',    color: '#facc15', bbox: { x0:  280, z0:   60, x1:  320, z1:  120 } },
  { id: 'H2',    label: 'Hydrogen Plant (SMR)',   color: '#14b8a6', bbox: { x0:    0, z0:   60, x1:   80, z1:  140 } },
  { id: 'Cogen', label: 'Cogen / Steam',          color: '#0ea5e9', bbox: { x0:   80, z0:   60, x1:  140, z1:  140 } },
  { id: 'Tank',  label: 'Tank Farm',              color: '#94a3b8', bbox: { x0: -260, z0:   60, x1:    0, z1:  170 } },
  { id: 'Marine',label: 'Marine Dock',            color: '#0284c7', bbox: { x0: -260, z0:  170, x1: -160, z1:  220 } },
  { id: 'Rack',  label: 'Truck/Rail Racks',       color: '#7dd3fc', bbox: { x0: -160, z0:  170, x1:  -40, z1:  220 } },
  { id: 'Flare', label: 'Flare',                  color: '#f43f5e', bbox: { x0:  240, z0:  150, x1:  320, z1:  220 } },
  { id: 'WW',    label: 'Wastewater',             color: '#71717a', bbox: { x0:  -40, z0:  170, x1:   40, z1:  220 } },
  { id: 'CT',    label: 'Cooling Towers',         color: '#38bdf8', bbox: { x0:   40, z0:  150, x1:  160, z1:  220 } },
  { id: 'Elec',  label: 'Substation',             color: '#fde68a', bbox: { x0:  160, z0:  150, x1:  240, z1:  220 } },
  { id: 'Air',   label: 'Air Compressor House',   color: '#bae6fd', bbox: { x0: -260, z0:   30, x1: -210, z1:   60 } },
  { id: 'N2',    label: 'Nitrogen Plant',         color: '#bfdbfe', bbox: { x0: -210, z0:   30, x1: -180, z1:   60 } },
  { id: 'FW',    label: 'Fire Water',             color: '#fca5a5', bbox: { x0: -180, z0:   30, x1: -130, z1:   60 } },
  { id: 'Ctrl',  label: 'Control Building',       color: '#cbd5e1', bbox: { x0: -130, z0:   30, x1:  -70, z1:   60 } },
  { id: 'Lab',   label: 'Lab',                    color: '#e2e8f0', bbox: { x0:  -70, z0:   30, x1:  -40, z1:   60 } },
];

// ---------------------------------------------------------------------------
// Color palette per kind. Subsystem block tint takes priority on the floor.
// ---------------------------------------------------------------------------
const KIND_COLOR: Record<EquipmentKind, string> = {
  'tower':       '#7dd3fc',
  'drum':        '#a5b4fc',
  'reactor':     '#c084fc',
  'exchanger':   '#34d399',
  'fired-heater':'#f97316',
  'tank-vert':   '#94a3b8',
  'tank-sphere': '#cbd5e1',
  'pump':        '#fbbf24',
  'compressor':  '#fb7185',
  'cooling-cell':'#38bdf8',
  'flare':       '#f43f5e',
  'building':    '#e2e8f0',
  'pipe-rack':   '#475569',
  'stack':       '#9ca3af',
  'analyzer':    '#fde047',
  'electrical':  '#facc15',
  'misc':        '#64748b',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
let counter = 1;
function id(prefix: string) {
  const n = counter++;
  return `${prefix}-${n.toString().padStart(3, '0')}`;
}

function envelope(opts: {
  t?: [number, number, string];
  p?: [number, number, string];
  v?: [number, number, string];
  f?: [number, number, string];
}): Equipment['envelope'] {
  const e: Equipment['envelope'] = {};
  if (opts.t) e.temperature = { min: opts.t[0], max: opts.t[1], unit: opts.t[2] };
  if (opts.p) e.pressure    = { min: opts.p[0], max: opts.p[1], unit: opts.p[2] };
  if (opts.v) e.vibration   = { min: opts.v[0], max: opts.v[1], unit: opts.v[2] };
  if (opts.f) e.flow        = { min: opts.f[0], max: opts.f[1], unit: opts.f[2] };
  return e;
}

function add(
  list: Equipment[],
  partial: Omit<Equipment, 'id' | 'subsystemLabel' | 'color'> & { color?: string },
  prefix: string,
) {
  const sub = SUBSYSTEMS.find((s) => s.id === partial.subsystem)!;
  list.push({
    ...partial,
    id: id(prefix),
    subsystemLabel: sub.label,
    color: partial.color ?? KIND_COLOR[partial.kind],
    x: round(partial.x, 1),
    y: round(partial.y, 1),
    z: round(partial.z, 1),
    w: round(partial.w, 1),
    h: round(partial.h, 1),
    d: round(partial.d, 1),
  });
}

// ---------------------------------------------------------------------------
// Equipment placement
// ---------------------------------------------------------------------------
function buildEquipment(): Equipment[] {
  const out: Equipment[] = [];

  // ── CDU ──────────────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.cdu.atm-tower',
    label: 'CDU-T1 Atmospheric Tower',
    kind: 'tower', subsystem: 'CDU', layer: 'process',
    x: -240, y: 0, z: -10, w: 8, h: 52, d: 8,
    kpiTags: ['T tray×30', 'P top/bot', 'F draws'],
    envelope: envelope({ t: [185, 360, '°C'], p: [1.5, 2.4, 'bar'], f: [180, 260, 'kbpd'] }),
  }, 'CDU');
  add(out, {
    cogniteNodeId: 'dt.cdu.preflash',
    label: 'CDU Pre-flash Drum',
    kind: 'drum', subsystem: 'CDU', layer: 'process',
    x: -250, y: 4, z: 12, w: 12, h: 4, d: 4,
    kpiTags: ['T', 'P', 'L', 'F'],
    envelope: envelope({ t: [200, 240, '°C'], p: [4, 6, 'bar'], f: [190, 220, 'kbpd'] }),
  }, 'CDU');
  add(out, {
    cogniteNodeId: 'dt.cdu.overhead-drum',
    label: 'CDU Overhead Drum',
    kind: 'drum', subsystem: 'CDU', layer: 'process',
    x: -226, y: 3, z: 12, w: 10, h: 3.5, d: 3.5,
    kpiTags: ['T', 'P', 'L', 'F reflux'],
    envelope: envelope({ t: [38, 65, '°C'], p: [1.4, 1.9, 'bar'], f: [50, 90, 'kbpd'] }),
  }, 'CDU');
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.cdu.side-stripper',
      label: `CDU Side Stripper ${i + 1}`,
      kind: 'tower', subsystem: 'CDU', layer: 'process',
      x: -230 + i * 4, y: 0, z: -10, w: 2.4, h: 16, d: 2.4,
      kpiTags: ['T', 'P', 'L'],
      envelope: envelope({ t: [170, 320, '°C'], p: [1.3, 2.0, 'bar'], f: [10, 60, 'kbpd'] }),
    }, 'CDU');
  }
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.cdu.charge-pump',
      label: `CDU Charge Pump P-101${String.fromCharCode(65 + i)}`,
      kind: 'pump', subsystem: 'CDU', layer: 'process',
      x: -255 + i * 3, y: 0.5, z: 22, w: 2.6, h: 1.5, d: 1.6,
      kpiTags: ['F', 'ΔP', 'V', 'kW', 'bearing T'],
      envelope: envelope({ t: [40, 95, '°C'], p: [12, 22, 'bar'], v: [0.1, 0.6, 'ips'], f: [55, 75, 'kbpd'] }),
    }, 'CDU');
  }
  // Preheat exchanger train
  for (let i = 0; i < 12; i++) {
    add(out, {
      cogniteNodeId: 'dt.cdu.preheat-exchanger',
      label: `CDU Preheat E-1${String(i + 1).padStart(2, '0')}`,
      kind: 'exchanger', subsystem: 'CDU', layer: 'process',
      x: -255 + (i % 4) * 4, y: 1, z: -45 + Math.floor(i / 4) * 4, w: 3, h: 2, d: 6,
      kpiTags: ['T in/out', 'ΔP'],
      envelope: envelope({ t: [80, 320, '°C'], p: [3, 18, 'bar'], f: [60, 220, 'kbpd'] }),
    }, 'CDU');
  }
  add(out, {
    cogniteNodeId: 'dt.cdu.desalter',
    label: 'CDU Desalter',
    kind: 'drum', subsystem: 'CDU', layer: 'process',
    x: -220, y: 4, z: -45, w: 14, h: 5, d: 5,
    kpiTags: ['T', 'salt', 'ΔP', 'mix-valve'],
    envelope: envelope({ t: [120, 145, '°C'], p: [10, 15, 'bar'], f: [180, 220, 'kbpd'] }),
  }, 'CDU');
  add(out, {
    cogniteNodeId: 'dt.cdu.fired-heater',
    label: 'CDU Atmospheric Heater H-101',
    kind: 'fired-heater', subsystem: 'CDU', layer: 'process',
    x: -200, y: 0, z: -25, w: 14, h: 24, d: 14,
    kpiTags: ['Pass T', 'firebox T', 'fuel F', 'O₂', 'COT'],
    envelope: envelope({ t: [330, 380, '°C'], p: [3, 6, 'bar'], f: [180, 260, 'kbpd'] }),
  }, 'CDU');
  add(out, {
    cogniteNodeId: 'dt.cdu.analyzer',
    label: 'CDU Crude Stream Analyzer',
    kind: 'analyzer', subsystem: 'CDU', layer: 'process',
    x: -240, y: 0.6, z: 24, w: 1.5, h: 1.8, d: 1.5,
    kpiTags: ['A density', 'A sulfur', 'A BS&W'],
    envelope: envelope({ t: [25, 35, '°C']  }),
  }, 'CDU');

  // ── VDU ──────────────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.vdu.vac-tower',
    label: 'VDU-T2 Vacuum Tower',
    kind: 'tower', subsystem: 'VDU', layer: 'process',
    x: -160, y: 0, z: -10, w: 12, h: 46, d: 12,
    kpiTags: ['T trays', 'P (vac)', 'F'],
    envelope: envelope({ t: [180, 410, '°C'], p: [0.02, 0.08, 'bar'], f: [80, 130, 'kbpd'] }),
  }, 'VDU');
  add(out, {
    cogniteNodeId: 'dt.vdu.fired-heater',
    label: 'VDU Heater H-201',
    kind: 'fired-heater', subsystem: 'VDU', layer: 'process',
    x: -145, y: 0, z: -30, w: 12, h: 22, d: 12,
    kpiTags: ['Pass T', 'firebox T', 'O₂'],
    envelope: envelope({ t: [380, 420, '°C'], p: [2, 5, 'bar'], f: [80, 130, 'kbpd'] }),
  }, 'VDU');
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.vdu.ejector',
      label: `VDU Ejector Train ${i + 1}`,
      kind: 'misc', subsystem: 'VDU', layer: 'process',
      x: -155 + i * 6, y: 1, z: 18, w: 4, h: 6, d: 3,
      kpiTags: ['Steam F', 'T', 'P', 'condensate L'],
      envelope: envelope({ t: [90, 140, '°C'], p: [0.05, 0.3, 'bar'], f: [4, 8, 't/h'] }),
    }, 'VDU');
  }
  add(out, {
    cogniteNodeId: 'dt.vdu.hot-well',
    label: 'VDU Hot Well',
    kind: 'drum', subsystem: 'VDU', layer: 'process',
    x: -150, y: 2.5, z: 24, w: 8, h: 3, d: 3,
    kpiTags: ['L', 'T', 'P'],
    envelope: envelope({ t: [60, 90, '°C'], p: [0.05, 0.2, 'bar'] }),
  }, 'VDU');
  for (let i = 0; i < 3; i++) {
    add(out, {
      cogniteNodeId: 'dt.vdu.gas-oil-pump',
      label: `VDU Gas-Oil Pump P-201${String.fromCharCode(65 + i)}`,
      kind: 'pump', subsystem: 'VDU', layer: 'process',
      x: -170 + i * 3, y: 0.5, z: 24, w: 2.4, h: 1.5, d: 1.6,
      kpiTags: ['F', 'ΔP', 'V'],
      envelope: envelope({ t: [200, 360, '°C'], p: [3, 12, 'bar'], v: [0.1, 0.6, 'ips'], f: [10, 40, 'kbpd'] }),
    }, 'VDU');
  }

  // ── Coker ────────────────────────────────────────────────────────────
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.coker.drum',
      label: `Coker Drum D-30${i + 1}`,
      kind: 'reactor', subsystem: 'Coker', layer: 'process',
      x: -120 + (i % 2) * 12, y: 0, z: -25 + Math.floor(i / 2) * 22, w: 8, h: 36, d: 8,
      kpiTags: ['T skin', 'P', 'switch H', 'fill'],
      envelope: envelope({ t: [430, 510, '°C'], p: [2, 4, 'bar'] }),
    }, 'Coker');
  }
  add(out, {
    cogniteNodeId: 'dt.coker.fractionator',
    label: 'Coker Fractionator',
    kind: 'tower', subsystem: 'Coker', layer: 'process',
    x: -85, y: 0, z: -10, w: 8, h: 38, d: 8,
    kpiTags: ['Tray T', 'P', 'F'],
    envelope: envelope({ t: [120, 380, '°C'], p: [1.4, 2.0, 'bar'] }),
  }, 'Coker');
  add(out, {
    cogniteNodeId: 'dt.coker.fired-heater',
    label: 'Coker Heater H-301',
    kind: 'fired-heater', subsystem: 'Coker', layer: 'process',
    x: -100, y: 0, z: 18, w: 12, h: 22, d: 12,
    kpiTags: ['Pass T', 'COT', 'fuel F'],
    envelope: envelope({ t: [450, 510, '°C'], p: [2, 4, 'bar'] }),
  }, 'Coker');
  add(out, {
    cogniteNodeId: 'dt.coker.wet-gas-comp',
    label: 'Coker Wet-Gas Compressor',
    kind: 'compressor', subsystem: 'Coker', layer: 'process',
    x: -75, y: 1, z: 18, w: 8, h: 4, d: 4,
    kpiTags: ['Stage P', 'T', 'F', 'V', 'rod drop'],
    envelope: envelope({ t: [40, 95, '°C'], p: [3, 18, 'bar'], v: [0.2, 0.9, 'ips'], f: [20, 35, 'MMSCFD'] }),
  }, 'Coker');
  add(out, {
    cogniteNodeId: 'dt.coker.quench-drum',
    label: 'Coker Quench / Blowdown Drum',
    kind: 'drum', subsystem: 'Coker', layer: 'process',
    x: -110, y: 3, z: 22, w: 10, h: 4, d: 4,
    kpiTags: ['T', 'P', 'L'],
    envelope: envelope({ t: [60, 110, '°C'], p: [0.3, 0.7, 'bar'] }),
  }, 'Coker');

  // ── FCC ──────────────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.fcc.reactor',
    label: 'FCC Reactor + Riser',
    kind: 'reactor', subsystem: 'FCC', layer: 'process',
    x: -45, y: 0, z: -20, w: 12, h: 50, d: 12,
    kpiTags: ['T riser', 'P', 'ΔP cyc'],
    envelope: envelope({ t: [510, 560, '°C'], p: [1.6, 2.6, 'bar'] }),
  }, 'FCC');
  add(out, {
    cogniteNodeId: 'dt.fcc.regenerator',
    label: 'FCC Regenerator',
    kind: 'reactor', subsystem: 'FCC', layer: 'process',
    x: -30, y: 0, z: -20, w: 16, h: 48, d: 16,
    kpiTags: ['Bed T', 'P', 'O₂', 'CO'],
    envelope: envelope({ t: [680, 760, '°C'], p: [1.8, 2.8, 'bar'] }),
  }, 'FCC');
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.fcc.slide-valve',
      label: `FCC Slide Valve V-40${i + 1}`,
      kind: 'misc', subsystem: 'FCC', layer: 'process',
      x: -38, y: 8 + i * 4, z: -10, w: 2, h: 2, d: 2,
      kpiTags: ['H', 'ΔP', 'T'],
      envelope: envelope({ t: [550, 720, '°C'], p: [1.5, 3.0, 'bar'] }),
    }, 'FCC');
  }
  add(out, {
    cogniteNodeId: 'dt.fcc.wgc',
    label: 'FCC Wet-Gas Compressor',
    kind: 'compressor', subsystem: 'FCC', layer: 'process',
    x: -55, y: 1, z: 18, w: 10, h: 5, d: 5,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [40, 95, '°C'], p: [3, 22, 'bar'], v: [0.15, 0.6, 'ips'], f: [50, 90, 'MMSCFD'] }),
  }, 'FCC');
  add(out, {
    cogniteNodeId: 'dt.fcc.fractionator',
    label: 'FCC Main Fractionator',
    kind: 'tower', subsystem: 'FCC', layer: 'process',
    x: -10, y: 0, z: -20, w: 10, h: 42, d: 10,
    kpiTags: ['Tray T', 'P', 'F draws'],
    envelope: envelope({ t: [80, 360, '°C'], p: [1.4, 2.0, 'bar'] }),
  }, 'FCC');
  add(out, {
    cogniteNodeId: 'dt.fcc.air-blower',
    label: 'FCC Air Blower',
    kind: 'compressor', subsystem: 'FCC', layer: 'process',
    x: -10, y: 1, z: 18, w: 10, h: 5, d: 5,
    kpiTags: ['F', 'P', 'kW', 'V'],
    envelope: envelope({ t: [180, 240, '°C'], p: [2, 3.5, 'bar'], v: [0.1, 0.5, 'ips'], f: [180, 260, 'kacfm'] }),
  }, 'FCC');
  add(out, {
    cogniteNodeId: 'dt.fcc.co-boiler',
    label: 'FCC CO Boiler / Stack',
    kind: 'stack', subsystem: 'FCC', layer: 'process',
    x: -25, y: 0, z: 22, w: 6, h: 40, d: 6,
    kpiTags: ['T', 'P', 'O₂', 'NOx', 'opacity'],
    envelope: envelope({ t: [320, 420, '°C'], p: [1.0, 1.1, 'bar'] }),
  }, 'FCC');

  // ── HCR ──────────────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.hcr.reactor',
    label: 'HCR Reactor 1st Stage',
    kind: 'reactor', subsystem: 'HCR', layer: 'process',
    x: 12, y: 0, z: -20, w: 9, h: 38, d: 9,
    kpiTags: ['Bed T', 'ΔP', 'P', 'H₂ F'],
    envelope: envelope({ t: [320, 420, '°C'], p: [120, 165, 'bar'] }),
  }, 'HCR');
  add(out, {
    cogniteNodeId: 'dt.hcr.reactor',
    label: 'HCR Reactor 2nd Stage',
    kind: 'reactor', subsystem: 'HCR', layer: 'process',
    x: 28, y: 0, z: -20, w: 9, h: 38, d: 9,
    kpiTags: ['Bed T', 'ΔP', 'P'],
    envelope: envelope({ t: [320, 420, '°C'], p: [110, 150, 'bar'] }),
  }, 'HCR');
  add(out, {
    cogniteNodeId: 'dt.hcr.hp-sep',
    label: 'HCR HP Separator',
    kind: 'drum', subsystem: 'HCR', layer: 'process',
    x: 18, y: 4, z: 4, w: 14, h: 5, d: 5,
    kpiTags: ['T', 'P', 'L'],
    envelope: envelope({ t: [60, 90, '°C'], p: [120, 160, 'bar'] }),
  }, 'HCR');
  add(out, {
    cogniteNodeId: 'dt.hcr.recycle-comp',
    label: 'HCR Recycle Gas Compressor',
    kind: 'compressor', subsystem: 'HCR', layer: 'process',
    x: 36, y: 1, z: 4, w: 10, h: 5, d: 5,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [40, 95, '°C'], p: [120, 160, 'bar'], v: [0.1, 0.6, 'ips'] }),
  }, 'HCR');
  add(out, {
    cogniteNodeId: 'dt.hcr.makeup-h2-comp',
    label: 'HCR Make-up H₂ Compressor',
    kind: 'compressor', subsystem: 'HCR', layer: 'process',
    x: 50, y: 1, z: 4, w: 10, h: 4, d: 4,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [40, 95, '°C'], p: [22, 165, 'bar'], v: [0.2, 0.9, 'ips'] }),
  }, 'HCR');
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.hcr.charge-pump',
      label: `HCR Charge Pump P-50${i + 1}`,
      kind: 'pump', subsystem: 'HCR', layer: 'process',
      x: 4 + i * 3, y: 0.5, z: 18, w: 2.4, h: 1.6, d: 1.8,
      kpiTags: ['F', 'ΔP', 'V'],
      envelope: envelope({ t: [40, 90, '°C'], p: [120, 160, 'bar'], v: [0.1, 0.5, 'ips'], f: [25, 50, 'kbpd'] }),
    }, 'HCR');
  }
  add(out, {
    cogniteNodeId: 'dt.hcr.fired-heater',
    label: 'HCR Heater H-501',
    kind: 'fired-heater', subsystem: 'HCR', layer: 'process',
    x: 22, y: 0, z: 22, w: 12, h: 22, d: 12,
    kpiTags: ['Pass T', 'firebox T'],
    envelope: envelope({ t: [380, 430, '°C'], p: [120, 160, 'bar'] }),
  }, 'HCR');
  add(out, {
    cogniteNodeId: 'dt.hcr.fractionator',
    label: 'HCR Product Fractionator',
    kind: 'tower', subsystem: 'HCR', layer: 'process',
    x: 50, y: 0, z: -20, w: 8, h: 36, d: 8,
    kpiTags: ['Tray T', 'P', 'F'],
    envelope: envelope({ t: [80, 360, '°C'], p: [1.4, 2.2, 'bar'] }),
  }, 'HCR');

  // ── CCR ──────────────────────────────────────────────────────────────
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.ccr.reactor',
      label: `CCR Reactor R-60${i + 1}`,
      kind: 'reactor', subsystem: 'CCR', layer: 'process',
      x: 70 + i * 9, y: 0, z: -20, w: 6, h: 28 + i * 2, d: 6,
      kpiTags: ['Bed T', 'ΔP', 'F'],
      envelope: envelope({ t: [490, 540, '°C'], p: [3, 6, 'bar'] }),
    }, 'CCR');
  }
  add(out, {
    cogniteNodeId: 'dt.ccr.regenerator',
    label: 'CCR Catalyst Regenerator',
    kind: 'reactor', subsystem: 'CCR', layer: 'process',
    x: 110, y: 0, z: -20, w: 8, h: 32, d: 8,
    kpiTags: ['T', 'P', 'O₂', 'Cl₂'],
    envelope: envelope({ t: [480, 540, '°C'], p: [3, 5, 'bar'] }),
  }, 'CCR');
  add(out, {
    cogniteNodeId: 'dt.ccr.recycle-comp',
    label: 'CCR Recycle Compressor',
    kind: 'compressor', subsystem: 'CCR', layer: 'process',
    x: 90, y: 1, z: 4, w: 10, h: 4, d: 4,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [40, 110, '°C'], p: [3, 7, 'bar'], v: [0.1, 0.5, 'ips'] }),
  }, 'CCR');
  add(out, {
    cogniteNodeId: 'dt.ccr.fired-heater',
    label: 'CCR Heater H-601',
    kind: 'fired-heater', subsystem: 'CCR', layer: 'process',
    x: 95, y: 0, z: 20, w: 12, h: 22, d: 12,
    kpiTags: ['Pass T', 'COT'],
    envelope: envelope({ t: [510, 540, '°C'], p: [3, 6, 'bar'] }),
  }, 'CCR');
  add(out, {
    cogniteNodeId: 'dt.ccr.stabilizer',
    label: 'CCR Stabilizer',
    kind: 'tower', subsystem: 'CCR', layer: 'process',
    x: 75, y: 0, z: 20, w: 6, h: 28, d: 6,
    kpiTags: ['Tray T', 'P', 'F'],
    envelope: envelope({ t: [80, 240, '°C'], p: [10, 18, 'bar'] }),
  }, 'CCR');

  // ── NHT ──────────────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.nht.reactor',
    label: 'NHT Reactor',
    kind: 'reactor', subsystem: 'NHT', layer: 'process',
    x: 135, y: 0, z: -40, w: 6, h: 24, d: 6,
    kpiTags: ['Bed T', 'ΔP', 'P'],
    envelope: envelope({ t: [280, 360, '°C'], p: [25, 45, 'bar'] }),
  }, 'NHT');
  add(out, {
    cogniteNodeId: 'dt.nht.recycle-comp',
    label: 'NHT Recycle Compressor',
    kind: 'compressor', subsystem: 'NHT', layer: 'process',
    x: 150, y: 1, z: -40, w: 8, h: 4, d: 4,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [40, 90, '°C'], p: [25, 45, 'bar'], v: [0.1, 0.6, 'ips'] }),
  }, 'NHT');
  add(out, {
    cogniteNodeId: 'dt.nht.fired-heater',
    label: 'NHT Heater H-701',
    kind: 'fired-heater', subsystem: 'NHT', layer: 'process',
    x: 160, y: 0, z: -25, w: 8, h: 18, d: 8,
    kpiTags: ['Pass T', 'firebox T'],
    envelope: envelope({ t: [320, 380, '°C'], p: [25, 45, 'bar'] }),
  }, 'NHT');

  // ── DHT ──────────────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.dht.reactor',
    label: 'DHT Reactor',
    kind: 'reactor', subsystem: 'DHT', layer: 'process',
    x: 135, y: 0, z: 12, w: 7, h: 28, d: 7,
    kpiTags: ['Bed T', 'ΔP', 'P'],
    envelope: envelope({ t: [320, 380, '°C'], p: [60, 90, 'bar'] }),
  }, 'DHT');
  add(out, {
    cogniteNodeId: 'dt.dht.makeup-h2-comp',
    label: 'DHT Make-up H₂ Compressor',
    kind: 'compressor', subsystem: 'DHT', layer: 'process',
    x: 150, y: 1, z: 12, w: 8, h: 4, d: 4,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [40, 95, '°C'], p: [22, 95, 'bar'], v: [0.2, 0.9, 'ips'] }),
  }, 'DHT');
  add(out, {
    cogniteNodeId: 'dt.dht.fired-heater',
    label: 'DHT Heater H-801',
    kind: 'fired-heater', subsystem: 'DHT', layer: 'process',
    x: 160, y: 0, z: 24, w: 8, h: 18, d: 8,
    kpiTags: ['Pass T', 'firebox T'],
    envelope: envelope({ t: [320, 380, '°C'], p: [60, 90, 'bar'] }),
  }, 'DHT');
  add(out, {
    cogniteNodeId: 'dt.dht.sulfur-analyzer',
    label: 'DHT Product Sulfur Analyzer',
    kind: 'analyzer', subsystem: 'DHT', layer: 'process',
    x: 145, y: 0.6, z: 24, w: 1.4, h: 1.8, d: 1.4,
    kpiTags: ['A ppm S'],
    envelope: envelope({ t: [25, 35, '°C'] }),
  }, 'DHT');

  // ── GHT ──────────────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.ght.reactor',
    label: 'GHT Selectfining Reactor',
    kind: 'reactor', subsystem: 'GHT', layer: 'process',
    x: 185, y: 0, z: -20, w: 7, h: 26, d: 7,
    kpiTags: ['Bed T', 'ΔP', 'P'],
    envelope: envelope({ t: [260, 340, '°C'], p: [20, 40, 'bar'] }),
  }, 'GHT');
  add(out, {
    cogniteNodeId: 'dt.ght.recycle-comp',
    label: 'GHT Recycle Compressor',
    kind: 'compressor', subsystem: 'GHT', layer: 'process',
    x: 200, y: 1, z: -20, w: 8, h: 4, d: 4,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [40, 95, '°C'], p: [20, 40, 'bar'], v: [0.1, 0.6, 'ips'] }),
  }, 'GHT');

  // ── Alky ─────────────────────────────────────────────────────────────
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.alky.reactor',
      label: `Alky Reactor / Contactor ${i + 1}`,
      kind: 'reactor', subsystem: 'Alky', layer: 'process',
      x: 230 + i * 8, y: 0, z: -20, w: 6, h: 22, d: 6,
      kpiTags: ['T', 'P', 'mix-H', 'F'],
      envelope: envelope({ t: [10, 35, '°C'], p: [4, 8, 'bar'] }),
    }, 'Alky');
  }
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.alky.acid-settler',
      label: `Alky Acid Settler ${i + 1}`,
      kind: 'drum', subsystem: 'Alky', layer: 'process',
      x: 235 + i * 8, y: 3, z: 0, w: 8, h: 3, d: 3,
      kpiTags: ['L', 'T', 'P'],
      envelope: envelope({ t: [10, 35, '°C'], p: [4, 8, 'bar'] }),
    }, 'Alky');
  }
  add(out, {
    cogniteNodeId: 'dt.alky.depropanizer',
    label: 'Alky Depropanizer',
    kind: 'tower', subsystem: 'Alky', layer: 'process',
    x: 250, y: 0, z: 18, w: 7, h: 32, d: 7,
    kpiTags: ['Tray T', 'P', 'F'],
    envelope: envelope({ t: [40, 110, '°C'], p: [16, 22, 'bar'] }),
  }, 'Alky');
  add(out, {
    cogniteNodeId: 'dt.alky.refrig-comp',
    label: 'Alky Refrigeration Compressor',
    kind: 'compressor', subsystem: 'Alky', layer: 'process',
    x: 230, y: 1, z: 18, w: 10, h: 4, d: 4,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [-30, 40, '°C'], p: [1.5, 12, 'bar'], v: [0.1, 0.5, 'ips'] }),
  }, 'Alky');

  // ── Iso ──────────────────────────────────────────────────────────────
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.iso.reactor',
      label: `Iso Reactor R-100${i + 1}`,
      kind: 'reactor', subsystem: 'Iso', layer: 'process',
      x: 270 + i * 8, y: 0, z: -20, w: 5, h: 22, d: 5,
      kpiTags: ['Bed T', 'ΔP', 'P'],
      envelope: envelope({ t: [120, 180, '°C'], p: [25, 35, 'bar'] }),
    }, 'Iso');
  }
  add(out, {
    cogniteNodeId: 'dt.iso.deisohex',
    label: 'Iso Deisohexanizer',
    kind: 'tower', subsystem: 'Iso', layer: 'process',
    x: 275, y: 0, z: 18, w: 6, h: 30, d: 6,
    kpiTags: ['Tray T', 'P'],
    envelope: envelope({ t: [60, 140, '°C'], p: [4, 8, 'bar'] }),
  }, 'Iso');

  // ── SRU ──────────────────────────────────────────────────────────────
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.sru.thermal-rxr',
      label: `SRU Thermal Reactor ${i + 1}`,
      kind: 'fired-heater', subsystem: 'SRU', layer: 'process',
      x: 150 + i * 16, y: 0, z: 80, w: 10, h: 16, d: 10,
      kpiTags: ['T (~1100 °C)', 'P', 'F'],
      envelope: envelope({ t: [950, 1180, '°C'], p: [0.2, 0.6, 'bar'] }),
    }, 'SRU');
  }
  for (let i = 0; i < 6; i++) {
    add(out, {
      cogniteNodeId: 'dt.sru.catalytic-bed',
      label: `SRU Catalytic Bed ${i + 1}`,
      kind: 'reactor', subsystem: 'SRU', layer: 'process',
      x: 145 + (i % 3) * 12, y: 0, z: 95 + Math.floor(i / 3) * 8, w: 5, h: 14, d: 5,
      kpiTags: ['Bed T', 'ΔP'],
      envelope: envelope({ t: [220, 320, '°C'], p: [0.2, 0.6, 'bar'] }),
    }, 'SRU');
  }
  for (let i = 0; i < 6; i++) {
    add(out, {
      cogniteNodeId: 'dt.sru.condenser',
      label: `SRU Sulfur Condenser ${i + 1}`,
      kind: 'exchanger', subsystem: 'SRU', layer: 'process',
      x: 152 + (i % 3) * 12, y: 1, z: 110 + Math.floor(i / 3) * 4, w: 4, h: 2, d: 4,
      kpiTags: ['T', 'ΔP', 'condensate L'],
      envelope: envelope({ t: [125, 170, '°C'], p: [0.2, 0.6, 'bar'] }),
    }, 'SRU');
  }
  add(out, {
    cogniteNodeId: 'dt.sru.tgtu-rxr',
    label: 'SRU TGTU Reactor',
    kind: 'reactor', subsystem: 'SRU', layer: 'process',
    x: 200, y: 0, z: 95, w: 6, h: 18, d: 6,
    kpiTags: ['Bed T', 'ΔP'],
    envelope: envelope({ t: [220, 300, '°C'], p: [0.2, 0.5, 'bar'] }),
  }, 'SRU');
  add(out, {
    cogniteNodeId: 'dt.sru.tail-analyzer',
    label: 'SRU Tail-Gas Analyzer',
    kind: 'analyzer', subsystem: 'SRU', layer: 'process',
    x: 210, y: 0.6, z: 110, w: 1.4, h: 1.8, d: 1.4,
    kpiTags: ['A SO₂', 'A H₂S'],
    envelope: envelope({ t: [25, 35, '°C'] }),
  }, 'SRU');

  // ── Amine ────────────────────────────────────────────────────────────
  for (let i = 0; i < 6; i++) {
    add(out, {
      cogniteNodeId: 'dt.amine.absorber',
      label: `Amine Absorber A-1${String(i + 1).padStart(2, '0')}`,
      kind: 'tower', subsystem: 'Amine', layer: 'process',
      x: 230 + (i % 3) * 12, y: 0, z: 80 + Math.floor(i / 3) * 18, w: 4, h: 28, d: 4,
      kpiTags: ['T', 'P', 'F lean/rich', 'ΔP'],
      envelope: envelope({ t: [40, 70, '°C'], p: [4, 60, 'bar'] }),
    }, 'Amine');
  }
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.amine.regenerator',
      label: `Amine Regenerator ${i + 1}`,
      kind: 'tower', subsystem: 'Amine', layer: 'process',
      x: 232 + i * 14, y: 0, z: 110, w: 6, h: 30, d: 6,
      kpiTags: ['Tray T', 'P', 'F reboiler'],
      envelope: envelope({ t: [115, 130, '°C'], p: [1.4, 1.8, 'bar'] }),
    }, 'Amine');
  }
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.amine.exchanger',
      label: `Amine L/R Exchanger ${i + 1}`,
      kind: 'exchanger', subsystem: 'Amine', layer: 'process',
      x: 250 + (i % 2) * 6, y: 1, z: 92 + Math.floor(i / 2) * 6, w: 3, h: 2, d: 5,
      kpiTags: ['T in/out', 'ΔP'],
      envelope: envelope({ t: [40, 110, '°C'], p: [4, 60, 'bar'] }),
    }, 'Amine');
  }
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.amine.flash-drum',
      label: `Amine Flash Drum ${i + 1}`,
      kind: 'drum', subsystem: 'Amine', layer: 'process',
      x: 260 + i * 6, y: 2, z: 105, w: 8, h: 2.5, d: 2.5,
      kpiTags: ['T', 'P', 'L'],
      envelope: envelope({ t: [50, 85, '°C'], p: [4, 8, 'bar'] }),
    }, 'Amine');
  }

  // ── SWS ──────────────────────────────────────────────────────────────
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.sws.column',
      label: `SWS Stripper ${i + 1}`,
      kind: 'tower', subsystem: 'SWS', layer: 'process',
      x: 290 + i * 8, y: 0, z: 80, w: 5, h: 28, d: 5,
      kpiTags: ['Tray T', 'P', 'ΔP'],
      envelope: envelope({ t: [110, 130, '°C'], p: [3, 5, 'bar'] }),
    }, 'SWS');
  }
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.sws.reflux-drum',
      label: `SWS Reflux Drum ${i + 1}`,
      kind: 'drum', subsystem: 'SWS', layer: 'process',
      x: 295 + i * 8, y: 2, z: 105, w: 6, h: 2.5, d: 2.5,
      kpiTags: ['T', 'P', 'L'],
      envelope: envelope({ t: [70, 95, '°C'], p: [2, 4, 'bar'] }),
    }, 'SWS');
  }

  // ── H2 ───────────────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.h2.reformer-furnace',
    label: 'H₂ SMR Reformer Furnace',
    kind: 'fired-heater', subsystem: 'H2', layer: 'process',
    x: 30, y: 0, z: 95, w: 18, h: 26, d: 26,
    kpiTags: ['Tube skin T', 'arch T', 'fuel F', 'O₂'],
    envelope: envelope({ t: [800, 920, '°C'], p: [25, 32, 'bar'] }),
  }, 'H2');
  add(out, {
    cogniteNodeId: 'dt.h2.shift-rxr',
    label: 'H₂ HT Shift Reactor',
    kind: 'reactor', subsystem: 'H2', layer: 'process',
    x: 60, y: 0, z: 88, w: 6, h: 18, d: 6,
    kpiTags: ['Bed T', 'ΔP', 'F'],
    envelope: envelope({ t: [340, 420, '°C'], p: [22, 30, 'bar'] }),
  }, 'H2');
  add(out, {
    cogniteNodeId: 'dt.h2.shift-rxr',
    label: 'H₂ LT Shift Reactor',
    kind: 'reactor', subsystem: 'H2', layer: 'process',
    x: 70, y: 0, z: 88, w: 6, h: 18, d: 6,
    kpiTags: ['Bed T', 'ΔP', 'F'],
    envelope: envelope({ t: [200, 240, '°C'], p: [20, 28, 'bar'] }),
  }, 'H2');
  add(out, {
    cogniteNodeId: 'dt.h2.psa',
    label: 'H₂ PSA Train (4-bed)',
    kind: 'drum', subsystem: 'H2', layer: 'process',
    x: 60, y: 4, z: 110, w: 18, h: 4, d: 4,
    kpiTags: ['P/bed', 'valve H', 'cycle'],
    envelope: envelope({ t: [25, 60, '°C'], p: [18, 28, 'bar'] }),
  }, 'H2');
  add(out, {
    cogniteNodeId: 'dt.h2.feed-comp',
    label: 'H₂ Feed Compressor',
    kind: 'compressor', subsystem: 'H2', layer: 'process',
    x: 30, y: 1, z: 130, w: 12, h: 5, d: 5,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [40, 90, '°C'], p: [4, 28, 'bar'], v: [0.1, 0.5, 'ips'] }),
  }, 'H2');

  // ── Cogen ────────────────────────────────────────────────────────────
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.cogen.hrsg',
      label: `Cogen HRSG ${i + 1}`,
      kind: 'building', subsystem: 'Cogen', layer: 'utilities',
      x: 90 + i * 22, y: 0, z: 90, w: 18, h: 18, d: 14,
      kpiTags: ['Steam F', 'T', 'P', 'BFW F', 'drum L'],
      envelope: envelope({ t: [250, 540, '°C'], p: [40, 105, 'bar'] }),
    }, 'Cogen');
  }
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.cogen.gtg',
      label: `Cogen GTG ${i + 1}`,
      kind: 'building', subsystem: 'Cogen', layer: 'utilities',
      x: 95 + i * 22, y: 0, z: 110, w: 14, h: 8, d: 8,
      kpiTags: ['kW', 'kVAR', 'fuel F', 'T exhaust', 'V'],
      envelope: envelope({ t: [400, 560, '°C'], p: [10, 18, 'bar'], v: [0.1, 0.4, 'ips'] }),
    }, 'Cogen');
  }
  add(out, {
    cogniteNodeId: 'dt.cogen.stg',
    label: 'Cogen Steam Turbine Generator',
    kind: 'building', subsystem: 'Cogen', layer: 'utilities',
    x: 120, y: 0, z: 130, w: 14, h: 6, d: 6,
    kpiTags: ['kW', 'P inlet/exh', 'V', 'bearing T'],
    envelope: envelope({ t: [60, 480, '°C'], p: [4, 100, 'bar'], v: [0.1, 0.5, 'ips'] }),
  }, 'Cogen');
  add(out, {
    cogniteNodeId: 'dt.cogen.boiler',
    label: 'Cogen Package Boiler',
    kind: 'building', subsystem: 'Cogen', layer: 'utilities',
    x: 100, y: 0, z: 130, w: 14, h: 12, d: 10,
    kpiTags: ['Steam F', 'T', 'P', 'fuel F'],
    envelope: envelope({ t: [200, 520, '°C'], p: [40, 105, 'bar'] }),
  }, 'Cogen');
  add(out, {
    cogniteNodeId: 'dt.cogen.deaerator',
    label: 'Cogen Deaerator',
    kind: 'drum', subsystem: 'Cogen', layer: 'utilities',
    x: 84, y: 6, z: 130, w: 10, h: 4, d: 4,
    kpiTags: ['L', 'T', 'P'],
    envelope: envelope({ t: [100, 140, '°C'], p: [1.0, 2.5, 'bar'] }),
  }, 'Cogen');
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.cogen.bfw-pump',
      label: `Cogen BFW Pump P-220${i + 1}`,
      kind: 'pump', subsystem: 'Cogen', layer: 'utilities',
      x: 84 + i * 3, y: 0.5, z: 136, w: 2.4, h: 1.6, d: 1.8,
      kpiTags: ['F', 'ΔP', 'V'],
      envelope: envelope({ t: [110, 145, '°C'], p: [85, 120, 'bar'], v: [0.1, 0.5, 'ips'], f: [80, 140, 't/h'] }),
    }, 'Cogen');
  }

  // ── Tank Farm ────────────────────────────────────────────────────────
  // Crude tanks
  for (let i = 0; i < 6; i++) {
    add(out, {
      cogniteNodeId: 'dt.tank.crude-floating',
      label: `Crude Tank TK-1${String(i + 1).padStart(2, '0')}`,
      kind: 'tank-vert', subsystem: 'Tank', layer: 'storage',
      x: -240 + (i % 3) * 36, y: 0, z: 80 + Math.floor(i / 3) * 30, w: 28, h: 16, d: 28,
      kpiTags: ['L', 'T', 'A density', 'roof H'],
      envelope: envelope({ t: [25, 60, '°C'], p: [1.0, 1.05, 'bar'] }),
    }, 'TK');
  }
  // Intermediate tanks
  for (let i = 0; i < 12; i++) {
    add(out, {
      cogniteNodeId: 'dt.tank.intermediate',
      label: `Intermediate Tank TK-2${String(i + 1).padStart(2, '0')}`,
      kind: 'tank-vert', subsystem: 'Tank', layer: 'storage',
      x: -130 + (i % 4) * 22, y: 0, z: 80 + Math.floor(i / 4) * 25, w: 18, h: 12, d: 18,
      kpiTags: ['L', 'T', 'A'],
      envelope: envelope({ t: [25, 90, '°C'], p: [1.0, 1.05, 'bar'] }),
    }, 'TK');
  }
  // Gasoline tanks
  for (let i = 0; i < 6; i++) {
    add(out, {
      cogniteNodeId: 'dt.tank.gasoline',
      label: `Gasoline Tank TK-3${String(i + 1).padStart(2, '0')}`,
      kind: 'tank-vert', subsystem: 'Tank', layer: 'storage',
      x: -240 + (i % 3) * 22, y: 0, z: 150 + Math.floor(i / 3) * 16, w: 16, h: 12, d: 16,
      kpiTags: ['L', 'T', 'RVP', 'octane'],
      envelope: envelope({ t: [20, 35, '°C'], p: [1.0, 1.05, 'bar'] }),
    }, 'TK');
  }
  // Diesel tanks
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.tank.diesel',
      label: `Diesel Tank TK-4${String(i + 1).padStart(2, '0')}`,
      kind: 'tank-vert', subsystem: 'Tank', layer: 'storage',
      x: -170 + (i % 2) * 22, y: 0, z: 150 + Math.floor(i / 2) * 16, w: 16, h: 12, d: 16,
      kpiTags: ['L', 'T', 'sulfur', 'cetane'],
      envelope: envelope({ t: [20, 45, '°C'], p: [1.0, 1.05, 'bar'] }),
    }, 'TK');
  }
  // Jet tanks
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.tank.jet',
      label: `Jet Tank TK-5${String(i + 1).padStart(2, '0')}`,
      kind: 'tank-vert', subsystem: 'Tank', layer: 'storage',
      x: -120 + i * 18, y: 0, z: 150, w: 14, h: 12, d: 14,
      kpiTags: ['L', 'T', 'freeze pt'],
      envelope: envelope({ t: [10, 30, '°C'], p: [1.0, 1.05, 'bar'] }),
    }, 'TK');
  }
  // Resid tanks
  for (let i = 0; i < 3; i++) {
    add(out, {
      cogniteNodeId: 'dt.tank.resid',
      label: `Resid Tank TK-6${String(i + 1).padStart(2, '0')}`,
      kind: 'tank-vert', subsystem: 'Tank', layer: 'storage',
      x: -50, y: 0, z: 80 + i * 25, w: 18, h: 14, d: 18,
      kpiTags: ['L', 'T', 'jacket steam F'],
      envelope: envelope({ t: [120, 200, '°C'], p: [1.0, 1.1, 'bar'] }),
    }, 'TK');
  }
  // LPG spheres
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.tank.lpg-sphere',
      label: `LPG Sphere TK-7${String(i + 1).padStart(2, '0')}`,
      kind: 'tank-sphere', subsystem: 'Tank', layer: 'storage',
      x: -25 + (i % 2) * 14, y: 8, z: 80 + Math.floor(i / 2) * 25, w: 14, h: 14, d: 14,
      kpiTags: ['L', 'T', 'P'],
      envelope: envelope({ t: [10, 35, '°C'], p: [4, 14, 'bar'] }),
    }, 'TK');
  }
  // Transfer pumps
  for (let i = 0; i < 8; i++) {
    add(out, {
      cogniteNodeId: 'dt.tank.transfer-pump',
      label: `Transfer Pump P-7${String(i + 1).padStart(2, '0')}`,
      kind: 'pump', subsystem: 'Tank', layer: 'storage',
      x: -250 + (i % 4) * 60, y: 0.5, z: 165 + Math.floor(i / 4) * 4, w: 2.4, h: 1.6, d: 1.6,
      kpiTags: ['F', 'ΔP', 'V'],
      envelope: envelope({ t: [25, 90, '°C'], p: [3, 14, 'bar'], v: [0.1, 0.5, 'ips'], f: [40, 200, 'kbpd'] }),
    }, 'TK');
  }

  // ── Marine ───────────────────────────────────────────────────────────
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.marine.loading-arm',
      label: `Loading Arm L-${i + 1}`,
      kind: 'misc', subsystem: 'Marine', layer: 'process',
      x: -250 + i * 22, y: 6, z: 200, w: 3, h: 12, d: 3,
      kpiTags: ['F', 'T', 'swivel H'],
      envelope: envelope({ t: [25, 80, '°C'], p: [3, 12, 'bar'], f: [50, 200, 'kbpd'] }),
    }, 'MAR');
  }
  add(out, {
    cogniteNodeId: 'dt.marine.vapor-recovery',
    label: 'Marine Vapor Recovery',
    kind: 'building', subsystem: 'Marine', layer: 'process',
    x: -200, y: 0, z: 215, w: 8, h: 5, d: 6,
    kpiTags: ['F', 'P', 'VOC'],
    envelope: envelope({ t: [25, 60, '°C'], p: [1.0, 1.5, 'bar'] }),
  }, 'MAR');
  for (let i = 0; i < 3; i++) {
    add(out, {
      cogniteNodeId: 'dt.marine.custody-meter',
      label: `Custody Meter M-${i + 1}`,
      kind: 'analyzer', subsystem: 'Marine', layer: 'process',
      x: -240 + i * 24, y: 0.6, z: 215, w: 1.6, h: 1.6, d: 1.6,
      kpiTags: ['F', 'T', 'P', 'density'],
      envelope: envelope({ t: [25, 60, '°C'], p: [3, 14, 'bar'], f: [40, 220, 'kbpd'] }),
    }, 'MAR');
  }
  for (let i = 0; i < 3; i++) {
    add(out, {
      cogniteNodeId: 'dt.marine.dock-pump',
      label: `Dock Pump P-9${i + 1}`,
      kind: 'pump', subsystem: 'Marine', layer: 'process',
      x: -240 + i * 24, y: 0.5, z: 195, w: 2.6, h: 1.6, d: 1.6,
      kpiTags: ['F', 'ΔP', 'V'],
      envelope: envelope({ t: [25, 70, '°C'], p: [3, 14, 'bar'], v: [0.1, 0.5, 'ips'], f: [80, 220, 'kbpd'] }),
    }, 'MAR');
  }

  // ── Truck/Rail Racks ─────────────────────────────────────────────────
  for (let i = 0; i < 6; i++) {
    add(out, {
      cogniteNodeId: 'dt.rack.truck-bay',
      label: `Truck Bay B-${i + 1}`,
      kind: 'building', subsystem: 'Rack', layer: 'process',
      x: -150 + i * 14, y: 0, z: 195, w: 10, h: 5, d: 6,
      kpiTags: ['F', 'T', 'meter'],
      envelope: envelope({ t: [25, 50, '°C'], p: [3, 6, 'bar'], f: [3, 8, 'kbpd'] }),
    }, 'RACK');
  }
  for (let i = 0; i < 6; i++) {
    add(out, {
      cogniteNodeId: 'dt.rack.rail-spot',
      label: `Rail Spot R-${i + 1}`,
      kind: 'pipe-rack', subsystem: 'Rack', layer: 'process',
      x: -150 + i * 14, y: 0.5, z: 215, w: 10, h: 1.5, d: 4,
      kpiTags: ['F', 'T', 'weigh'],
      envelope: envelope({ t: [25, 50, '°C'], p: [3, 6, 'bar'], f: [4, 12, 'kbpd'] }),
    }, 'RACK');
  }
  add(out, {
    cogniteNodeId: 'dt.rack.additive-skid',
    label: 'Rack Additive Skid',
    kind: 'building', subsystem: 'Rack', layer: 'process',
    x: -55, y: 0, z: 200, w: 8, h: 4, d: 5,
    kpiTags: ['F (ppm)', 'tank L'],
    envelope: envelope({ t: [25, 40, '°C'], p: [3, 6, 'bar'] }),
  }, 'RACK');
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.rack.loading-pump',
      label: `Loading Pump P-RK${i + 1}`,
      kind: 'pump', subsystem: 'Rack', layer: 'process',
      x: -130 + i * 22, y: 0.5, z: 205, w: 2.4, h: 1.5, d: 1.6,
      kpiTags: ['F', 'ΔP', 'V'],
      envelope: envelope({ t: [25, 50, '°C'], p: [3, 8, 'bar'], v: [0.1, 0.4, 'ips'], f: [4, 12, 'kbpd'] }),
    }, 'RACK');
  }

  // ── Flare ────────────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.flare.elevated',
    label: 'Elevated Flare F-1',
    kind: 'flare', subsystem: 'Flare', layer: 'process',
    x: 280, y: 0, z: 175, w: 4, h: 90, d: 4,
    kpiTags: ['Pilot T', 'F flare', 'F purge'],
    envelope: envelope({ t: [600, 1200, '°C'], p: [1.0, 1.2, 'bar'] }),
  }, 'FL');
  add(out, {
    cogniteNodeId: 'dt.flare.elevated',
    label: 'Elevated Flare F-2',
    kind: 'flare', subsystem: 'Flare', layer: 'process',
    x: 300, y: 0, z: 200, w: 3.5, h: 80, d: 3.5,
    kpiTags: ['Pilot T', 'F flare', 'F purge'],
    envelope: envelope({ t: [600, 1100, '°C'], p: [1.0, 1.2, 'bar'] }),
  }, 'FL');
  add(out, {
    cogniteNodeId: 'dt.flare.ground',
    label: 'Ground Flare',
    kind: 'building', subsystem: 'Flare', layer: 'process',
    x: 260, y: 0, z: 200, w: 18, h: 4, d: 12,
    kpiTags: ['Pilot T', 'F'],
    envelope: envelope({ t: [400, 900, '°C'], p: [1.0, 1.1, 'bar'] }),
  }, 'FL');
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.flare.ko-drum',
      label: `Flare KO Drum ${i + 1}`,
      kind: 'drum', subsystem: 'Flare', layer: 'process',
      x: 250 + i * 12, y: 3, z: 165, w: 12, h: 4, d: 4,
      kpiTags: ['L', 'T', 'P', 'A HC'],
      envelope: envelope({ t: [40, 95, '°C'], p: [0.2, 1.5, 'bar'] }),
    }, 'FL');
  }
  add(out, {
    cogniteNodeId: 'dt.flare.recovery-comp',
    label: 'Flare Gas Recovery Compressor',
    kind: 'compressor', subsystem: 'Flare', layer: 'process',
    x: 250, y: 1, z: 180, w: 10, h: 4, d: 4,
    kpiTags: ['Stage P', 'T', 'F', 'V'],
    envelope: envelope({ t: [40, 90, '°C'], p: [0.5, 6, 'bar'], v: [0.1, 0.5, 'ips'] }),
  }, 'FL');

  // ── Wastewater ───────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.ww.api-separator',
    label: 'API Separator',
    kind: 'building', subsystem: 'WW', layer: 'utilities',
    x: -25, y: 0, z: 195, w: 22, h: 3, d: 14,
    kpiTags: ['L oil/water', 'T'],
    envelope: envelope({ t: [20, 45, '°C'], p: [1.0, 1.05, 'bar'] }),
  }, 'WW');
  add(out, {
    cogniteNodeId: 'dt.ww.daf',
    label: 'DAF Unit',
    kind: 'building', subsystem: 'WW', layer: 'utilities',
    x: 5, y: 0, z: 195, w: 14, h: 4, d: 12,
    kpiTags: ['F', 'ΔP', 'T'],
    envelope: envelope({ t: [20, 35, '°C'], p: [1.0, 1.5, 'bar'] }),
  }, 'WW');
  add(out, {
    cogniteNodeId: 'dt.ww.aeration',
    label: 'Aeration Basin',
    kind: 'building', subsystem: 'WW', layer: 'utilities',
    x: -25, y: 0, z: 215, w: 22, h: 3, d: 8,
    kpiTags: ['DO', 'T', 'MLSS'],
    envelope: envelope({ t: [18, 30, '°C'], p: [1.0, 1.05, 'bar'] }),
  }, 'WW');
  add(out, {
    cogniteNodeId: 'dt.ww.clarifier',
    label: 'Clarifier',
    kind: 'tank-vert', subsystem: 'WW', layer: 'utilities',
    x: 15, y: 0, z: 215, w: 14, h: 4, d: 14,
    kpiTags: ['L', 'T', 'sludge blanket'],
    envelope: envelope({ t: [18, 30, '°C'], p: [1.0, 1.05, 'bar'] }),
  }, 'WW');

  // ── Cooling Towers ───────────────────────────────────────────────────
  for (let i = 0; i < 12; i++) {
    add(out, {
      cogniteNodeId: 'dt.ct.cell',
      label: `Cooling Cell C-${i + 1}`,
      kind: 'cooling-cell', subsystem: 'CT', layer: 'utilities',
      x: 50 + (i % 6) * 18, y: 0, z: 165 + Math.floor(i / 6) * 22, w: 14, h: 12, d: 14,
      kpiTags: ['T in/out', 'fan kW', 'drift'],
      envelope: envelope({ t: [22, 42, '°C'], p: [1.0, 1.4, 'bar'] }),
    }, 'CT');
  }
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.ct.cw-pump',
      label: `CW Pump P-CT${i + 1}`,
      kind: 'pump', subsystem: 'CT', layer: 'utilities',
      x: 60 + i * 8, y: 0.5, z: 210, w: 3, h: 1.8, d: 2,
      kpiTags: ['F', 'ΔP', 'V'],
      envelope: envelope({ t: [25, 40, '°C'], p: [3, 8, 'bar'], v: [0.1, 0.4, 'ips'], f: [200, 380, 't/h'] }),
    }, 'CT');
  }
  add(out, {
    cogniteNodeId: 'dt.ct.analyzer',
    label: 'CW Analyzer',
    kind: 'analyzer', subsystem: 'CT', layer: 'utilities',
    x: 100, y: 0.6, z: 210, w: 1.4, h: 1.8, d: 1.4,
    kpiTags: ['cond', 'Cl', 'ORP', 'pH'],
    envelope: envelope({ t: [25, 35, '°C'] }),
  }, 'CT');

  // ── Substation ───────────────────────────────────────────────────────
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.elec.transformer',
      label: `Main Transformer T-${i + 1}`,
      kind: 'electrical', subsystem: 'Elec', layer: 'utilities',
      x: 170 + i * 18, y: 0, z: 175, w: 10, h: 6, d: 8,
      kpiTags: ['MVA', 'oil T', 'winding T', 'DGA'],
      envelope: envelope({ t: [40, 95, '°C'], v: [0.05, 0.2, 'ips'] }),
    }, 'EL');
  }
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.elec.mcc',
      label: `MCC Line-up M-${i + 1}`,
      kind: 'electrical', subsystem: 'Elec', layer: 'utilities',
      x: 165 + i * 14, y: 0, z: 195, w: 10, h: 4, d: 3,
      kpiTags: ['kW/breaker', 'T'],
      envelope: envelope({ t: [25, 65, '°C'] }),
    }, 'EL');
  }
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.elec.diesel-gen',
      label: `Emergency Diesel Gen ${i + 1}`,
      kind: 'electrical', subsystem: 'Elec', layer: 'utilities',
      x: 200 + i * 12, y: 0, z: 210, w: 10, h: 4, d: 5,
      kpiTags: ['kW', 'fuel L', 'T', 'V'],
      envelope: envelope({ t: [40, 110, '°C'], v: [0.1, 0.5, 'ips'] }),
    }, 'EL');
  }

  // ── Air / N2 ─────────────────────────────────────────────────────────
  for (let i = 0; i < 3; i++) {
    add(out, {
      cogniteNodeId: 'dt.air.compressor',
      label: `Plant Air Comp ${i + 1}`,
      kind: 'compressor', subsystem: 'Air', layer: 'utilities',
      x: -250 + i * 14, y: 1, z: 45, w: 8, h: 4, d: 4,
      kpiTags: ['Stage P', 'T', 'F', 'V'],
      envelope: envelope({ t: [40, 95, '°C'], p: [4, 11, 'bar'], v: [0.1, 0.5, 'ips'] }),
    }, 'AIR');
  }
  add(out, {
    cogniteNodeId: 'dt.air.dryer',
    label: 'Instrument Air Dryer',
    kind: 'building', subsystem: 'Air', layer: 'utilities',
    x: -222, y: 0, z: 50, w: 6, h: 4, d: 4,
    kpiTags: ['Dew pt', 'ΔP', 'cycle'],
    envelope: envelope({ t: [25, 50, '°C'], p: [4, 10, 'bar'] }),
  }, 'AIR');
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.air.receiver',
      label: `Air Receiver R-${i + 1}`,
      kind: 'drum', subsystem: 'Air', layer: 'utilities',
      x: -245 + i * 8, y: 3, z: 55, w: 6, h: 3, d: 3,
      kpiTags: ['P', 'L'],
      envelope: envelope({ t: [25, 45, '°C'], p: [4, 11, 'bar'] }),
    }, 'AIR');
  }
  add(out, {
    cogniteNodeId: 'dt.n2.skid',
    label: 'N₂ Generation Skid',
    kind: 'building', subsystem: 'N2', layer: 'utilities',
    x: -198, y: 0, z: 45, w: 8, h: 5, d: 6,
    kpiTags: ['Purity', 'F', 'P'],
    envelope: envelope({ t: [25, 45, '°C'], p: [6, 10, 'bar'] }),
  }, 'N2');

  // ── Fire Water ───────────────────────────────────────────────────────
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.fw.tank',
      label: `Fire Water Tank ${i + 1}`,
      kind: 'tank-vert', subsystem: 'FW', layer: 'utilities',
      x: -170 + i * 18, y: 0, z: 50, w: 14, h: 12, d: 14,
      kpiTags: ['L', 'T'],
      envelope: envelope({ t: [10, 30, '°C'], p: [1.0, 1.05, 'bar'] }),
    }, 'FW');
  }
  for (let i = 0; i < 2; i++) {
    add(out, {
      cogniteNodeId: 'dt.fw.diesel-pump',
      label: `Diesel Fire Pump P-FW${i + 1}`,
      kind: 'pump', subsystem: 'FW', layer: 'utilities',
      x: -140 + i * 6, y: 0.5, z: 45, w: 3, h: 1.8, d: 2,
      kpiTags: ['F', 'ΔP', 'V', 'fuel L'],
      envelope: envelope({ t: [25, 90, '°C'], p: [10, 18, 'bar'], v: [0.1, 0.5, 'ips'] }),
    }, 'FW');
  }
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.fw.deluge-valve',
      label: `Deluge Valve V-FW${i + 1}`,
      kind: 'misc', subsystem: 'FW', layer: 'utilities',
      x: -160 + i * 6, y: 0.6, z: 55, w: 1.4, h: 1.4, d: 1.4,
      kpiTags: ['H', 'P'],
      envelope: envelope({ t: [10, 30, '°C'], p: [10, 18, 'bar'] }),
    }, 'FW');
  }

  // ── Pipe Rack Network (long thin lines connecting subsystems) ───────
  // East-west spines
  for (let i = 0; i < 4; i++) {
    add(out, {
      cogniteNodeId: 'dt.rack.spine',
      label: `Pipe Rack E-W ${i + 1}`,
      kind: 'pipe-rack', subsystem: 'Rack', layer: 'pipe-rack',
      x: 20, y: 5, z: -42 + i * 12, w: 540, h: 3, d: 4,
      kpiTags: ['T per line', 'F at meter'],
      envelope: envelope({ t: [25, 380, '°C'], p: [1, 60, 'bar'] }),
    }, 'PR');
  }
  // North-south cross-ties
  for (let i = 0; i < 6; i++) {
    add(out, {
      cogniteNodeId: 'dt.rack.spine',
      label: `Pipe Rack N-S ${i + 1}`,
      kind: 'pipe-rack', subsystem: 'Rack', layer: 'pipe-rack',
      x: -180 + i * 80, y: 5, z: 60, w: 4, h: 3, d: 200,
      kpiTags: ['T per line', 'F at meter'],
      envelope: envelope({ t: [25, 380, '°C'], p: [1, 60, 'bar'] }),
    }, 'PR');
  }
  // Steam tracer headers
  for (let i = 0; i < 3; i++) {
    add(out, {
      cogniteNodeId: 'dt.rack.steam-tracer',
      label: `Steam Tracer Header ${i + 1}`,
      kind: 'pipe-rack', subsystem: 'Rack', layer: 'pipe-rack',
      x: 20, y: 8, z: -50 + i * 100, w: 480, h: 1.5, d: 1.5,
      kpiTags: ['T', 'F', 'condensate L'],
      envelope: envelope({ t: [180, 280, '°C'], p: [4, 14, 'bar'] }),
    }, 'PR');
  }

  // ── Control / Lab ────────────────────────────────────────────────────
  add(out, {
    cogniteNodeId: 'dt.ctrl.dcs-room',
    label: 'DCS Server Room',
    kind: 'building', subsystem: 'Ctrl', layer: 'utilities',
    x: -100, y: 0, z: 45, w: 30, h: 8, d: 12,
    kpiTags: ['T', 'RH', 'smoke', 'UPS'],
    envelope: envelope({ t: [18, 24, '°C'], p: [1.0, 1.02, 'bar'] }),
  }, 'CTRL');
  add(out, {
    cogniteNodeId: 'dt.ctrl.console',
    label: 'Operator Consoles (8)',
    kind: 'building', subsystem: 'Ctrl', layer: 'utilities',
    x: -110, y: 0, z: 55, w: 22, h: 4, d: 6,
    kpiTags: ['(geometry)'],
    envelope: envelope({}),
  }, 'CTRL');
  add(out, {
    cogniteNodeId: 'dt.lab.bench',
    label: 'Lab Analyzer Bench',
    kind: 'building', subsystem: 'Lab', layer: 'utilities',
    x: -55, y: 0, z: 45, w: 24, h: 7, d: 12,
    kpiTags: ['A (lab batch)'],
    envelope: envelope({}),
  }, 'LAB');

  // jitter z slightly so equal-z items don't z-fight on the floor
  for (const e of out) {
    e.y = round(e.y + between(-0.001, 0.001), 3);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Public layout
// ---------------------------------------------------------------------------
export const REFINERY_LAYOUT: RefineryLayout = {
  extent: { x0: -270, z0: -80, x1: 330, z1: 240 },
  subsystems: SUBSYSTEMS,
  equipment: buildEquipment(),
};

/**
 * Deterministic per-tick telemetry. The 3D side panel calls this with
 * the equipment id and a tick counter to get a "live" reading that wobbles
 * inside the equipment's envelope.
 */
export function sampleTelemetry(eq: Equipment, tick: number) {
  // Stable seed per (id, tick) so two render passes agree.
  let h = 2166136261 ^ tick;
  for (let i = 0; i < eq.id.length; i++) {
    h = Math.imul(h ^ eq.id.charCodeAt(i), 16777619);
  }
  const r = mulberry32(h >>> 0);
  function pick(env?: { min: number; max: number; unit: string }) {
    if (!env) return undefined;
    return { value: round(env.min + r() * (env.max - env.min), 2), unit: env.unit };
  }
  return {
    temperature: pick(eq.envelope.temperature),
    pressure: pick(eq.envelope.pressure),
    vibration: pick(eq.envelope.vibration),
    flow: pick(eq.envelope.flow),
  };
}

export const ALL_LAYERS: { id: LayerId; label: string }[] = [
  { id: 'process',   label: 'Process units' },
  { id: 'utilities', label: 'Utilities' },
  { id: 'storage',   label: 'Storage / Tank Farm' },
  { id: 'pipe-rack', label: 'Pipe rack' },
  { id: 'lighting',  label: 'Lighting' },
];
