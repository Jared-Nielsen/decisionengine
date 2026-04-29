export type FacilityType =
  | 'refinery'
  | 'plant'
  | 'ctb'
  | 'cdp'
  | 'port'
  | 'dock'
  | 'truck-unload'
  | 'rail-unload';

export type Region =
  | 'midwest'
  | 'gulf-coast'
  | 'mid-continent'
  | 'west-coast'
  | 'northeast';

export interface Facility {
  id: string;
  name: string;
  type: FacilityType;
  lat: number;
  lng: number;
  state: string;
  region: Region;
  capacity?: string;
  notes?: string;
}

export type ProductType = 'crude' | 'products' | 'ngl' | 'gas';

export interface Pipeline {
  id: string;
  name: string;
  fromId: string;
  toId: string;
  bidirectional: boolean;
  capacityBpd?: number;
  capacityMmcfd?: number;
  productType: ProductType;
  operator: string;
  /** Intermediate [lat, lng] vertices for accurate route rendering. Ordered from→to. */
  waypoints?: [number, number][];
  notes?: string;
}

export interface DiversionPath {
  rank: 1 | 2 | 3;
  targetId: string;
  routeIds: string[];
  hops: number;
  via: 'pipeline' | 'estimated';
  recoveryFactor: number;
  recoveredUsdPerDay: number;
}

export interface CurtailmentScenario {
  offlineId: string;
  downtimeDays: number;
  grossLossPerDay: number;
  netExposurePerDay: number;
  cumulativeUsd: number;
  paths: DiversionPath[];
}
