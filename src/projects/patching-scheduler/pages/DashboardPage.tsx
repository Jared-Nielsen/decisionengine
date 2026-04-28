import { CalendarClock, Clock, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

const STATS = [
  { label: 'Pending Approval',  value: 0, icon: Clock,         color: 'text-warn-400'   },
  { label: 'Approved / Scheduled', value: 0, icon: CheckCircle2, color: 'text-ok-400'   },
  { label: 'Needs Re-approval', value: 0, icon: AlertTriangle,  color: 'text-danger-400' },
  { label: 'Completed',         value: 0, icon: XCircle,        color: 'text-slate-400'  },
];

export function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">Patching Scheduler</h1>
        <p className="mt-1 text-sm text-slate-400">
          Fleet-wide OT patch window scheduling, approvals, and ServiceNow CHG automation.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STATS.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">{label}</p>
              <Icon className={`h-4 w-4 ${color}`} />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      <div className="panel p-10 text-center">
        <CalendarClock className="mx-auto h-12 w-12 text-ink-600" />
        <p className="mt-4 font-medium text-slate-300">No patch windows yet</p>
        <p className="mt-1 text-sm text-slate-500">
          Go to <strong className="text-slate-300">Schedule</strong> to create your first patch
          window request.
        </p>
      </div>
    </div>
  );
}
