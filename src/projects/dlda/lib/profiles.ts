import type { OptimizationProfile, OptimizationProfileConfig } from '../types';

export const DEFAULT_PROFILES: OptimizationProfileConfig[] = [
  {
    profile: 'REGULAR_OPTIMIZED',
    label: 'Regular Optimized',
    weights: { revenue: 1, runout: 3, emptyMiles: 1, late: 2 },
    description: 'Balanced: penalizes runout risk and late deliveries equally.',
  },
  {
    profile: 'ETHANOL_OPTIMIZED_24H',
    label: 'Ethanol Optimized 24H',
    weights: { revenue: 0.8, runout: 5, emptyMiles: 1.5, late: 3 },
    description: 'Maximizes runout avoidance for ethanol-heavy dispatch windows.',
  },
  {
    profile: 'REVENUE_MAXIMIZED',
    label: 'Revenue Maximized',
    weights: { revenue: 2, runout: 1, emptyMiles: 0.5, late: 1 },
    description: 'Maximizes gross revenue; accepts higher runout risk.',
  },
];

export function getProfile(profile: OptimizationProfile): OptimizationProfileConfig {
  return DEFAULT_PROFILES.find((p) => p.profile === profile) ?? DEFAULT_PROFILES[0];
}
