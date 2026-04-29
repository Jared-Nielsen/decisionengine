import type { Project, Resource, Site, Scenario, OptimizationResult } from '../types';

export const SITES: Site[] = [
  { id: 'site-a', name: 'Garyville Refinery',      region: 'LA', timezone: 'CT' },
  { id: 'site-b', name: 'Catlettsburg Refinery',   region: 'KY', timezone: 'ET' },
  { id: 'site-c', name: 'Texas City Terminal',      region: 'TX', timezone: 'CT' },
];

export const RESOURCES: Resource[] = [
  { id: 'res-craft',   type: 'craft',   name: 'Craft Labor (Shared Pool)',   dailyCapacity: 300, siteId: null, shared: true,  costRate: 850  },
  { id: 'res-crane-a', type: 'crane',   name: 'Cranes – Garyville',          dailyCapacity: 4,   siteId: 'site-a', shared: false, costRate: 4500 },
  { id: 'res-crane-b', type: 'crane',   name: 'Cranes – Catlettsburg',       dailyCapacity: 3,   siteId: 'site-b', shared: false, costRate: 4500 },
  { id: 'res-crane-c', type: 'crane',   name: 'Cranes – Texas City',         dailyCapacity: 2,   siteId: 'site-c', shared: false, costRate: 4500 },
  { id: 'res-nde',     type: 'NDE',     name: 'NDE Crews (Shared)',          dailyCapacity: 25,  siteId: null, shared: true,  costRate: 1200 },
  { id: 'res-scaffold',type: 'scaffold',name: 'Scaffold Crews (Shared)',     dailyCapacity: 50,  siteId: null, shared: true,  costRate: 650  },
  { id: 'res-oem',     type: 'OEM',     name: 'OEM Field Technicians',       dailyCapacity: 15,  siteId: null, shared: true,  costRate: 2800 },
];

