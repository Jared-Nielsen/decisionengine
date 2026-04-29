export type CdfRelevance = 'high' | 'medium' | 'low' | 'none';

export type CdfClusterId =
  | 'industrial-core'
  | 'contextualization'
  | 'documents'
  | 'data-modeling'
  | 'streaming'
  | 'compute'
  | 'ai'
  | 'rules'
  | 'identity'
  | 'other'
  | 'digital-twin';

export interface CdfClusterSpec {
  id: CdfClusterId;
  label: string;
  /** Section number from `_docs/D1/cognite-cdf-index.md`. */
  section: number;
  description: string;
  color: string;
}

export interface CdfAppLink {
  to: string;
  label: string;
}

export interface CdfNodeSpec {
  id: string;
  cluster: CdfClusterId;
  label: string;
  /** Section sub-number e.g. "1.2" or "2.4". Omit for cluster-only nodes. */
  section?: string;
  summary: string;
  endpointCount: number;
  primaryEndpoints: string[];
  relevantTo: CdfRelevance;
  appLinks?: CdfAppLink[];
  position: { x: number; y: number };
}

export type CdfEdgeKind = 'link-by-id' | 'produces' | 'queries';

export interface CdfEdgeSpec {
  id: string;
  source: string;
  target: string;
  label?: string;
  describes: string;
  kind: CdfEdgeKind;
}

export interface CdfGraph {
  clusters: CdfClusterSpec[];
  nodes: CdfNodeSpec[];
  edges: CdfEdgeSpec[];
}

// Each cluster occupies a region. Layout grid step = 60 px. The full canvas is
// ~1800 px wide x ~1500 px tall so all 10 regions fit without overlap.
export const CDF_CLUSTERS: CdfClusterSpec[] = [
  {
    id: 'industrial-core',
    label: 'Industrial Core',
    section: 1,
    description: 'Asset graph spine: assets, time series, sequences, events, files, relationships, labels, datasets, units.',
    color: '#22d3ee',
  },
  {
    id: 'contextualization',
    label: 'Contextualization',
    section: 2,
    description: 'Services that turn raw data into a connected graph: entity matching, diagram parsing, vision, document parsing, annotations.',
    color: '#f59e0b',
  },
  {
    id: 'documents',
    label: 'Documents',
    section: 3,
    description: 'Full-text and semantic search over parsed documents.',
    color: '#fbbf24',
  },
  {
    id: 'data-modeling',
    label: 'Data Modeling (FDM)',
    section: 4,
    description: 'Typed, schema-first twin layer: spaces, containers, views, data models, instances.',
    color: '#a78bfa',
  },
  {
    id: 'streaming',
    label: 'Streaming & Ingestion',
    section: 5,
    description: 'Streams, RAW staging, extraction pipelines, hosted extractors, and transformations.',
    color: '#38bdf8',
  },
  {
    id: 'compute',
    label: 'Compute & Orchestration',
    section: 6,
    description: 'Functions, workflows, simulators, and process signals.',
    color: '#34d399',
  },
  {
    id: 'ai',
    label: 'AI Surfaces',
    section: 7,
    description: 'Chat, embeddings, agents, document tools, query tools, evals.',
    color: '#f472b6',
  },
  {
    id: 'rules',
    label: 'Rules',
    section: 8,
    description: 'Versioned rule sets that drive prescriptive logic.',
    color: '#fb7185',
  },
  {
    id: 'identity',
    label: 'Identity & Governance',
    section: 9,
    description: 'Principals, profiles, sessions, orgs, projects, security categories.',
    color: '#94a3b8',
  },
  {
    id: 'other',
    label: 'Other / Parked',
    section: 10,
    description: 'Geospatial, seismic, postgres gateway, SAP writeback, report deletion. Not in scope for D1.',
    color: '#64748b',
  },
  {
    id: 'digital-twin',
    label: 'Digital Twin (PRISM)',
    section: 11,
    description: 'Refinery-wide equipment-class twin nodes (one node per class, many instances) used by the PRISM Digital Twin 3D viewer. Each class binds to assets, time series, sequences, and events in Industrial Core.',
    color: '#fde047',
  },
];

// Layout regions (top-left of each cluster's interior bounding box).
// Coordinates are hand-placed on a 60 px grid. The cluster header node sits
// at -60 above the first member node so it doesn't overlap members.
const REGIONS: Record<CdfClusterId, { x: number; y: number }> = {
  'industrial-core':   { x:   60, y:  120 },
  'contextualization': { x:  720, y:  120 },
  'documents':         { x: 1380, y:  120 },
  'data-modeling':     { x: 1380, y:  600 },
  'streaming':         { x:   60, y:  780 },
  'compute':           { x:  720, y:  780 },
  'ai':                { x: 1380, y: 1020 },
  'rules':             { x:  720, y: 1320 },
  'identity':          { x:   60, y: 1320 },
  'other':             { x: 1380, y: 1500 },
  'digital-twin':      { x: 2100, y:  120 },
};

// Cluster heading nodes appear above each region.
const HEADERS: CdfNodeSpec[] = CDF_CLUSTERS.map((c) => ({
  id: `cluster.${c.id}`,
  cluster: c.id,
  label: c.label,
  summary: c.description,
  endpointCount: 0,
  primaryEndpoints: [],
  relevantTo: c.section <= 2 ? 'high' : c.section <= 7 ? 'medium' : c.section === 10 ? 'none' : 'low',
  position: { x: REGIONS[c.id].x, y: REGIONS[c.id].y - 60 },
}));

// Place a member node within its region using a column / row offset.
function place(cluster: CdfClusterId, col: number, row: number): { x: number; y: number } {
  const r = REGIONS[cluster];
  return { x: r.x + col * 240, y: r.y + row * 120 };
}

