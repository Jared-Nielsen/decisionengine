import { create } from 'zustand';
import type {
  Driver, DriverSchedule, Tractor, Trailer, Site, Terminal,
  TankInventory, Product, Order, TravelTimeEntry, ServiceTimeEntry,
  OptimizationPlan, OptimizationProfileConfig, OptimizationProfile,
  OptimizationRunConfig, AuditEntry, OptimizerStatus, OverflowCarrier,
} from '../types';
import { buildDemoDLDADataset, DEFAULT_PROFILES } from '../data/demoData';
import { loadDLDADataset, saveDLDADataset, type PersistedDLDADataset } from '../lib/persistence';
import { runOptimizer } from '../lib/optimizer';
import { getProfile } from '../lib/profiles';
import { buildAuditEntry } from '../lib/explainability';
function makeRunId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `run-${Date.now().toString(36)}`;
}

function isValidDataset(d: PersistedDLDADataset | undefined): d is PersistedDLDADataset {
  return !!(d?.drivers?.length && d?.orders?.length && d?.sites?.length);
}

interface DLDAStore {
  loaded: boolean;

  drivers: Driver[];
  driverSchedules: DriverSchedule[];
  tractors: Tractor[];
  trailers: Trailer[];
  sites: Site[];
  terminals: Terminal[];
  tankInventories: TankInventory[];
  products: Product[];
  orders: Order[];
  travelTimeMatrix: TravelTimeEntry[];
  serviceTimes: ServiceTimeEntry[];
  overflowCarriers: OverflowCarrier[];

  optimizationProfiles: OptimizationProfileConfig[];
  selectedProfile: OptimizationProfile;

  currentPlan: OptimizationPlan | null;
  planHistory: OptimizationPlan[];

  optimizerStatus: OptimizerStatus;
  optimizerProgress: number;

  selectedDriverId: string | null;
  selectedOrderId: string | null;
  selectedMarket: string;
  planningWindow: { start: string; end: string };

  auditLog: AuditEntry[];

  initialize: () => Promise<void>;
  loadDemo: () => Promise<void>;
  runOptimization: (config: Omit<OptimizationRunConfig, 'runId'>) => Promise<void>;
  acceptPlan: (planId: string) => void;
  rejectPlan: (planId: string) => void;
  manualAssign: (orderId: string, driverId: string, reason?: string) => void;
  manualUnassign: (orderId: string, reason?: string) => void;
  toggleDriverDuty: (driverId: string, onDuty: boolean) => void;
  setSelectedDriver: (driverId: string | null) => void;
  setSelectedOrder: (orderId: string | null) => void;
  setProfile: (profile: OptimizationProfile) => void;
  setMarket: (market: string) => void;
  setPlanningWindow: (window: { start: string; end: string }) => void;
}

function buildPersistedDataset(s: DLDAStore): PersistedDLDADataset {
  return {
    drivers: s.drivers, driverSchedules: s.driverSchedules,
    tractors: s.tractors, trailers: s.trailers,
    sites: s.sites, terminals: s.terminals,
    tankInventories: s.tankInventories, products: s.products,
    orders: s.orders, travelTimeMatrix: s.travelTimeMatrix,
    serviceTimes: s.serviceTimes, overflowCarriers: s.overflowCarriers,
    planHistory: s.planHistory, auditLog: s.auditLog,
  };
}

