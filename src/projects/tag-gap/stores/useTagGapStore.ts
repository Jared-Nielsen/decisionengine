import { create } from 'zustand';
import type { Site, Compressor, SiteTag } from '../types';
import { DEMO_SITES } from '../data/demoData';
import { analyzeCompressor } from '../lib/gapAnalyzer';

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

interface State {
  sites: Site[];
  initialized: boolean;

  initialize: () => void;
  loadDemo: () => void;

  addSite: (data: Omit<Site, 'id' | 'compressors'>) => void;
  updateSite: (siteId: string, patch: Partial<Omit<Site, 'id' | 'compressors'>>) => void;
  removeSite: (siteId: string) => void;

  addCompressor: (siteId: string, data: Pick<Compressor, 'name' | 'type' | 'stages'>) => void;
  removeCompressor: (siteId: string, compressorId: string) => void;

  importTagList: (siteId: string, compressorId: string, tags: SiteTag[]) => void;
  runAnalysis: (siteId: string, compressorId: string) => void;
  runAllAnalyses: () => void;
}

export const useTagGapStore = create<State>((set, get) => ({
  sites: [],
  initialized: false,

  initialize() {
    if (get().initialized) return;
    get().loadDemo();
    set({ initialized: true });
  },

  loadDemo() {
    // Run analysis on demo data immediately so the UI opens with results
    const analyzed = DEMO_SITES.map((site) => ({
      ...site,
      compressors: site.compressors.map((c) => analyzeCompressor(c)),
    }));
    set({ sites: analyzed });
  },

  addSite(data) {
    const site: Site = { ...data, id: `site-${uid()}`, compressors: [] };
    set((s) => ({ sites: [...s.sites, site] }));
  },

  updateSite(siteId, patch) {
    set((s) => ({
      sites: s.sites.map((site) =>
        site.id === siteId ? { ...site, ...patch } : site,
      ),
    }));
  },

  removeSite(siteId) {
    set((s) => ({ sites: s.sites.filter((site) => site.id !== siteId) }));
  },

  addCompressor(siteId, data) {
    const comp: Compressor = {
      id: `comp-${uid()}`,
      ...data,
      siteTagList: [],
      gapResults: [],
      mcoreGroups: [],
      mustHaveTotal: 0,
      mustHaveMissing: 0,
      totalInstrumentationCost: 0,
      totalMcoreApproachCost: 0,
      recommendedApproachCost: 0,
      recommendedApproach: 'none',
      analysisComplete: false,
      lastAnalyzed: null,
    };
    set((s) => ({
      sites: s.sites.map((site) =>
        site.id === siteId
          ? { ...site, compressors: [...site.compressors, comp] }
          : site,
      ),
    }));
  },

  removeCompressor(siteId, compressorId) {
    set((s) => ({
      sites: s.sites.map((site) =>
        site.id === siteId
          ? { ...site, compressors: site.compressors.filter((c) => c.id !== compressorId) }
          : site,
      ),
    }));
  },

  importTagList(siteId, compressorId, tags) {
    set((s) => ({
      sites: s.sites.map((site) =>
        site.id !== siteId
          ? site
          : {
              ...site,
              compressors: site.compressors.map((c) =>
                c.id !== compressorId
                  ? c
                  : {
                      ...c,
                      siteTagList: tags,
                      gapResults: [],
                      analysisComplete: false,
                    },
              ),
            },
      ),
    }));
  },

  runAnalysis(siteId, compressorId) {
    const site = get().sites.find((s) => s.id === siteId);
    const comp = site?.compressors.find((c) => c.id === compressorId);
    if (!comp) return;

    const updated = analyzeCompressor(comp);
    set((s) => ({
      sites: s.sites.map((site) =>
        site.id !== siteId
          ? site
          : {
              ...site,
              compressors: site.compressors.map((c) =>
                c.id === compressorId ? updated : c,
              ),
            },
      ),
    }));
  },

  runAllAnalyses() {
    set((s) => ({
      sites: s.sites.map((site) => ({
        ...site,
        compressors: site.compressors.map((c) =>
          c.siteTagList.length > 0 ? analyzeCompressor(c) : c,
        ),
      })),
    }));
  },
}));
