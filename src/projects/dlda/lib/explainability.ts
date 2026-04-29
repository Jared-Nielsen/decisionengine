import type { UnassignedReason, AuditAction, AuditEntry } from '../types';

export function getUnassignedReason(violations: string[]): {
  reasonCode: UnassignedReason;
  reason: string;
} {
  const first = violations[0];
  if (first === 'driver_off_duty' || first === 'no_schedule') {
    return { reasonCode: 'no_driver', reason: 'No on-duty driver available for this shift.' };
  }
  if (first === 'hos_exceeded') {
    return { reasonCode: 'hos_infeasible', reason: "Driver's remaining Hours of Service is insufficient." };
  }
  if (first === 'missing_cert_terminal' || first === 'missing_cert_site') {
    return { reasonCode: 'no_cert', reason: 'Driver lacks required certification for pickup or delivery.' };
  }
  if (first === 'trailer_incompatible' || first === 'no_trailer') {
    return { reasonCode: 'no_equipment', reason: 'No compatible trailer available for product/config requirements.' };
  }
  if (first === 'window_missed' || first === 'window_too_tight') {
    return { reasonCode: 'window_missed', reason: 'Delivery window cannot be met within available shift time.' };
  }
  return { reasonCode: 'no_driver', reason: 'No feasible assignment found.' };
}

export function buildAuditEntry(params: {
  action: AuditAction;
  userId?: string;
  orderId?: string;
  driverId?: string;
  before?: unknown;
  after?: unknown;
  reason?: string;
}): AuditEntry {
  return {
    entryId:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `audit-${Date.now().toString(36)}`,
    timestamp: new Date().toISOString(),
    userId: params.userId ?? 'dispatcher',
    action: params.action,
    orderId: params.orderId,
    driverId: params.driverId,
    before: params.before,
    after: params.after,
    reason: params.reason,
  };
}
