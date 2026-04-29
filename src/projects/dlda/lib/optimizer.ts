import type {
  OptimizationRunConfig, OptimizationPlan, OptimizationProfileConfig,
  Order, Driver, DriverSchedule, Tractor, Trailer,
  Site, Terminal, TravelTimeEntry, ServiceTimeEntry,
  FeasibilityEdge, DriverAssignment, AssignmentTask, PlanKPIs,
  UnassignedOrder, CarrierAssignment, ShiftPeriod, OverflowCarrier,
} from '../types';
import { buildFeasibilityEdges } from './feasibility';
import { getTravelTime, buildLocationMap } from './travelTime';
import { getUnassignedReason } from './explainability';

export interface OptimizerInput {
  config: OptimizationRunConfig;
  orders: Order[];
  drivers: Driver[];
  schedules: DriverSchedule[];
  tractors: Tractor[];
  trailers: Trailer[];
  sites: Map<string, Site>;
  terminals: Map<string, Terminal>;
  travelMatrix: TravelTimeEntry[];
  serviceTimes: ServiceTimeEntry[];
  profile: OptimizationProfileConfig;
  overflowCarriers: OverflowCarrier[];
}

interface DriverState {
  driverId: string;
  tractorId: string;
  trailerId: string;
  shift: ShiftPeriod;
  currentLocationId: string;
  lastEndTime: number;
  remainingDutyMin: number;
  orderIds: string[];
  tasks: AssignmentTask[];
  loadedMiles: number;
  emptyMiles: number;
  revenue: number;
  cost: number;
}

function makeId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function computeKPIs(
  driverAssignments: DriverAssignment[],
  unassigned: UnassignedOrder[],
  carriers: CarrierAssignment[],
  orders: Order[]
): PlanKPIs {
  const totalLoaded = driverAssignments.reduce((s, d) => s + d.loadedMiles, 0);
  const totalEmpty = driverAssignments.reduce((s, d) => s + d.emptyMiles, 0);
  const totalRevenue = driverAssignments.reduce((s, d) => s + d.estimatedRevenue, 0);
  const totalCost = driverAssignments.reduce((s, d) => s + d.estimatedCost, 0);
  const allMiles = totalLoaded + totalEmpty;
  const avgUtil =
    driverAssignments.length > 0
      ? driverAssignments.reduce((s, d) => s + d.utilization, 0) / driverAssignments.length
      : 0;
  const runoutRisk = orders.filter(
    (o) => o.priority.runoutHours < 4 && unassigned.some((u) => u.orderId === o.orderId)
  ).length;

  return {
    totalOrders: orders.length,
    assignedOrders: driverAssignments.reduce((s, d) => s + d.orderIds.length, 0),
    overflowOrders: carriers.length,
    unassignedOrders: unassigned.length,
    totalLoadedMiles: Math.round(totalLoaded),
    totalEmptyMiles: Math.round(totalEmpty),
    loadedMilesPct: allMiles > 0 ? Math.round((totalLoaded / allMiles) * 100) / 100 : 0,
    avgUtilization: Math.round(avgUtil * 100) / 100,
    totalRevenue: Math.round(totalRevenue),
    totalCost: Math.round(totalCost),
    margin: totalRevenue > 0 ? Math.round(((totalRevenue - totalCost) / totalRevenue) * 100) / 100 : 0,
    runoutRiskOrders: runoutRisk,
    estimatedDetentionHours: 0,
  };
}

