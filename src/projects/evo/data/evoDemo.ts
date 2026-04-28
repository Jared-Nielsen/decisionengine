// Synthesized EVO demo dataset — all 13 MPC refineries.
// Follows the generation model from Silo 2 SRD §10.

import type {
  EVOSite,
  EVOUnit,
  EVOEquipment,
  PITag,
  SeeqSignal,
  SeeqCondition,
  CrudeAssay,
  RefineryPlan,
  CrudeSlateItem,
  UnitPlan,
  SAPWorkOrder,
  SAPTurnaroundEvent,
  CommodityPrice,
  RefineryMarginCalculation,
  MarginLever,
  PipelineSegment,
  TerminalInventory,
  LogisticsConstraint,
  IntegrationPipeline,
  DataQualityScore,
} from '../types';

// ── Seeded deterministic RNG ───────────────────────────────────────────────

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(31, h) + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function seededRng(seed: number) {
  let s = seed;
  return () => {
    s = Math.imul(1664525, s) + 1013904223;
    return ((s >>> 0) / 0xffffffff);
  };
}

// ── Time series formula from SRD §10.4 ────────────────────────────────────

function generateTagValue(
  baseValue: number,
  _tagName: string,
  tSeconds: number,
  rng: () => number,
): number {
  const noise = 0.05 * ((rng() * 2) - 1);
  const daily = 0.02 * Math.sin(2 * Math.PI * tSeconds / 86400);
  const weekly = 0.01 * Math.sin(2 * Math.PI * tSeconds / 604800);
  return baseValue * (1 + noise + daily + weekly);
}

function timeSeriesHistory(
  baseValue: number,
  tagName: string,
  daysBack = 90,
  intervalHours = 24,
): Array<{ timestamp: string; value: number }> {
  const rng = seededRng(hashStr(tagName));
  const now = Date.now();
  const pts: Array<{ timestamp: string; value: number }> = [];
  const steps = daysBack * (24 / intervalHours);
  for (let i = steps; i >= 0; i--) {
    const ts = now - i * intervalHours * 3600 * 1000;
    const tSec = ts / 1000;
    pts.push({
      timestamp: new Date(ts).toISOString(),
      value: Math.max(0, generateTagValue(baseValue, tagName, tSec, rng)),
    });
  }
  return pts;
}

// ── Site definitions ───────────────────────────────────────────────────────

interface SiteSpec {
  siteCode: string;
  name: string;
  state: string;
  capacityBPD: number;
  lat: number;
  lon: number;
  unitCodes: string[];
  crudeSlate: Array<{ name: string; pct: number; cost: number; origin: string }>;
  targetMarginLow: number;
  targetMarginHigh: number;
}

const SITE_SPECS: SiteSpec[] = [
  { siteCode: 'GCBR', name: 'Garyville Refinery', state: 'LA', capacityBPD: 560000, lat: 30.07, lon: -90.62,
    unitCodes: ['CDU01','CDU02','VDU01','FCC01','HCU01','NHT01','DHT01','RFM01','SRU01','DCU01'],
    crudeSlate: [{name:'WTI',pct:45,cost:78.40,origin:'Permian Basin, USA'},{name:'Mars Blend',pct:30,cost:76.90,origin:'Gulf of Mexico'},{name:'Poseidon',pct:25,cost:75.50,origin:'Gulf of Mexico'}],
    targetMarginLow:8.5, targetMarginHigh:12.0 },
  { siteCode: 'GALV', name: 'Galveston Bay Refinery', state: 'TX', capacityBPD: 585000, lat: 29.37, lon: -94.87,
    unitCodes: ['CDU01','CDU02','VDU01','VDU02','FCC01','FCC02','HCU01','NHT01','DHT01','DCU01'],
    crudeSlate: [{name:'WTI',pct:50,cost:78.40,origin:'Permian Basin, USA'},{name:'Eagle Ford',pct:30,cost:79.10,origin:'Eagle Ford, TX'},{name:'Mexican Maya',pct:20,cost:72.80,origin:'Mexico'}],
    targetMarginLow:9.0, targetMarginHigh:13.5 },
  { siteCode: 'CTLG', name: 'Catlettsburg Refinery', state: 'KY', capacityBPD: 222000, lat: 38.39, lon: -82.58,
    unitCodes: ['CDU01','VDU01','FCC01','NHT01','DHT01','RFM01','ALKY01'],
    crudeSlate: [{name:'WTI',pct:60,cost:78.40,origin:'Permian Basin, USA'},{name:'Midland Permian',pct:40,cost:77.90,origin:'Permian Basin, USA'}],
    targetMarginLow:7.5, targetMarginHigh:10.5 },
  { siteCode: 'DETM', name: 'Detroit Refinery', state: 'MI', capacityBPD: 130000, lat: 42.30, lon: -83.04,
    unitCodes: ['CDU01','VDU01','HCU01','NHT01','DHT01','DCU01'],
    crudeSlate: [{name:'WTI',pct:40,cost:78.40,origin:'Permian Basin, USA'},{name:'Canadian Heavy',pct:60,cost:69.50,origin:'Alberta, Canada'}],
    targetMarginLow:8.0, targetMarginHigh:11.0 },
  { siteCode: 'ANCR', name: 'Anacortes Refinery', state: 'WA', capacityBPD: 100000, lat: 48.48, lon: -122.61,
    unitCodes: ['CDU01','VDU01','FCC01','NHT01','DHT01'],
    crudeSlate: [{name:'Alaska North Slope',pct:70,cost:77.20,origin:'Alaska, USA'},{name:'WTI',pct:30,cost:78.40,origin:'Permian Basin, USA'}],
    targetMarginLow:7.0, targetMarginHigh:10.0 },
  { siteCode: 'ILLS', name: 'Robinson Refinery', state: 'IL', capacityBPD: 204000, lat: 39.00, lon: -87.74,
    unitCodes: ['CDU01','VDU01','FCC01','NHT01','DHT01','RFM01'],
    crudeSlate: [{name:'WTI',pct:55,cost:78.40,origin:'Permian Basin, USA'},{name:'Bakken',pct:45,cost:77.60,origin:'Bakken, ND'}],
    targetMarginLow:7.5, targetMarginHigh:10.5 },
  { siteCode: 'NDAK', name: 'Mandan Refinery', state: 'ND', capacityBPD: 71000, lat: 46.82, lon: -100.90,
    unitCodes: ['CDU01','VDU01','NHT01','DHT01'],
    crudeSlate: [{name:'Bakken',pct:80,cost:77.60,origin:'Bakken, ND'},{name:'WTI',pct:20,cost:78.40,origin:'Permian Basin, USA'}],
    targetMarginLow:6.5, targetMarginHigh:9.5 },
  { siteCode: 'KANS', name: 'Coffeyville Refinery', state: 'KS', capacityBPD: 115000, lat: 37.04, lon: -95.61,
    unitCodes: ['CDU01','VDU01','FCC01','NHT01','DHT01'],
    crudeSlate: [{name:'WTI',pct:65,cost:78.40,origin:'Permian Basin, USA'},{name:'Midcontinent Sour',pct:35,cost:74.20,origin:'Mid-Continent, USA'}],
    targetMarginLow:7.0, targetMarginHigh:10.0 },
  { siteCode: 'OKLA', name: 'Ponca City Refinery', state: 'OK', capacityBPD: 187000, lat: 36.69, lon: -97.08,
    unitCodes: ['CDU01','VDU01','FCC01','NHT01','DHT01','RFM01'],
    crudeSlate: [{name:'WTI',pct:60,cost:78.40,origin:'Permian Basin, USA'},{name:'Midcontinent Sweet',pct:40,cost:78.00,origin:'Mid-Continent, USA'}],
    targetMarginLow:7.5, targetMarginHigh:10.5 },
  { siteCode: 'TXAS', name: 'Texas City Refinery', state: 'TX', capacityBPD: 76000, lat: 29.38, lon: -94.90,
    unitCodes: ['CDU01','VDU01','NHT01','DHT01'],
    crudeSlate: [{name:'WTI',pct:75,cost:78.40,origin:'Permian Basin, USA'},{name:'Eagle Ford',pct:25,cost:79.10,origin:'Eagle Ford, TX'}],
    targetMarginLow:7.0, targetMarginHigh:9.5 },
  { siteCode: 'CINN', name: 'Cincinnati Refinery', state: 'OH', capacityBPD: 72000, lat: 39.10, lon: -84.51,
    unitCodes: ['CDU01','VDU01','NHT01','DHT01'],
    crudeSlate: [{name:'WTI',pct:50,cost:78.40,origin:'Permian Basin, USA'},{name:'Utica Shale',pct:50,cost:77.80,origin:'Utica Shale, OH'}],
    targetMarginLow:6.5, targetMarginHigh:9.0 },
  { siteCode: 'WHIT', name: 'Whiting Refinery', state: 'IN', capacityBPD: 430000, lat: 41.68, lon: -87.49,
    unitCodes: ['CDU01','CDU02','VDU01','FCC01','HCU01','NHT01','DHT01','DCU01'],
    crudeSlate: [{name:'Canadian Heavy',pct:65,cost:69.50,origin:'Alberta, Canada'},{name:'WTI',pct:25,cost:78.40,origin:'Permian Basin, USA'},{name:'Bakken',pct:10,cost:77.60,origin:'Bakken, ND'}],
    targetMarginLow:8.5, targetMarginHigh:12.5 },
  { siteCode: 'SALT', name: 'Salt Lake City Refinery', state: 'UT', capacityBPD: 58000, lat: 40.76, lon: -111.89,
    unitCodes: ['CDU01','VDU01','NHT01','DHT01'],
    crudeSlate: [{name:'Uinta Basin Waxy',pct:60,cost:75.80,origin:'Uinta Basin, UT'},{name:'WTI',pct:40,cost:78.40,origin:'Permian Basin, USA'}],
    targetMarginLow:6.5, targetMarginHigh:9.0 },
];