export const PROJECTS: Project[] = [
  {
    id: 'proj-hcu-tar',
    name: 'Hydrocracker Major TAR',
    type: 'TAR',
    siteId: 'site-a',
    unitId: 'HCU-1',
    plannedStart: '2026-08-03',
    plannedFinish: '2026-09-14',
    durationDays: 42,
    priorityIndex: 92,
    budget: 28_000_000,
    regulatoryDeadline: '2026-10-01',
    interdependencies: ['proj-h2-capex'],
    marginImpactPerDay: 185_000,
    hseScore: 95,
    reliabilityScore: 90,
    resourceRequirements: [
      { resourceType: 'craft',   peakDemand: 220, avgDemand: 180 },
      { resourceType: 'crane',   peakDemand: 4,   avgDemand: 3   },
      { resourceType: 'NDE',     peakDemand: 12,  avgDemand: 8   },
      { resourceType: 'scaffold',peakDemand: 30,  avgDemand: 22  },
      { resourceType: 'OEM',     peakDemand: 8,   avgDemand: 5   },
    ],
    riskProfile: {
      projectId: 'proj-hcu-tar',
      slipDistribution: { p10: 0, p50: 3, p90: 9 },
      weatherRisk: 0.18,
      marketSensitivity: 'high',
    },
    constraints: [
      { id: 'c1', type: 'regulatory', hardOrSoft: 'hard', description: 'API 510 inspection due before Oct 1', projectId: 'proj-hcu-tar' },
      { id: 'c2', type: 'operational', hardOrSoft: 'hard', description: 'FCCU outage must precede HCU TAR', projectId: 'proj-hcu-tar' },
      { id: 'c3', type: 'operational', hardOrSoft: 'soft', description: 'Hydrogen plant must remain online', projectId: 'proj-hcu-tar', penaltyPerDay: 45_000 },
    ],
  },
  {
    id: 'proj-fcc-tar',
    name: 'FCC Unit Major TAR',
    type: 'TAR',
    siteId: 'site-b',
    unitId: 'FCC-2',
    plannedStart: '2026-09-08',
    plannedFinish: '2026-10-13',
    durationDays: 35,
    priorityIndex: 85,
    budget: 19_500_000,
    regulatoryDeadline: '2026-11-15',
    interdependencies: [],
    marginImpactPerDay: 140_000,
    hseScore: 88,
    reliabilityScore: 82,
    resourceRequirements: [
      { resourceType: 'craft',   peakDemand: 180, avgDemand: 145 },
      { resourceType: 'crane',   peakDemand: 3,   avgDemand: 2   },
      { resourceType: 'NDE',     peakDemand: 10,  avgDemand: 7   },
      { resourceType: 'scaffold',peakDemand: 25,  avgDemand: 18  },
      { resourceType: 'OEM',     peakDemand: 6,   avgDemand: 4   },
    ],
    riskProfile: {
      projectId: 'proj-fcc-tar',
      slipDistribution: { p10: 0, p50: 4, p90: 11 },
      weatherRisk: 0.22,
      marketSensitivity: 'high',
    },
    constraints: [
      { id: 'c4', type: 'regulatory', hardOrSoft: 'hard', description: 'API 510 inspection required', projectId: 'proj-fcc-tar' },
      { id: 'c5', type: 'resource',   hardOrSoft: 'soft', description: 'Shared craft labor pool with HCU TAR Sep 8–14', projectId: 'proj-fcc-tar', penaltyPerDay: 12_000 },
    ],
  },
  {
    id: 'proj-h2-capex',
    name: 'Hydrogen Plant Capacity Expansion',
    type: 'Capex',
    siteId: 'site-a',
    unitId: 'H2-PLANT',
    plannedStart: '2026-05-01',
    plannedFinish: '2026-07-31',
    durationDays: 91,
    priorityIndex: 78,
    budget: 42_000_000,
    regulatoryDeadline: null,
    interdependencies: [],
    marginImpactPerDay: 0,
    hseScore: 72,
    reliabilityScore: 75,
    resourceRequirements: [
      { resourceType: 'craft',   peakDemand: 85,  avgDemand: 65  },
      { resourceType: 'crane',   peakDemand: 2,   avgDemand: 1   },
      { resourceType: 'OEM',     peakDemand: 6,   avgDemand: 4   },
    ],
    riskProfile: {
      projectId: 'proj-h2-capex',
      slipDistribution: { p10: 0, p50: 7, p90: 21 },
      weatherRisk: 0.12,
      marketSensitivity: 'low',
    },
    constraints: [
      { id: 'c6', type: 'operational', hardOrSoft: 'hard', description: 'Must complete before HCU TAR start', projectId: 'proj-h2-capex' },
    ],
  },
  {
    id: 'proj-pump-capex',
    name: 'Pipeline Pump Station Upgrade',
    type: 'Capex',
    siteId: 'site-c',
    unitId: 'PUMP-TX1',
    plannedStart: '2026-09-01',
    plannedFinish: '2026-10-01',
    durationDays: 30,
    priorityIndex: 61,
    budget: 8_200_000,
    regulatoryDeadline: null,
    interdependencies: [],
    marginImpactPerDay: 0,
    hseScore: 65,
    reliabilityScore: 70,
    resourceRequirements: [
      { resourceType: 'craft',   peakDemand: 40,  avgDemand: 32  },
      { resourceType: 'crane',   peakDemand: 2,   avgDemand: 1   },
      { resourceType: 'OEM',     peakDemand: 3,   avgDemand: 2   },
    ],
    riskProfile: {
      projectId: 'proj-pump-capex',
      slipDistribution: { p10: 0, p50: 2, p90: 7 },
      weatherRisk: 0.08,
      marketSensitivity: 'low',
    },
    constraints: [
      { id: 'c7', type: 'logistics', hardOrSoft: 'soft', description: 'Pump delivery lead time 8 weeks', projectId: 'proj-pump-capex', penaltyPerDay: 3_000 },
    ],
  },
  {
    id: 'proj-cogen-capex',
    name: 'Cogen Turbine Replacement',
    type: 'Capex',
    siteId: 'site-b',
    unitId: 'COGEN-1',
    plannedStart: '2026-11-01',
    plannedFinish: '2026-12-15',
    durationDays: 44,
    priorityIndex: 54,
    budget: 15_700_000,
    regulatoryDeadline: '2026-12-31',
    interdependencies: ['proj-fcc-tar'],
    marginImpactPerDay: 25_000,
    hseScore: 60,
    reliabilityScore: 68,
    resourceRequirements: [
      { resourceType: 'craft',   peakDemand: 60,  avgDemand: 48  },
      { resourceType: 'crane',   peakDemand: 3,   avgDemand: 2   },
      { resourceType: 'OEM',     peakDemand: 5,   avgDemand: 4   },
      { resourceType: 'NDE',     peakDemand: 5,   avgDemand: 3   },
    ],
    riskProfile: {
      projectId: 'proj-cogen-capex',
      slipDistribution: { p10: 0, p50: 5, p90: 14 },
      weatherRisk: 0.15,
      marketSensitivity: 'medium',
    },
    constraints: [
      { id: 'c8', type: 'regulatory', hardOrSoft: 'hard', description: 'Air permit compliance by year-end', projectId: 'proj-cogen-capex' },
      { id: 'c9', type: 'operational', hardOrSoft: 'soft', description: 'FCC TAR must complete before Cogen start', projectId: 'proj-cogen-capex', penaltyPerDay: 8_000 },
    ],
  },
];

