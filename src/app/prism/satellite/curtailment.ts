import type { Facility, FacilityType, Region, CurtailmentScenario, DiversionPath } from './types';
import { CAPACITY_DATA } from './capacity.data';
import { pipelines } from './pipelines.data';

// ─── Constants ────────────────────────────────────────────────────────────────

const GAS_MARGIN_PER_MMCFD_PER_DAY = 450;
const RECOVERY_FACTORS: [number, number, number] = [0.55, 0.30, 0.15];

// ─── Pipeline graph (built once at module load) ────────────────────────────

type Graph = Map<string, string[]>;

function buildGraph(): Graph {
  const g: Graph = new Map();
  for (const p of pipelines) {
    if (!g.has(p.fromId)) g.set(p.fromId, []);
    if (!g.has(p.toId)) g.set(p.toId, []);
    g.get(p.fromId)!.push(p.toId);
    if (p.bidirectional) g.get(p.toId)!.push(p.fromId);
  }
  return g;
}

const GRAPH = buildGraph();

// ─── Region-proximity fallback (for facilities not in the pipeline graph) ──

const ADJACENT: Record<Region, Region[]> = {
  'gulf-coast':    ['mid-continent', 'midwest'],
  'midwest':       ['northeast', 'mid-continent', 'gulf-coast'],
  'mid-continent': ['gulf-coast', 'midwest', 'west-coast'],
  'west-coast':    ['mid-continent'],
  'northeast':     ['midwest'],
};

const COMPATIBLE: Record<FacilityType, FacilityType[]> = {
  'refinery':      ['refinery'],
  'plant':         ['plant'],
  'ctb':           ['ctb', 'cdp'],
  'cdp':           ['cdp', 'ctb'],
  'port':          ['port', 'dock'],
  'dock':          ['dock', 'port'],
  'truck-unload':  ['truck-unload', 'rail-unload'],
  'rail-unload':   ['rail-unload', 'truck-unload'],
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function computeGrossLoss(id: string, multiplier = 1.0): number {
  const rec = CAPACITY_DATA[id];
  if (!rec) return 0;
  if (rec.capacityBpd !== undefined && rec.marginPerBbl !== undefined) {
    return rec.capacityBpd * rec.marginPerBbl * multiplier;
  }
  if (rec.throughputMmcfd !== undefined) {
    return rec.throughputMmcfd * GAS_MARGIN_PER_MMCFD_PER_DAY * multiplier;
  }
  return 0;
}

// ─── BFS: find reachable compatible-type facilities with full route ──────────

type BfsResult = { targetId: string; routeIds: string[]; hops: number };

function bfsTargets(
  facilitiesById: Record<string, Facility>,
  offlineId: string,
  compatible: FacilityType[],
  maxHops = 5,
): BfsResult[] {
  const queue: { id: string; route: string[] }[] = [{ id: offlineId, route: [offlineId] }];
  const visited = new Set([offlineId]);
  const results: BfsResult[] = [];

  while (queue.length > 0) {
    const item = queue.shift()!;
    if (item.route.length - 1 >= maxHops) continue;

    for (const neighbor of GRAPH.get(item.id) ?? []) {
      if (visited.has(neighbor)) continue;
      visited.add(neighbor);

      const f = facilitiesById[neighbor];
      if (!f) continue;

      const newRoute = [...item.route, neighbor];
      if (compatible.includes(f.type)) {
        results.push({ targetId: neighbor, routeIds: newRoute, hops: newRoute.length - 1 });
      }
      queue.push({ id: neighbor, route: newRoute });
    }
  }

  return results.sort((a, b) => a.hops - b.hops);
}

// ─── Region-proximity fallback ────────────────────────────────────────────────

function proximityFallback(
  facilities: Facility[],
  offline: Facility,
  compatible: FacilityType[],
  exclude: Set<string>,
): BfsResult[] {
  return facilities
    .filter((f) => !exclude.has(f.id) && compatible.includes(f.type))
    .sort((a, b) => {
      const pa = a.region === offline.region ? 0 : ADJACENT[offline.region].includes(a.region) ? 1 : 2;
      const pb = b.region === offline.region ? 0 : ADJACENT[offline.region].includes(b.region) ? 1 : 2;
      return pa - pb;
    })
    .slice(0, 3)
    .map((f) => ({ targetId: f.id, routeIds: [offline.id, f.id], hops: 1 }));
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function computeCurtailment(
  facilities: Facility[],
  offlineId: string,
  downtimeDays: number,
  marginMultiplier = 1.0,
): CurtailmentScenario {
  const empty: CurtailmentScenario = {
    offlineId, downtimeDays, grossLossPerDay: 0, netExposurePerDay: 0, cumulativeUsd: 0, paths: [],
  };

  const offline = facilities.find((f) => f.id === offlineId);
  if (!offline) return empty;

  const gross = computeGrossLoss(offlineId, marginMultiplier);
  const compatible = COMPATIBLE[offline.type];
  const facilitiesById = Object.fromEntries(facilities.map((f) => [f.id, f]));

  // Primary: BFS through the actual pipeline graph
  const bfsResults = bfsTargets(facilitiesById, offlineId, compatible);

  // Supplement with region-proximity fallback if fewer than 3 pipeline-connected targets
  const bfsIds = new Set(bfsResults.map((r) => r.targetId));
  const fallbackNeeded = 3 - bfsResults.length;
  const fallback =
    fallbackNeeded > 0
      ? proximityFallback(facilities, offline, compatible, new Set([offlineId, ...bfsIds]))
          .slice(0, fallbackNeeded)
      : [];

  const combined = [
    ...bfsResults.slice(0, 3),
    ...fallback,
  ].slice(0, 3);

  const paths: DiversionPath[] = combined.map((r, i): DiversionPath => ({
    rank: (i + 1) as 1 | 2 | 3,
    targetId: r.targetId,
    routeIds: r.routeIds,
    hops: r.hops,
    via: bfsIds.has(r.targetId) ? 'pipeline' : 'estimated',
    recoveryFactor: RECOVERY_FACTORS[i],
    recoveredUsdPerDay: gross * RECOVERY_FACTORS[i],
  }));

  const totalRecovered = paths.reduce((s, p) => s + p.recoveredUsdPerDay, 0);
  const netExposurePerDay = gross - totalRecovered;

  return {
    offlineId,
    downtimeDays,
    grossLossPerDay: gross,
    netExposurePerDay,
    cumulativeUsd: netExposurePerDay * downtimeDays,
    paths,
  };
}