const UNIT_TYPE_MAP: Record<string, string> = {
  CDU: 'Crude Distillation Unit',
  VDU: 'Vacuum Distillation Unit',
  FCC: 'Fluid Catalytic Cracker',
  HCU: 'Hydrocracker',
  NHT: 'Naphtha Hydrotreater',
  DHT: 'Diesel Hydrotreater',
  RFM: 'Catalytic Reformer',
  ARU: 'Amine Treating Unit',
  SRU: 'Sulfur Recovery Unit',
  ALKY: 'Alkylation Unit',
  ISOM: 'Isomerization Unit',
  DCU: 'Delayed Coker Unit',
  UTL: 'Utilities',
};

function unitType(code: string): string {
  const prefix = code.replace(/\d+$/, '');
  return UNIT_TYPE_MAP[prefix] ?? code;
}

function maxRateForUnit(unitCode: string, siteCapacity: number): number {
  const prefix = unitCode.replace(/\d+$/, '');
  const fractions: Record<string, number> = {
    CDU: 0.48, VDU: 0.35, FCC: 0.25, HCU: 0.18, NHT: 0.20,
    DHT: 0.22, RFM: 0.15, ARU: 0.10, SRU: 0.05, ALKY: 0.08,
    ISOM: 0.06, DCU: 0.15, UTL: 0, VISC: 0.10, BTX: 0.05, TK: 0,
  };
  return Math.round((fractions[prefix] ?? 0.15) * siteCapacity);
}

// ── Equipment generation ───────────────────────────────────────────────────

const EQUIP_TYPES = ['CENTRIFUGAL PUMP', 'RECIPROCATING PUMP', 'HEAT EXCHANGER',
  'CONTROL VALVE', 'COMPRESSOR', 'COLUMN', 'VESSEL', 'FURNACE'];
const MANUFACTURERS = ['Sulzer', 'Flowserve', 'Atlas Copco', 'Alfa Laval', 'Fisher', 'KBC', 'Emerson'];

function buildEquipment(siteCode: string, unitCode: string, count = 4): EVOEquipment[] {
  const rng = seededRng(hashStr(siteCode + unitCode + 'equip'));
  return Array.from({ length: count }, (_, i) => {
    const etype = EQUIP_TYPES[Math.floor(rng() * EQUIP_TYPES.length)];
    const mfr = MANUFACTURERS[Math.floor(rng() * MANUFACTURERS.length)];
    const criticality = (['A', 'B', 'C'] as const)[Math.floor(rng() * 3)];
    const num = String(i + 1).padStart(3, '0');
    return {
      assetExternalId: `mpc_${siteCode.toLowerCase()}_${unitCode.toLowerCase()}_e${num}`,
      sapEquipmentId: `1${hashStr(siteCode+unitCode+num) % 9000000 + 1000000}`,
      description: `${unitCode} ${etype} ${num}`,
      manufacturer: mfr,
      criticality,
      isActive: rng() > 0.05,
    };
  });
}

// ── Build site hierarchy ───────────────────────────────────────────────────

