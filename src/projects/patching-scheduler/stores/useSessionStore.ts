import { create } from 'zustand';
import type { ApproverRole, PatchWindow } from '../types';
import { useAdminStore } from './useAdminStore';

export type SessionPersona = ApproverRole | 'coordinator' | 'admin';

export const PERSONA_LABELS: Record<SessionPersona, string> = {
  coordinator: 'Coordinator',
  admin: 'Admin',
  IT: 'IT',
  IE: 'I&E',
  planner_scheduler: 'Planner / Scheduler',
  operations: 'Operations',
  field_support: 'Field Support',
  cyber_engineer: 'Cyber Engineer',
};

export const APPROVER_PERSONAS: ApproverRole[] = [
  'IT', 'IE', 'planner_scheduler', 'operations', 'field_support', 'cyber_engineer',
];

interface State {
  persona: SessionPersona;
  vendorGroupId: string | null;
  setPersona: (p: SessionPersona) => void;
  setVendorGroupId: (id: string | null) => void;
}

export const useSessionStore = create<State>((set) => ({
  persona: 'coordinator',
  vendorGroupId: null,
  setPersona: (persona) => set({ persona, vendorGroupId: null }),
  setVendorGroupId: (vendorGroupId) => set({ vendorGroupId }),
}));

export function useVendorFilter() {
  const vendorGroupId = useSessionStore((s) => s.vendorGroupId);
  const persona       = useSessionStore((s) => s.persona);

  // Admins always see everything regardless of vendor group selection
  const isAdmin = persona === 'admin';

  function filterWindows(windows: PatchWindow[]): PatchWindow[] {
    if (isAdmin || !vendorGroupId) return windows;
    const { vendorGroups, siteConfigs } = useAdminStore.getState();
    const vg = vendorGroups.find((g) => g.id === vendorGroupId);
    if (!vg) return windows;
    return windows.filter((w) => {
      const site = siteConfigs.find((s) => s.name === w.site);
      return site ? vg.siteIds.includes(site.id) : false;
    });
  }

  function filterSiteConfigs() {
    const { vendorGroups, siteConfigs } = useAdminStore.getState();
    if (isAdmin || !vendorGroupId) return siteConfigs;
    const vg = vendorGroups.find((g) => g.id === vendorGroupId);
    if (!vg) return siteConfigs;
    return siteConfigs.filter((s) => vg.siteIds.includes(s.id));
  }

  return { vendorGroupId: isAdmin ? null : vendorGroupId, filterWindows, filterSiteConfigs };
}