// ─── Digital Twin equipment-class nodes (PRISM 3D viewer) ───
// Declared above MEMBERS so the spread `...digitalTwinClassNodes()` inside
// MEMBERS doesn't hit a temporal-dead-zone on DIGITAL_TWIN_CLASSES.
interface ClassSeed {
  id: string;
  label: string;
  unit: string;
  summary: string;
  signals: string[];
  fit?: CdfRelevance;
}
const DIGITAL_TWIN_CLASSES: ClassSeed[] = [
  // CDU
  { id: 'dt.cdu.atm-tower',          label: 'CDU Atmospheric Tower',  unit: 'CDU',  summary: 'Tray-by-tray crude fractionation column.',     signals: ['T per tray', 'P top/bot', 'F draws'] },
  { id: 'dt.cdu.preflash',           label: 'CDU Pre-flash Drum',     unit: 'CDU',  summary: 'Removes light ends ahead of the atm tower.',   signals: ['T', 'P', 'L', 'F'] },
  { id: 'dt.cdu.overhead-drum',      label: 'CDU Overhead Drum',      unit: 'CDU',  summary: 'Reflux + naphtha collection.',                 signals: ['T', 'P', 'L', 'F reflux'] },
  { id: 'dt.cdu.side-stripper',      label: 'CDU Side Stripper',      unit: 'CDU',  summary: 'Per-cut steam stripper.',                      signals: ['T', 'P', 'L'] },
  { id: 'dt.cdu.charge-pump',        label: 'CDU Charge Pump',        unit: 'CDU',  summary: 'High-flow crude charge centrifugal pump.',     signals: ['F', 'ΔP', 'V', 'kW', 'bearing T'] },
  { id: 'dt.cdu.preheat-exchanger',  label: 'CDU Preheat Exchanger',  unit: 'CDU',  summary: 'Crude preheat train shell-and-tube exchanger.',signals: ['T in/out', 'ΔP'] },
  { id: 'dt.cdu.desalter',           label: 'CDU Desalter',           unit: 'CDU',  summary: 'Electrostatic desalter.',                      signals: ['T', 'salt', 'ΔP', 'mix-valve'] },
  { id: 'dt.cdu.fired-heater',       label: 'CDU Fired Heater',       unit: 'CDU',  summary: 'Atmospheric crude charge fired heater.',       signals: ['Pass T', 'firebox T', 'fuel F', 'O₂', 'COT'] },
  { id: 'dt.cdu.analyzer',           label: 'CDU Crude Analyzer',     unit: 'CDU',  summary: 'Density / sulfur / BS&W stream analyzer.',     signals: ['A density', 'A sulfur', 'A BS&W'] },
  // VDU
  { id: 'dt.vdu.vac-tower',          label: 'VDU Vacuum Tower',       unit: 'VDU',  summary: 'Deep-vacuum gas-oil fractionation column.',    signals: ['T trays', 'P (vac)', 'F'] },
  { id: 'dt.vdu.fired-heater',       label: 'VDU Fired Heater',       unit: 'VDU',  summary: 'Vacuum charge fired heater.',                  signals: ['Pass T', 'firebox T', 'O₂'] },
  { id: 'dt.vdu.ejector',            label: 'VDU Ejector Train',      unit: 'VDU',  summary: '3-stage steam ejector vacuum system.',         signals: ['Steam F', 'T', 'P', 'condensate L'] },
  { id: 'dt.vdu.hot-well',           label: 'VDU Hot Well',           unit: 'VDU',  summary: 'Ejector condensate hot-well drum.',            signals: ['L', 'T', 'P'] },
  { id: 'dt.vdu.gas-oil-pump',       label: 'VDU Gas-Oil Pump',       unit: 'VDU',  summary: 'LVGO/HVGO side-draw pump.',                    signals: ['F', 'ΔP', 'V'] },
  // Coker
  { id: 'dt.coker.drum',             label: 'Coker Drum',             unit: 'Coker',summary: 'Delayed coke drum (twin pair).',               signals: ['T skin', 'P', 'switch H', 'fill'] },
  { id: 'dt.coker.fractionator',     label: 'Coker Fractionator',     unit: 'Coker',summary: 'Coker fractionator column.',                   signals: ['Tray T', 'P', 'F'] },
  { id: 'dt.coker.fired-heater',     label: 'Coker Fired Heater',     unit: 'Coker',summary: 'Coker charge fired heater.',                   signals: ['Pass T', 'COT', 'fuel F'] },
  { id: 'dt.coker.wet-gas-comp',     label: 'Coker Wet-Gas Compressor',unit: 'Coker',summary: 'Reciprocating wet-gas compressor.',           signals: ['Stage P', 'T', 'F', 'V', 'rod drop'] },
  { id: 'dt.coker.quench-drum',      label: 'Coker Quench Drum',      unit: 'Coker',summary: 'Coker blowdown / quench drum.',                signals: ['T', 'P', 'L'] },
  // FCC
  { id: 'dt.fcc.reactor',            label: 'FCC Reactor + Riser',    unit: 'FCC',  summary: 'Riser + reactor vessel with cyclones.',        signals: ['T riser', 'P', 'ΔP cyc'] },
  { id: 'dt.fcc.regenerator',        label: 'FCC Regenerator',        unit: 'FCC',  summary: 'Catalyst regeneration vessel.',                signals: ['Bed T', 'P', 'O₂', 'CO'] },
  { id: 'dt.fcc.slide-valve',        label: 'FCC Slide Valve',        unit: 'FCC',  summary: 'Catalyst transfer slide valve.',               signals: ['H', 'ΔP', 'T'] },
  { id: 'dt.fcc.wgc',                label: 'FCC Wet-Gas Compressor', unit: 'FCC',  summary: 'Centrifugal wet-gas compressor (anti-surge).', signals: ['Stage P', 'T', 'F', 'V'] },
  { id: 'dt.fcc.fractionator',       label: 'FCC Main Fractionator',  unit: 'FCC',  summary: 'Main fractionator column.',                    signals: ['Tray T', 'P', 'F draws'] },
  { id: 'dt.fcc.air-blower',         label: 'FCC Air Blower',         unit: 'FCC',  summary: 'Regen air blower.',                            signals: ['F', 'P', 'kW', 'V'] },
  { id: 'dt.fcc.co-boiler',          label: 'FCC CO Boiler',          unit: 'FCC',  summary: 'CO boiler / regen flue gas stack.',            signals: ['T', 'P', 'O₂', 'NOx', 'opacity'] },
  // Hydrocracker
  { id: 'dt.hcr.reactor',            label: 'HCR Reactor',            unit: 'HCR',  summary: 'High-pressure hydrocracking reactor.',         signals: ['Bed T', 'ΔP', 'P', 'H₂ F'] },
  { id: 'dt.hcr.hp-sep',             label: 'HCR HP Separator',       unit: 'HCR',  summary: 'High-pressure separator (~150 bar).',          signals: ['T', 'P', 'L'] },
  { id: 'dt.hcr.recycle-comp',       label: 'HCR Recycle Gas Comp.',  unit: 'HCR',  summary: 'Centrifugal recycle gas compressor.',          signals: ['Stage P', 'T', 'F', 'V'] },
  { id: 'dt.hcr.makeup-h2-comp',     label: 'HCR Make-up H₂ Comp.',   unit: 'HCR',  summary: 'Reciprocating make-up H₂ compressor.',         signals: ['Stage P', 'T', 'F', 'V'] },
  { id: 'dt.hcr.charge-pump',        label: 'HCR Charge Pump',        unit: 'HCR',  summary: 'High-pressure feed pump.',                     signals: ['F', 'ΔP', 'V'] },
  { id: 'dt.hcr.fired-heater',       label: 'HCR Fired Heater',       unit: 'HCR',  summary: 'Reactor charge fired heater.',                 signals: ['Pass T', 'firebox T'] },
  { id: 'dt.hcr.fractionator',       label: 'HCR Product Fractionator',unit: 'HCR', summary: 'Hydrocracker product fractionator.',           signals: ['Tray T', 'P', 'F'] },
  // Reformer
  { id: 'dt.ccr.reactor',            label: 'CCR Reactor (1 bed)',    unit: 'CCR',  summary: 'Stacked CCR reactor bed.',                     signals: ['Bed T', 'ΔP', 'F'] },
  { id: 'dt.ccr.regenerator',        label: 'CCR Catalyst Regen.',    unit: 'CCR',  summary: 'Continuous catalyst regenerator.',             signals: ['T', 'P', 'O₂', 'Cl₂'] },
  { id: 'dt.ccr.recycle-comp',       label: 'CCR Recycle Compressor', unit: 'CCR',  summary: 'Centrifugal recycle compressor.',              signals: ['Stage P', 'T', 'F', 'V'] },
  { id: 'dt.ccr.fired-heater',       label: 'CCR Fired Heater',       unit: 'CCR',  summary: 'Multi-pass reformer fired heater.',            signals: ['Pass T', 'COT'] },
  { id: 'dt.ccr.stabilizer',         label: 'CCR Stabilizer',         unit: 'CCR',  summary: 'Reformate stabilizer column.',                 signals: ['Tray T', 'P', 'F'] },
  // NHT
  { id: 'dt.nht.reactor',            label: 'NHT Reactor',            unit: 'NHT',  summary: 'Naphtha hydrotreater reactor.',                signals: ['Bed T', 'ΔP', 'P'] },
  { id: 'dt.nht.recycle-comp',       label: 'NHT Recycle Compressor', unit: 'NHT',  summary: 'Naphtha HT recycle compressor.',               signals: ['Stage P', 'T', 'F', 'V'] },
  { id: 'dt.nht.fired-heater',       label: 'NHT Fired Heater',       unit: 'NHT',  summary: 'Naphtha HT charge heater.',                    signals: ['Pass T', 'firebox T'] },
  // DHT
  { id: 'dt.dht.reactor',            label: 'DHT Reactor',            unit: 'DHT',  summary: 'Distillate hydrotreater reactor.',             signals: ['Bed T', 'ΔP', 'P'] },
  { id: 'dt.dht.makeup-h2-comp',     label: 'DHT Make-up H₂ Comp.',   unit: 'DHT',  summary: 'Make-up H₂ recip compressor.',                 signals: ['Stage P', 'T', 'F', 'V'] },
  { id: 'dt.dht.fired-heater',       label: 'DHT Fired Heater',       unit: 'DHT',  summary: 'Distillate HT charge heater.',                 signals: ['Pass T', 'firebox T'] },
  { id: 'dt.dht.sulfur-analyzer',    label: 'DHT Sulfur Analyzer',    unit: 'DHT',  summary: 'Product sulfur analyzer (ppm).',               signals: ['A ppm S'] },
  // FCC gasoline HT
  { id: 'dt.ght.reactor',            label: 'GHT Selectfining Rxr',   unit: 'GHT',  summary: 'FCC-gasoline hydrotreater reactor.',           signals: ['Bed T', 'ΔP', 'P'] },
  { id: 'dt.ght.recycle-comp',       label: 'GHT Recycle Compressor', unit: 'GHT',  summary: 'FCC-gasoline HT recycle compressor.',          signals: ['Stage P', 'T', 'F', 'V'] },
  // Alky
  { id: 'dt.alky.reactor',           label: 'Alky Reactor / Contactor',unit: 'Alky',summary: 'Acid alkylation reactor / contactor.',         signals: ['T', 'P', 'mix-H', 'F'] },
  { id: 'dt.alky.acid-settler',      label: 'Alky Acid Settler',      unit: 'Alky', summary: 'Acid / hydrocarbon settler.',                  signals: ['L', 'T', 'P'] },
  { id: 'dt.alky.depropanizer',      label: 'Alky Depropanizer',      unit: 'Alky', summary: 'Alky product depropanizer column.',            signals: ['Tray T', 'P', 'F'] },
  { id: 'dt.alky.refrig-comp',       label: 'Alky Refrigeration Cmp.',unit: 'Alky', summary: 'Refrigeration centrifugal compressor.',        signals: ['Stage P', 'T', 'F', 'V'] },
  // Iso
  { id: 'dt.iso.reactor',            label: 'Iso Reactor',            unit: 'Iso',  summary: 'C5/C6 isomerization reactor.',                 signals: ['Bed T', 'ΔP', 'P'] },
  { id: 'dt.iso.deisohex',           label: 'Iso Deisohexanizer',     unit: 'Iso',  summary: 'De-iso-hexanizer column.',                     signals: ['Tray T', 'P'] },
  // SRU
  { id: 'dt.sru.thermal-rxr',        label: 'SRU Thermal Reactor',    unit: 'SRU',  summary: 'Claus thermal reactor / furnace.',             signals: ['T (~1100 °C)', 'P', 'F'] },
  { id: 'dt.sru.catalytic-bed',      label: 'SRU Catalytic Bed',      unit: 'SRU',  summary: 'Claus catalytic converter bed.',               signals: ['Bed T', 'ΔP'] },
  { id: 'dt.sru.condenser',          label: 'SRU Sulfur Condenser',   unit: 'SRU',  summary: 'Sulfur condenser exchanger.',                  signals: ['T', 'ΔP', 'condensate L'] },
  { id: 'dt.sru.tgtu-rxr',           label: 'SRU TGTU Reactor',       unit: 'SRU',  summary: 'Tail-gas treatment reactor.',                  signals: ['Bed T', 'ΔP'] },
  { id: 'dt.sru.tail-analyzer',      label: 'SRU Tail-Gas Analyzer',  unit: 'SRU',  summary: 'SO₂ / H₂S stack analyzer.',                    signals: ['A SO₂', 'A H₂S'] },
  // Amine
  { id: 'dt.amine.absorber',         label: 'Amine Absorber',         unit: 'Amine',summary: 'Amine contactor column.',                      signals: ['T', 'P', 'F lean/rich', 'ΔP'] },
  { id: 'dt.amine.regenerator',      label: 'Amine Regenerator',      unit: 'Amine',summary: 'Amine stripper / regenerator.',                signals: ['Tray T', 'P', 'F reboiler'] },
  { id: 'dt.amine.exchanger',        label: 'Amine Lean/Rich Exch.',  unit: 'Amine',summary: 'Amine cross-exchanger.',                       signals: ['T in/out', 'ΔP'] },
  { id: 'dt.amine.flash-drum',       label: 'Amine Flash Drum',       unit: 'Amine',summary: 'Rich amine flash drum.',                       signals: ['T', 'P', 'L'] },
  // SWS
  { id: 'dt.sws.column',             label: 'SWS Stripper Column',    unit: 'SWS',  summary: 'Sour water stripper column.',                  signals: ['Tray T', 'P', 'ΔP'] },
  { id: 'dt.sws.reflux-drum',        label: 'SWS Reflux Drum',        unit: 'SWS',  summary: 'SWS overhead reflux drum.',                    signals: ['T', 'P', 'L'] },
  // Hydrogen
  { id: 'dt.h2.reformer-furnace',    label: 'H₂ Reformer Furnace',    unit: 'H₂',   summary: 'Top-fired SMR reformer furnace.',              signals: ['Tube skin T', 'arch T', 'fuel F', 'O₂'] },
  { id: 'dt.h2.shift-rxr',           label: 'H₂ Shift Reactor',       unit: 'H₂',   summary: 'HT/LT shift reactor.',                         signals: ['Bed T', 'ΔP', 'F'] },
  { id: 'dt.h2.psa',                 label: 'H₂ PSA Train',           unit: 'H₂',   summary: 'Pressure-swing adsorption train.',             signals: ['P/bed', 'valve H', 'cycle'] },
  { id: 'dt.h2.feed-comp',           label: 'H₂ Feed Compressor',     unit: 'H₂',   summary: 'Process gas feed compressor.',                 signals: ['Stage P', 'T', 'F', 'V'] },
  // Cogen
  { id: 'dt.cogen.hrsg',             label: 'Cogen HRSG',             unit: 'Cogen',summary: 'Heat-recovery steam generator.',               signals: ['Steam F', 'T', 'P', 'BFW F', 'drum L'] },
  { id: 'dt.cogen.gtg',              label: 'Cogen Gas Turbine',      unit: 'Cogen',summary: 'Gas turbine generator.',                       signals: ['kW', 'kVAR', 'fuel F', 'T exhaust', 'V'] },
  { id: 'dt.cogen.stg',              label: 'Cogen Steam Turbine',    unit: 'Cogen',summary: 'Steam turbine generator.',                     signals: ['kW', 'P inlet/exh', 'V', 'bearing T'] },
  { id: 'dt.cogen.boiler',           label: 'Cogen Package Boiler',   unit: 'Cogen',summary: 'Auxiliary package boiler.',                    signals: ['Steam F', 'T', 'P', 'fuel F'] },
  { id: 'dt.cogen.deaerator',        label: 'Cogen Deaerator',        unit: 'Cogen',summary: 'BFW deaerator.',                               signals: ['L', 'T', 'P'] },
  { id: 'dt.cogen.bfw-pump',         label: 'Cogen BFW Pump',         unit: 'Cogen',summary: 'High-pressure BFW pump.',                      signals: ['F', 'ΔP', 'V'] },
  // Tank Farm
  { id: 'dt.tank.crude-floating',    label: 'Crude Floating-Roof Tank',unit: 'Tank',summary: 'External floating-roof crude tank.',           signals: ['L', 'T', 'A density', 'roof H'] },
  { id: 'dt.tank.intermediate',      label: 'Intermediate Tank',      unit: 'Tank', summary: 'Mid-stream feed tank.',                        signals: ['L', 'T', 'A'] },
  { id: 'dt.tank.gasoline',          label: 'Gasoline Tank',          unit: 'Tank', summary: 'Finished gasoline tank.',                      signals: ['L', 'T', 'RVP', 'octane'] },
  { id: 'dt.tank.diesel',            label: 'Diesel Tank',            unit: 'Tank', summary: 'Finished ULSD tank.',                          signals: ['L', 'T', 'sulfur', 'cetane'] },
  { id: 'dt.tank.jet',               label: 'Jet Tank',               unit: 'Tank', summary: 'Finished jet fuel tank.',                      signals: ['L', 'T', 'freeze pt'] },
  { id: 'dt.tank.resid',             label: 'Resid / Asphalt Tank',   unit: 'Tank', summary: 'Heated residue / asphalt tank.',               signals: ['L', 'T', 'jacket steam F'] },
  { id: 'dt.tank.lpg-sphere',        label: 'LPG Sphere',             unit: 'Tank', summary: 'Pressurised LPG sphere.',                      signals: ['L', 'T', 'P'] },
  { id: 'dt.tank.transfer-pump',     label: 'Tank Transfer Pump',     unit: 'Tank', summary: 'Inter-tank transfer pump.',                    signals: ['F', 'ΔP', 'V'] },
  // Marine
  { id: 'dt.marine.loading-arm',     label: 'Marine Loading Arm',     unit: 'Marine',summary: 'Articulated dock loading arm.',               signals: ['F', 'T', 'swivel H'] },
  { id: 'dt.marine.vapor-recovery',  label: 'Marine Vapor Recovery',  unit: 'Marine',summary: 'Dock vapor recovery skid.',                   signals: ['F', 'P', 'VOC'] },
  { id: 'dt.marine.custody-meter',   label: 'Marine Custody Meter',   unit: 'Marine',summary: 'Custody-transfer flow meter.',                signals: ['F', 'T', 'P', 'density'] },
  { id: 'dt.marine.dock-pump',       label: 'Dock Pump',              unit: 'Marine',summary: 'Marine loading pump.',                        signals: ['F', 'ΔP', 'V'] },
  // Truck/Rail
  { id: 'dt.rack.truck-bay',         label: 'Truck Loading Bay',      unit: 'Rack', summary: 'Truck loading rack bay.',                      signals: ['F', 'T', 'meter'] },
  { id: 'dt.rack.rail-spot',         label: 'Rail Loading Spot',      unit: 'Rack', summary: 'Rail car loading spot.',                       signals: ['F', 'T', 'weigh'] },
  { id: 'dt.rack.additive-skid',     label: 'Rack Additive Skid',     unit: 'Rack', summary: 'Additive injection skid.',                     signals: ['F (ppm)', 'tank L'] },
  { id: 'dt.rack.loading-pump',      label: 'Rack Loading Pump',      unit: 'Rack', summary: 'Loading pump.',                                signals: ['F', 'ΔP', 'V'] },
  // Flare
  { id: 'dt.flare.elevated',         label: 'Elevated Flare',         unit: 'Flare',summary: 'Elevated flare stack.',                        signals: ['Pilot T', 'F flare', 'F purge'] },
  { id: 'dt.flare.ground',           label: 'Ground Flare',           unit: 'Flare',summary: 'Ground flare array.',                          signals: ['Pilot T', 'F'] },
  { id: 'dt.flare.ko-drum',          label: 'Flare KO Drum',          unit: 'Flare',summary: 'Flare knockout drum.',                         signals: ['L', 'T', 'P', 'A HC'] },
  { id: 'dt.flare.recovery-comp',    label: 'Flare Gas Recovery',     unit: 'Flare',summary: 'Flare gas recovery compressor.',               signals: ['Stage P', 'T', 'F', 'V'] },
  // Wastewater
  { id: 'dt.ww.api-separator',       label: 'API Separator',          unit: 'WW',   summary: 'Oil/water gravity separator.',                 signals: ['L oil/water', 'T'] },
  { id: 'dt.ww.daf',                 label: 'DAF Unit',               unit: 'WW',   summary: 'Dissolved air flotation unit.',                signals: ['F', 'ΔP', 'T'] },
  { id: 'dt.ww.aeration',            label: 'Aeration Basin',         unit: 'WW',   summary: 'Activated sludge aeration basin.',             signals: ['DO', 'T', 'MLSS'] },
  { id: 'dt.ww.clarifier',           label: 'Clarifier',              unit: 'WW',   summary: 'Secondary clarifier.',                         signals: ['L', 'T', 'sludge blanket'] },
  // Cooling
  { id: 'dt.ct.cell',                label: 'Cooling Tower Cell',     unit: 'CT',   summary: 'Induced-draft cooling tower cell.',            signals: ['T in/out', 'fan kW', 'drift'] },
  { id: 'dt.ct.cw-pump',             label: 'Cooling Water Pump',     unit: 'CT',   summary: 'Cooling water circulating pump.',              signals: ['F', 'ΔP', 'V'] },
  { id: 'dt.ct.analyzer',            label: 'Cooling Water Analyzer', unit: 'CT',   summary: 'Conductivity / Cl / pH analyzer.',             signals: ['cond', 'Cl', 'ORP', 'pH'] },
  // Substation
  { id: 'dt.elec.transformer',       label: 'Main Transformer',       unit: 'Elec', summary: 'Main step-down transformer.',                  signals: ['MVA', 'oil T', 'winding T', 'DGA'] },
  { id: 'dt.elec.mcc',               label: 'MCC Line-up',            unit: 'Elec', summary: 'Motor control center line-up.',                signals: ['kW/breaker', 'T'] },
  { id: 'dt.elec.diesel-gen',        label: 'Emergency Diesel Gen.',  unit: 'Elec', summary: 'Emergency diesel generator.',                  signals: ['kW', 'fuel L', 'T', 'V'] },
  // Plant air / N2
  { id: 'dt.air.compressor',         label: 'Plant Air Compressor',   unit: 'Air',  summary: 'Plant + instrument air compressor.',           signals: ['Stage P', 'T', 'F', 'V'] },
  { id: 'dt.air.dryer',              label: 'Instrument Air Dryer',   unit: 'Air',  summary: 'Desiccant air dryer.',                         signals: ['Dew pt', 'ΔP', 'cycle'] },
  { id: 'dt.air.receiver',           label: 'Air Receiver',           unit: 'Air',  summary: 'Plant air receiver vessel.',                   signals: ['P', 'L'] },
  { id: 'dt.n2.skid',                label: 'N₂ Generation Skid',     unit: 'N₂',   summary: 'PSA / membrane N₂ skid.',                      signals: ['Purity', 'F', 'P'] },
  // Fire water
  { id: 'dt.fw.tank',                label: 'Fire Water Tank',        unit: 'FW',   summary: 'Fire water storage tank.',                     signals: ['L', 'T'] },
  { id: 'dt.fw.diesel-pump',         label: 'Diesel Fire Pump',       unit: 'FW',   summary: 'Diesel-driven fire water pump.',               signals: ['F', 'ΔP', 'V', 'fuel L'] },
  { id: 'dt.fw.deluge-valve',        label: 'Deluge Valve',           unit: 'FW',   summary: 'Deluge valve station.',                        signals: ['H', 'P'] },
  // Pipe rack / control / lab
  { id: 'dt.rack.spine',             label: 'Pipe Rack Spine',        unit: 'Rack', summary: 'Major pipe-rack spine span.',                  signals: ['T per line', 'F at meter'] },
  { id: 'dt.rack.steam-tracer',      label: 'Steam Tracer Header',    unit: 'Rack', summary: 'Steam tracer header for heated lines.',        signals: ['T', 'F', 'condensate L'] },
  { id: 'dt.ctrl.dcs-room',          label: 'DCS Server Room',        unit: 'Ctrl', summary: 'Control building DCS server room.',            signals: ['T', 'RH', 'smoke', 'UPS'] },
  { id: 'dt.ctrl.console',           label: 'Operator Console',       unit: 'Ctrl', summary: 'Control room operator console.',               signals: ['(geometry)'] },
  { id: 'dt.lab.bench',              label: 'Lab Analyzer Bench',     unit: 'Lab',  summary: 'GC / sulfur / octane analyzer bench.',         signals: ['A (lab batch)'] },
];