function buildSite(spec: SiteSpec, rng: () => number): EVOSite {
  const units: EVOUnit[] = spec.unitCodes.map((uc) => {
    const maxRate = maxRateForUnit(uc, spec.capacityBPD);
    const eff = 0.88 + rng() * 0.10;
    const currentRate = Math.round(maxRate * (0.82 + rng() * 0.15));
    return {
      unitCode: uc,
      siteCode: spec.siteCode,
      unitType: unitType(uc),
      maxRateBPD: maxRate,
      currentRateBPD: currentRate,
      currentEfficiency: parseFloat(eff.toFixed(3)),
      isOnConstraint: rng() < 0.15,
      equipment: buildEquipment(spec.siteCode, uc),
      nextTADate: rng() < 0.3 ? new Date(Date.now() + (30 + Math.floor(rng() * 180)) * 86400000).toISOString().split('T')[0] : undefined,
    };
  });

  const margin = spec.targetMarginLow + rng() * (spec.targetMarginHigh - spec.targetMarginLow);

  return {
    siteCode: spec.siteCode,
    name: spec.name,
    state: spec.state,
    capacityBPD: spec.capacityBPD,
    lat: spec.lat,
    lon: spec.lon,
    units,
    currentMarginPerBbl: parseFloat(margin.toFixed(2)),
  };
}

// ── Crude assay library ────────────────────────────────────────────────────

const CRUDE_ASSAYS: CrudeAssay[] = [
  {
    assayId: 'WTI-2026-Q2', crudeName: 'West Texas Intermediate', crudeOrigin: 'Permian Basin, USA',
    apiGravity: 39.6, sulfurPct: 0.24, viscosity: 3.1, rvp: 5.2, nitrogenPpm: 420, saltPtb: 2.1,
    lastUpdated: '2026-03-01T00:00:00Z',
    distillationCurve: [
      {tempF:100,volumePct:5},{tempF:200,volumePct:15},{tempF:300,volumePct:28},
      {tempF:400,volumePct:42},{tempF:500,volumePct:56},{tempF:600,volumePct:68},{tempF:650,volumePct:74}
    ],
    yieldsByUnit: {
      CDU01: {unitCode:'CDU01',lightNaphthaVol:0.12,heavyNaphthaVol:0.14,distillateVol:0.18,dieselVol:0.22,residVol:0.32,lossVol:0.02},
    }
  },
  {
    assayId: 'MARS-2026-Q2', crudeName: 'Mars Blend', crudeOrigin: 'Gulf of Mexico',
    apiGravity: 30.5, sulfurPct: 2.05, viscosity: 8.4, rvp: 3.8, nitrogenPpm: 680, saltPtb: 3.5,
    lastUpdated: '2026-03-15T00:00:00Z',
    distillationCurve: [
      {tempF:100,volumePct:2},{tempF:200,volumePct:10},{tempF:300,volumePct:21},
      {tempF:400,volumePct:35},{tempF:500,volumePct:49},{tempF:600,volumePct:62},{tempF:650,volumePct:69}
    ],
    yieldsByUnit: {
      CDU01: {unitCode:'CDU01',lightNaphthaVol:0.08,heavyNaphthaVol:0.12,distillateVol:0.15,dieselVol:0.20,residVol:0.42,lossVol:0.03},
    }
  },
  {
    assayId: 'EF-2026-Q2', crudeName: 'Eagle Ford', crudeOrigin: 'Eagle Ford, TX',
    apiGravity: 46.2, sulfurPct: 0.11, viscosity: 1.8, rvp: 7.1, nitrogenPpm: 310, saltPtb: 1.2,
    lastUpdated: '2026-04-01T00:00:00Z',
    distillationCurve: [
      {tempF:100,volumePct:8},{tempF:200,volumePct:20},{tempF:300,volumePct:34},
      {tempF:400,volumePct:50},{tempF:500,volumePct:63},{tempF:600,volumePct:74},{tempF:650,volumePct:79}
    ],
    yieldsByUnit: {
      CDU01: {unitCode:'CDU01',lightNaphthaVol:0.16,heavyNaphthaVol:0.15,distillateVol:0.21,dieselVol:0.24,residVol:0.22,lossVol:0.02},
    }
  },
  {
    assayId: 'MAYA-2026-Q2', crudeName: 'Mexican Maya', crudeOrigin: 'Mexico',
    apiGravity: 22.0, sulfurPct: 3.30, viscosity: 28.5, rvp: 2.1, nitrogenPpm: 1450, saltPtb: 8.2,
    lastUpdated: '2026-03-01T00:00:00Z',
    distillationCurve: [
      {tempF:100,volumePct:0},{tempF:200,volumePct:4},{tempF:300,volumePct:13},
      {tempF:400,volumePct:25},{tempF:500,volumePct:39},{tempF:600,volumePct:52},{tempF:650,volumePct:58}
    ],
    yieldsByUnit: {
      CDU01: {unitCode:'CDU01',lightNaphthaVol:0.04,heavyNaphthaVol:0.09,distillateVol:0.11,dieselVol:0.17,residVol:0.55,lossVol:0.04},
    }
  },
  {
    assayId: 'CANHVY-2026-Q2', crudeName: 'Canadian Heavy', crudeOrigin: 'Alberta, Canada',
    apiGravity: 21.3, sulfurPct: 4.10, viscosity: 45.0, rvp: 1.8, nitrogenPpm: 1800, saltPtb: 12.0,
    lastUpdated: '2026-02-15T00:00:00Z',
    distillationCurve: [
      {tempF:100,volumePct:0},{tempF:200,volumePct:3},{tempF:300,volumePct:11},
      {tempF:400,volumePct:22},{tempF:500,volumePct:36},{tempF:600,volumePct:49},{tempF:650,volumePct:55}
    ],
    yieldsByUnit: {
      CDU01: {unitCode:'CDU01',lightNaphthaVol:0.03,heavyNaphthaVol:0.07,distillateVol:0.10,dieselVol:0.15,residVol:0.60,lossVol:0.05},
    }
  },
  {
    assayId: 'BAKKEN-2026-Q2', crudeName: 'Bakken', crudeOrigin: 'Bakken, ND',
    apiGravity: 41.8, sulfurPct: 0.17, viscosity: 2.5, rvp: 6.8, nitrogenPpm: 380, saltPtb: 1.8,
    lastUpdated: '2026-04-01T00:00:00Z',
    distillationCurve: [
      {tempF:100,volumePct:7},{tempF:200,volumePct:18},{tempF:300,volumePct:31},
      {tempF:400,volumePct:46},{tempF:500,volumePct:60},{tempF:600,volumePct:71},{tempF:650,volumePct:76}
    ],
    yieldsByUnit: {
      CDU01: {unitCode:'CDU01',lightNaphthaVol:0.14,heavyNaphthaVol:0.14,distillateVol:0.19,dieselVol:0.22,residVol:0.29,lossVol:0.02},
    }
  },
  {
    assayId: 'ANS-2026-Q2', crudeName: 'Alaska North Slope', crudeOrigin: 'Alaska, USA',
    apiGravity: 31.9, sulfurPct: 1.11, viscosity: 6.2, rvp: 3.5, nitrogenPpm: 540, saltPtb: 2.8,
    lastUpdated: '2026-03-01T00:00:00Z',
    distillationCurve: [
      {tempF:100,volumePct:3},{tempF:200,volumePct:12},{tempF:300,volumePct:24},
      {tempF:400,volumePct:38},{tempF:500,volumePct:52},{tempF:600,volumePct:64},{tempF:650,volumePct:70}
    ],
    yieldsByUnit: {
      CDU01: {unitCode:'CDU01',lightNaphthaVol:0.09,heavyNaphthaVol:0.12,distillateVol:0.16,dieselVol:0.21,residVol:0.38,lossVol:0.04},
    }
  },
  {
    assayId: 'POSEIDON-2026-Q2', crudeName: 'Poseidon', crudeOrigin: 'Gulf of Mexico',
    apiGravity: 28.9, sulfurPct: 2.50, viscosity: 11.5, rvp: 3.2, nitrogenPpm: 820, saltPtb: 4.1,
    lastUpdated: '2026-03-01T00:00:00Z',
    distillationCurve: [
      {tempF:100,volumePct:1},{tempF:200,volumePct:8},{tempF:300,volumePct:19},
      {tempF:400,volumePct:32},{tempF:500,volumePct:46},{tempF:600,volumePct:59},{tempF:650,volumePct:65}
    ],
    yieldsByUnit: {
      CDU01: {unitCode:'CDU01',lightNaphthaVol:0.07,heavyNaphthaVol:0.10,distillateVol:0.14,dieselVol:0.19,residVol:0.46,lossVol:0.04},
    }
  },
];

