import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import type {
  SiteConfig, UserConfig, EmailTemplate, EmailEventType,
  ServiceNowConfig, EscalationConfig, ApproverRole, AssetType, SystemType,
} from '../types';
import { EMAIL_EVENT_LABELS } from '../types';

const IDB_KEY = 'patching-scheduler-admin-v1';

function uid() { return Math.random().toString(36).slice(2, 10); }

// ── Default email templates ───────────────────────────────────────────────────

function defaultTemplates(): Record<EmailEventType, EmailTemplate> {
  const entries = (Object.keys(EMAIL_EVENT_LABELS) as EmailEventType[]).map((event) => {
    const templates: Record<EmailEventType, { subject: string; body: string }> = {
      approval_request: {
        subject: 'Action Required: Approve Patch Window — {{site}}',
        body: 'Please review and approve the proposed patch window for {{site}}.\n\nStart: {{startDate}}\nEnd: {{endDate}}\nSystem: {{systemType}}\nVendor: {{vendorEngineer}}\n\nClick the link below to approve or reject:\n{{approvalLink}}',
      },
      approval_received: {
        subject: 'Approval Received ({{approvalPercent}}%) — {{site}}',
        body: '{{approverName}} ({{role}}) has approved the patch window for {{site}}.\n\nCurrent approval: {{approvalPercent}}% ({{approvedCount}}/6 roles).',
      },
      rejection_received: {
        subject: 'Rejection Received — {{site}} — Action Required',
        body: '{{approverName}} ({{role}}) has rejected the patch window for {{site}}.\n\nReason: {{rejectionReason}}\n\nPlease review and resubmit with updated information.',
      },
      all_approved: {
        subject: 'APPROVED — Patch Window Scheduled: {{site}} — {{startDate}}',
        body: 'All required approvals have been collected for the patch window at {{site}}.\n\nStart: {{startDate}}\nEnd: {{endDate}}\nArrival: {{arrivalTime}}\nController Flash: {{controllerFlash}}\nVendor: {{vendorEngineer}}\n\nA ServiceNow CHG has been created: {{changeNumber}}\n\nThis email serves as official notification and proof of approval.',
      },
      schedule_changed: {
        subject: 'Schedule Change Notice — {{site}} — New Dates Proposed',
        body: 'The patch window schedule for {{site}} has been changed.\n\nNew Start: {{startDate}}\nNew End: {{endDate}}\nReason: {{changeReason}}\n\nImpacted approvers will receive a separate re-approval request.',
      },
      reapproval_request: {
        subject: 'Re-approval Required — {{site}} — Dates Changed',
        body: 'The schedule for the patch window at {{site}} has changed and requires your re-approval.\n\nNew Start: {{startDate}}\nNew End: {{endDate}}\nReason for change: {{changeReason}}\n\nClick to re-approve: {{approvalLink}}',
      },
      reminder: {
        subject: 'Reminder: Approval Pending — {{site}}',
        body: 'This is a reminder that the patch window for {{site}} is still awaiting your approval.\n\nProposed Start: {{startDate}}\n\nClick to approve: {{approvalLink}}',
      },
      escalation: {
        subject: 'Escalation: Approval Overdue — {{site}} — {{role}}',
        body: '{{approverName}} has not yet approved the patch window for {{site}} which was submitted {{submittedHours}} hours ago.\n\nProposed Start: {{startDate}}\n\nPlease ensure timely approval to avoid delaying the scheduled maintenance.',
      },
      chg_created: {
        subject: 'ServiceNow CHG Created — {{changeNumber}} — {{site}}',
        body: 'A ServiceNow Change Request has been automatically created for the approved patch window.\n\nCHG Number: {{changeNumber}}\nSite: {{site}}\nStart: {{startDate}}\nEnd: {{endDate}}\n\nThe approval certificate has been attached to the CHG record.',
      },
      cancelled: {
        subject: 'Cancelled — Patch Window — {{site}}',
        body: 'The patch window scheduled for {{site}} ({{startDate}} – {{endDate}}) has been cancelled.\n\nIf you have questions, please contact the scheduler.',
      },
    };
    return [event, { event, ...templates[event] }] as [EmailEventType, EmailTemplate];
  });
  return Object.fromEntries(entries) as Record<EmailEventType, EmailTemplate>;
}

// ── Default site seed data ────────────────────────────────────────────────────

const COMPRESSOR_STATIONS = [
  'Dryer', 'Fulton', 'Brigich', 'Johnson', 'Welling', 'McMichael', 'Timberlake',
  'Shaw', 'Lowry', 'Hoskins', 'Royal Oak', 'Trillith', 'Three Brothers', 'Godwin',
  'Baker', 'Tupta Day', 'Smith', 'Down Homes', 'Stewart', 'Imperial', 'Cibus Ranch',
  'Redd', 'Carpenter', 'Larew', 'Arrowhead', 'Yoder', 'Humphrey', 'Tri-County',
  'Barnsville', 'Morristown', 'Harrison West', 'Lake', 'Friendship', 'Morelli',
  'Cameron', 'Holmes',
];

const GAS_PLANTS = [
  'Cobb', 'Seneca', 'Sherwood', 'Bluestone', 'Smithburg', 'Harmon Creek',
  'Majorsville', 'Mobley', 'Cadiz Cryo', 'Cadiz Condensate', 'Hopedale', 'Houston',
];

