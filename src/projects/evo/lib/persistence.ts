// IndexedDB persistence for EVO demo dataset (mirrors compressor-pdm pattern)
import { get, set, del } from 'idb-keyval';
import type { EVODemoDataset } from '../data/evoDemo';

const STORE_KEY = 'evo-dataset-v1';

export async function loadEVODataset(): Promise<EVODemoDataset | undefined> {
  try {
    return await get<EVODemoDataset>(STORE_KEY);
  } catch {
    return undefined;
  }
}

export async function saveEVODataset(data: EVODemoDataset): Promise<void> {
  try {
    await set(STORE_KEY, data);
  } catch {
    // IDB unavailable (e.g., private browsing) — silently skip
  }
}

export async function clearEVODataset(): Promise<void> {
  try {
    await del(STORE_KEY);
  } catch {
    // no-op
  }
}

export function isUsableEVODataset(d: EVODemoDataset | undefined): d is EVODemoDataset {
  return !!(
    d?.sites &&
    Array.isArray(d.sites) &&
    d.sites.length > 0 &&
    d.generatedAt &&
    d.marginCalculations?.length > 0
  );
}
