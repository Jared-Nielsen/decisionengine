import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarClock,
  CheckSquare,
  Settings,
  FileBarChart2,
} from 'lucide-react';

const NAV = [
  { to: 'dashboard',  label: 'Dashboard',    icon: LayoutDashboard },
  { to: 'schedule',   label: 'Schedule',     icon: CalendarClock },
  { to: 'approvals',  label: 'My Approvals', icon: CheckSquare },
  { to: 'reports',    label: 'Reports',      icon: FileBarChart2 },
  { to: 'admin',      label: 'Admin',        icon: Settings },
];

export function PatchingSchedulerLayout() {
  return (
    <div className="mx-auto flex max-w-[1600px]">
      <nav className="flex w-56 shrink-0 flex-col gap-1 border-r border-ink-700 bg-ink-900/60 p-3">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          Patching Scheduler
        </p>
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
      <div className="min-w-0 flex-1 p-6">
        <Outlet />
      </div>
    </div>
  );
}
