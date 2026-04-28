import { get, set, del } from 'idb-keyval';
import type { Alert, Compressor, Station } from '../types';

// Bump the version suffix any time the persisted shape changes; older keys
// will be ignored and the demo dataset will be regenerated on next load.
const KEY = 'compressor-pdm:dataset:v2';

export interface PersistedDataset {
  stations: Station[];
  compressors: Compressor[];
  alerts: Alert[];
}

export async function loadDataset(): Promise<PersistedDataset | undefined> {
  try {
    return await get<PersistedDataset>(KEY);
  } catch {
    return undefined;
  }
}

export async function saveDataset(data: PersistedDataset): Promise<void> {
  try {
    await set(KEY, data);
  } catch {
    // Quota or browser-blocked storage — fail silently; demo data still works.
  }
}

export async function clearDataset(): Promise<void> {
  await del(KEY);
}
