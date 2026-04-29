import { create } from 'zustand';
import type { ForecastedAsset, ForecastResult } from '../types';
import { demoAssets } from '../data/demoData';
import { forecastAssets, buildForecast } from '../lib/forecasting';

interface AssetLifecycleState {
  forecasted: ForecastedAsset[];
  forecast: ForecastResult | null;
  initialized: boolean;
  budgetThreshold: number;
  initialize: () => void;
  setBudgetThreshold: (threshold: number) => void;
}

export const useAssetLifecycleStore = create<AssetLifecycleState>((set) => ({
  forecasted: [],
  forecast: null,
  initialized: false,
  budgetThreshold: 500_000,

  initialize: () =>
    set((s) => {
      if (s.initialized) return s;
      const forecasted = forecastAssets(demoAssets);
      const forecast = buildForecast(forecasted);
      return { forecasted, forecast, initialized: true };
    }),

  setBudgetThreshold: (threshold) => set({ budgetThreshold: threshold }),
}));