// ── PI Tags (current snapshot for UI) ─────────────────────────────────────

function buildPITags(site: EVOSite): PITag[] {
  const tags: PITag[] = [];
  const now = new Date().toISOString();
  const rng = seededRng(hashStr(site.siteCode + 'pitags'));

  for (const unit of site.units) {
    const prefix = unit.unitCode.replace(/\d+$/, '');
    if (prefix === 'UTL' || prefix === 'TK') continue;

    // Throughput tag
    tags.push({
      tagName: `${site.siteCode}.${unit.unitCode}.FI-100.FLOW`,
      siteCode: site.siteCode, unitCode: unit.unitCode,
      instrumentId: 'FI-100', measureType: 'FLOW',
      value: unit.currentRateBPD, unit: 'BPD', timestamp: now,
      quality: 'Good', piServerName: `${site.siteCode}-PISERVER01`,
    });
    // Temperature
    const tempBase = prefix === 'CDU' ? 680 : prefix === 'FCC' ? 990 : prefix === 'HCU' ? 740 : 420;
    tags.push({
      tagName: `${site.siteCode}.${unit.unitCode}.TI-210.TEMP`,
      siteCode: site.siteCode, unitCode: unit.unitCode,
      instrumentId: 'TI-210', measureType: 'TEMP',
      value: parseFloat((tempBase * (0.95 + rng() * 0.10)).toFixed(1)), unit: '°F', timestamp: now,
      quality: rng() > 0.95 ? 'Uncertain' : 'Good', piServerName: `${site.siteCode}-PISERVER01`,
    });
    // Pressure
    const pressBase = prefix === 'CDU' ? 14.7 : prefix === 'HCU' ? 1850 : prefix === 'FCC' ? 28 : 42;
    tags.push({
      tagName: `${site.siteCode}.${unit.unitCode}.PI-330.PRESS`,
      siteCode: site.siteCode, unitCode: unit.unitCode,
      instrumentId: 'PI-330', measureType: 'PRESS',
      value: parseFloat((pressBase * (0.97 + rng() * 0.06)).toFixed(1)), unit: 'PSIG', timestamp: now,
      quality: 'Good', piServerName: `${site.siteCode}-PISERVER01`,
    });
    // Efficiency
    tags.push({
      tagName: `${site.siteCode}.${unit.unitCode}.EFF-001.EFFICIENCY`,
      siteCode: site.siteCode, unitCode: unit.unitCode,
      instrumentId: 'EFF-001', measureType: 'EFFICIENCY',
      value: parseFloat((unit.currentEfficiency * 100).toFixed(1)), unit: '%', timestamp: now,
      quality: 'Good', piServerName: `${site.siteCode}-PISERVER01`,
    });
  }
  return tags;
}

// ── Seeq signals / anomaly conditions ─────────────────────────────────────

function buildSeeqSignals(sites: EVOSite[]): { signals: SeeqSignal[]; conditions: SeeqCondition[] } {
  const signals: SeeqSignal[] = [];
  const conditions: SeeqCondition[] = [];
  const now = new Date().toISOString();

  for (const site of sites) {
    const rng = seededRng(hashStr(site.siteCode + 'seeq'));
    for (const unit of site.units) {
      const eff = unit.currentEfficiency;
      const isAnom = rng() < 0.12;
      signals.push({
        seeqId: `seeq_${site.siteCode.toLowerCase()}_${unit.unitCode.toLowerCase()}_eff`,
        name: `${site.name} ${unit.unitCode} Efficiency`,
        description: `Calculated efficiency for ${unit.unitCode}`,
        siteCode: site.siteCode, unitCode: unit.unitCode,
        formulaType: 'EFFICIENCY', outputUnit: '%',
        currentValue: parseFloat((eff * 100).toFixed(1)),
        currentTimestamp: now,
        normalRangeLow: 85, normalRangeHigh: 98,
        isAnomaly: isAnom,
        anomalySeverity: isAnom ? (eff < 0.80 ? 'High' : eff < 0.86 ? 'Medium' : 'Low') : undefined,
        anomalyStartTime: isAnom ? new Date(Date.now() - Math.floor(rng() * 48) * 3600000).toISOString() : undefined,
        sourceTagNames: [`${site.siteCode}.${unit.unitCode}.FI-100.FLOW`, `${site.siteCode}.${unit.unitCode}.EFF-001.EFFICIENCY`],
      });

      if (isAnom) {
        conditions.push({
          seeqId: `cond_${site.siteCode.toLowerCase()}_${unit.unitCode.toLowerCase()}_anom`,
          name: `${site.name} ${unit.unitCode} Efficiency Anomaly`,
          siteCode: site.siteCode, unitCode: unit.unitCode,
          isActive: true,
          startTime: new Date(Date.now() - Math.floor(rng() * 48) * 3600000).toISOString(),
          assignedKpiImpact: Math.round(-(rng() * 1500000 + 200000)),
        });
      }
    }
  }

  // Scripted events per SRD §10.3
  const gcbrFCC = conditions.find(c => c.siteCode === 'GCBR' && c.unitCode === 'FCC01');
  if (!gcbrFCC) {
    conditions.push({
      seeqId: 'cond_gcbr_fcc01_catalyst',
      name: 'Garyville FCC-1 Catalyst Activity Decline',
      siteCode: 'GCBR', unitCode: 'FCC01',
      isActive: true,
      startTime: new Date(Date.now() - 2 * 86400000).toISOString(),
      assignedKpiImpact: -1200000,
    });
  }

  return { signals, conditions };
}

