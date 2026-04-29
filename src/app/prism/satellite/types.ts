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