const DEFAULT_SITES: SiteConfig[] = [
  ...COMPRESSOR_STATIONS.map((name) => ({
    id: `site-${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
    name,
    assetType: 'compressor_station' as AssetType,
    systemTypes: ['emerson_deltav'] as SystemType[],
    defaultApprovers: {},
    stakeholderEmails: [],
    snowAssignmentGroup: 'OT-Controls',
    timezone: 'America/New_York',
  })),
  ...GAS_PLANTS.map((name) => ({
    id: `site-${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
    name,
    assetType: 'gas_plant' as AssetType,
    systemTypes: ['aveva_wonderware'] as SystemType[],
    defaultApprovers: {},
    stakeholderEmails: [],
    snowAssignmentGroup: 'OT-Controls',
    timezone: 'America/New_York',
  })),
];

const DEFAULT_SNOW: ServiceNowConfig = {
  instanceUrl: '',
  username: '',
  assignmentGroup: 'OT-Controls',
  changeType: 'standard',
  shortDescriptionTemplate: 'OT Patch PM – {{site}} – {{startDate}}',
};

const DEFAULT_ESCALATION: EscalationConfig = {
  reminderHours: 24,
  escalationHours: 48,
};

// ── Persisted state ───────────────────────────────────────────────────────────

interface PersistedAdmin {
  siteConfigs: SiteConfig[];
  userConfigs: UserConfig[];
  emailTemplates: Record<EmailEventType, EmailTemplate>;
  snowConfig: ServiceNowConfig;
  escalationConfig: EscalationConfig;
}

interface State extends PersistedAdmin {
  initialized: boolean;
  initialize: () => Promise<void>;

  // Sites
  addSite: (data: Omit<SiteConfig, 'id'>) => void;
  updateSite: (id: string, patch: Partial<Omit<SiteConfig, 'id'>>) => void;
  removeSite: (id: string) => void;

  // Users
  addUser: (data: Omit<UserConfig, 'id'>) => void;
  updateUser: (id: string, patch: Partial<Omit<UserConfig, 'id'>>) => void;
  removeUser: (id: string) => void;

  // Email templates
  updateTemplate: (event: EmailEventType, patch: Partial<Omit<EmailTemplate, 'event'>>) => void;
  resetTemplate: (event: EmailEventType) => void;

  // ServiceNow
  updateSnowConfig: (patch: Partial<ServiceNowConfig>) => void;

  // Escalation
  updateEscalation: (patch: Partial<EscalationConfig>) => void;
}

async function persist(s: PersistedAdmin) {
  await idbSet(IDB_KEY, s);
}

export const useAdminStore = create<State>((set, get) => ({
  siteConfigs: [],
  userConfigs: [],
  emailTemplates: defaultTemplates(),
  snowConfig: DEFAULT_SNOW,
  escalationConfig: DEFAULT_ESCALATION,
  initialized: false,

  async initialize() {
    if (get().initialized) return;
    const saved = await idbGet<PersistedAdmin>(IDB_KEY);
    if (saved) {
      set({
        siteConfigs: saved.siteConfigs ?? DEFAULT_SITES,
        userConfigs: saved.userConfigs ?? [],
        emailTemplates: { ...defaultTemplates(), ...saved.emailTemplates },
        snowConfig: { ...DEFAULT_SNOW, ...saved.snowConfig },
        escalationConfig: { ...DEFAULT_ESCALATION, ...saved.escalationConfig },
      });
    } else {
      set({ siteConfigs: DEFAULT_SITES });
    }
    set({ initialized: true });
  },

  addSite(data) {
    const next = [...get().siteConfigs, { ...data, id: `site-${uid()}` }];
    set({ siteConfigs: next });
    void persist({ ...get(), siteConfigs: next });
  },
  updateSite(id, patch) {
    const next = get().siteConfigs.map((s) => s.id === id ? { ...s, ...patch } : s);
    set({ siteConfigs: next });
    void persist({ ...get(), siteConfigs: next });
  },
  removeSite(id) {
    const next = get().siteConfigs.filter((s) => s.id !== id);
    set({ siteConfigs: next });
    void persist({ ...get(), siteConfigs: next });
  },

  addUser(data) {
    const next = [...get().userConfigs, { ...data, id: `user-${uid()}` }];
    set({ userConfigs: next });
    void persist({ ...get(), userConfigs: next });
  },
  updateUser(id, patch) {
    const next = get().userConfigs.map((u) => u.id === id ? { ...u, ...patch } : u);
    set({ userConfigs: next });
    void persist({ ...get(), userConfigs: next });
  },
  removeUser(id) {
    const next = get().userConfigs.filter((u) => u.id !== id);
    set({ userConfigs: next });
    void persist({ ...get(), userConfigs: next });
  },

  updateTemplate(event, patch) {
    const next = { ...get().emailTemplates, [event]: { ...get().emailTemplates[event], ...patch } };
    set({ emailTemplates: next });
    void persist({ ...get(), emailTemplates: next });
  },
  resetTemplate(event) {
    const defaults = defaultTemplates();
    const next = { ...get().emailTemplates, [event]: defaults[event] };
    set({ emailTemplates: next });
    void persist({ ...get(), emailTemplates: next });
  },

  updateSnowConfig(patch) {
    const next = { ...get().snowConfig, ...patch };
    set({ snowConfig: next });
    void persist({ ...get(), snowConfig: next });
  },

  updateEscalation(patch) {
    const next = { ...get().escalationConfig, ...patch };
    set({ escalationConfig: next });
    void persist({ ...get(), escalationConfig: next });
  },
}));

export type { AssetType, SystemType, ApproverRole };