// ── SAP Work Orders ────────────────────────────────────────────────────────

const WO_DESCRIPTIONS = [
  'Pump mechanical seal replacement',
  'Heat exchanger bundle cleaning',
  'Control valve actuator overhaul',
  'Compressor valve inspection',
  'Column tray inspection',
  'Fired heater tube inspection',
  'Safety relief valve test',
  'Motor overhaul',
  'Instrument calibration',
  'Vibration survey',
];

function buildWorkOrders(sites: EVOSite[]): SAPWorkOrder[] {
  const wos: SAPWorkOrder[] = [];

  for (const site of sites) {
    const rng = seededRng(hashStr(site.siteCode + 'wos'));
    const count = 8 + Math.floor(rng() * 12);

    for (let i = 0; i < count; i++) {
      const daysOffset = Math.floor(rng() * 60) - 10;
      const start = new Date(Date.now() + daysOffset * 86400000);
      const dur = 1 + Math.floor(rng() * 7);
      const end = new Date(start.getTime() + dur * 86400000);
      const unit = site.units[Math.floor(rng() * site.units.length)];
      const equip = unit.equipment[Math.floor(rng() * unit.equipment.length)];
      const woTypes: Array<'PM' | 'CM' | 'PdM' | 'TA' | 'MOC' | 'INSP'> = ['PM', 'CM', 'PdM', 'INSP'];
      const woType = woTypes[Math.floor(rng() * woTypes.length)];
      const pris: Array<'1' | '2' | '3' | '4'> = ['2', '2', '3', '3', '4', '1'];
      const status: Array<'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'> =
        ['OPEN', 'OPEN', 'IN_PROGRESS', 'COMPLETED', 'COMPLETED'];

      wos.push({
        workOrderId: `WO${hashStr(site.siteCode + i + 'wo') % 9000000 + 1000000}`,
        equipmentId: equip.sapEquipmentId,
        functionalLocation: `${site.siteCode}-${unit.unitCode}-E-${i + 101}`,
        siteCode: site.siteCode,
        woType,
        shortDescription: WO_DESCRIPTIONS[Math.floor(rng() * WO_DESCRIPTIONS.length)],
        priority: pris[Math.floor(rng() * pris.length)],
        status: status[Math.floor(rng() * status.length)],
        plannedStartDate: start.toISOString().split('T')[0],
        plannedEndDate: end.toISOString().split('T')[0],
        estimatedCost: Math.round(rng() * 150000 + 10000),
        technicianCount: 2 + Math.floor(rng() * 6),
        estimatedHours: 8 + Math.floor(rng() * 80),
        maintenanceActivities: ['Isolate', 'Inspect', 'Replace worn components', 'Recommission'],
      });
    }
  }
  return wos;
}

// ── Turnaround events ──────────────────────────────────────────────────────

function buildTurnarounds(sites: EVOSite[]): SAPTurnaroundEvent[] {
  const events: SAPTurnaroundEvent[] = [];

  // Scripted: CTLG CDU01+VDU01 major TA at Day 120
  events.push({
    taId: 'CTLG-TA-2026-01',
    siteCode: 'CTLG', unitCode: 'CDU01',
    taName: 'Catlettsburg CDU-1/VDU-1 Major TA 2026',
    taType: 'MAJOR',
    plannedStartDate: new Date(Date.now() + 92 * 86400000).toISOString().split('T')[0],
    plannedEndDate: new Date(Date.now() + 137 * 86400000).toISOString().split('T')[0],
    estimatedDurationDays: 45,
    estimatedCostUSD: 85000000,
    plannedScope: ['CDU-1 column internal inspection', 'VDU-1 packing replacement', 'Exchanger bundle replacement', 'Fired heater tube replacement'],
    affectedUnits: ['CDU01', 'VDU01'],
    estimatedThroughputLossBPD: 222000,
    estimatedMarginImpactPerDay: 2100000,
    riskScore: 72,
    status: 'APPROVED',
  });

  // GALV HCU01 minor TA
  events.push({
    taId: 'GALV-TA-2026-01',
    siteCode: 'GALV', unitCode: 'HCU01',
    taName: 'Galveston Bay HCU-1 Minor TA 2026',
    taType: 'MINOR',
    plannedStartDate: new Date(Date.now() + 55 * 86400000).toISOString().split('T')[0],
    plannedEndDate: new Date(Date.now() + 67 * 86400000).toISOString().split('T')[0],
    estimatedDurationDays: 12,
    estimatedCostUSD: 18000000,
    plannedScope: ['HCU-1 reactor internals inspection', 'High-pressure heat exchanger cleaning'],
    affectedUnits: ['HCU01'],
    estimatedThroughputLossBPD: 105000,
    estimatedMarginImpactPerDay: 1050000,
    riskScore: 58,
    status: 'PLANNING',
  });

  // GCBR future major TA
  events.push({
    taId: 'GCBR-TA-2027-01',
    siteCode: 'GCBR', unitCode: 'CDU01',
    taName: 'Garyville CDU-1 Major TA 2027',
    taType: 'MAJOR',
    plannedStartDate: new Date(Date.now() + 290 * 86400000).toISOString().split('T')[0],
    plannedEndDate: new Date(Date.now() + 350 * 86400000).toISOString().split('T')[0],
    estimatedDurationDays: 60,
    estimatedCostUSD: 155000000,
    plannedScope: ['CDU-1 full turnaround', 'Column internals replacement', 'Furnace refractory'],
    affectedUnits: ['CDU01'],
    estimatedThroughputLossBPD: 268000,
    estimatedMarginImpactPerDay: 2700000,
    riskScore: 81,
    status: 'PLANNING',
  });

  const rng = seededRng(hashStr('tas'));
  for (const site of sites) {
    if (['GCBR', 'GALV', 'CTLG'].includes(site.siteCode)) continue;
    if (rng() < 0.5) {
      const unit = site.units[Math.floor(rng() * site.units.length)];
      const daysOut = 60 + Math.floor(rng() * 180);
      const dur = 10 + Math.floor(rng() * 30);
      events.push({
        taId: `${site.siteCode}-TA-2026-01`,
        siteCode: site.siteCode, unitCode: unit.unitCode,
        taName: `${site.name} ${unit.unitCode} TA 2026`,
        taType: rng() < 0.3 ? 'MAJOR' : 'MINOR',
        plannedStartDate: new Date(Date.now() + daysOut * 86400000).toISOString().split('T')[0],
        plannedEndDate: new Date(Date.now() + (daysOut + dur) * 86400000).toISOString().split('T')[0],
        estimatedDurationDays: dur,
        estimatedCostUSD: Math.round(rng() * 60000000 + 8000000),
        plannedScope: ['Unit inspection', 'Equipment overhaul', 'Instrumentation check'],
        affectedUnits: [unit.unitCode],
        estimatedThroughputLossBPD: Math.round(site.capacityBPD * 0.3 * rng()),
        estimatedMarginImpactPerDay: Math.round(rng() * 1200000 + 300000),
        riskScore: Math.round(30 + rng() * 50),
        status: rng() < 0.5 ? 'PLANNING' : 'APPROVED',
      });
    }
  }

  return events;
}

