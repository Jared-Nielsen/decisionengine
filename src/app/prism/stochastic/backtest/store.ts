// =============================================================================
// IndexedDB persistence for the backtest dataset.
//
// Uses idb-keyval (already a project dependency) and namespaces under a
// dedicated store so it doesn't collide with the compressor-pdm persistence.
// =============================================================================
import { createStore, get, set, del } from 'idb-keyval';
import type { BacktestDataset } from './types';
import { BACKTEST_SCHEMA_VERSION, buildBacktestDataset } from './synth';

const DB_NAME = 'prism-stochastic';
const STORE_NAME = 'backtest';
const KEY = 'dataset';

const store = createStore(DB_NAME, STORE_NAME);

function isUsable(d: unknown): d is BacktestDataset {
  if (!d || typeof d !== 'object') return false;
  const ds = d as Partial<BacktestDataset>;
  if (!ds.meta || !Array.isArray(ds.deployments)) return false;
  if (ds.meta.version !== BACKTEST_SCHEMA_VERSION) return false;
  return ds.deployments.length > 0;
}

/**
 * Load the dataset from IDB. If the persisted entry is missing or
 * schema-incompatible, regenerate (deterministic) and persist.
 *
 * Safe in non-browser contexts (eg test runners) — falls back to in-memory
 * synth without ever hitting IDB.
 */
export async function loadOrSynthDataset(): Promise<BacktestDataset> {
  if (typeof indexedDB === 'undefined') {
    return buildBacktestDataset();
  }
  try {
    const existing = await get<BacktestDataset>(KEY, store);
    if (isUsable(existing)) return existing;
  } catch {
    /* fall through to synth */
  }
  const fresh = buildBacktestDataset();
  try {
    await set(KEY, fresh, store);
  } catch {
    /* ignore — we still return the in-memory dataset */
  }
  return fresh;
}

/** Force a regenerate — useful for a "Refresh data" admin action. */
export async function regenerateDataset(): Promise<BacktestDataset> {
  const fresh = buildBacktestDataset();
  if (typeof indexedDB !== 'undefined') {
    try {
      await set(KEY, fresh, store);
    } catch {
      /* ignore */
    }
  }
  return fresh;
}

export async function clearDataset(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    await del(KEY, store);
  } catch {
    /* ignore */
  }
}