export const SCENARIOS: Scenario[] = [
  {
    id: 'scen-q3',
    name: 'Q3 Planning — Baseline',
    description: 'Current planned schedule with no adjustments.',
    createdBy: 'Ops Manager',
    schedule: PROJECTS.map((p) => ({
      scenarioId: 'scen-q3',
      projectId: p.id,
      startDate: p.plannedStart,
      finishDate: p.plannedFinish,
      p10Start: shiftDate(p.plannedStart, -p.riskProfile.slipDistribution.p10),
      p50Start: shiftDate(p.plannedStart, p.riskProfile.slipDistribution.p50),
      p90Start: shiftDate(p.plannedStart, p.riskProfile.slipDistribution.p90),
      p10Finish: shiftDate(p.plannedFinish, -p.riskProfile.slipDistribution.p10),
      p50Finish: shiftDate(p.plannedFinish, p.riskProfile.slipDistribution.p50),
      p90Finish: shiftDate(p.plannedFinish, p.riskProfile.slipDistribution.p90),
    })),
  },
  {
    id: 'scen-deconflict',
    name: 'De-conflicted — FCC Shifted',
    description: 'FCC TAR shifted 2 weeks later to resolve craft labor conflict with HCU TAR.',
    createdBy: 'Turnaround Planner',
    schedule: PROJECTS.map((p) => {
      const shift = p.id === 'proj-fcc-tar' ? 14 : 0;
      const start = shiftDate(p.plannedStart, shift);
      const finish = shiftDate(p.plannedFinish, shift);
      return {
        scenarioId: 'scen-deconflict',
        projectId: p.id,
        startDate: start,
        finishDate: finish,
        p10Start: shiftDate(start, -p.riskProfile.slipDistribution.p10),
        p50Start: shiftDate(start, p.riskProfile.slipDistribution.p50),
        p90Start: shiftDate(start, p.riskProfile.slipDistribution.p90),
        p10Finish: shiftDate(finish, -p.riskProfile.slipDistribution.p10),
        p50Finish: shiftDate(finish, p.riskProfile.slipDistribution.p50),
        p90Finish: shiftDate(finish, p.riskProfile.slipDistribution.p90),
      };
    }),
  },
];

export const OPTIMIZATION_RESULTS: Record<string, OptimizationResult> = {
  'scen-q3': {
    scenarioId: 'scen-q3',
    status: 'infeasible',
    runtimeSeconds: 8,
    totalMarginImpact: 11_400_000,
    resourceConflicts: [
      {
        resourceType: 'craft',
        date: '2026-09-08',
        demand: 400,
        capacity: 300,
        overloadBy: 100,
        projects: ['proj-hcu-tar', 'proj-fcc-tar'],
      },
      {
        resourceType: 'craft',
        date: '2026-09-10',
        demand: 360,
        capacity: 300,
        overloadBy: 60,
        projects: ['proj-hcu-tar', 'proj-fcc-tar', 'proj-pump-capex'],
      },
    ],
    regulatoryViolations: 0,
    objectiveValue: -2_100_000,
  },
  'scen-deconflict': {
    scenarioId: 'scen-deconflict',
    status: 'feasible',
    runtimeSeconds: 14,
    totalMarginImpact: 14_200_000,
    resourceConflicts: [],
    regulatoryViolations: 0,
    objectiveValue: 14_200_000,
  },
};

function shiftDate(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
