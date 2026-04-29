import { create } from 'zustand';
import type { Site, Compressor, SiteTag, McoreInfrastructureCosts } from '../types';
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
  updateMcoreInfra: (siteId: string, infra: McoreInfrastructureCosts) => void;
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
      compressors: site.compressors.map((c) => analyzeCompressor(c, site.mcoreInfra)),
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

    const updated = analyzeCompressor(comp, site?.mcoreInfra);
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
          c.siteTagList.length > 0 ? analyzeCompressor(c, site.mcoreInfra) : c,
        ),
      })),
    }));
  },

  updateMcoreInfra(siteId, infra) {
    set((s) => ({
      sites: s.sites.map((site) => {
        if (site.id !== siteId) return site;
        // Re-run analysis for all compressors at this site with new infra costs
        const updatedSite: Site = {
          ...site,
          mcoreInfra: infra,
          compressors: site.compressors.map((c) =>
            c.siteTagList.length > 0 ? analyzeCompressor(c, infra) : c,
          ),
        };
        return updatedSite;
      }),
    }));
  },
}));
