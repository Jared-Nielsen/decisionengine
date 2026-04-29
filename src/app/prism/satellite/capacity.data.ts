export interface CapacityRecord {
  capacityBpd?: number;
  throughputMmcfd?: number;
  marginPerBbl?: number;
}

export const CAPACITY_DATA: Record<string, CapacityRecord> = {
  // ── Refineries (capacityBpd + marginPerBbl) ───────────────────────────────
  'refinery-galveston-bay': { capacityBpd: 593_000, marginPerBbl: 9.20 },
  'refinery-garyville':     { capacityBpd: 596_000, marginPerBbl: 9.40 },
  'refinery-catlettsburg':  { capacityBpd: 291_000, marginPerBbl: 8.80 },
  'refinery-robinson':      { capacityBpd: 253_000, marginPerBbl: 8.60 },
  'refinery-detroit':       { capacityBpd: 140_000, marginPerBbl: 7.80 },
  'refinery-canton':        { capacityBpd: 102_000, marginPerBbl: 8.10 },
  'refinery-st-paul-park':  { capacityBpd: 105_000, marginPerBbl: 8.30 },
  'refinery-los-angeles':   { capacityBpd: 365_000, marginPerBbl: 12.00 },
  'refinery-anacortes':     { capacityBpd: 119_000, marginPerBbl: 11.50 },
  'refinery-el-paso':       { capacityBpd: 133_000, marginPerBbl:  9.80 },
  'refinery-dickinson':     { capacityBpd:  49_000, marginPerBbl:  8.20 },
  // refinery-martinez: renewable fuels converted from crude refining — excluded from bpd model

  // ── Gas processing plants (throughputMmcfd) ───────────────────────────────
  'plant-sherwood':     { throughputMmcfd: 1_600 },
  'plant-harmon-creek': { throughputMmcfd:   600 },
  'plant-majorsville':  { throughputMmcfd: 1_070 },
  'plant-mobley':       { throughputMmcfd:   720 },
  'plant-smithburg':    { throughputMmcfd:   400 },
  'plant-cadiz':        { throughputMmcfd:   200 },
  'plant-seneca':       { throughputMmcfd:   600 },
  'plant-javelina':     { throughputMmcfd:   142 },
  'plant-preakness':    { throughputMmcfd:   200 },
  'plant-secretariat':  { throughputMmcfd:   200 },
  'plant-tornado':      { throughputMmcfd:    60 },
  'plant-omega':        { throughputMmcfd:   200 },
  'plant-hidalgo':      { throughputMmcfd:   200 },
  'plant-arrowhead':    { throughputMmcfd:   200 },
  'plant-san-juan':     { throughputMmcfd:   200 },

  // ── NGL fractionators (capacityBpd + marginPerBbl) ────────────────────────
  'plant-hopedale':     { capacityBpd: 290_000, marginPerBbl: 1.80 },
  'plant-houston-frac': { capacityBpd: 150_000, marginPerBbl: 1.80 },
};