export function runOptimizer(input: OptimizerInput): OptimizationPlan {
  const { config, orders, drivers, schedules, tractors, trailers, sites, terminals, travelMatrix, serviceTimes, profile, overflowCarriers } = input;

  const targetOrders = orders
    .filter((o) => config.selectedOrderIds.includes(o.orderId) && o.status === 'available')
    .sort((a, b) => a.priority.runoutHours - b.priority.runoutHours);

  const targetDriverIds = new Set(config.selectedDriverIds);
  const targetDrivers = drivers.filter((d) => targetDriverIds.has(d.driverId));

  const edges: FeasibilityEdge[] = buildFeasibilityEdges({
    orders: targetOrders,
    drivers: targetDrivers,
    schedules,
    tractors,
    trailers,
    sites,
    terminals,
    travelMatrix,
    serviceTimes,
    planningWindow: config.planningWindow,
    date: config.planningWindow.start.split('T')[0],
  });

  const locationMap = buildLocationMap(
    [...sites.values()].map((s) => ({ siteId: s.siteId, lat: s.lat, lng: s.lng })),
    [...terminals.values()].map((t) => ({ terminalId: t.terminalId, lat: t.lat, lng: t.lng }))
  );

  const date = config.planningWindow.start.split('T')[0];

  const driverStates = new Map<string, DriverState>();
  for (const driver of targetDrivers) {
    const schedule = schedules.find((s) => s.driverId === driver.driverId && s.date === date);
    if (!schedule?.onDuty) continue;
    driverStates.set(driver.driverId, {
      driverId: driver.driverId,
      tractorId: '',
      trailerId: '',
      shift: schedule.shift,
      currentLocationId: driver.homeDepot,
      lastEndTime: new Date(schedule.shiftStart).getTime(),
      remainingDutyMin: driver.hos.remainingDutyMin,
      orderIds: [],
      tasks: [],
      loadedMiles: 0,
      emptyMiles: 0,
      revenue: 0,
      cost: 0,
    });
  }

  const assignedOrderIds = new Set<string>();
  const w = profile.weights;

  for (const order of targetOrders) {
    const feasibleEdges = edges.filter((e) => e.orderId === order.orderId && e.feasible);
    if (feasibleEdges.length === 0) continue;

    let bestEdge: FeasibilityEdge | null = null;
    let bestScore = -Infinity;

    const runoutLatestMs = Math.min(...order.deliveries.map((d) => new Date(d.window.latest).getTime()));

    for (const edge of feasibleEdges) {
      const state = driverStates.get(edge.driverId);
      if (!state) continue;
      if (state.orderIds.length >= 3) continue;

      const deadhead = getTravelTime(
        state.currentLocationId, order.pickupTerminal,
        new Date(state.lastEndTime).getHours(), travelMatrix, locationMap
      );
      const addedMin = deadhead.minutes + edge.estimatedDurationMin;
      if (addedMin > state.remainingDutyMin) continue;

      const estEnd = state.lastEndTime + addedMin * 60_000;
      const score =
        w.revenue * (order.freightRevenue - order.freightCost) / 1000
        - w.runout * Math.max(0, 4 - order.priority.runoutHours)
        - w.emptyMiles * (deadhead.miles / 100)
        - w.late * Math.max(0, (estEnd - runoutLatestMs) / 3_600_000);

      if (score > bestScore) {
        bestScore = score;
        bestEdge = edge;
      }
    }

    if (!bestEdge) continue;

    const state = driverStates.get(bestEdge.driverId)!;
    assignedOrderIds.add(order.orderId);

    const deadhead = getTravelTime(
      state.currentLocationId, order.pickupTerminal,
      new Date(state.lastEndTime).getHours(), travelMatrix, locationMap
    );

    const prefix = `task-${order.orderId}`;

    // Pretrip on first order
    if (state.orderIds.length === 0) {
      state.tasks.push({
        taskId: `${prefix}-pretrip`,
        type: 'pretrip',
        locationId: state.currentLocationId,
        locationName: state.currentLocationId,
        startTime: new Date(state.lastEndTime).toISOString(),
        endTime: new Date(state.lastEndTime + 15 * 60_000).toISOString(),
        miles: 0,
      });
      state.lastEndTime += 15 * 60_000;
    }

    // Deadhead to terminal
    const termName = terminals.get(order.pickupTerminal)?.name ?? order.pickupTerminal;
    state.tasks.push({
      taskId: `${prefix}-deadhead`,
      type: 'deadhead',
      locationId: order.pickupTerminal,
      locationName: termName,
      startTime: new Date(state.lastEndTime).toISOString(),
      endTime: new Date(state.lastEndTime + deadhead.minutes * 60_000).toISOString(),
      miles: deadhead.miles,
    });
    state.emptyMiles += deadhead.miles;
    state.lastEndTime += deadhead.minutes * 60_000;

    // Load at terminal
    const loadSvc = serviceTimes.find((st) => st.locationId === order.pickupTerminal);
    const loadMin = loadSvc?.minutes ?? 25;
    state.tasks.push({
      taskId: `${prefix}-load`,
      type: 'load',
      locationId: order.pickupTerminal,
      locationName: termName,
      startTime: new Date(state.lastEndTime).toISOString(),
      endTime: new Date(state.lastEndTime + loadMin * 60_000).toISOString(),
      orderId: order.orderId,
    });
    state.lastEndTime += loadMin * 60_000;

    // Drive + unload at each delivery
    let prevId = order.pickupTerminal;
    for (let i = 0; i < order.deliveries.length; i++) {
      const delivery = order.deliveries[i];
      const drive = getTravelTime(prevId, delivery.siteId, new Date(state.lastEndTime).getHours(), travelMatrix, locationMap);
      const siteName = sites.get(delivery.siteId)?.name ?? delivery.siteId;

      state.tasks.push({
        taskId: `${prefix}-drive-${i}`,
        type: 'drive',
        locationId: delivery.siteId,
        locationName: siteName,
        startTime: new Date(state.lastEndTime).toISOString(),
        endTime: new Date(state.lastEndTime + drive.minutes * 60_000).toISOString(),
        miles: drive.miles,
        orderId: order.orderId,
      });
      state.loadedMiles += drive.miles;
      state.lastEndTime += drive.minutes * 60_000;

      const unloadSvc = serviceTimes.find((st) => st.locationId === delivery.siteId);
      const unloadMin = unloadSvc?.minutes ?? 20;
      state.tasks.push({
        taskId: `${prefix}-unload-${i}`,
        type: 'unload',
        locationId: delivery.siteId,
        locationName: siteName,
        startTime: new Date(state.lastEndTime).toISOString(),
        endTime: new Date(state.lastEndTime + unloadMin * 60_000).toISOString(),
        orderId: order.orderId,
      });
      state.lastEndTime += unloadMin * 60_000;
      prevId = delivery.siteId;
    }

    state.currentLocationId = prevId;
    state.remainingDutyMin -= deadhead.minutes + bestEdge.estimatedDurationMin;
    state.orderIds.push(order.orderId);
    state.revenue += order.freightRevenue;
    state.cost += order.freightCost;
    if (!state.tractorId) {
      state.tractorId = bestEdge.tractorId;
      state.trailerId = bestEdge.trailerId;
    }
  }

  // Build driver assignments
  const driverAssignments: DriverAssignment[] = [];
  for (const [, state] of driverStates) {
    if (state.orderIds.length === 0) continue;
    const shiftDurationMin =
      (new Date(config.planningWindow.end).getTime() - new Date(config.planningWindow.start).getTime()) / 60_000;
    const utilization = Math.min(1, (state.loadedMiles + state.emptyMiles) / Math.max(1, (shiftDurationMin / 60) * 50));
    driverAssignments.push({
      driverId: state.driverId,
      tractorId: state.tractorId,
      trailerId: state.trailerId,
      shift: state.shift,
      tasks: state.tasks,
      orderIds: state.orderIds,
      loadedMiles: state.loadedMiles,
      emptyMiles: state.emptyMiles,
      utilization,
      estimatedRevenue: state.revenue,
      estimatedCost: state.cost,
    });
  }

  // Overflow and unassigned
  const unassignedOrders: UnassignedOrder[] = [];
  const carrierAssignments: CarrierAssignment[] = [];
  const sortedCarriers = [...overflowCarriers].sort((a, b) => a.costPerMile - b.costPerMile);
  let carrierIdx = 0;

  for (const order of targetOrders) {
    if (assignedOrderIds.has(order.orderId)) continue;
    const anyFeasible = edges.some((e) => e.orderId === order.orderId && e.feasible);
    if (!anyFeasible) {
      const infeasible = edges.find((e) => e.orderId === order.orderId && !e.feasible);
      const { reasonCode, reason } = getUnassignedReason(infeasible?.violations ?? []);
      unassignedOrders.push({ orderId: order.orderId, reasonCode, reason });
    } else if (sortedCarriers.length > 0) {
      const carrier = sortedCarriers[carrierIdx % sortedCarriers.length];
      const avgMiles =
        edges
          .filter((e) => e.orderId === order.orderId)
          .reduce((s, e) => s + e.estimatedMiles, 0) /
        Math.max(1, edges.filter((e) => e.orderId === order.orderId).length);
      carrierAssignments.push({
        orderId: order.orderId,
        carrierId: carrier.carrierId,
        carrierName: carrier.carrierName,
        priority: carrierIdx + 1,
        estimatedCost: Math.round(avgMiles * carrier.costPerMile),
      });
      carrierIdx++;
    } else {
      unassignedOrders.push({
        orderId: order.orderId,
        reasonCode: 'overflow_candidate',
        reason: 'No fleet capacity; no overflow carriers configured.',
      });
    }
  }

  const kpis = computeKPIs(driverAssignments, unassignedOrders, carrierAssignments, targetOrders);

  return {
    planId: `plan-${makeId().slice(0, 8)}`,
    runId: config.runId,
    market: config.market,
    profile: config.profile,
    status: 'pending',
    createdAt: new Date().toISOString(),
    driverAssignments,
    unassignedOrders,
    carrierAssignments,
    kpis,
    previousPlanId: config.warmStartPlanId,
  };
}
