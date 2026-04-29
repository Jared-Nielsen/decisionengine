import { useEffect } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Truck, ClipboardList, BarChart2, History } from 'lucide-react';
import { useDLDAStore } from '../stores/useDLDAStore';

const NAV = [
  { to: 'dispatch', label: 'Dispatch Board', icon: Truck },
  { to: 'orders',   label: 'Orders',         icon: ClipboardList },
  { to: 'reports',  label: 'Reports',        icon: BarChart2 },
  { to: 'audit',    label: 'Audit Log',      icon: History },
];

export function DLDALayout() {
  const initialize = useDLDAStore((s) => s.initialize);
  const loaded = useDLDAStore((s) => s.loaded);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return (
    <div className="mx-auto flex max-w-[1800px]">
      <nav className="flex w-52 shrink-0 flex-col gap-1 border-r border-ink-700 bg-ink-900/60 p-3">
        <div className="mb-3 flex items-center gap-2 px-2 py-1">
          <Truck className="h-5 w-5 text-warn" />
          <div>
            <p className="text-sm font-semibold text-white">D150 · DLDA</p>
            <p className="text-[10px] italic text-slate-400">Dispatch Engine</p>
          </div>
        </div>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-ink-800 text-white shadow-glow'
                  : 'text-slate-300 hover:bg-ink-800 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="flex min-w-0 flex-1 flex-col">
        {loaded ? (
          <Outlet />
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-warn border-t-transparent" />
          </div>
        )}
      </div>
    </div>
  );
}