function digitalTwinClassNodes(): CdfNodeSpec[] {
  // Layout: 4-wide grid inside the digital-twin region.
  return DIGITAL_TWIN_CLASSES.map((c, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return {
      id: c.id,
      cluster: 'digital-twin' as const,
      label: c.label,
      section: '11',
      summary: `[${c.unit}] ${c.summary}`,
      endpointCount: c.signals.length,
      primaryEndpoints: c.signals.map((s) => `signal: ${s}`),
      relevantTo: c.fit ?? 'medium',
      position: place('digital-twin', col, row),
    };
  });
}

const MEMBERS: CdfNodeSpec[] = [
  // ─────────────── 1. Industrial Core ───────────────
  {
    id: 'assets',
    cluster: 'industrial-core',
    label: 'Assets',
    section: '1.1',
    summary: 'Equipment hierarchy. Station → Compressor → Cylinder/Rod/Valve/Bearing/Impeller. Backbone of the digital twin.',
    endpointCount: 8,
    primaryEndpoints: [
      'POST /assets',
      'POST /assets/byids',
      'POST /assets/list',
      'POST /assets/search',
      'POST /assets/aggregate',
      'POST /assets/update',
      'POST /assets/delete',
      'GET /assets/{id}',
    ],
    relevantTo: 'high',
    appLinks: [{ to: 'dashboard', label: 'Compressor list & health' }],
    position: place('industrial-core', 0, 0),
  },
  {
    id: 'timeseries',
    cluster: 'industrial-core',
    label: 'Time Series',
    section: '1.2',
    summary: 'One series per signal (vibration RMS, FFT band, rod drop, bearing temp, ΔP, RPM). Linked to asset by assetId.',
    endpointCount: 10,
    primaryEndpoints: [
      'POST /timeseries',
      'POST /timeseries/byids',
      'POST /timeseries/list',
      'POST /timeseries/data',
      'POST /timeseries/data/list',
      'POST /timeseries/data/latest',
      'POST /timeseries/synthetic/query',
      'POST /timeseries/subscriptions',
      'POST /timeseries/aggregate',
      'POST /timeseries/search',
    ],
    relevantTo: 'high',
    appLinks: [{ to: 'monitoring', label: 'Sensor charts' }],
    position: place('industrial-core', 1, 0),
  },
  {
    id: 'sequences',
    cluster: 'industrial-core',
    label: 'Sequences',
    section: '1.3',
    summary: 'Numbered tables for FFT spectra (row = bin) and per-stroke recip indicator diagrams.',
    endpointCount: 6,
    primaryEndpoints: [
      'POST /sequences',
      'POST /sequences/byids',
      'POST /sequences/list',
      'POST /sequences/data',
      'POST /sequences/data/list',
      'POST /sequences/data/latest',
    ],
    relevantTo: 'high',
    appLinks: [{ to: 'monitoring', label: 'FFT viewer' }],
    position: place('industrial-core', 0, 1),
  },
  {
    id: 'events',
    cluster: 'industrial-core',
    label: 'Events',
    section: '1.4',
    summary: 'Alerts, inspections, maintenance log entries. Asset-linked with start/end timestamps.',
    endpointCount: 7,
    primaryEndpoints: [
      'POST /events',
      'POST /events/byids',
      'POST /events/list',
      'POST /events/search',
      'POST /events/aggregate',
      'POST /events/update',
      'POST /events/delete',
    ],
    relevantTo: 'high',
    appLinks: [
      { to: 'maintenance', label: 'Maintenance log' },
      { to: 'decisions', label: 'Alerts/recommendations' },
    ],
    position: place('industrial-core', 1, 1),
  },
  {
    id: 'relationships',
    cluster: 'industrial-core',
    label: 'Relationships',
    section: '1.5',
    summary: 'Non-hierarchical cross-links between asset, time series, event, and file resources.',
    endpointCount: 5,
    primaryEndpoints: [
      'POST /relationships',
      'POST /relationships/byids',
      'POST /relationships/list',
      'POST /relationships/update',
      'POST /relationships/delete',
    ],
    relevantTo: 'high',
    position: place('industrial-core', 0, 2),
  },
  {
    id: 'files',
    cluster: 'industrial-core',
    label: 'Files',
    section: '3',
    summary: 'P&ID PDFs, manuals, reports. Source for diagram parsing and document parsing.',
    endpointCount: 9,
    primaryEndpoints: [
      'POST /files',
      'POST /files/byids',
      'POST /files/list',
      'POST /files/search',
      'POST /files/uploadlink',
      'POST /files/initmultipartupload',
      'POST /files/downloadlink',
      'POST /files/update',
      'GET /files/{id}',
    ],
    relevantTo: 'high',
    appLinks: [{ to: 'diagram', label: 'P&ID diagram' }],
    position: place('industrial-core', 1, 2),
  },
  {
    id: 'labels',
    cluster: 'industrial-core',
    label: 'Labels',
    section: '1.6',
    summary: 'Typed tags (compressor:reciprocating, failure:rod-drop, severity:critical) applied to assets, events, files.',
    endpointCount: 4,
    primaryEndpoints: [
      'POST /labels',
      'POST /labels/byids',
      'POST /labels/list',
      'POST /labels/delete',
    ],
    relevantTo: 'medium',
    position: place('industrial-core', 0, 3),
  },
  {
    id: 'datasets',
    cluster: 'industrial-core',
    label: 'Datasets',
    section: '1.7',
    summary: 'Per-station scoping for governance and lineage. Groups assets, time series, files together.',
    endpointCount: 4,
    primaryEndpoints: [
      'POST /datasets',
      'POST /datasets/byids',
      'POST /datasets/list',
      'POST /datasets/aggregate',
    ],
    relevantTo: 'medium',
    position: place('industrial-core', 1, 3),
  },
  {
    id: 'dataproducts',
    cluster: 'industrial-core',
    label: 'Data Products',
    section: '1.7',
    summary: 'Versioned data product surfaces (e.g. "Compressor Health" v1.0).',
    endpointCount: 2,
    primaryEndpoints: [
      'POST /dataproducts',
      'GET /dataproducts/{externalId}/versions/{version}',
    ],
    relevantTo: 'medium',
    position: place('industrial-core', 0, 4),
  },
  {
    id: 'units',
    cluster: 'industrial-core',
    label: 'Units',
    section: '1.8',
    summary: 'Engineering unit catalog (mm/s RMS, psig, °F, mils). Paired with timeseries unitExternalId.',
    endpointCount: 4,
    primaryEndpoints: [
      'GET /units',
      'POST /units/byids',
      'GET /units/systems',
      'GET /units/{externalId}',
    ],
    relevantTo: 'medium',
    position: place('industrial-core', 1, 4),
  },

  // ─────────────── 2. Contextualization ───────────────
  {
    id: 'entity-matching',
    cluster: 'contextualization',
    label: 'Entity Matching',
    section: '2.1',
    summary: 'ML link from sensor tag CSVs to assets and time series. Replaces hand-coded asset wiring.',
    endpointCount: 6,
    primaryEndpoints: [
      'POST /context/entitymatching',
      'POST /context/entitymatching/predict',
      'POST /context/entitymatching/refit',
      'GET /context/entitymatching/jobs/{jobId}',
      'POST /context/entitymatching/byids',
      'POST /context/entitymatching/list',
    ],
    relevantTo: 'high',
    position: place('contextualization', 0, 0),
  },
  {
    id: 'diagram-parsing',
    cluster: 'contextualization',
    label: 'Diagram Parsing',
    section: '2.2',
    summary: 'Newer P&ID parsing API. Detects symbols, persists parsed diagrams, exports SVG for React Flow.',
    endpointCount: 9,
    primaryEndpoints: [
      'POST /diagram-parsing/parsing/instant',
      'POST /diagram-parsing/parsing/full',
      'POST /diagram-parsing/parsing/symbol-detection',
      'POST /diagram-parsing/diagrams',
      'GET /diagram-parsing/diagrams/{diagramId}',
      'POST /diagram-parsing/entities',
      'POST /diagram-parsing/symbols',
      'POST /diagram-parsing/connections',
      'POST /diagram-parsing/libraries',
    ],
    relevantTo: 'high',
    appLinks: [{ to: 'diagram', label: 'P&ID diagram' }],
    position: place('contextualization', 1, 0),
  },
  {
    id: 'legacy-context-diagram',
    cluster: 'contextualization',
    label: 'Legacy Diagram',
    section: '2.2',
    summary: 'Older diagram detect/convert jobs, still in spec but superseded by /diagram-parsing/*.',
    endpointCount: 4,
    primaryEndpoints: [
      'POST /context/diagram/detect',
      'GET /context/diagram/detect/{jobId}',
      'POST /context/diagram/convert',
      'GET /context/diagram/convert/{jobId}',
    ],
    relevantTo: 'low',
    appLinks: [{ to: 'diagram', label: 'P&ID diagram' }],
    position: place('contextualization', 0, 1),
  },
  {
    id: 'annotations',
    cluster: 'contextualization',
    label: 'Annotations',
    section: '2.3',
    summary: 'Persisted "this region of file X is asset Y" links. Output of diagram parsing and vision.',
    endpointCount: 6,
    primaryEndpoints: [
      'POST /annotations',
      'POST /annotations/byids',
      'POST /annotations/list',
      'POST /annotations/suggest',
      'POST /annotations/update',
      'POST /annotations/delete',
    ],
    relevantTo: 'high',
    appLinks: [{ to: 'diagram', label: 'P&ID diagram' }],
    position: place('contextualization', 1, 1),
  },
  {
    id: 'vision',
    cluster: 'contextualization',
    label: 'Vision',
    section: '2.4',
    summary: 'Image-based extraction: nameplate OCR, gauge reading, thermal anomaly detection.',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /context/vision/extract',
      'GET /context/vision/extract/{jobId}',
      'POST /context/vision/segment',
    ],
    relevantTo: 'high',
    position: place('contextualization', 0, 2),
  },
  {
    id: 'document-parser',
    cluster: 'contextualization',
    label: 'Document Parser',
    section: '2.5',
    summary: 'Async parsing of OEM manuals and reports into structured passages.',
    endpointCount: 5,
    primaryEndpoints: [
      'POST /context/documentparser/jobs',
      'POST /context/documentparser/jobs/start',
      'POST /context/documentparser/jobs/byids',
      'POST /context/documentparser/jobs/write',
      'GET /context/documentparser/{jobId}',
    ],
    relevantTo: 'high',
    position: place('contextualization', 1, 2),
  },

  // ─────────────── 3. Documents ───────────────
  {
    id: 'documents',
    cluster: 'documents',
    label: 'Documents',
    section: '3',
    summary: 'Full-text and semantic passage search over parsed files. Grounding for AI ask-a-document.',
    endpointCount: 6,
    primaryEndpoints: [
      'POST /documents/list',
      'POST /documents/search',
      'POST /documents/aggregate',
      'POST /documents/passages/search',
      'POST /documents/content',
      'GET /documents/{documentId}/preview/pdf',
    ],
    relevantTo: 'high',
    position: place('documents', 0, 0),
  },

  // ─────────────── 4. Data Modeling (FDM) ───────────────
  {
    id: 'spaces',
    cluster: 'data-modeling',
    label: 'Spaces',
    section: '4',
    summary: 'Namespace per project (e.g. midstream_guardian).',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /models/spaces',
      'POST /models/spaces/byids',
      'POST /models/spaces/delete',
    ],
    relevantTo: 'medium',
    position: place('data-modeling', 0, 0),
  },
  {
    id: 'containers',
    cluster: 'data-modeling',
    label: 'Containers',
    section: '4',
    summary: 'Storage containers for typed properties; underpins views.',
    endpointCount: 4,
    primaryEndpoints: [
      'POST /models/containers',
      'POST /models/containers/byids',
      'POST /models/containers/indexes',
      'POST /models/containers/constraints',
    ],
    relevantTo: 'medium',
    position: place('data-modeling', 1, 0),
  },
  {
    id: 'views',
    cluster: 'data-modeling',
    label: 'Views',
    section: '4',
    summary: 'Typed views (Compressor, Stage, Valve) layered over containers.',
    endpointCount: 2,
    primaryEndpoints: [
      'POST /models/views',
      'POST /models/views/byids',
    ],
    relevantTo: 'medium',
    position: place('data-modeling', 0, 1),
  },
  {
    id: 'datamodels',
    cluster: 'data-modeling',
    label: 'Data Models',
    section: '4',
    summary: 'The schema definition stitching views and containers into a cohesive twin model.',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /models/datamodels',
      'POST /models/datamodels/byids',
      'POST /models/datamodels/delete',
    ],
    relevantTo: 'medium',
    position: place('data-modeling', 1, 1),
  },
  {
    id: 'instances',
    cluster: 'data-modeling',
    label: 'Instances',
    section: '4',
    summary: 'Typed-instance CRUD, graph query, and change-feed sync.',
    endpointCount: 6,
    primaryEndpoints: [
      'POST /models/instances',
      'POST /models/instances/byids',
      'POST /models/instances/list',
      'POST /models/instances/search',
      'POST /models/instances/query',
      'POST /models/instances/sync',
    ],
    relevantTo: 'medium',
    position: place('data-modeling', 0, 2),
  },
  {
    id: 'fdm-statistics',
    cluster: 'data-modeling',
    label: 'Statistics',
    section: '4',
    summary: 'Capacity reporting per space.',
    endpointCount: 3,
    primaryEndpoints: [
      'GET /models/statistics',
      'GET /models/statistics/spaces',
      'POST /models/statistics/spaces/byids',
    ],
    relevantTo: 'low',
    position: place('data-modeling', 1, 2),
  },

  // ─────────────── 5. Streaming & Ingestion ───────────────
  {
    id: 'streams',
    cluster: 'streaming',
    label: 'Streams',
    section: '5',
    summary: 'Append-only event/sample streams: sync, upsert, filter, aggregate, delete.',
    endpointCount: 5,
    primaryEndpoints: [
      'POST /streams',
      'GET /streams/{streamId}',
      'POST /streams/{streamId}/records/sync',
      'POST /streams/{streamId}/records/upsert',
      'POST /streams/{streamId}/records/filter',
    ],
    relevantTo: 'medium',
    position: place('streaming', 0, 0),
  },
  {
    id: 'raw',
    cluster: 'streaming',
    label: 'RAW',
    section: '5',
    summary: 'Staging tables for landing CSV/JSON sensor dumps before transformation.',
    endpointCount: 4,
    primaryEndpoints: [
      'POST /raw/dbs',
      'POST /raw/dbs/{dbName}/tables',
      'POST /raw/dbs/{dbName}/tables/{tableName}/rows',
      'GET /raw/dbs/{dbName}/tables/{tableName}/cursors',
    ],
    relevantTo: 'medium',
    position: place('streaming', 1, 0),
  },
  {
    id: 'extpipes',
    cluster: 'streaming',
    label: 'Extraction Pipelines',
    section: '5',
    summary: 'Registration and run history for extraction pipelines.',
    endpointCount: 4,
    primaryEndpoints: [
      'POST /extpipes',
      'POST /extpipes/runs',
      'POST /extpipes/config',
      'POST /extpipes/config/revisions',
    ],
    relevantTo: 'medium',
    position: place('streaming', 0, 1),
  },
  {
    id: 'integrations',
    cluster: 'streaming',
    label: 'Integrations',
    section: '5',
    summary: 'Newer integration framework: checkin, sync, errors, history.',
    endpointCount: 6,
    primaryEndpoints: [
      'POST /integrations',
      'POST /integrations/checkin',
      'POST /integrations/sync',
      'POST /integrations/errors',
      'POST /integrations/history',
      'POST /integrations/extpipes/runs',
    ],
    relevantTo: 'medium',
    position: place('streaming', 1, 1),
  },
  {
    id: 'hosted-extractors',
    cluster: 'streaming',
    label: 'Hosted Extractors',
    section: '5',
    summary: 'No-VM extractors (e.g. MQTT from a station SCADA). Sources, preview, mappings.',
    endpointCount: 4,
    primaryEndpoints: [
      'POST /hostedextractors/sources',
      'POST /hostedextractors/preview',
      'POST /hostedextractors/mappings',
      'POST /hostedextractors/mappings/byids',
    ],
    relevantTo: 'medium',
    position: place('streaming', 0, 2),
  },
  {
    id: 'extractors',
    cluster: 'streaming',
    label: 'Extractor Catalog',
    section: '5',
    summary: 'Catalog of releases, sources, solutions, and schemas for self-hosted extractors.',
    endpointCount: 5,
    primaryEndpoints: [
      'GET /extractors',
      'GET /extractors/releases',
      'GET /extractors/sources',
      'GET /extractors/solutions',
      'GET /extractors/schemas/{extractor}/{version}',
    ],
    relevantTo: 'low',
    position: place('streaming', 1, 2),
  },
  {
    id: 'transformations',
    cluster: 'streaming',
    label: 'Transformations',
    section: '5',
    summary: 'SQL-style data prep into asset / time series / event shape.',
    endpointCount: 6,
    primaryEndpoints: [
      'POST /transformations',
      'POST /transformations/run',
      'POST /transformations/jobs',
      'POST /transformations/schedules',
      'POST /transformations/query/run',
      'GET /transformations/schema/{schemaType}',
    ],
    relevantTo: 'medium',
    position: place('streaming', 0, 3),
  },

  // ─────────────── 6. Compute & Orchestration ───────────────
  {
    id: 'functions',
    cluster: 'compute',
    label: 'Functions',
    section: '6',
    summary: 'Hosted Python. Could host the HiGHS optimizer or a decision-engine kernel remotely.',
    endpointCount: 5,
    primaryEndpoints: [
      'POST /functions',
      'POST /functions/{functionId}/call',
      'POST /functions/{functionId}/calls/list',
      'POST /functions/schedules',
      'GET /functions/limits',
    ],
    relevantTo: 'medium',
    appLinks: [{ to: 'decisions', label: 'Decision engine' }],
    position: place('compute', 0, 0),
  },
  {
    id: 'function-apps',
    cluster: 'compute',
    label: 'Function Apps',
    section: '6',
    summary: 'Newer function-apps with an MCP tool surface for AI use.',
    endpointCount: 3,
    primaryEndpoints: [
      'GET /function-apps',
      'POST /function-apps/{functionExternalId}/calls',
      'POST /function-apps/{functionExternalId}/mcp',
    ],
    relevantTo: 'medium',
    position: place('compute', 1, 0),
  },
  {
    id: 'workflows',
    cluster: 'compute',
    label: 'Workflows',
    section: '6',
    summary: 'Orchestration of parse → match → analyze → recommend pipelines.',
    endpointCount: 5,
    primaryEndpoints: [
      'POST /workflows',
      'POST /workflows/versions',
      'POST /workflows/{workflowExternalId}/versions/{version}/run',
      'POST /workflows/executions',
      'POST /workflows/triggers',
    ],
    relevantTo: 'medium',
    position: place('compute', 0, 1),
  },
  {
    id: 'simulators',
    cluster: 'compute',
    label: 'Simulators',
    section: '6',
    summary: 'Couple to a vendor simulator (Aspen etc.) for what-if maintenance scenarios.',
    endpointCount: 6,
    primaryEndpoints: [
      'POST /simulators',
      'POST /simulators/models',
      'POST /simulators/models/revisions',
      'POST /simulators/routines',
      'POST /simulators/run',
      'POST /simulators/runs/poll',
    ],
    relevantTo: 'medium',
    appLinks: [{ to: 'twin', label: '3D digital twin' }],
    position: place('compute', 1, 1),
  },
  {
    id: 'process-signals',
    cluster: 'compute',
    label: 'Process Signals',
    section: '6',
    summary: 'Push-style signal routing: sinks, subscriptions, signal write.',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /processes/signals/sinks',
      'POST /processes/signals/subscriptions',
      'POST /api/v1/processes/signals',
    ],
    relevantTo: 'low',
    position: place('compute', 0, 2),
  },

  // ─────────────── 7. AI Surfaces ───────────────
  {
    id: 'ai-chat',
    cluster: 'ai',
    label: 'AI Chat Completions',
    section: '7',
    summary: 'Chat against the contextualized graph. Powers FR-07 voice/alert summaries.',
    endpointCount: 1,
    primaryEndpoints: ['POST /ai/chat/completions'],
    relevantTo: 'medium',
    position: place('ai', 0, 0),
  },
  {
    id: 'ai-embeddings',
    cluster: 'ai',
    label: 'AI Embeddings',
    section: '7',
    summary: 'Embed manual passages and fault-library entries for semantic search.',
    endpointCount: 1,
    primaryEndpoints: ['POST /ai/embeddings'],
    relevantTo: 'medium',
    position: place('ai', 1, 0),
  },
  {
    id: 'ai-agents',
    cluster: 'ai',
    label: 'AI Agents',
    section: '7',
    summary: 'Persistent reliability-engineer agent with conversations.',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /ai/agents',
      'POST /ai/agents/chat',
      'POST /ai/agents/conversations',
    ],
    relevantTo: 'medium',
    position: place('ai', 0, 1),
  },
  {
    id: 'ai-tools-documents',
    cluster: 'ai',
    label: 'AI Tools · Documents',
    section: '7',
    summary: '"What does API 618 say about valve life?" against ingested manuals.',
    endpointCount: 2,
    primaryEndpoints: [
      'POST /ai/tools/documents/ask',
      'POST /ai/tools/documents/summarize',
    ],
    relevantTo: 'medium',
    // No first-class app link yet — manual ask-a-doc UI not built.
    position: place('ai', 1, 1),
  },
  {
    id: 'ai-tools-query',
    cluster: 'ai',
    label: 'AI Tools · Query',
    section: '7',
    summary: 'Natural-language → CDF query for diagnostics over instances/time-series/assets.',
    endpointCount: 2,
    primaryEndpoints: [
      'POST /ai/tools/query/generate',
      'POST /ai/tools/query/execute',
    ],
    relevantTo: 'medium',
    position: place('ai', 0, 2),
  },
  {
    id: 'ai-evals',
    cluster: 'ai',
    label: 'AI Evals',
    section: '7',
    summary: 'Ground-truth scoring for the decision engine.',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /ai/evals',
      'POST /ai/evals/runs',
      'POST /ai/evals/metrics/correctness',
    ],
    relevantTo: 'medium',
    position: place('ai', 1, 2),
  },
  {
    id: 'ai-services',
    cluster: 'ai',
    label: 'AI Services',
    section: '7',
    summary: 'Capacity availability and usage metric aggregation.',
    endpointCount: 2,
    primaryEndpoints: [
      'GET /ai/services/availability',
      'POST /ai/usage/metrics/aggregate',
    ],
    relevantTo: 'low',
    position: place('ai', 0, 3),
  },

  // ─────────────── 8. Rules ───────────────
  {
    id: 'rulesets',
    cluster: 'rules',
    label: 'Rulesets',
    section: '8',
    summary: 'Versioned rule sets — codified prescriptive logic ("if rod drop > X, schedule inspection in 14d").',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /rulesets',
      'GET /rulesets/{externalId}',
      'POST /rulesets/byids',
    ],
    relevantTo: 'low',
    appLinks: [{ to: 'decisions', label: 'Decision engine' }],
    position: place('rules', 0, 0),
  },
  {
    id: 'ruleset-versions',
    cluster: 'rules',
    label: 'Ruleset Versions',
    section: '8',
    summary: 'Per-version manage / rollback for rule sets.',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /rulesets/{externalId}/versions',
      'POST /rulesetversions/byids',
      'POST /rulesets/{externalId}/versions/delete',
    ],
    relevantTo: 'low',
    position: place('rules', 1, 0),
  },

  // ─────────────── 9. Identity & Governance ───────────────
  {
    id: 'principals',
    cluster: 'identity',
    label: 'Principals',
    section: '9',
    summary: 'Whoami / principal admin.',
    endpointCount: 3,
    primaryEndpoints: [
      'GET /principals/me',
      'GET /api/v1/principals/me',
      'POST /principals/{principal}/sessions',
    ],
    relevantTo: 'low',
    position: place('identity', 0, 0),
  },
  {
    id: 'profiles',
    cluster: 'identity',
    label: 'Profiles',
    section: '9',
    summary: 'User profile read/search.',
    endpointCount: 4,
    primaryEndpoints: [
      'GET /profiles/me',
      'POST /profiles',
      'POST /profiles/byids',
      'POST /profiles/search',
    ],
    relevantTo: 'low',
    position: place('identity', 1, 0),
  },
  {
    id: 'sessions',
    cluster: 'identity',
    label: 'Sessions',
    section: '9',
    summary: 'OAuth-style session lifecycle.',
    endpointCount: 6,
    primaryEndpoints: [
      'POST /sessions',
      'POST /sessions/token',
      'POST /sessions/byids',
      'POST /sessions/batchrefresh',
      'POST /sessions/revoke',
      'POST /token/inspect',
    ],
    relevantTo: 'low',
    position: place('identity', 0, 1),
  },
  {
    id: 'orgs',
    cluster: 'identity',
    label: 'Orgs',
    section: '9',
    summary: 'Org / project / principal admin.',
    endpointCount: 4,
    primaryEndpoints: [
      'GET /orgs/{org}',
      'GET /orgs/{org}/projects',
      'GET /orgs/{org}/principals',
      'POST /orgs/{org}/principals/byids',
    ],
    relevantTo: 'low',
    position: place('identity', 1, 1),
  },
  {
    id: 'projects',
    cluster: 'identity',
    label: 'Projects',
    section: '9',
    summary: 'Project lookup.',
    endpointCount: 2,
    primaryEndpoints: [
      'GET /projects',
      'GET /projects/{project}',
    ],
    relevantTo: 'low',
    position: place('identity', 0, 2),
  },
  {
    id: 'security-categories',
    cluster: 'identity',
    label: 'Security Categories',
    section: '9',
    summary: 'Per-row ACLs.',
    endpointCount: 2,
    primaryEndpoints: [
      'POST /securitycategories',
      'POST /securitycategories/delete',
    ],
    relevantTo: 'low',
    position: place('identity', 1, 2),
  },
  {
    id: 'token',
    cluster: 'identity',
    label: 'Token',
    section: '9',
    summary: 'Token introspection.',
    endpointCount: 1,
    primaryEndpoints: ['POST /token/inspect'],
    relevantTo: 'low',
    position: place('identity', 0, 3),
  },

  // ─────────────── 10. Other / Parked ───────────────
  {
    id: 'geospatial',
    cluster: 'other',
    label: 'Geospatial',
    section: '10',
    summary: 'GIS / GPS — only useful if station GPS or pipeline GIS is in scope.',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /geospatial/compute',
      'GET /geospatial/crs',
      'POST /geospatial/featuretypes',
    ],
    relevantTo: 'none',
    position: place('other', 0, 0),
  },
  {
    id: 'seismic',
    cluster: 'other',
    label: 'Seismic',
    section: '10',
    summary: 'Upstream / exploration data. Not relevant for midstream compression.',
    endpointCount: 2,
    primaryEndpoints: [
      'POST /seismic/batchdownload',
      'GET /seismic/seismics/segy/{seismicId}',
    ],
    relevantTo: 'none',
    position: place('other', 1, 0),
  },
  {
    id: 'postgres-gateway',
    cluster: 'other',
    label: 'Postgres Gateway',
    section: '10',
    summary: 'Read-side BI integration via Postgres protocol.',
    endpointCount: 2,
    primaryEndpoints: [
      'POST /postgresgateway',
      'GET /postgresgateway/tables/{username}',
    ],
    relevantTo: 'none',
    position: place('other', 0, 1),
  },
  {
    id: 'sap-writeback',
    cluster: 'other',
    label: 'SAP Writeback',
    section: '10',
    summary: 'Bidirectional SAP integration. Out of scope for D1 Phase 1.',
    endpointCount: 4,
    primaryEndpoints: [
      'POST /writeback/sap/endpoints',
      'POST /writeback/sap/instances',
      'POST /writeback/sap/mappings',
      'POST /writeback/sap/requests',
    ],
    relevantTo: 'none',
    position: place('other', 1, 1),
  },
  {
    id: 'report-deletion',
    cluster: 'other',
    label: 'Report Deletion',
    section: '10',
    summary: 'GDPR-style deletion reporting.',
    endpointCount: 3,
    primaryEndpoints: [
      'POST /reportdeletion',
      'POST /reportdeletion/pending',
      'POST /reportdeletion/reset',
    ],
    relevantTo: 'none',
    position: place('other', 0, 2),
  },

  // ─────────────── 11. Digital Twin (PRISM) ───────────────
  // One node per equipment class. Many 3D instances (in
  // DigitalTwin3D.data.ts) bind to a single class node via
  // `cogniteNodeId`. Classes are grouped by process unit / utility.
  ...digitalTwinClassNodes(),
];


