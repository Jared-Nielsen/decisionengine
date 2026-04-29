import { get, set, del } from 'idb-keyval';
import type {
  Driver, DriverSchedule, Tractor, Trailer, Site, Terminal,
  TankInventory, Product, Order, TravelTimeEntry, ServiceTimeEntry,
  OptimizationPlan, AuditEntry, OverflowCarrier,
} from '../types';

// Bump version suffix when persisted shape changes; older keys get ignored.
const KEY = 'dlda:dataset:v1';

export interface PersistedDLDADataset {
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
  planHistory: OptimizationPlan[];
  auditLog: AuditEntry[];
}

export async function loadDLDADataset(): Promise<PersistedDLDADataset | undefined> {
  try {
    return await get<PersistedDLDADataset>(KEY);
  } catch {
    return undefined;
  }
}

export async function saveDLDADataset(data: PersistedDLDADataset): Promise<void> {
  try {
    await set(KEY, data);
  } catch {
    // Quota or browser-blocked storage — fail silently; demo data still works.
  }
}

export async function clearDLDADataset(): Promise<void> {
  await del(KEY);
}
