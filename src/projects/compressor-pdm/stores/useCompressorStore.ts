import { create } from 'zustand';
import { buildDemoDataset } from '../data/demoData';
import { loadDataset, saveDataset, clearDataset, type PersistedDataset } from '../lib/persistence';
import { COMPRESSOR_TEMPLATES } from '../data/compressorTemplates';
import type { Alert, Compressor, SensorKind, Station } from '../types';

/**
 * Cheap structural check that a persisted dataset is shape-compatible with
 * the current code. If anything is missing we drop it and rebuild from demo.
 */
function isUsableDataset(d: PersistedDataset | undefined): d is PersistedDataset {
  if (!d?.compressors || !d.stations || !d.alerts) return false;
  return d.compressors.every(
    (c) =>
      c &&
      typeof c.frame === 'string' &&
      COMPRESSOR_TEMPLATES[c.frame] &&
      Array.isArray(c.monitoredFailureModes) &&
      c.sensors &&
      typeof c.sensors === 'object'
  );
}

interface State {
  loaded: boolean;
  stations: Station[];
  compressors: Compressor[];
  alerts: Alert[];
  selectedStationId?: string;
  selectedCompressorId?: string;

  initialize: () => Promise<void>;
  loadDemo: () => Promise<void>;
  reset: () => Promise<void>;

  selectStation: (id: string | undefined) => void;
  selectCompressor: (id: string | undefined) => void;

  addAlert: (a: Alert) => void;
  ackAlert: (id: string) => void;
  clearAcked: () => void;

  importJson: (raw: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  exportJson: () => string;
  exportCsv: (compressorId: string, sensor: SensorKind) => string;
}

export const useCompressorStore = create<State>((set, get) => ({
  loaded: false,
  stations: [],
  compressors: [],
  alerts: [],

  async initialize() {
    if (get().loaded) return;
    const persisted = await loadDataset();
    if (persisted && isUsableDataset(persisted)) {
      set({
        stations: persisted.stations,
        compressors: persisted.compressors,
        alerts: persisted.alerts,
        selectedStationId: persisted.stations[0]?.id,
        selectedCompressorId: persisted.compressors[0]?.id,
        loaded: true,
      });
      return;
    }
    const demo = buildDemoDataset();
    set({
      ...demo,
      selectedStationId: demo.stations[0]?.id,
      selectedCompressorId: demo.compressors[0]?.id,
      loaded: true,
    });
    await saveDataset(demo);
  },

  async loadDemo() {
    const demo = buildDemoDataset();
    set({
      ...demo,
      selectedStationId: demo.stations[0]?.id,
      selectedCompressorId: demo.compressors[0]?.id,
      loaded: true,
    });
    await saveDataset(demo);
  },

  async reset() {
    await clearDataset();
    await get().loadDemo();
  },

  selectStation(id) {
    set({ selectedStationId: id });
  },
  selectCompressor(id) {
    set({ selectedCompressorId: id });
  },

  addAlert(a) {
    set({ alerts: [a, ...get().alerts].slice(0, 200) });
    void saveDataset({ stations: get().stations, compressors: get().compressors, alerts: get().alerts });
  },

  ackAlert(id) {
    set({
      alerts: get().alerts.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)),
    });
    void saveDataset({ stations: get().stations, compressors: get().compressors, alerts: get().alerts });
  },

  clearAcked() {
    set({ alerts: get().alerts.filter((a) => !a.acknowledged) });
    void saveDataset({ stations: get().stations, compressors: get().compressors, alerts: get().alerts });
  },

  async importJson(raw) {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.stations) || !Array.isArray(parsed.compressors)) {
        return { ok: false, error: 'Missing stations[] or compressors[]' };
      }
      const next = {
        stations: parsed.stations as Station[],
        compressors: parsed.compressors as Compressor[],
        alerts: (parsed.alerts as Alert[]) ?? [],
      };
      set({
        ...next,
        selectedStationId: next.stations[0]?.id,
        selectedCompressorId: next.compressors[0]?.id,
        loaded: true,
      });
      await saveDataset(next);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  },

  exportJson() {
    const { stations, compressors, alerts } = get();
    return JSON.stringify({ stations, compressors, alerts }, null, 2);
  },

  exportCsv(compressorId, sensor) {
    const c = get().compressors.find((x) => x.id === compressorId);
    const s = c?.sensors[sensor];
    if (!s) return 'timestamp,value\n';
    const rows = s.history.map((r) => `${new Date(r.t).toISOString()},${r.value}`);
    return ['timestamp,value', ...rows].join('\n');
  },
}));
