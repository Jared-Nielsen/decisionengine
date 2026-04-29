export type AssetType = 'compressor_station' | 'gas_plant';
export type PatchCycle = 'spring' | 'fall';
export type SystemType = 'emerson_deltav' | 'aveva_wonderware' | 'foxboro' | 'both';
export type PatchCategory =
  | 'microsoft_os'
  | 'emerson_deltav'
  | 'aveva_wonderware'
  | 'foxboro'
  | 'multi_vendor';
export type ArrivalTime = 'AM' | 'PM';

export type WindowStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'needs_reapproval';

export type ApproverRole =
  | 'IT'
  | 'IE'
  | 'planner_scheduler'
  | 'operations'
  | 'field_support'
  | 'cyber_engineer';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface ApprovalRecord {
  role: ApproverRole;
  approverName: string;
  status: ApprovalStatus;
  decidedAt?: string;
  comment?: string;
  reminderSentAt?: string;
  escalationSentAt?: string;
}

export const PATCH_CYCLE_LABELS: Record<PatchCycle, string> = {
  spring: 'Spring',
  fall:   'Fall',
};

export interface PatchWindow {
  id: string;
  site: string;
  assetType: AssetType;
  systemType: SystemType;
  patchCategory: PatchCategory;
  patchCycle?: PatchCycle;
  cycleYear?: number;
  startDate: string;
  endDate: string;
  arrivalTime: ArrivalTime;
  controllerFlash: boolean;
  vendorEngineer: string;
  contactNumber: string;
  notes: string;
  status: WindowStatus;
  approvals: Record<ApproverRole, ApprovalRecord>;
  approvalPct: number;
  chgNumber?: string;
  vendorGroupId?: string;
  platformNotes?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const APPROVER_ROLES: ApproverRole[] = [
  'IT',
  'IE',
  'planner_scheduler',
  'operations',
  'field_support',
  'cyber_engineer',
];

export const ROLE_LABELS: Record<ApproverRole, string> = {
  IT: 'IT',
  IE: 'I&E',
  planner_scheduler: 'Planner / Scheduler',
  operations: 'Operations',
  field_support: 'Field Support',
  cyber_engineer: 'Cyber Engineer',
};

export const STATUS_LABELS: Record<WindowStatus, string> = {
  draft: 'Draft',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  needs_reapproval: 'Needs Re-approval',
};

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  compressor_station: 'Compressor Station',
  gas_plant: 'Gas Plant',
};

export const SYSTEM_TYPE_LABELS: Record<SystemType, string> = {
  emerson_deltav:   'Emerson DeltaV',
  aveva_wonderware: 'AVEVA Wonderware',
  foxboro:          'Foxboro',
  both:             'Both',
};

export const PATCH_CATEGORY_LABELS: Record<PatchCategory, string> = {
  microsoft_os:     'Microsoft OS',
  emerson_deltav:   'Emerson / DeltaV',
  aveva_wonderware: 'AVEVA / Wonderware',
  foxboro:          'Foxboro',
  multi_vendor:     'Multi-Vendor',
};

// ── Audit log types ───────────────────────────────────────────────────────────

export type AuditEventType =
  | 'window_created'
  | 'submitted_for_approval'
  | 'role_approved'
  | 'role_rejected'
  | 'all_approved'
  | 'rescheduled'
  | 'chg_linked'
  | 'status_changed'
  | 'window_deleted'
  | 'reminder'
  | 'escalation';

export const AUDIT_EVENT_LABELS: Record<AuditEventType, string> = {
  window_created:          'Window Created',
  submitted_for_approval:  'Submitted for Approval',
  role_approved:           'Role Approved',
  role_rejected:           'Role Rejected',
  all_approved:            'All Approvals Received',
  rescheduled:             'Schedule Changed',
  chg_linked:              'CHG Linked',
  status_changed:          'Status Changed',
  window_deleted:          'Window Deleted',
  reminder:                'Reminder Email Sent',
  escalation:              'Escalation Email Sent',
};

export interface AuditEntry {
  id: string;
  timestamp: string;         // ISO — used for 3-year retention check
  windowId: string;
  site: string;
  eventType: AuditEventType;
  actor: string;             // name of person who triggered the action, or 'system'
  role?: ApproverRole;
  detail?: string;           // free-text: reason, comment, old→new status, CHG number, etc.
}

export const AUDIT_RETENTION_YEARS = 3;

// ── Admin types ───────────────────────────────────────────────────────────────

export interface SiteConfig {
  id: string;
  name: string;
  assetType: AssetType;
  systemTypes: SystemType[];
  defaultApprovers: Partial<Record<ApproverRole, string>>;
  stakeholderEmails: string[];
  snowAssignmentGroup: string;
  timezone: string;
  deltavVersion?: string;
  wonderwareVersion?: string;
  foxboroVersion?: string;
  platformNotes?: string;
}

export interface VendorGroup {
  id: string;
  name: string;
  siteIds: string[];
  contactPerson: string;
  contactEmail: string;
  notes: string;
  isActive: boolean;
}

export interface UserConfig {
  id: string;
  name: string;
  email: string;
  phone: string;
  roles: ApproverRole[];
  siteIds: string[];
  managerId?: string;
  isActive: boolean;
}

export type EmailEventType =
  | 'approval_request'
  | 'approval_received'
  | 'rejection_received'
  | 'all_approved'
  | 'schedule_changed'
  | 'reapproval_request'
  | 'reminder'
  | 'escalation'
  | 'chg_created'
  | 'cancelled';

export const EMAIL_EVENT_LABELS: Record<EmailEventType, string> = {
  approval_request:   'New Approval Request',
  approval_received:  'Approval Received',
  rejection_received: 'Rejection Received',
  all_approved:       '100% Approved — Stakeholder Notification',
  schedule_changed:   'Schedule Changed',
  reapproval_request: 'Re-approval Request',
  reminder:           'Pending Approver Reminder',
  escalation:         'Escalation to Manager',
  chg_created:        'CHG Created',
  cancelled:          'Patch Window Cancelled',
};

export interface EmailTemplate {
  event: EmailEventType;
  subject: string;
  body: string;
}

export interface ServiceNowConfig {
  instanceUrl: string;
  username: string;
  assignmentGroup: string;
  changeType: 'standard' | 'normal';
  shortDescriptionTemplate: string;
}

export interface EscalationConfig {
  reminderHours: number;
  escalationHours: number;
}