/** Public helper so the 3D viewer can resolve a class id back to its node spec. */
export function getDigitalTwinClassNode(classId: string): CdfNodeSpec | undefined {
  return CDF_GRAPH.nodes.find((n) => n.id === classId);
}

const EDGES: CdfEdgeSpec[] = [
  // ─── Asset graph: link-by-id between core resources ───
  {
    id: 'e.assets-timeseries',
    source: 'assets',
    target: 'timeseries',
    label: 'assetId',
    describes: 'Time series carry an assetId pointing at the asset they sense.',
    kind: 'link-by-id',
  },
  {
    id: 'e.assets-events',
    source: 'assets',
    target: 'events',
    label: 'assetIds[]',
    describes: 'Events list the asset(s) they pertain to (alerts, inspections, work).',
    kind: 'link-by-id',
  },
  {
    id: 'e.assets-files',
    source: 'assets',
    target: 'files',
    label: 'assetIds[]',
    describes: 'Files (manuals, P&IDs, photos) reference assets they document.',
    kind: 'link-by-id',
  },
  {
    id: 'e.assets-relationships',
    source: 'assets',
    target: 'relationships',
    label: 'source/target',
    describes: 'Relationships connect non-hierarchical asset pairings.',
    kind: 'link-by-id',
  },
  {
    id: 'e.assets-sequences',
    source: 'assets',
    target: 'sequences',
    label: 'assetId',
    describes: 'Sequences (FFT spectra, indicator cards) attach to a parent asset.',
    kind: 'link-by-id',
  },
  {
    id: 'e.assets-labels',
    source: 'labels',
    target: 'assets',
    describes: 'Labels apply to assets to drive categorization.',
    kind: 'link-by-id',
  },
  {
    id: 'e.datasets-assets',
    source: 'datasets',
    target: 'assets',
    label: 'dataSetId',
    describes: 'Assets carry a dataSetId pointing at their governance scope.',
    kind: 'link-by-id',
  },
  {
    id: 'e.datasets-timeseries',
    source: 'datasets',
    target: 'timeseries',
    label: 'dataSetId',
    describes: 'Time series carry a dataSetId.',
    kind: 'link-by-id',
  },
  {
    id: 'e.units-timeseries',
    source: 'units',
    target: 'timeseries',
    label: 'unitExternalId',
    describes: 'Each time series declares a unitExternalId from the units catalog.',
    kind: 'link-by-id',
  },
  {
    id: 'e.dataproducts-datasets',
    source: 'dataproducts',
    target: 'datasets',
    describes: 'Data products surface curated datasets.',
    kind: 'link-by-id',
  },

  // ─── Contextualization → core resources ───
  {
    id: 'e.diagram-parsing-annotations',
    source: 'diagram-parsing',
    target: 'annotations',
    describes: 'Diagram parsing produces annotations linking symbols to entities.',
    kind: 'produces',
  },
  {
    id: 'e.legacy-diagram-annotations',
    source: 'legacy-context-diagram',
    target: 'annotations',
    describes: 'The legacy diagram service also writes annotation links.',
    kind: 'produces',
  },
  {
    id: 'e.annotations-assets',
    source: 'annotations',
    target: 'assets',
    label: 'annotatedResource',
    describes: 'Annotations resolve to an asset (or other resource) by id.',
    kind: 'link-by-id',
  },
  {
    id: 'e.annotations-files',
    source: 'annotations',
    target: 'files',
    label: 'annotatedResource',
    describes: 'Annotations live on a parent file (the page they sit on).',
    kind: 'link-by-id',
  },
  {
    id: 'e.files-diagram-parsing',
    source: 'files',
    target: 'diagram-parsing',
    describes: 'Diagram parsing consumes file blobs (PDF / image P&IDs).',
    kind: 'queries',
  },
  {
    id: 'e.files-document-parser',
    source: 'files',
    target: 'document-parser',
    describes: 'The document parser runs on uploaded file blobs.',
    kind: 'queries',
  },
  {
    id: 'e.document-parser-documents',
    source: 'document-parser',
    target: 'documents',
    describes: 'Document parser output materialises as searchable documents.',
    kind: 'produces',
  },
  {
    id: 'e.entity-matching-assets',
    source: 'entity-matching',
    target: 'assets',
    describes: 'Entity matching predicts links from external entities to assets.',
    kind: 'produces',
  },
  {
    id: 'e.entity-matching-timeseries',
    source: 'entity-matching',
    target: 'timeseries',
    describes: 'Entity matching maps tag strings to time series.',
    kind: 'produces',
  },
  {
    id: 'e.vision-annotations',
    source: 'vision',
    target: 'annotations',
    describes: 'Vision results land as annotations on the source image.',
    kind: 'produces',
  },
  {
    id: 'e.vision-files',
    source: 'files',
    target: 'vision',
    describes: 'Vision consumes image files (nameplate photos, thermal).',
    kind: 'queries',
  },

  // ─── Data modeling internal ───
  {
    id: 'e.spaces-datamodels',
    source: 'spaces',
    target: 'datamodels',
    describes: 'Data models live within a space.',
    kind: 'link-by-id',
  },
  {
    id: 'e.datamodels-views',
    source: 'datamodels',
    target: 'views',
    describes: 'A data model composes multiple typed views.',
    kind: 'link-by-id',
  },
  {
    id: 'e.containers-views',
    source: 'containers',
    target: 'views',
    describes: 'Views project properties out of one or more containers.',
    kind: 'link-by-id',
  },
  {
    id: 'e.views-instances',
    source: 'views',
    target: 'instances',
    describes: 'Instances are typed against a view.',
    kind: 'link-by-id',
  },

  // ─── Streaming & ingestion → core resources ───
  {
    id: 'e.raw-transformations',
    source: 'raw',
    target: 'transformations',
    describes: 'Transformations read RAW staging tables as source.',
    kind: 'queries',
  },
  {
    id: 'e.transformations-assets',
    source: 'transformations',
    target: 'assets',
    describes: 'Transformations write into the assets resource type.',
    kind: 'produces',
  },
  {
    id: 'e.transformations-timeseries',
    source: 'transformations',
    target: 'timeseries',
    describes: 'Transformations also produce time series rows.',
    kind: 'produces',
  },
  {
    id: 'e.transformations-events',
    source: 'transformations',
    target: 'events',
    describes: 'Transformations can emit events from RAW data.',
    kind: 'produces',
  },
  {
    id: 'e.extpipes-raw',
    source: 'extpipes',
    target: 'raw',
    describes: 'Extraction pipelines land their output in RAW tables.',
    kind: 'produces',
  },
  {
    id: 'e.integrations-extpipes',
    source: 'integrations',
    target: 'extpipes',
    describes: 'Integrations register and report runs against extpipes.',
    kind: 'produces',
  },
  {
    id: 'e.hosted-extractors-streams',
    source: 'hosted-extractors',
    target: 'streams',
    describes: 'Hosted extractors emit into append-only streams.',
    kind: 'produces',
  },
  {
    id: 'e.streams-timeseries',
    source: 'streams',
    target: 'timeseries',
    describes: 'Stream samples land as time-series datapoints.',
    kind: 'produces',
  },

  // ─── Compute & orchestration ───
  {
    id: 'e.workflows-functions',
    source: 'workflows',
    target: 'functions',
    describes: 'Workflows orchestrate Function calls as steps.',
    kind: 'queries',
  },
  {
    id: 'e.workflows-transformations',
    source: 'workflows',
    target: 'transformations',
    describes: 'Workflows trigger transformations as steps.',
    kind: 'queries',
  },
  {
    id: 'e.functions-assets',
    source: 'functions',
    target: 'assets',
    describes: 'Functions query/write any CDF resource — assets shown as exemplar.',
    kind: 'queries',
  },
  {
    id: 'e.functions-events',
    source: 'functions',
    target: 'events',
    describes: 'Functions commonly emit events (alerts, planned work).',
    kind: 'produces',
  },
  {
    id: 'e.simulators-sequences',
    source: 'simulators',
    target: 'sequences',
    describes: 'Simulators consume / emit sequence data (curves, states).',
    kind: 'queries',
  },
  {
    id: 'e.simulators-timeseries',
    source: 'simulators',
    target: 'timeseries',
    describes: 'Simulators read boundary-condition time series and write predictions back.',
    kind: 'queries',
  },
  {
    id: 'e.process-signals-timeseries',
    source: 'process-signals',
    target: 'timeseries',
    describes: 'Process signals push samples into time series subscribers.',
    kind: 'produces',
  },

  // ─── AI surfaces ───
  {
    id: 'e.ai-tools-query-instances',
    source: 'ai-tools-query',
    target: 'instances',
    describes: 'NL → query runs against FDM instances.',
    kind: 'queries',
  },
  {
    id: 'e.ai-tools-query-timeseries',
    source: 'ai-tools-query',
    target: 'timeseries',
    describes: 'NL → query runs against time series.',
    kind: 'queries',
  },
  {
    id: 'e.ai-tools-query-assets',
    source: 'ai-tools-query',
    target: 'assets',
    describes: 'NL → query runs against assets.',
    kind: 'queries',
  },
  {
    id: 'e.ai-tools-documents-documents',
    source: 'ai-tools-documents',
    target: 'documents',
    describes: 'Document tools ground answers in parsed documents.',
    kind: 'queries',
  },
  {
    id: 'e.ai-agents-chat',
    source: 'ai-agents',
    target: 'ai-chat',
    describes: 'Agents call chat completions under the hood.',
    kind: 'queries',
  },
  {
    id: 'e.ai-embeddings-documents',
    source: 'ai-embeddings',
    target: 'documents',
    describes: 'Embeddings vectorize document passages.',
    kind: 'queries',
  },

  // ─── Rules → executors ───
  {
    id: 'e.rulesets-functions',
    source: 'rulesets',
    target: 'functions',
    describes: 'Rule evaluation often triggers a Function call to act on the result.',
    kind: 'queries',
  },
  {
    id: 'e.rulesets-events',
    source: 'rulesets',
    target: 'events',
    describes: 'Rule firings persist as events (alert, planned work).',
    kind: 'produces',
  },
  {
    id: 'e.rulesets-versions',
    source: 'rulesets',
    target: 'ruleset-versions',
    describes: 'Each ruleset has many versions managed independently.',
    kind: 'link-by-id',
  },

  // ─── Identity scaffolding ───
  {
    id: 'e.principals-sessions',
    source: 'principals',
    target: 'sessions',
    describes: 'Principals authenticate via sessions.',
    kind: 'link-by-id',
  },
  {
    id: 'e.orgs-projects',
    source: 'orgs',
    target: 'projects',
    describes: 'Orgs contain projects.',
    kind: 'link-by-id',
  },

  // ─── Digital Twin (PRISM) class nodes → Industrial Core ───
  // A few representative bindings so the graph view shows the
  // digital-twin cluster wired into Assets / Time Series / Sequences.
  {
    id: 'e.dt-cdu-tower-assets',
    source: 'dt.cdu.atm-tower',
    target: 'assets',
    label: 'instances',
    describes: 'Each CDU atmospheric tower instance is an Asset hierarchy with tray TIs as children.',
    kind: 'link-by-id',
  },
  {
    id: 'e.dt-cdu-tower-timeseries',
    source: 'dt.cdu.atm-tower',
    target: 'timeseries',
    label: 'tray T / P',
    describes: 'Time series per tray temperature, top/bottom pressure, draw flows.',
    kind: 'link-by-id',
  },
  {
    id: 'e.dt-fcc-wgc-timeseries',
    source: 'dt.fcc.wgc',
    target: 'timeseries',
    label: 'V / stage P',
    describes: 'FCC wet-gas compressor instances stream vibration & stage pressures.',
    kind: 'link-by-id',
  },
  {
    id: 'e.dt-fcc-wgc-sequences',
    source: 'dt.fcc.wgc',
    target: 'sequences',
    label: 'FFT spectra',
    describes: 'WGC FFT spectra captured as sequences for surge / imbalance analysis.',
    kind: 'link-by-id',
  },
  {
    id: 'e.dt-coker-comp-events',
    source: 'dt.coker.wet-gas-comp',
    target: 'events',
    label: 'rod drop alerts',
    describes: 'Coker wet-gas compressor publishes rod-drop / valve degradation events.',
    kind: 'produces',
  },
  {
    id: 'e.dt-h2-furnace-timeseries',
    source: 'dt.h2.reformer-furnace',
    target: 'timeseries',
    label: 'tube skin T',
    describes: 'SMR tube-skin thermocouples (32+) stream as time series.',
    kind: 'link-by-id',
  },
  {
    id: 'e.dt-tank-crude-timeseries',
    source: 'dt.tank.crude-floating',
    target: 'timeseries',
    label: 'L / T',
    describes: 'Floating-roof crude tanks publish level, temperature and density.',
    kind: 'link-by-id',
  },
  {
    id: 'e.dt-cogen-gtg-timeseries',
    source: 'dt.cogen.gtg',
    target: 'timeseries',
    label: 'kW / V',
    describes: 'Gas turbine generator publishes power, vibration, exhaust T as time series.',
    kind: 'link-by-id',
  },
];

export const CDF_GRAPH: CdfGraph = {
  clusters: CDF_CLUSTERS,
  nodes: [...HEADERS, ...MEMBERS],
  edges: EDGES,
};
