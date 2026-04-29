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
import { APPROVER_ROLES, ROLE_LABELS } from '../types';
import { useAuditStore } from './useAuditStore';
import { useAdminStore } from './useAdminStore';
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
  vendorGroupId?: string;
  patchCycle?: import('../types').PatchCycle;
  cycleYear?: number;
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
  sendOverdueNotifications: () => void;
  loadDemoData: () => void;
  clearAllData: () => void;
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
    void useAuditStore.getState().initialize();
    get().sendOverdueNotifications();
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
      vendorGroupId: input.vendorGroupId,
      patchCycle: input.patchCycle,
      cycleYear: input.cycleYear,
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
    const now = new Date().toISOString();
    get().updateWindow(id, { status: 'pending_approval', submittedAt: now });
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

  sendOverdueNotifications() {
    const { reminderHours, escalationHours } = useAdminStore.getState().escalationConfig;
    const now = new Date();
    const PENDING: WindowStatus[] = ['pending_approval', 'needs_reapproval'];
    let anyChanged = false;

    const updated = get().windows.map((w) => {
      if (!PENDING.includes(w.status)) return w;
      const ref = w.submittedAt ?? w.updatedAt;
      const hoursSince = (now.getTime() - new Date(ref).getTime()) / 3_600_000;
      let windowChanged = false;
      const approvals = { ...w.approvals };

      APPROVER_ROLES.forEach((role) => {
        const rec = approvals[role];
        if (rec.status !== 'pending') return;
        let next = { ...rec };
        if (hoursSince >= reminderHours && !rec.reminderSentAt) {
          next = { ...next, reminderSentAt: now.toISOString() };
          windowChanged = true;
          audit({
            windowId: w.id, site: w.site, eventType: 'reminder',
            actor: 'system', role,
            detail: `Reminder email sent to ${ROLE_LABELS[role]} after ${Math.round(hoursSince)}h pending`,
          });
        }
        if (hoursSince >= escalationHours && !rec.escalationSentAt) {
          next = { ...next, escalationSentAt: now.toISOString() };
          windowChanged = true;
          audit({
            windowId: w.id, site: w.site, eventType: 'escalation',
            actor: 'system', role,
            detail: `Escalation email sent to ${ROLE_LABELS[role]} manager after ${Math.round(hoursSince)}h pending`,
          });
        }
        approvals[role] = next;
      });

      if (windowChanged) {
        anyChanged = true;
        return { ...w, approvals };
      }
      return w;
    });

    if (anyChanged) {
      set({ windows: updated });
      void persist(updated);
    }
  },

  loadDemoData() {
    const now = new Date('2026-04-28T09:00:00.000Z');
    const iso = (d: Date) => d.toISOString();
    const daysAgo = (n: number) => iso(new Date(now.getTime() - n * 86_400_000));
    const daysOut = (n: number) => iso(new Date(now.getTime() + n * 86_400_000)).slice(0, 16);

    const mkApprovals = (overrides: Partial<Record<ApproverRole, Partial<PatchWindow['approvals'][ApproverRole]>>>): PatchWindow['approvals'] =>
      Object.fromEntries(
        APPROVER_ROLES.map((role) => [
          role,
          { role, approverName: '', status: 'pending' as const, ...overrides[role] },
        ]),
      ) as PatchWindow['approvals'];

    const windows: PatchWindow[] = [
      // 1. Shaw — pending, 4/6 approved, submitted 96h ago
      {
        id: 'demo-shaw-01',
        site: 'Shaw', assetType: 'compressor_station', systemType: 'emerson_deltav',
        patchCategory: 'microsoft_os', arrivalTime: 'AM', controllerFlash: false,
        startDate: daysOut(16), endDate: daysOut(17),
        vendorEngineer: 'Alex Porter', contactNumber: '(724) 555-0192',
        notes: 'Q2 Windows Server security rollup — DCS workstations and historian only.',
        status: 'pending_approval', approvalPct: 67,
        submittedAt: daysAgo(4), createdAt: daysAgo(5), updatedAt: daysAgo(4),
        approvals: mkApprovals({
          IT:               { approverName: 'Jennifer Walsh',  status: 'approved', decidedAt: daysAgo(3) },
          IE:               { approverName: 'Marcus Torres',   status: 'approved', decidedAt: daysAgo(3) },
          planner_scheduler:{ approverName: 'Sarah Kim',       status: 'approved', decidedAt: daysAgo(2) },
          operations:       { approverName: 'Robert Chen',     status: 'pending' },
          field_support:    { approverName: 'Lisa Montgomery', status: 'pending' },
          cyber_engineer:   { approverName: 'Derek Nash',      status: 'approved', decidedAt: daysAgo(1) },
        }),
      },
      // 2. Cobb — fully approved & scheduled, CHG linked
      {
        id: 'demo-cobb-01',
        site: 'Cobb', assetType: 'gas_plant', systemType: 'aveva_wonderware',
        patchCategory: 'aveva_wonderware', arrivalTime: 'AM', controllerFlash: false,
        startDate: daysOut(5), endDate: daysOut(6),
        vendorEngineer: 'Tanaka Engineering', contactNumber: '(304) 555-0147',
        notes: 'AVEVA System Platform SP3 cumulative patch bundle.',
        status: 'scheduled', approvalPct: 100, chgNumber: 'CHG0042891',
        submittedAt: daysAgo(10), createdAt: daysAgo(11), updatedAt: daysAgo(2),
        approvals: mkApprovals({
          IT:               { approverName: 'Jennifer Walsh',  status: 'approved', decidedAt: daysAgo(9) },
          IE:               { approverName: 'Marcus Torres',   status: 'approved', decidedAt: daysAgo(8) },
          planner_scheduler:{ approverName: 'Sarah Kim',       status: 'approved', decidedAt: daysAgo(8) },
          operations:       { approverName: 'Robert Chen',     status: 'approved', decidedAt: daysAgo(7) },
          field_support:    { approverName: 'Lisa Montgomery', status: 'approved', decidedAt: daysAgo(6) },
          cyber_engineer:   { approverName: 'Derek Nash',      status: 'approved', decidedAt: daysAgo(6) },
        }),
      },
      // 3. Royal Oak — needs_reapproval (I&E rejected), submitted 144h ago → escalation due
      {
        id: 'demo-royaloak-01',
        site: 'Royal Oak', assetType: 'compressor_station', systemType: 'emerson_deltav',
        patchCategory: 'emerson_deltav', arrivalTime: 'PM', controllerFlash: true,
        startDate: daysOut(22), endDate: daysOut(23),
        vendorEngineer: 'Controls Dynamics Inc', contactNumber: '(412) 555-0238',
        notes: 'Emerson DeltaV controller firmware update — includes brief controller flash. Outage window confirmed with operations.',
        status: 'needs_reapproval', approvalPct: 0,
        submittedAt: daysAgo(6), createdAt: daysAgo(7), updatedAt: daysAgo(5),
        approvals: mkApprovals({
          IE: {
            approverName: 'Marcus Torres', status: 'rejected',
            decidedAt: daysAgo(5),
            comment: 'Updated patch manifest required from Emerson before I can approve. Current manifest is missing controller version details.',
          },
        }),
      },
      // 4. Harmon Creek — OVERDUE (start date was yesterday), 0/6, submitted 120h ago → escalation due
      {
        id: 'demo-harmoncreek-01',
        site: 'Harmon Creek', assetType: 'gas_plant', systemType: 'aveva_wonderware',
        patchCategory: 'microsoft_os', arrivalTime: 'AM', controllerFlash: false,
        startDate: daysOut(-1), endDate: daysOut(0),
        vendorEngineer: 'NovaTech Solutions', contactNumber: '(304) 555-0183',
        notes: 'Critical security patch — CVE-2026-11847. Vendor flagged as high priority.',
        status: 'pending_approval', approvalPct: 0,
        submittedAt: daysAgo(5), createdAt: daysAgo(6), updatedAt: daysAgo(5),
        approvals: mkApprovals({
          IT:               { approverName: 'Jennifer Walsh' },
          IE:               { approverName: 'Marcus Torres' },
          planner_scheduler:{ approverName: 'Sarah Kim' },
          operations:       { approverName: 'Robert Chen' },
          field_support:    { approverName: 'Lisa Montgomery' },
          cyber_engineer:   { approverName: 'Derek Nash' },
        }),
      },
      // 5. Fulton — pending, 1/6 approved, submitted 30h ago → reminder due only
      {
        id: 'demo-fulton-01',
        site: 'Fulton', assetType: 'compressor_station', systemType: 'emerson_deltav',
        patchCategory: 'microsoft_os', arrivalTime: 'AM', controllerFlash: false,
        startDate: daysOut(9), endDate: daysOut(10),
        vendorEngineer: 'Emerson Automation', contactNumber: '(724) 555-0121',
        notes: 'Monthly patch cycle — Windows Server 2022 cumulative update.',
        status: 'pending_approval', approvalPct: 17,
        submittedAt: iso(new Date(now.getTime() - 30 * 3_600_000)),
        createdAt: daysAgo(2), updatedAt: iso(new Date(now.getTime() - 30 * 3_600_000)),
        approvals: mkApprovals({
          IT:               { approverName: 'Jennifer Walsh',  status: 'approved', decidedAt: iso(new Date(now.getTime() - 28 * 3_600_000)) },
          IE:               { approverName: 'Marcus Torres' },
          planner_scheduler:{ approverName: 'Sarah Kim' },
          operations:       { approverName: 'Robert Chen' },
          field_support:    { approverName: 'Lisa Montgomery' },
          cyber_engineer:   { approverName: 'Derek Nash' },
        }),
      },
      // 6. Seneca — completed, 2 weeks ago
      {
        id: 'demo-seneca-01',
        site: 'Seneca', assetType: 'gas_plant', systemType: 'aveva_wonderware',
        patchCategory: 'aveva_wonderware', arrivalTime: 'AM', controllerFlash: false,
        startDate: daysAgo(14), endDate: daysAgo(13),
        vendorEngineer: 'Aveva Field Services', contactNumber: '(304) 555-0165',
        notes: 'AVEVA Historian and InTouch HMI patch bundle.',
        status: 'completed', approvalPct: 100, chgNumber: 'CHG0041876',
        submittedAt: daysAgo(24), createdAt: daysAgo(25), updatedAt: daysAgo(13),
        approvals: mkApprovals({
          IT:               { approverName: 'Jennifer Walsh',  status: 'approved', decidedAt: daysAgo(22) },
          IE:               { approverName: 'Marcus Torres',   status: 'approved', decidedAt: daysAgo(21) },
          planner_scheduler:{ approverName: 'Sarah Kim',       status: 'approved', decidedAt: daysAgo(20) },
          operations:       { approverName: 'Robert Chen',     status: 'approved', decidedAt: daysAgo(19) },
          field_support:    { approverName: 'Lisa Montgomery', status: 'approved', decidedAt: daysAgo(18) },
          cyber_engineer:   { approverName: 'Derek Nash',      status: 'approved', decidedAt: daysAgo(17) },
        }),
      },
      // 7. Lowry — draft, 4 weeks out
      {
        id: 'demo-lowry-01',
        site: 'Lowry', assetType: 'compressor_station', systemType: 'emerson_deltav',
        patchCategory: 'multi_vendor', arrivalTime: 'PM', controllerFlash: false,
        startDate: daysOut(28), endDate: daysOut(30),
        vendorEngineer: 'Field Engineering Group', contactNumber: '',
        notes: 'Multi-vendor patch window — DeltaV + Windows. Awaiting final patch list from vendor.',
        status: 'draft', approvalPct: 0,
        createdAt: daysAgo(1), updatedAt: daysAgo(1),
        approvals: mkApprovals({}),
      },
      // 8. McMichael — 100% approved, controller flash, ready to schedule
      {
        id: 'demo-mcmichael-01',
        site: 'McMichael', assetType: 'compressor_station', systemType: 'emerson_deltav',
        patchCategory: 'emerson_deltav', arrivalTime: 'AM', controllerFlash: true,
        startDate: daysOut(7), endDate: daysOut(8),
        vendorEngineer: 'Emerson Field Services', contactNumber: '(412) 555-0267',
        notes: 'DeltaV controller firmware v14.3.1 — requires 15-min controller flash window.',
        status: 'approved', approvalPct: 100,
        submittedAt: daysAgo(5), createdAt: daysAgo(6), updatedAt: daysAgo(1),
        approvals: mkApprovals({
          IT:               { approverName: 'Jennifer Walsh',  status: 'approved', decidedAt: daysAgo(4) },
          IE:               { approverName: 'Marcus Torres',   status: 'approved', decidedAt: daysAgo(4) },
          planner_scheduler:{ approverName: 'Sarah Kim',       status: 'approved', decidedAt: daysAgo(3) },
          operations:       { approverName: 'Robert Chen',     status: 'approved', decidedAt: daysAgo(2) },
          field_support:    { approverName: 'Lisa Montgomery', status: 'approved', decidedAt: daysAgo(2) },
          cyber_engineer:   { approverName: 'Derek Nash',      status: 'approved', decidedAt: daysAgo(1) },
        }),
      },
    ];

    set({ windows });
    void persist(windows);
    get().sendOverdueNotifications();
  },

  clearAllData() {
    set({ windows: [] });
    void persist([]);
    useAuditStore.getState().clearAll();
  },
}));