export const useDLDAStore = create<DLDAStore>((set, get) => ({
  loaded: false,
  drivers: [], driverSchedules: [], tractors: [], trailers: [],
  sites: [], terminals: [], tankInventories: [], products: [],
  orders: [], travelTimeMatrix: [], serviceTimes: [], overflowCarriers: [],
  optimizationProfiles: DEFAULT_PROFILES,
  selectedProfile: 'REGULAR_OPTIMIZED',
  currentPlan: null, planHistory: [],
  optimizerStatus: 'idle', optimizerProgress: 0,
  selectedDriverId: null, selectedOrderId: null,
  selectedMarket: 'NORTH',
  planningWindow: { start: '2026-04-28T06:00:00.000Z', end: '2026-04-28T18:00:00.000Z' },
  auditLog: [],

  async initialize() {
    if (get().loaded) return;
    const persisted = await loadDLDADataset();
    if (isValidDataset(persisted)) {
      set({
        loaded: true,
        drivers: persisted.drivers, driverSchedules: persisted.driverSchedules,
        tractors: persisted.tractors, trailers: persisted.trailers,
        sites: persisted.sites, terminals: persisted.terminals,
        tankInventories: persisted.tankInventories, products: persisted.products,
        orders: persisted.orders, travelTimeMatrix: persisted.travelTimeMatrix,
        serviceTimes: persisted.serviceTimes, overflowCarriers: persisted.overflowCarriers,
        planHistory: persisted.planHistory, auditLog: persisted.auditLog,
        optimizationProfiles: DEFAULT_PROFILES,
      });
    } else {
      await get().loadDemo();
    }
  },

  async loadDemo() {
    const demo = buildDemoDLDADataset();
    const next: Partial<DLDAStore> = {
      loaded: true, ...demo,
      optimizationProfiles: DEFAULT_PROFILES,
      selectedProfile: 'REGULAR_OPTIMIZED',
      currentPlan: null, planHistory: [], auditLog: [],
      planningWindow: { start: '2026-04-28T06:00:00.000Z', end: '2026-04-28T18:00:00.000Z' },
      selectedMarket: 'NORTH',
    };
    set(next);
    await saveDLDADataset(buildPersistedDataset({ ...get(), ...next } as DLDAStore));
  },

  async runOptimization(partialConfig) {
    const state = get();

    const orderIds = partialConfig.selectedOrderIds.length > 0
      ? partialConfig.selectedOrderIds
      : state.orders.filter((o) => o.status === 'available').map((o) => o.orderId);

    const driverIds = partialConfig.selectedDriverIds.length > 0
      ? partialConfig.selectedDriverIds
      : state.drivers.filter((d) => d.status === 'active').map((d) => d.driverId);

    const config: OptimizationRunConfig = { ...partialConfig, runId: makeRunId(), selectedOrderIds: orderIds, selectedDriverIds: driverIds };

    set({ optimizerStatus: 'running', optimizerProgress: 0 });
    const t1 = setTimeout(() => set({ optimizerProgress: 30 }), 600);
    const t2 = setTimeout(() => set({ optimizerProgress: 65 }), 1400);
    const t3 = setTimeout(() => set({ optimizerProgress: 90 }), 2100);

    try {
      await new Promise<void>((resolve) => setTimeout(resolve, 2600));

      const s = get();
      const sitesMap = new Map(s.sites.map((x) => [x.siteId, x]));
      const terminalsMap = new Map(s.terminals.map((x) => [x.terminalId, x]));

      const plan = runOptimizer({
        config,
        orders: s.orders,
        drivers: s.drivers,
        schedules: s.driverSchedules,
        tractors: s.tractors,
        trailers: s.trailers,
        sites: sitesMap,
        terminals: terminalsMap,
        travelMatrix: s.travelTimeMatrix,
        serviceTimes: s.serviceTimes,
        profile: getProfile(s.selectedProfile),
        overflowCarriers: s.overflowCarriers,
      });

      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);

      const planHistory = [plan, ...s.planHistory].slice(0, 20);
      const auditEntry = buildAuditEntry({ action: 'replan', reason: `Optimization ${plan.planId} completed` });
      const auditLog = [auditEntry, ...s.auditLog];

      set({ currentPlan: plan, planHistory, optimizerStatus: 'completed', optimizerProgress: 100, auditLog });
      await saveDLDADataset(buildPersistedDataset(get()));
    } catch {
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t3);
      set({ optimizerStatus: 'failed' });
    }
  },

  acceptPlan(planId) {
    const s = get();
    const plan = s.planHistory.find((p) => p.planId === planId) ?? (s.currentPlan?.planId === planId ? s.currentPlan : null);
    if (!plan) return;

    const updatedOrders = s.orders.map((o) => {
      const da = plan.driverAssignments.find((d) => d.orderIds.includes(o.orderId));
      if (da) return { ...o, status: 'planned' as const, assignedDriverId: da.driverId, assignedTractorId: da.tractorId, assignedTrailerId: da.trailerId, assignedCarrierType: 'fleet' as const };
      const ca = plan.carrierAssignments.find((c) => c.orderId === o.orderId);
      if (ca) return { ...o, status: 'planned' as const, assignedCarrierType: 'overflow' as const };
      return o;
    });

    const now = new Date().toISOString();
    const updatedPlan = { ...plan, status: 'accepted' as const, acceptedAt: now };
    const planHistory = s.planHistory.map((p) => p.planId === planId ? updatedPlan : p);
    const auditEntry = buildAuditEntry({ action: 'plan_accepted', reason: `Plan ${planId} accepted` });

    set({
      orders: updatedOrders,
      planHistory,
      currentPlan: s.currentPlan?.planId === planId ? updatedPlan : s.currentPlan,
      auditLog: [auditEntry, ...s.auditLog],
    });
    void saveDLDADataset(buildPersistedDataset(get()));
  },

  rejectPlan(planId) {
    const s = get();
    const updatedPlan = (s.currentPlan?.planId === planId ? { ...s.currentPlan, status: 'rejected' as const } : null);
    const planHistory = s.planHistory.map((p) => p.planId === planId ? { ...p, status: 'rejected' as const } : p);
    const auditEntry = buildAuditEntry({ action: 'plan_rejected', reason: `Plan ${planId} rejected` });
    set({
      planHistory,
      currentPlan: updatedPlan,
      auditLog: [auditEntry, ...s.auditLog],
    });
    void saveDLDADataset(buildPersistedDataset(get()));
  },

  manualAssign(orderId, driverId, reason) {
    const s = get();
    const before = s.orders.find((o) => o.orderId === orderId);
    const updatedOrders = s.orders.map((o) =>
      o.orderId === orderId ? { ...o, status: 'planned' as const, assignedDriverId: driverId, assignedCarrierType: 'fleet' as const } : o
    );
    const after = updatedOrders.find((o) => o.orderId === orderId);
    const entry = buildAuditEntry({ action: 'manual_assign', orderId, driverId, before, after, reason });
    set({ orders: updatedOrders, auditLog: [entry, ...s.auditLog] });
    void saveDLDADataset(buildPersistedDataset(get()));
  },

  manualUnassign(orderId, reason) {
    const s = get();
    const before = s.orders.find((o) => o.orderId === orderId);
    const updatedOrders = s.orders.map((o) =>
      o.orderId === orderId
        ? { ...o, status: 'available' as const, assignedDriverId: undefined, assignedTractorId: undefined, assignedTrailerId: undefined, assignedCarrierType: undefined }
        : o
    );
    const after = updatedOrders.find((o) => o.orderId === orderId);
    const entry = buildAuditEntry({ action: 'manual_unassign', orderId, before, after, reason });
    set({ orders: updatedOrders, auditLog: [entry, ...s.auditLog] });
    void saveDLDADataset(buildPersistedDataset(get()));
  },

  toggleDriverDuty(driverId, onDuty) {
    const s = get();
    const today = s.planningWindow.start.split('T')[0];
    const updatedSchedules = s.driverSchedules.map((sc) =>
      sc.driverId === driverId && sc.date === today ? { ...sc, onDuty } : sc
    );
    const entry = buildAuditEntry({ action: 'driver_duty_change', driverId, reason: `Set on-duty: ${onDuty}` });
    set({ driverSchedules: updatedSchedules, auditLog: [entry, ...s.auditLog] });
    void saveDLDADataset(buildPersistedDataset(get()));
  },

  setSelectedDriver: (id) => set({ selectedDriverId: id }),
  setSelectedOrder: (id) => set({ selectedOrderId: id }),
  setProfile: (profile) => set({ selectedProfile: profile }),
  setMarket: (market) => set({ selectedMarket: market }),
  setPlanningWindow: (window) => set({ planningWindow: window }),
}));
