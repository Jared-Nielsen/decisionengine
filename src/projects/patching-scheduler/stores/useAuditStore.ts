import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import type { AuditEntry, AuditEventType, ApproverRole } from '../types';
import { AUDIT_RETENTION_YEARS } from '../types';

const IDB_KEY = 'patching-scheduler-audit-v1';

function uid() { return Math.random().toString(36).slice(2, 10); }

function retentionCutoff(): number {
  const d = new Date();
  d.setFullYear(d.getFullYear() - AUDIT_RETENTION_YEARS);
  return d.getTime();
}

interface LogInput {
  windowId: string;
  site: string;
  eventType: AuditEventType;
  actor: string;
  role?: ApproverRole;
  detail?: string;
}

interface State {
  entries: AuditEntry[];
  initialized: boolean;
  initialize: () => Promise<void>;
  log: (input: LogInput) => void;
  purgeOld: () => void;
  clearAll: () => void;
}

async function persist(entries: AuditEntry[]) {
  await idbSet(IDB_KEY, entries);
}

export const useAuditStore = create<State>((set, get) => ({
  entries: [],
  initialized: false,

  async initialize() {
    if (get().initialized) return;
    const saved = await idbGet<AuditEntry[]>(IDB_KEY);
    let entries = saved ?? [];

    // Purge entries older than retention window on startup
    const cutoff = retentionCutoff();
    const before = entries.length;
    entries = entries.filter((e) => new Date(e.timestamp).getTime() >= cutoff);
    if (entries.length !== before) {
      void persist(entries);
    }

    set({ entries, initialized: true });
  },

  log(input) {
    const entry: AuditEntry = {
      id: `aud-${uid()}`,
      timestamp: new Date().toISOString(),
      ...input,
    };
    const next = [...get().entries, entry];
    set({ entries: next });
    void persist(next);
  },

  purgeOld() {
    const cutoff = retentionCutoff();
    const next = get().entries.filter((e) => new Date(e.timestamp).getTime() >= cutoff);
    set({ entries: next });
    void persist(next);
  },

  clearAll() {
    set({ entries: [] });
    void persist([]);
  },
}));
