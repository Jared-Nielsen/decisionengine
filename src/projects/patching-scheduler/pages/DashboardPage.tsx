import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Clock, CheckCircle2, AlertTriangle, BarChart3, ArrowRight } from 'lucide-react';
import { usePatchingStore } from '../stores/usePatchingStore';
import { STATUS_LABELS, ASSET_TYPE_LABELS, SYSTEM_TYPE_LABELS } from '../types';

export function DashboardPage() {
  const { windows, initialize } = usePatchingStore();
  useEffect(() => { void initialize(); }, [initialize]);

  const pending     = windows.filter((w) => w.status === 'pending_approval').length;
  const scheduled   = windows.filter((w) => w.status === 'approved' || w.status === 'scheduled').length;
  const reapproval  = windows.filter((w) => w.status === 'needs_reapproval').length;
  const completed   = windows.filter((w) => w.status === 'completed').length;

  const recent = [...windows]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">Patching Scheduler</h1>
        <p className="mt-1 text-sm text-slate-400">
          Fleet-wide OT patch window scheduling, approvals, and ServiceNow CHG automation.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Pending Approval',     value: pending,    icon: Clock,         color: 'text-warn-400'   },
          { label: 'Approved / Scheduled', value: scheduled,  icon: CheckCircle2,  color: 'text-ok-400'     },
          { label: 'Needs Re-approval',    value: reapproval, icon: AlertTriangle,  color: 'text-danger-400' },
          { label: 'Completed',            value: completed,  icon: BarChart3,      color: 'text-slate-400'  },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">{label}</p>
              <Icon className={`h-4 w-4 ${color}`} />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      {windows.length === 0 ? (
        <div className="panel p-10 text-center">
          <CalendarClock className="mx-auto h-12 w-12 text-ink-600" />
          <p className="mt-4 font-medium text-slate-300">No patch windows yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Go to{' '}
            <Link to="../schedule" className="text-accent-400 hover:underline">
              Schedule
            </Link>{' '}
            to create your first patch window request.
          </p>
        </div>
      ) : (
        <div className="panel">
          <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
            <p className="text-sm font-medium text-white">Recent Activity</p>
            <Link
              to="../schedule"
              className="flex items-center gap-1 text-xs text-accent-400 hover:underline"
            >
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <ul className="divide-y divide-ink-800">
            {recent.map((w) => (
              <li key={w.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-white">{w.site}</p>
                  <p className="text-xs text-slate-500">
                    {ASSET_TYPE_LABELS[w.assetType]} · {SYSTEM_TYPE_LABELS[w.systemType]}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <div>
                    <p className="text-xs text-slate-400">
                      {new Date(w.startDate).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric',
                      })}
                    </p>
                    <p className="text-[10px] text-slate-500">{w.approvalPct}% approved</p>
                  </div>
                  <span
                    className={`pill text-[11px] ${
                      w.status === 'pending_approval' ? 'bg-warn-900/60 text-warn-300 border border-warn-700' :
                      w.status === 'approved' || w.status === 'scheduled' ? 'bg-ok-900/60 text-ok-300 border border-ok-700' :
                      w.status === 'needs_reapproval' ? 'bg-danger-900/60 text-danger-300 border border-danger-700' :
                      'bg-ink-700 text-slate-400'
                    }`}
                  >
                    {STATUS_LABELS[w.status]}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