// ── Commodity prices ───────────────────────────────────────────────────────

function buildCommodityPrices(): CommodityPrice[] {
  const today = new Date().toISOString().split('T')[0];
  const rng = seededRng(hashStr('prices'));

  const crudes = [
    { commodity: 'WTI', spot: 78.40, location: 'Cushing, OK' },
    { commodity: 'Brent', spot: 82.10, location: 'ICE' },
    { commodity: 'Mars Blend', spot: 76.90, location: 'USGC' },
    { commodity: 'Canadian Heavy', spot: 69.50, location: 'Alberta' },
    { commodity: 'Eagle Ford', spot: 79.10, location: 'Houston Ship Channel' },
  ];

  const products = [
    { commodity: 'RBOB-NYH', spot: 2.42, location: 'New York Harbor' },
    { commodity: 'ULSD-USGC', spot: 2.65, location: 'USGC' },
    { commodity: 'Jet-LA', spot: 2.71, location: 'Los Angeles' },
    { commodity: 'Petcoke-USGC', spot: 68.0, location: 'USGC' },
    { commodity: 'Propylene-USGC', spot: 0.48, location: 'USGC' },
  ];

  const buildForward = (spot: number): Array<{deliveryDate: string; price: number}> => {
    let p = spot;
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() + i + 1);
      p = p + (rng() - 0.48) * 2.0;
      return { deliveryDate: d.toISOString().split('T')[0], price: parseFloat(p.toFixed(2)) };
    });
  };

  const prices: CommodityPrice[] = [];

  for (const c of crudes) {
    const noise = (rng() - 0.5) * 2;
    const spot = parseFloat((c.spot + noise).toFixed(2));
    prices.push({
      priceId: `price_${c.commodity.replace(/\s/g,'_').toLowerCase()}_${today}`,
      commodity: c.commodity, commodityType: 'CRUDE',
      deliveryLocation: c.location, priceDate: today,
      spotPrice: spot, currency: 'USD', unit: 'BBL',
      source: 'PLATTS',
      forwardCurve: buildForward(spot),
      confidenceInterval: { p10: spot - 8, p50: spot, p90: spot + 8 },
    });
  }

  for (const p of products) {
    const noise = (rng() - 0.5) * 0.08;
    const spot = parseFloat((p.spot + noise).toFixed(4));
    prices.push({
      priceId: `price_${p.commodity.replace(/[-\s/]/g,'_').toLowerCase()}_${today}`,
      commodity: p.commodity, commodityType: 'PRODUCT',
      deliveryLocation: p.location, priceDate: today,
      spotPrice: spot, currency: 'USD', unit: 'BBL',
      source: 'OPIS',
      forwardCurve: buildForward(spot),
    });
  }

  return prices;
}

// ── Margin calculations ────────────────────────────────────────────────────

function buildMarginCalculations(sites: EVOSite[], prices: CommodityPrice[]): RefineryMarginCalculation[] {
  const now = new Date().toISOString();
  const rbob = prices.find(p => p.commodity === 'RBOB-NYH')?.spotPrice ?? 2.42;
  const ulsd = prices.find(p => p.commodity === 'ULSD-USGC')?.spotPrice ?? 2.65;
  const rng = seededRng(hashStr('margins'));

  return sites.map((site) => {
    const spec = SITE_SPECS.find(s => s.siteCode === site.siteCode)!;
    const crudeCost = spec.crudeSlate.reduce((sum, c) => sum + c.cost * (c.pct / 100), 0);
    const totalRate = site.units.reduce((sum, u) => {
      const prefix = u.unitCode.replace(/\d+$/, '');
      return prefix === 'CDU' ? sum + u.currentRateBPD : sum;
    }, 0);

    // Product revenue: approximate using crack spread logic
    const gasolineYield = 0.42;
    const distillateYield = 0.28;
    const grossRev = (gasolineYield * rbob * 42) + (distillateYield * ulsd * 42);
    const grossMargin = parseFloat((grossRev - crudeCost).toFixed(2));
    const fuelGasCost = 0.80 * 3.80;
    const netMargin = parseFloat((grossMargin - fuelGasCost + (rng() - 0.5)).toFixed(2));
    const dailyMarginUSD = Math.round(netMargin * totalRate);
    const planMargin = (spec.targetMarginLow + spec.targetMarginHigh) / 2;
    const marginVsPlan = Math.round((netMargin - planMargin) * totalRate);

    const levers: MarginLever[] = [
      {
        description: `Increase ${site.units[0]?.unitCode ?? 'CDU01'} throughput by 3 MBPD`,
        marginImpactPerDay: Math.round(rng() * 400000 + 80000),
        feasibilityScore: parseFloat((0.6 + rng() * 0.35).toFixed(2)),
        siloRef: '4',
      },
      {
        description: 'Optimize crude slate — increase Eagle Ford allocation',
        marginImpactPerDay: Math.round(rng() * 320000 + 60000),
        feasibilityScore: parseFloat((0.5 + rng() * 0.40).toFixed(2)),
        constraintType: 'PIPELINE_CAPACITY',
        siloRef: '3',
      },
      {
        description: 'Defer non-critical PM work orders 14 days',
        marginImpactPerDay: Math.round(rng() * 180000 + 30000),
        feasibilityScore: parseFloat((0.7 + rng() * 0.25).toFixed(2)),
        siloRef: '5',
      },
    ];

    const isAlert = Math.abs(marginVsPlan) > 500000;
    return {
      calcId: `calc_${site.siteCode.toLowerCase()}_${Date.now()}`,
      siteCode: site.siteCode,
      calcTimestamp: now,
      crudeSlate: spec.crudeSlate.map(c => ({
        crudeName: c.name, volume: Math.round(totalRate * c.pct / 100),
        cost: c.cost, origin: c.origin,
      })),
      productPrices: { RBOB: rbob * 42, ULSD: ulsd * 42, JET: 2.71 * 42 },
      utilityCosts: { FUEL_GAS: 3.80, ELECTRICITY: 42.50 },
      grossMargin, netMargin, dailyMarginUSD, marginVsPlan,
      topMarginLevers: levers,
      scenario: 'CURRENT',
      isAlert,
      alertSeverity: marginVsPlan < -1000000 ? 'HIGH' : marginVsPlan < -500000 ? 'MEDIUM' : undefined,
    };
  });
}

