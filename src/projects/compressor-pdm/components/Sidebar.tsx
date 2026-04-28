import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Activity,
  Box,
  Workflow,
  Wrench,
  CalendarClock,
  Stethoscope,
} from 'lucide-react';

const NAV = [
  { to: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: 'monitoring', label: 'Monitoring', icon: Activity },
  { to: 'diagnostics', label: 'Diagnostics', icon: Stethoscope },
  { to: 'twin', label: '3D Twin', icon: Box },
  { to: 'diagram', label: 'P&ID Diagram', icon: Workflow },
  { to: 'decisions', label: 'Decisions', icon: Wrench },
  { to: 'maintenance', label: 'Maintenance Plan', icon: CalendarClock },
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
