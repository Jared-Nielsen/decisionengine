import { create } from 'zustand';
import { PROJECTS, SITES, RESOURCES, SCENARIOS, OPTIMIZATION_RESULTS } from '../data/demoData';
import type { Project, Site, Resource, Scenario, OptimizationResult } from '../types';

interface TarSchedulerState {
  sites: Site[];
  projects: Project[];
  resources: Resource[];
  scenarios: Scenario[];
  results: Record<string, OptimizationResult>;
  activeScenarioId: string;
  selectedProjectId: string | null;
  showRiskBands: boolean;
  showResourceHeatmap: boolean;
  setActiveScenario: (id: string) => void;
  setSelectedProject: (id: string | null) => void;
  toggleRiskBands: () => void;
  toggleResourceHeatmap: () => void;
}

export const useTarSchedulerStore = create<TarSchedulerState>()((set) => ({
  sites: SITES,
  projects: PROJECTS,
  resources: RESOURCES,
  scenarios: SCENARIOS,
  results: OPTIMIZATION_RESULTS,
  activeScenarioId: 'scen-q3',
  selectedProjectId: null,
  showRiskBands: false,
  showResourceHeatmap: false,
  setActiveScenario: (id) => set({ activeScenarioId: id, selectedProjectId: null }),
  setSelectedProject: (id) => set({ selectedProjectId: id }),
  toggleRiskBands: () => set((s) => ({ showRiskBands: !s.showRiskBands })),
  toggleResourceHeatmap: () => set((s) => ({ showResourceHeatmap: !s.showResourceHeatmap })),
}));
