import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Package, BarChart3, GitBranch, AlertTriangle } from 'lucide-react';

const NAV = [
  { to: 'dashboard',  label: 'Dashboard',    icon: LayoutDashboard },
  { to: 'assets',     label: 'Asset Inventory', icon: Package },
  { to: 'forecast',   label: 'Forecast',     icon: BarChart3 },
  { to: 'scenarios',  label: 'Scenarios',    icon: GitBranch },
  { to: 'decisions',  label: 'Decisions',    icon: AlertTriangle },
];

export function Sidebar() {
  return (
    <nav className="flex w-56 shrink-0 flex-col gap-1 border-r border-ink-700 bg-ink-900/60 p-3">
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
  );
}
