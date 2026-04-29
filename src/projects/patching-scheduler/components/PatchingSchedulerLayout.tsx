import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, CalendarClock, CheckSquare,
  Settings, FileBarChart2, User, Users,
} from 'lucide-react';
import { useSessionStore, PERSONA_LABELS, APPROVER_PERSONAS } from '../stores/useSessionStore';
import { usePatchingStore } from '../stores/usePatchingStore';
import { useAdminStore } from '../stores/useAdminStore';
import type { SessionPersona } from '../stores/useSessionStore';

const NAV = [
  { to: 'dashboard',  label: 'Dashboard',    icon: LayoutDashboard },
  { to: 'schedule',   label: 'Schedule',     icon: CalendarClock },
  { to: 'approvals',  label: 'Approvals',    icon: CheckSquare },
  { to: 'reports',    label: 'Reports',      icon: FileBarChart2 },
  { to: 'admin',      label: 'Admin',        icon: Settings },
];

export function PatchingSchedulerLayout() {
  const { persona, setPersona, vendorGroupId, setVendorGroupId } = useSessionStore();
  const windows = usePatchingStore((s) => s.windows);
  const { vendorGroups, initialize: initAdmin } = useAdminStore();
  useEffect(() => { void initAdmin(); }, [initAdmin]);

  const activeVendorGroups = vendorGroups.filter((g) => g.isActive);

  const visibleWindows = vendorGroupId
    ? windows.filter((w) => {
        const vg = vendorGroups.find((g) => g.id === vendorGroupId);
        return vg?.siteIds.includes(
          useAdminStore.getState().siteConfigs.find((s) => s.name === w.site)?.id ?? '',
        );
      })
    : windows;

  const pendingForRole = APPROVER_PERSONAS.includes(persona as never)
    ? visibleWindows.filter((w) =>
        (w.status === 'pending_approval' || w.status === 'needs_reapproval') &&
        w.approvals[persona as (typeof APPROVER_PERSONAS)[number]].status === 'pending',
      ).length
    : visibleWindows.filter((w) =>
        w.status === 'pending_approval' || w.status === 'needs_reapproval',
      ).length;

  return (
    <div className="mx-auto flex max-w-[1600px]">
      <nav className="flex w-56 shrink-0 flex-col gap-1 border-r border-ink-700 bg-ink-900/60 p-3">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
          Patching Scheduler
        </p>
        {NAV.filter(({ to }) => !(to === 'admin' && vendorGroupId)).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
                isActive
                  ? 'bg-ink-800 text-white shadow-glow'
                  : 'text-slate-300 hover:bg-ink-800 hover:text-white'
              }`
            }
          >
            <span className="flex items-center gap-2">
              <Icon className="h-4 w-4" />
              {label}
            </span>
            {to === 'approvals' && pendingForRole > 0 && (
              <span className="rounded-full bg-warn-500 px-1.5 py-0.5 text-[10px] font-bold text-ink-950 leading-none">
                {pendingForRole}
              </span>
            )}
          </NavLink>
        ))}

        {/* Persona switcher */}
        <div className="mt-auto border-t border-ink-700 pt-3 space-y-2">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
              <User className="h-3 w-3" />
              Role
            </p>
            <select
              className="input-field w-full text-xs"
              value={persona}
              onChange={(e) => setPersona(e.target.value as SessionPersona)}
            >
              <optgroup label="Staff">
                <option value="coordinator">Coordinator</option>
                <option value="admin">Admin</option>
              </optgroup>
              <optgroup label="Approvers">
                {APPROVER_PERSONAS.map((r) => (
                  <option key={r} value={r}>{PERSONA_LABELS[r]}</option>
                ))}
              </optgroup>
            </select>
          </div>

          {activeVendorGroups.length > 0 && (
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                <Users className="h-3 w-3" />
                Vendor Access
              </p>
              <select
                className="input-field w-full text-xs"
                value={vendorGroupId ?? ''}
                onChange={(e) => setVendorGroupId(e.target.value || null)}
              >
                <option value="">— All sites (staff) —</option>
                {activeVendorGroups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
              {vendorGroupId && (
                <p className="mt-1 px-1 text-[10px] text-accent-400">
                  Viewing {visibleWindows.length} window{visibleWindows.length !== 1 ? 's' : ''} for this group
                </p>
              )}
            </div>
          )}
        </div>
      </nav>
      <div className="min-w-0 flex-1 p-6">
        <Outlet />
      </div>
    </div>
  );
}