// ── MPLX Logistics ─────────────────────────────────────────────────────────

const PIPELINE_SEGMENTS: PipelineSegment[] = [
  {
    segmentId: 'MPLX-SEGS-001', name: 'Patoka to Garyville Crude Line',
    fromTerminal: 'Patoka, IL Terminal', toRefinery: 'GCBR',
    capacityBPD: 320000, commodityType: 'CRUDE',
    currentFlowBPD: 298000, utilizationPct: 93.1, tariffPerBbl: 0.82,
    isActive: true, nextMaintenanceDate: '2026-07-15',
  },
  {
    segmentId: 'MPLX-SEGS-002', name: 'Cushing to Galveston Bay Crude Line',
    fromTerminal: 'Cushing Hub, OK', toRefinery: 'GALV',
    capacityBPD: 450000, commodityType: 'CRUDE',
    currentFlowBPD: 385000, utilizationPct: 85.6, tariffPerBbl: 0.68,
    isActive: true,
  },
  {
    segmentId: 'MPLX-SEGS-003', name: 'Ohio River Pipeline to Catlettsburg',
    fromTerminal: 'Kenova Terminal, WV', toRefinery: 'CTLG',
    capacityBPD: 180000, commodityType: 'CRUDE',
    currentFlowBPD: 162000, utilizationPct: 90.0, tariffPerBbl: 0.55,
    isActive: true,
  },
  {
    segmentId: 'MPLX-SEGS-004', name: 'Chicago Hub to Whiting Pipeline',
    fromTerminal: 'Chicago Hub, IL', toRefinery: 'WHIT',
    capacityBPD: 380000, commodityType: 'CRUDE',
    currentFlowBPD: 310000, utilizationPct: 81.6, tariffPerBbl: 0.42,
    isActive: true,
  },
  {
    segmentId: 'MPLX-SEGS-005', name: 'Bakken Link to Mandan Refinery',
    fromTerminal: 'Williston Basin Hub, ND', toRefinery: 'NDAK',
    capacityBPD: 80000, commodityType: 'CRUDE',
    currentFlowBPD: 68000, utilizationPct: 85.0, tariffPerBbl: 0.38,
    isActive: true,
  },
  {
    segmentId: 'MPLX-SEGS-006', name: 'Permian Express to Robinson',
    fromTerminal: 'Patoka, IL Terminal', toRefinery: 'ILLS',
    capacityBPD: 200000, commodityType: 'CRUDE',
    currentFlowBPD: 168000, utilizationPct: 84.0, tariffPerBbl: 0.72,
    isActive: true,
  },
];

const LOGISTICS_CONSTRAINTS: LogisticsConstraint[] = [
  {
    constraintId: 'LC-001',
    segmentId: 'MPLX-SEGS-001',
    constraintType: 'MAINTENANCE',
    startDate: new Date(Date.now() + 39 * 86400000).toISOString().split('T')[0],
    endDate: new Date(Date.now() + 44 * 86400000).toISOString().split('T')[0],
    volumeReductionPct: 40,
    description: 'Patoka-Garyville pipeline pig launcher maintenance, 5-day outage window',
    marginImpactEstimate: 800000,
  },
  {
    constraintId: 'LC-002',
    segmentId: 'MPLX-SEGS-002',
    constraintType: 'REGULATORY',
    startDate: new Date(Date.now() + 18 * 86400000).toISOString().split('T')[0],
    endDate: new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0],
    volumeReductionPct: 15,
    description: 'PHMSA regulatory inspection window — partial flow restriction',
    marginImpactEstimate: 175000,
  },
  {
    constraintId: 'LC-003',
    segmentId: 'MPLX-SEGS-003',
    constraintType: 'CAPACITY',
    startDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    endDate: new Date(Date.now() + 35 * 86400000).toISOString().split('T')[0],
    volumeReductionPct: 10,
    description: 'Batch scheduling conflict — competing nominations from third-party shipper',
    marginImpactEstimate: 95000,
  },
];

const TERMINAL_INVENTORIES: TerminalInventory[] = [
  { terminalId: 'TERM-001', terminalName: 'Patoka, IL Terminal', tankId: 'TK-001',
    productCode: 'WTI', currentVolumeBarrels: 1850000, tankCapacityBarrels: 2500000,
    fillPct: 74.0, lastUpdated: new Date().toISOString() },
  { terminalId: 'TERM-001', terminalName: 'Patoka, IL Terminal', tankId: 'TK-002',
    productCode: 'RBOB', currentVolumeBarrels: 420000, tankCapacityBarrels: 600000,
    fillPct: 70.0, lastUpdated: new Date().toISOString() },
  { terminalId: 'TERM-002', terminalName: 'Cushing Hub, OK', tankId: 'TK-001',
    productCode: 'WTI', currentVolumeBarrels: 38200000, tankCapacityBarrels: 55000000,
    fillPct: 69.5, lastUpdated: new Date().toISOString() },
  { terminalId: 'TERM-003', terminalName: 'USGC Marine Terminal', tankId: 'TK-001',
    productCode: 'ULSD', currentVolumeBarrels: 780000, tankCapacityBarrels: 1200000,
    fillPct: 65.0, lastUpdated: new Date().toISOString() },
];

// ── Integration pipelines ──────────────────────────────────────────────────

function buildIntegrationPipelines(): IntegrationPipeline[] {
  const now = Date.now();
  const rng = seededRng(hashStr('pipelines'));

  const specs = [
    { name: 'pi_realtime_stream',    display: 'PI Real-Time Stream',     src: 'AVEVA PI',     interval: '30s',  sla: 60,    threshold: '3 consec.' },
    { name: 'seeq_anomaly_poll',     display: 'Seeq Anomaly Poll',       src: 'Seeq',         interval: '30s',  sla: 120,   threshold: '5 consec.' },
    { name: 'sap_equipment_daily',   display: 'SAP Equipment Sync',      src: 'SAP OData',    interval: '24h',  sla: 93600, threshold: '1 failure' },
    { name: 'sap_workorder_4h',      display: 'SAP Work Order Sync',     src: 'SAP OData',    interval: '4h',   sla: 18000, threshold: '2 consec.' },
    { name: 'dra_lp_plan_daily',     display: 'DRA LP Plan Sync',        src: 'DRA REST API', interval: '24h',  sla: 93600, threshold: '1 failure' },
    { name: 'dra_crude_assay_events',display: 'DRA Crude Assay Events',  src: 'DRA REST API', interval: 'event',sla: 172800,threshold: 'N/A'       },
    { name: 'economics_prices_15min',display: 'Economics Price Feed',    src: 'OPIS / Argus', interval: '15m',  sla: 1800,  threshold: '3 consec.' },
    { name: 'mplx_nominations_daily',display: 'MPLX Nominations Sync',  src: 'MPLX OData',   interval: '24h',  sla: 93600, threshold: '1 failure' },
    { name: 'mplx_inventory_4h',     display: 'MPLX Terminal Inventory', src: 'MPLX OData',   interval: '4h',   sla: 21600, threshold: '2 consec.' },
  ];

  return specs.map((s) => {
    const roll = rng();
    const latencyMs = Math.round(400 + rng() * 4000);
    const ageMs = s.interval === '30s' ? rng() * 45000
      : s.interval === '15m' ? rng() * 900000
      : s.interval === '4h' ? rng() * 14400000
      : rng() * 86400000;
    const status: IntegrationPipeline['status'] =
      roll < 0.78 ? 'OK' : roll < 0.88 ? 'STALE' : roll < 0.95 ? 'ERROR' : 'UNKNOWN';
    return {
      name: s.name, displayName: s.display, source: s.src,
      intervalLabel: s.interval, freshnessSlaSeconds: s.sla,
      alertThreshold: s.threshold,
      lastRun: new Date(now - ageMs).toISOString(),
      status, latencyMs,
      recordsLastRun: Math.round(rng() * 50000 + 500),
    };
  });
}

