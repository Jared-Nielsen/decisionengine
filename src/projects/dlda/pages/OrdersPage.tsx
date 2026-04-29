import { useState } from 'react';
import { useDLDAStore } from '../stores/useDLDAStore';
import type { OrderStatus } from '../types';
import { UserCheck, UserX, Clock } from 'lucide-react';

const STATUS_COLORS: Record<OrderStatus, string> = {
  available:   'bg-accent/20 text-accent',
  planned:     'bg-ok/20 text-ok',
  in_progress: 'bg-warn/20 text-warn',
  completed:   'bg-ink-700 text-slate-400',
  cancelled:   'bg-danger/20 text-danger',
};

function RunoutBadge({ hours }: { hours: number }) {
  const cls = hours < 4 ? 'text-danger' : hours < 8 ? 'text-warn' : 'text-ok';
  return (
    <span className={`flex items-center gap-1 text-xs font-mono ${cls}`}>
      <Clock className="h-3 w-3" />
      {hours.toFixed(1)}h
    </span>
  );
}

export function OrdersPage() {
  const { orders, drivers, manualAssign, manualUnassign } = useDLDAStore();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [assigningOrderId, setAssigningOrderId] = useState<string | null>(null);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search && !o.orderId.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const availableDrivers = drivers.filter((d) => d.status === 'active');

  return (
    <div className="flex flex-col gap-4 bg-ink-950 text-white p-6 min-h-full">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-lg font-semibold">Orders</h1>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order ID…"
          className="rounded bg-ink-800 border border-ink-600 px-3 py-1.5 text-sm text-white placeholder:text-slate-500"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
          className="rounded bg-ink-800 border border-ink-600 px-2 py-1.5 text-sm text-white"
        >
          <option value="all">All statuses</option>
          <option value="available">Available</option>
          <option value="planned">Planned</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <span className="ml-auto text-xs text-slate-400">{filtered.length} orders</span>
      </div>

      <div className="overflow-x-auto rounded border border-ink-700">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-700 bg-ink-900 text-left text-xs uppercase tracking-wider text-slate-400">
              <th className="px-3 py-2">Order ID</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Pickup</th>
              <th className="px-3 py-2">Stops</th>
              <th className="px-3 py-2">Runout</th>
              <th className="px-3 py-2">Revenue</th>
              <th className="px-3 py-2">Assigned Driver</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((order) => {
              const driver = order.assignedDriverId
                ? drivers.find((d) => d.driverId === order.assignedDriverId)
                : null;
              return (
                <tr key={order.orderId} className="border-b border-ink-800 hover:bg-ink-900/40">
                  <td className="px-3 py-2 font-mono text-xs text-white">{order.orderId}</td>
                  <td className="px-3 py-2">
                    <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${STATUS_COLORS[order.status]}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-300">{order.pickupTerminal}</td>
                  <td className="px-3 py-2 text-xs text-slate-300">{order.deliveries.length}</td>
                  <td className="px-3 py-2">
                    <RunoutBadge hours={order.priority.runoutHours} />
                  </td>
                  <td className="px-3 py-2 text-xs text-white">${order.freightRevenue.toLocaleString()}</td>
                  <td className="px-3 py-2 text-xs text-slate-300">
                    {driver ? driver.name : '—'}
                  </td>
                  <td className="px-3 py-2">
                    {order.status === 'available' && (
                      assigningOrderId === order.orderId ? (
                        <select
                          autoFocus
                          className="rounded bg-ink-700 border border-ink-500 px-2 py-0.5 text-xs text-white"
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              manualAssign(order.orderId, e.target.value);
                              setAssigningOrderId(null);
                            }
                          }}
                          onBlur={() => setAssigningOrderId(null)}
                        >
                          <option value="" disabled>Select driver…</option>
                          {availableDrivers.map((d) => (
                            <option key={d.driverId} value={d.driverId}>{d.name}</option>
                          ))}
                        </select>
                      ) : (
                        <button
                          onClick={() => setAssigningOrderId(order.orderId)}
                          className="flex items-center gap-1 rounded bg-ink-700 px-2 py-0.5 text-xs text-white hover:bg-ink-600"
                        >
                          <UserCheck className="h-3 w-3" /> Assign
                        </button>
                      )
                    )}
                    {order.status === 'planned' && (
                      <button
                        onClick={() => manualUnassign(order.orderId)}
                        className="flex items-center gap-1 rounded bg-ink-700 px-2 py-0.5 text-xs text-slate-300 hover:bg-danger/20 hover:text-danger"
                      >
                        <UserX className="h-3 w-3" /> Unassign
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-400">No orders match the current filters.</p>
        )}
      </div>
    </div>
  );
}
