import { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Clock, CheckSquare } from 'lucide-react';
import { usePatchingStore } from '../stores/usePatchingStore';
import {
  APPROVER_ROLES, ROLE_LABELS, STATUS_LABELS,
  ASSET_TYPE_LABELS, SYSTEM_TYPE_LABELS,
} from '../types';

export function ApprovalsPage() {
  const { windows, initialize } = usePatchingStore();
  useEffect(() => { void initialize(); }, [initialize]);

  const active = windows.filter(
    (w) => w.status === 'pending_approval' || w.status === 'needs_reapproval',
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">Approvals</h1>
        <p className="mt-1 text-sm text-slate-400">
          Patch windows in the approval workflow. Six roles must approve before scheduling.
        </p>
      </div>

      {/* Role legend */}
      <div className="panel p-4">
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          Required Approver Roles
        </p>
        <div className="flex flex-wrap gap-2">
          {APPROVER_ROLES.map((r) => (
            <span key={r} className="pill border border-ink-600 bg-ink-800 text-slate-300">
              {ROLE_LABELS[r]}
            </span>
          ))}
        </div>
      </div>

      {active.length === 0 ? (
        <div className="panel p-10 text-center">
          <CheckSquare className="mx-auto h-12 w-12 text-ink-600" />
          <p className="mt-4 font-medium text-slate-300">No pending approvals</p>
          <p className="mt-1 text-sm text-slate-500">
            Submit a patch window for approval from the{' '}
            <strong className="text-slate-300">Schedule</strong> page.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {active.map((w) => (
            <div key={w.id} className="panel p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-white">{w.site}</p>
                  <p className="text-xs text-slate-500">
                    {ASSET_TYPE_LABELS[w.assetType]} · {SYSTEM_TYPE_LABELS[w.systemType]}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`pill text-[11px] ${
                      w.status === 'needs_reapproval'
                        ? 'bg-danger-900/60 text-danger-300 border border-danger-700'
                        : 'bg-warn-900/60 text-warn-300 border border-warn-700'
                    }`}
                  >
                    {STATUS_LABELS[w.status]}
                  </span>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(w.startDate).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                    })}{' '}
                    – {new Date(w.endDate).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              {/* Approval % bar */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 rounded-full bg-ink-700">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      w.approvalPct === 100 ? 'bg-ok-500' :
                      w.status === 'needs_reapproval' ? 'bg-danger-500' : 'bg-warn-500'
                    }`}
                    style={{ width: `${w.approvalPct}%` }}
                  />
                </div>
                <span className="text-xs text-slate-400 tabular-nums">
                  {w.approvalPct}% ({APPROVER_ROLES.filter((r) => w.approvals[r].status === 'approved').length}/{APPROVER_ROLES.length})
                </span>
              </div>

              {/* Per-role status */}
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {APPROVER_ROLES.map((role) => {
                  const rec = w.approvals[role];
                  return (
                    <div key={role} className="flex items-center gap-2 rounded-md bg-ink-800 px-3 py-2">
                      {rec.status === 'approved'  && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-ok-400" />}
                      {rec.status === 'rejected'  && <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-danger-400" />}
                      {rec.status === 'pending'   && <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-200">{ROLE_LABELS[role]}</p>
                        {rec.approverName ? (
                          <p className="truncate text-[10px] text-slate-500">{rec.approverName}</p>
                        ) : (
                          <p className="text-[10px] text-slate-600 italic">Unassigned</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {w.notes && (
                <p className="text-xs text-slate-400">
                  <span className="font-medium text-slate-300">Notes: </span>{w.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
