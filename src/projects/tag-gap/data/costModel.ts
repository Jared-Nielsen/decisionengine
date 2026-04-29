import type { CostEstimate, InstrumentType, McoreInfrastructureCosts } from '../types';

export type { McoreInfrastructureCosts };

export const MCORE_INFRA_DEFAULTS: McoreInfrastructureCosts = {
  networkRun: 2500,
  powerSupply: 1800,
  panelWork: 1200,
  wirelessGateway: 1500,
  networkCommissioning: 1500,
};

export function infraTotal(infra: McoreInfrastructureCosts): number {
  return infra.networkRun + infra.powerSupply + infra.panelWork +
         infra.wirelessGateway + infra.networkCommissioning;
}

interface InstrumentCostBase {
  equipment: number;
  installation: number;
  engineering: number;
}

export const INSTRUMENT_COSTS: Record<InstrumentType, InstrumentCostBase> = {
  pressure_transmitter:  { equipment: 1200, installation: 800,  engineering: 400  },
  temperature_rtd:       { equipment: 650,  installation: 450,  engineering: 250  },
  temperature_tc:        { equipment: 320,  installation: 320,  engineering: 180  },
  vibration_sensor:      { equipment: 1600, installation: 900,  engineering: 450  },
  proximity_probe:       { equipment: 1400, installation: 1100, engineering: 550  },
  flow_meter_orifice:    { equipment: 3200, installation: 2200, engineering: 900  },
  flow_meter_ultrasonic: { equipment: 6200, installation: 2100, engineering: 1000 },
  level_transmitter:     { equipment: 1600, installation: 1100, engineering: 450  },
  speed_sensor:          { equipment: 850,  installation: 550,  engineering: 300  },
  power_meter:           { equipment: 2100, installation: 1600, engineering: 650  },
  current_transformer:   { equipment: 420,  installation: 320,  engineering: 200  },
  gas_analyzer:          { equipment: 16000, installation: 5500, engineering: 3200 },
};

export interface McoreUnitSpec {
  channels: number;
  equipment: number;
  installation: number;
  engineering: number;
  dcsIntegration: number;
}

export const MCORE_UNITS: Record<'unit_8ch' | 'unit_16ch', McoreUnitSpec> = {
  unit_8ch:  { channels: 8,  equipment: 8500,  installation: 2200, engineering: 1800, dcsIntegration: 1600 },
  unit_16ch: { channels: 16, equipment: 12500, installation: 2700, engineering: 2200, dcsIntegration: 2000 },
};

export const MCORE_TRIGGER_COUNT = 3;

export function instrumentCost(type: InstrumentType): CostEstimate {
  const base = INSTRUMENT_COSTS[type];
  return {
    equipment: base.equipment,
    installation: base.installation,
    engineering: base.engineering,
    total: base.equipment + base.installation + base.engineering,
  };
}

export function mcoreGroupCost(
  tagCount: number,
  infra: McoreInfrastructureCosts = MCORE_INFRA_DEFAULTS,
): { unitSize: 'unit_8ch' | 'unit_16ch'; cost: CostEstimate; infraCost: number } {
  const unitSize = tagCount <= 8 ? 'unit_8ch' : 'unit_16ch';
  const spec = MCORE_UNITS[unitSize];
  const infraAmt = infraTotal(infra);
  const cost: CostEstimate = {
    equipment: spec.equipment,
    installation: spec.installation,
    engineering: spec.engineering + spec.dcsIntegration + infraAmt,
    total: spec.equipment + spec.installation + spec.engineering + spec.dcsIntegration + infraAmt,
  };
  return { unitSize, cost, infraCost: infraAmt };
}
