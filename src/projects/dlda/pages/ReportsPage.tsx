import { useDLDAStore } from '../stores/useDLDAStore';
import type { AssignmentStatus } from '../types';
import { TrendingUp, Truck, AlertOctagon, DollarSign } from 'lucide-react';

const STATUS_COLORS: Record<AssignmentStatus, string> = {
  pending:   'bg-warn/20 text-warn',
  accepted:  'bg-ok/20 text-ok',
  rejected:  'bg-danger/20 text-danger',
  in_flight: 'bg-accent/20 text-accent',
};

function KpiCard({ icon: Icon, label, value, sub, danger }: { icon: React.ElementType; label: string; value: string; sub?: string; danger?: boolean }) {
  return (
    <div className="flex flex-col gap-2 rounded border border-ink-700 bg-ink-900 p-4">
      <div className="flex items-center gap-2 text-slate-400">
        <Icon className="h-4 w-4" />
        <span className="text-xs uppercase tracking-wider">{label}</span>
      </div>
      <p className={`text-2xl font-bold ${danger ? 'text-danger' : 'text-white'}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

export function ReportsPage() {
  const { currentPlan, planHistory } = useDLDAStore();

  if (!currentPlan) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 bg-ink-950 text-white min-h-full p-6">
        <Truck className="h-12 w-12 text-slate-600" />
        <p className="text-slate-400">Run an optimization on the Dispatch Board to see report metrics.</p>
      </div>
    );
  }

  const kpis = currentPlan.kpis;
  const recentPlans = planHistory.slice(0, 5);

  return (
    <div className="flex flex-col gap-6 bg-ink-950 text-white p-6 min-h-full">
      <h1 className="text-lg font-semibold">Reports · Plan {currentPlan.planId}</h1>

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard icon={TrendingUp} label="Loaded Miles %" value={`${(kpis.loadedMilesPct * 100).toFixed(1)}%`} sub={`${kpis.totalLoadedMiles.toLocaleString()} loaded / ${kpis.totalEmptyMiles.toLocaleString()} empty`} />
        <KpiCard icon={Truck}      label="Avg Utilization" value={`${(kpis.avgUtilization * 100).toFixed(1)}%`} />
        <KpiCard icon={DollarSign} label="Revenue" value={`$${kpis.totalRevenue.toLocaleString()}`} sub={`Margin ${(kpis.margin * 100).toFixed(1)}%`} />
        <KpiCard icon={AlertOctagon} label="Runout Risk Orders" value={String(kpis.runoutRiskOrders)} danger={kpis.runoutRiskOrders > 0} />
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard icon={Truck} label="Assigned / Total" value={`${kpis.assignedOrders} / ${kpis.totalOrders}`} />
        <KpiCard icon={Truck} label="Overflow Orders" value={String(kpis.overflowOrders)} />
        <KpiCard icon={DollarSign} label="Total Margin" value={`${(kpis.margin * 100).toFixed(1)}%`} />
        <KpiCard icon={TrendingUp} label="Est. Detention Hrs" value={`${kpis.estimatedDetentionHours.toFixed(1)}h`} />
      </div>

      {/* Plan history */}
      {recentPlans.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold mb-3 text-slate-300">Recent Plans</h2>
          <div className="overflow-x-auto rounded border border-ink-700">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-700 bg-ink-900 text-left text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-3 py-2">Plan ID</th>
                  <th className="px-3 py-2">Profile</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Created</th>
                  <th className="px-3 py-2">Assigned</th>
                  <th className="px-3 py-2">Unassigned</th>
                  <th className="px-3 py-2">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {recentPlans.map((plan) => (
                  <tr key={plan.planId} className="border-b border-ink-800 hover:bg-ink-900/40">
                    <td className="px-3 py-2 font-mono text-xs text-white">{plan.planId.slice(0, 12)}…</td>
                    <td className="px-3 py-2 text-xs text-slate-300">{plan.profile}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${STATUS_COLORS[plan.status]}`}>
                        {plan.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-400">{new Date(plan.createdAt).toLocaleString()}</td>
                    <td className="px-3 py-2 text-xs text-white">{plan.kpis.assignedOrders}</td>
                    <td className="px-3 py-2 text-xs text-slate-300">{plan.kpis.unassignedOrders}</td>
                    <td className="px-3 py-2 text-xs text-white">${plan.kpis.totalRevenue.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Industry benchmarks */}
      <div className="rounded border border-ink-700 bg-ink-900/60 p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Value Model Benchmarks</h2>
        <ul className="flex flex-col gap-1 text-xs text-slate-300">
          <li>· Industry avg truck operating cost: <strong className="text-white">$2.26/mi</strong> (ATRI 2024)</li>
          <li>· Driver turnover replacement cost: <strong className="text-white">~$8,234/driver</strong> (UGPTI)</li>
          <li>· Detention cost benchmark: <strong className="text-white">$25–$100/hr</strong></li>
          <li>· FMCSA civil penalty: up to <strong className="text-white">$19,246/violation</strong> (non-recordkeeping)</li>
        </ul>
      </div>
    </div>
  );
}
