import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import type {
  PatchWindow,
  ApproverRole,
  WindowStatus,
  AssetType,
  SystemType,
  PatchCategory,
  ArrivalTime,
} from '../types';
import { APPROVER_ROLES } from '../types';

const IDB_KEY = 'patching-scheduler-v1';

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

function calcApprovalPct(approvals: PatchWindow['approvals']): number {
  const approved = APPROVER_ROLES.filter((r) => approvals[r].status === 'approved').length;
  return Math.round((approved / APPROVER_ROLES.length) * 100);
}

function blankApprovals(): PatchWindow['approvals'] {
  return Object.fromEntries(
    APPROVER_ROLES.map((role) => [
      role,
      { role, approverName: '', status: 'pending' as const },
    ]),
  ) as PatchWindow['approvals'];
}

export interface NewWindowInput {
  site: string;
  assetType: AssetType;
  systemType: SystemType;
  patchCategory: PatchCategory;
  startDate: string;
  endDate: string;
  arrivalTime: ArrivalTime;
  controllerFlash: boolean;
  vendorEngineer: string;
  contactNumber: string;
  notes: string;
  approverNames: Record<ApproverRole, string>;
}

export interface RescheduleInput {
  startDate: string;
  endDate: string;
  arrivalTime: ArrivalTime;
  changeReason: string;
}

interface State {
  windows: PatchWindow[];
  initialized: boolean;

  initialize: () => Promise<void>;
  createWindow: (input: NewWindowInput) => void;
  updateWindow: (id: string, patch: Partial<Omit<PatchWindow, 'id' | 'createdAt'>>) => void;
  deleteWindow: (id: string) => void;
  submitForApproval: (id: string) => void;
  approveWindow: (id: string, role: ApproverRole, approverName: string, comment?: string) => void;
  rejectWindow: (id: string, role: ApproverRole, approverName: string, reason: string) => void;
  rescheduleWindow: (id: string, input: RescheduleInput) => void;
  setStatus: (id: string, status: WindowStatus) => void;
}

async function persist(windows: PatchWindow[]) {
  await idbSet(IDB_KEY, windows);
}

export const usePatchingStore = create<State>((set, get) => ({
  windows: [],
  initialized: false,

  async initialize() {
    if (get().initialized) return;
    const saved = await idbGet<PatchWindow[]>(IDB_KEY);
    set({ windows: saved ?? [], initialized: true });
  },

  createWindow(input) {
    const now = new Date().toISOString();
    const approvals = blankApprovals();
    APPROVER_ROLES.forEach((role) => {
      approvals[role].approverName = input.approverNames[role] ?? '';
    });
    const w: PatchWindow = {
      id: `pw-${uid()}`,
      site: input.site,
      assetType: input.assetType,
      systemType: input.systemType,
      patchCategory: input.patchCategory,
      startDate: input.startDate,
      endDate: input.endDate,
      arrivalTime: input.arrivalTime,
      controllerFlash: input.controllerFlash,
      vendorEngineer: input.vendorEngineer,
      contactNumber: input.contactNumber,
      notes: input.notes,
      status: 'draft',
      approvals,
      approvalPct: 0,
      createdAt: now,
      updatedAt: now,
    };
    const next = [...get().windows, w];
    set({ windows: next });
    void persist(next);
  },

  updateWindow(id, patch) {
    const next = get().windows.map((w) => {
      if (w.id !== id) return w;
      const updated = { ...w, ...patch, updatedAt: new Date().toISOString() };
      updated.approvalPct = calcApprovalPct(updated.approvals);
      return updated;
    });
    set({ windows: next });
    void persist(next);
  },

  deleteWindow(id) {
    const next = get().windows.filter((w) => w.id !== id);
    set({ windows: next });
    void persist(next);
  },

  submitForApproval(id) {
    get().updateWindow(id, { status: 'pending_approval' });
  },

  approveWindow(id, role, approverName, comment) {
    const w = get().windows.find((x) => x.id === id);
    if (!w) return;
    const approvals = {
      ...w.approvals,
      [role]: {
        ...w.approvals[role],
        approverName,
        status: 'approved' as const,
        decidedAt: new Date().toISOString(),
        comment,
      },
    };
    const approvalPct = calcApprovalPct(approvals);
    const allApproved = approvalPct === 100;
    get().updateWindow(id, {
      approvals,
      approvalPct,
      status: allApproved ? 'approved' : w.status,
    });
  },

  rejectWindow(id, role, approverName, reason) {
    const w = get().windows.find((x) => x.id === id);
    if (!w) return;
    const approvals = {
      ...w.approvals,
      [role]: {
        ...w.approvals[role],
        approverName,
        status: 'rejected' as const,
        decidedAt: new Date().toISOString(),
        comment: reason,
      },
    };
    get().updateWindow(id, { approvals, status: 'needs_reapproval' });
  },

  rescheduleWindow(id, input) {
    const w = get().windows.find((x) => x.id === id);
    if (!w) return;
    // Reset all approvals to pending; retain approver names so they don't need re-entry
    const approvals = Object.fromEntries(
      APPROVER_ROLES.map((role) => [
        role,
        {
          role,
          approverName: w.approvals[role].approverName,
          status: 'pending' as const,
          comment: input.changeReason
            ? `Re-approval required: ${input.changeReason}`
            : undefined,
        },
      ]),
    ) as PatchWindow['approvals'];
    get().updateWindow(id, {
      startDate: input.startDate,
      endDate: input.endDate,
      arrivalTime: input.arrivalTime,
      approvals,
      approvalPct: 0,
      status: 'needs_reapproval',
    });
  },

  setStatus(id, status) {
    get().updateWindow(id, { status });
  },
}));
