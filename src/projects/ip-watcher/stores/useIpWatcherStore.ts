import { create } from 'zustand';
import type { ScoredIP } from '../types';
import { rawIPs } from '../data/demoData';
import { scoreAll } from '../lib/scoring';

interface IpWatcherState {
  ips: ScoredIP[];
  initialized: boolean;
  initialize: () => void;
  quarantine: (id: string) => void;
  markReviewed: (id: string) => void;
}

export const useIpWatcherStore = create<IpWatcherState>((set) => ({
  ips: [],
  initialized: false,

  initialize: () =>
    set((s) => s.initialized ? s : { ips: scoreAll(rawIPs), initialized: true }),

  quarantine: (id) =>
    set((s) => ({
      ips: s.ips.map((ip) => ip.id === id ? { ...ip, quarantined: true } : ip),
    })),

  markReviewed: (id) =>
    set((s) => ({
      ips: s.ips.map((ip) =>
        ip.id === id ? { ...ip, reviewedAt: new Date().toISOString() } : ip,
      ),
    })),
}));
