export type AssetType = 'compressor_station' | 'gas_plant';
export type SystemType = 'emerson_deltav' | 'aveva_wonderware' | 'both';
export type PatchCategory =
  | 'microsoft_os'
  | 'emerson_deltav'
  | 'aveva_wonderware'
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
}

export interface PatchWindow {
  id: string;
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
  status: WindowStatus;
  approvals: Record<ApproverRole, ApprovalRecord>;
  approvalPct: number;
  chgNumber?: string;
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
  emerson_deltav: 'Emerson DeltaV',
  aveva_wonderware: 'AVEVA Wonderware',
  both: 'Both',
};

export const PATCH_CATEGORY_LABELS: Record<PatchCategory, string> = {
  microsoft_os: 'Microsoft OS',
  emerson_deltav: 'Emerson / DeltaV',
  aveva_wonderware: 'AVEVA / Wonderware',
  multi_vendor: 'Multi-Vendor',
};
