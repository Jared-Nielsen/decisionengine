import { NavLink, Outlet } from 'react-router-dom';
import { CalendarDays, FolderKanban, Users, GitCompare, Zap } from 'lucide-react';

const NAV = [
  { to: 'dashboard',    label: 'Dashboard',   icon: CalendarDays },
  { to: 'projects',     label: 'Projects',    icon: FolderKanban },
  { to: 'resources',    label: 'Resources',   icon: Users },
  { to: 'scenarios',    label: 'Scenarios',   icon: GitCompare },
  { to: 'optimization', label: 'Optimization',icon: Zap },
];

export function TarSchedulerLayout() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Sub-nav */}
      <div className="flex shrink-0 items-center gap-1 border-b border-ink-800 bg-ink-950 px-4">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-accent text-accent'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`
            }
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </NavLink>
        ))}
      </div>

      {/* Page content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <Outlet />
      </div>
    </div>
  );
}
