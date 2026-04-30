// =============================================================================
// Project module persistence — IndexedDB-backed via idb-keyval (matches the
// compressor-pdm pattern used elsewhere in the repo).
//
// Schema is intentionally tiny: one record per module slug, plus a versions
// log for "Approve" baselining and diff/restore.
//
// Read paths short-circuit when IDB is unavailable (SSR / private mode).
// =============================================================================
import { get, set } from 'idb-keyval';

export type ProjectSlug =
  | 'lean-business-case'
  | 'solution-intent'
  | 'solution-vision'
  | 'solution-roadmap'
  | 'approval-hub';

export interface ProjectRecord<T> {
  slug: ProjectSlug;
  /** Free-form payload for the module (notes, overrides, comment threads). */
  payload: T;
  /** ISO timestamp of last edit. */
  updatedAt: string;
  /** Locked once the Hub baselines all four upstream modules. */
  locked: boolean;
}

export interface ProjectVersion<T> {
  slug: ProjectSlug;
  /** ISO timestamp of baselined snapshot. */
  baselinedAt: string;
  signer: string;
  payload: T;
  /** Free-form release / approval note. */
  note: string;
}

const KEY = (slug: ProjectSlug) => `prism:project:${slug}`;
const VKEY = (slug: ProjectSlug) => `prism:project:${slug}:versions`;

export async function loadModule<T>(slug: ProjectSlug): Promise<ProjectRecord<T> | null> {
  try {
    const raw = await get(KEY(slug));
    return (raw as ProjectRecord<T>) ?? null;
  } catch {
    return null;
  }
}

export async function saveModule<T>(rec: ProjectRecord<T>): Promise<void> {
  try {
    await set(KEY(rec.slug), rec);
  } catch {
    // swallow — local persistence is best-effort
  }
}

export async function loadVersions<T>(slug: ProjectSlug): Promise<ProjectVersion<T>[]> {
  try {
    const raw = await get(VKEY(slug));
    return (raw as ProjectVersion<T>[]) ?? [];
  } catch {
    return [];
  }
}

export async function appendVersion<T>(version: ProjectVersion<T>): Promise<void> {
  try {
    const existing = (await get(VKEY(version.slug))) as ProjectVersion<T>[] | undefined;
    const next = [version, ...(existing ?? [])].slice(0, 25);
    await set(VKEY(version.slug), next);
  } catch {
    // swallow
  }
}