// ── Data quality scores ────────────────────────────────────────────────────

function buildDataQualityScores(sites: EVOSite[], pipelines: IntegrationPipeline[]): DataQualityScore[] {
  const now = new Date().toISOString();
  const piOk = pipelines.find(p => p.name === 'pi_realtime_stream')?.status === 'OK';
  const rng = seededRng(hashStr('dq'));

  return sites.map((site) => {
    const freshness = piOk ? 24 + rng() * 6 : 10 + rng() * 12;
    const completeness = 22 + rng() * 8;
    const accuracy = 21 + rng() * 4;
    const consistency = 11 + rng() * 4;
    const total = Math.round(freshness + completeness + accuracy + consistency);
    const status: DataQualityScore['status'] =
      total >= 90 ? 'Excellent' : total >= 70 ? 'Good' : total >= 50 ? 'Degraded' : 'Poor';

    return {
      siteCode: site.siteCode,
      timestamp: now,
      freshnessScore: parseFloat(freshness.toFixed(1)),
      completenessScore: parseFloat(completeness.toFixed(1)),
      accuracyScore: parseFloat(accuracy.toFixed(1)),
      consistencyScore: parseFloat(consistency.toFixed(1)),
      totalScore: total,
      status,
    };
  });
}

// ── Refinery plans ─────────────────────────────────────────────────────────

function buildRefineryPlans(sites: EVOSite[]): RefineryPlan[] {
  const today = new Date().toISOString().split('T')[0];
  const now = new Date().toISOString();
  const rng = seededRng(hashStr('plans'));

  return sites.map((site) => {
    const spec = SITE_SPECS.find(s => s.siteCode === site.siteCode)!;
    const totalRate = site.units.reduce((sum, u) => {
      const prefix = u.unitCode.replace(/\d+$/, '');
      return prefix === 'CDU' ? sum + u.maxRateBPD : sum;
    }, 0);

    const crudeSlate: CrudeSlateItem[] = spec.crudeSlate.map(c => ({
      crudeName: c.name,
      volume: Math.round(totalRate * c.pct / 100),
      cost: c.cost,
      origin: c.origin,
    }));

    const unitPlans: UnitPlan[] = site.units.map(u => ({
      unitCode: u.unitCode,
      plannedRate: u.maxRateBPD,
      minRate: Math.round(u.maxRateBPD * 0.60),
      maxRate: u.maxRateBPD,
      plannedYield: { GASOLINE: 0.42, DISTILLATE: 0.28, RESIDUAL: 0.25, LOSSES: 0.05 },
      plannedEnergy: parseFloat((u.maxRateBPD * 0.00085 + rng() * 20).toFixed(1)),
      isOnConstraint: u.isOnConstraint,
      constraintType: u.isOnConstraint ? 'RATE' : undefined,
    }));

    return {
      planId: `plan_${site.siteCode.toLowerCase()}_${today}`,
      siteCode: site.siteCode,
      planDate: today,
      generatedAt: now,
      crudeSlate,
      unitPlans,
      totalCrudeRate: totalRate,
      targetMargin: (spec.targetMarginLow + spec.targetMarginHigh) / 2,
      planVersion: 1,
    };
  });
}

// ── Main dataset assembly ──────────────────────────────────────────────────

export interface EVODemoDataset {
  sites: EVOSite[];
  piTags: PITag[];
  seeqSignals: SeeqSignal[];
  seeqConditions: SeeqCondition[];
  crudeAssays: CrudeAssay[];
  refineryPlans: RefineryPlan[];
  workOrders: SAPWorkOrder[];
  turnarounds: SAPTurnaroundEvent[];
  commodityPrices: CommodityPrice[];
  marginCalculations: RefineryMarginCalculation[];
  pipelineSegments: PipelineSegment[];
  logisticsConstraints: LogisticsConstraint[];
  terminalInventories: TerminalInventory[];
  integrationPipelines: IntegrationPipeline[];
  dataQualityScores: DataQualityScore[];
  refineryPlansMap: Record<string, RefineryPlan>;
  generatedAt: string;
}

export function buildEVODemoDataset(): EVODemoDataset {
  const rng = seededRng(hashStr('evomain'));

  const sites = SITE_SPECS.map(spec => buildSite(spec, rng));

  const piTags: PITag[] = [];
  for (const site of sites) {
    piTags.push(...buildPITags(site));
  }

  const { signals: seeqSignals, conditions: seeqConditions } = buildSeeqSignals(sites);
  const workOrders = buildWorkOrders(sites);
  const turnarounds = buildTurnarounds(sites);
  const commodityPrices = buildCommodityPrices();
  const marginCalculations = buildMarginCalculations(sites, commodityPrices);
  const integrationPipelines = buildIntegrationPipelines();
  const dataQualityScores = buildDataQualityScores(sites, integrationPipelines);
  const refineryPlans = buildRefineryPlans(sites);
  const refineryPlansMap = Object.fromEntries(refineryPlans.map(p => [p.siteCode, p]));

  return {
    sites, piTags, seeqSignals, seeqConditions,
    crudeAssays: CRUDE_ASSAYS,
    refineryPlans,
    workOrders, turnarounds,
    commodityPrices, marginCalculations,
    pipelineSegments: PIPELINE_SEGMENTS,
    logisticsConstraints: LOGISTICS_CONSTRAINTS,
    terminalInventories: TERMINAL_INVENTORIES,
    integrationPipelines,
    dataQualityScores,
    refineryPlansMap,
    generatedAt: new Date().toISOString(),
  };
}

export { timeSeriesHistory, SITE_SPECS };
