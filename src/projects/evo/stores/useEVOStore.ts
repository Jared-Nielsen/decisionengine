import { create } from 'zustand';
import { buildEVODemoDataset, type EVODemoDataset } from '../data/evoDemo';
import { loadEVODataset, saveEVODataset, clearEVODataset, isUsableEVODataset } from '../lib/persistence';

interface EVOState extends Partial<EVODemoDataset> {
  loaded: boolean;
  selectedSiteCode: string | null;

  initialize: () => Promise<void>;
  reset: () => Promise<void>;
  selectSite: (siteCode: string | null) => void;
}

export const useEVOStore = create<EVOState>((set, get) => ({
  loaded: false,
  selectedSiteCode: null,

  async initialize() {
    if (get().loaded) return;

    const persisted = await loadEVODataset();
    if (isUsableEVODataset(persisted)) {
      set({ ...persisted, loaded: true });
      return;
    }

    const dataset = buildEVODemoDataset();
    await saveEVODataset(dataset);
    set({ ...dataset, loaded: true });
  },

  async reset() {
    await clearEVODataset();
    const dataset = buildEVODemoDataset();
    await saveEVODataset(dataset);
    set({ ...dataset, loaded: true, selectedSiteCode: null });
  },

  selectSite(siteCode) {
    set({ selectedSiteCode: siteCode });
  },
}));
