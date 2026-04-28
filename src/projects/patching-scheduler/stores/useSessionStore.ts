import { create } from 'zustand';
import type { ApproverRole } from '../types';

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
  setPersona: (p: SessionPersona) => void;
}

export const useSessionStore = create<State>((set) => ({
  persona: 'coordinator',
  setPersona: (persona) => set({ persona }),
}));
