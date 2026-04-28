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
import { useAuditStore } from './useAuditStore';
import type { AuditEventType } from '../types';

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

interface AuditInput {
  windowId: string;
  site: string;
  eventType: AuditEventType;
  actor: string;
  role?: ApproverRole;
  detail?: string;
}
function audit(input: AuditInput) {
  useAuditStore.getState().log(input);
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
  setStatus: (id: string, status: WindowStatus, actor?: string, chgNumber?: string) => void;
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
    // Initialise audit store in parallel so retention purge runs on startup
    void useAuditStore.getState().initialize();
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
    audit({
      windowId: w.id, site: w.site,
      eventType: 'window_created',
      actor: input.vendorEngineer || 'system',
      detail: `${input.startDate} – ${input.endDate} · ${input.patchCategory}`,
    });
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
    const w = get().windows.find((x) => x.id === id);
    if (w) {
      audit({
        windowId: id, site: w.site,
        eventType: 'window_deleted',
        actor: 'system',
        detail: `Was in status: ${w.status}`,
      });
    }
    const next = get().windows.filter((x) => x.id !== id);
    set({ windows: next });
    void persist(next);
  },

  submitForApproval(id) {
    const w = get().windows.find((x) => x.id === id);
    get().updateWindow(id, { status: 'pending_approval' });
    if (w) {
      audit({
        windowId: id, site: w.site,
        eventType: 'submitted_for_approval',
        actor: w.vendorEngineer || 'system',
        detail: `${w.startDate} – ${w.endDate}`,
      });
    }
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
    audit({
      windowId: id, site: w.site,
      eventType: 'role_approved',
      actor: approverName,
      role,
      detail: comment ?? undefined,
    });
    if (allApproved) {
      audit({
        windowId: id, site: w.site,
        eventType: 'all_approved',
        actor: 'system',
        detail: 'All 6 roles approved — ready to schedule',
      });
    }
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
    audit({
      windowId: id, site: w.site,
      eventType: 'role_rejected',
      actor: approverName,
      role,
      detail: reason,
    });
  },

  rescheduleWindow(id, input) {
    const w = get().windows.find((x) => x.id === id);
    if (!w) return;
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
    audit({
      windowId: id, site: w.site,
      eventType: 'rescheduled',
      actor: 'coordinator',
      detail: `${w.startDate}→${input.startDate} / ${w.endDate}→${input.endDate} · Reason: ${input.changeReason}`,
    });
  },

  setStatus(id, status, actor = 'system', chgNumber) {
    const w = get().windows.find((x) => x.id === id);
    const patch: Partial<Omit<PatchWindow, 'id' | 'createdAt'>> = { status };
    if (chgNumber) patch.chgNumber = chgNumber;
    get().updateWindow(id, patch);
    if (w) {
      if (chgNumber) {
        audit({
          windowId: id, site: w.site,
          eventType: 'chg_linked',
          actor,
          detail: chgNumber,
        });
      }
      audit({
        windowId: id, site: w.site,
        eventType: 'status_changed',
        actor,
        detail: `${w.status} → ${status}`,
      });
    }
  },
}));
