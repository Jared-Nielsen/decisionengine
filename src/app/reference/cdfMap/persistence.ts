export type CdfNodePosition = { x: number; y: number };
export type CdfNodePositions = Record<string, CdfNodePosition>;

const STORAGE_KEY = 'cdf-map:positions:v1';
const SCHEMA_VERSION = 1;

interface StoredShape {
  v: number;
  positions: CdfNodePositions;
}

function isPosition(value: unknown): value is CdfNodePosition {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.x === 'number' && typeof v.y === 'number';
}

function isStoredShape(value: unknown): value is StoredShape {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  if (v.v !== SCHEMA_VERSION) return false;
  if (!v.positions || typeof v.positions !== 'object') return false;
  for (const pos of Object.values(v.positions as Record<string, unknown>)) {
    if (!isPosition(pos)) return false;
  }
  return true;
}

export function loadPositions(): CdfNodePositions {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredShape(parsed)) return {};
    return parsed.positions;
  } catch {
    return {};
  }
}

export function savePositions(positions: CdfNodePositions): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: StoredShape = { v: SCHEMA_VERSION, positions };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // quota or serialization error — degrade silently, layout simply won't persist this session
  }
}

export function clearPositions(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
