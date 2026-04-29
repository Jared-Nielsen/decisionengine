import {
  Anchor,
  Beaker,
  Database,
  Factory,
  type LucideIcon,
  Ship,
  Train,
  Truck,
  Warehouse,
} from 'lucide-react';
import type { FacilityType, Region } from './types';

export interface LayerSpec {
  id: FacilityType;
  label: string;
  /** Hex color. Used for marker fill + legend swatch. */
  color: string;
  icon: LucideIcon;
  /** Default visibility on first paint. */
  defaultVisible: boolean;
}

export const LAYERS: LayerSpec[] = [
  { id: 'refinery',     label: 'Refineries',          color: '#fbbf24', icon: Factory,    defaultVisible: true  },
  { id: 'plant',        label: 'Plants',              color: '#22d3ee', icon: Beaker,     defaultVisible: true  },
  { id: 'ctb',          label: 'Central Tank Battery',color: '#a78bfa', icon: Database,   defaultVisible: false },
  { id: 'cdp',          label: 'Crude Delivery Point',color: '#34d399', icon: Warehouse,  defaultVisible: true  },
  { id: 'port',         label: 'Ports',               color: '#60a5fa', icon: Anchor,     defaultVisible: true  },
  { id: 'dock',         label: 'Docks',               color: '#38bdf8', icon: Ship,       defaultVisible: true  },
  { id: 'truck-unload', label: 'Truck Unload',        color: '#f472b6', icon: Truck,      defaultVisible: false },
  { id: 'rail-unload',  label: 'Rail Unload',         color: '#fb923c', icon: Train,      defaultVisible: false },
];

export const LAYER_BY_TYPE: Record<FacilityType, LayerSpec> = Object.fromEntries(
  LAYERS.map((l) => [l.id, l]),
) as Record<FacilityType, LayerSpec>;

export interface RegionPreset {
  id: string;
  label: string;
  /** Leaflet bounds: [[swLat, swLng], [neLat, neLng]] */
  bounds: [[number, number], [number, number]];
}

// Tight bounds chosen to frame each region's MPC/MPLX footprint with a little padding.
export const REGION_PRESETS: RegionPreset[] = [
  { id: 'national',      label: 'National (CONUS)', bounds: [[24.5, -125.0], [49.5,  -66.5]] },
  { id: 'gulf-coast',    label: 'Gulf Coast',       bounds: [[27.0, -98.5],  [32.5,  -88.0]] },
  { id: 'midwest',       label: 'Midwest',          bounds: [[36.5, -92.0],  [44.5,  -80.0]] },
  { id: 'mid-continent', label: 'Mid-Continent',    bounds: [[31.5, -104.5], [40.0,  -91.0]] },
  { id: 'bakken',        label: 'Bakken / ND',      bounds: [[45.5, -105.0], [49.5,  -96.5]] },
  { id: 'west-coast',    label: 'West Coast',       bounds: [[32.5, -125.0], [49.0, -116.0]] },
  { id: 'northeast',     label: 'Northeast / Marcellus', bounds: [[37.5, -83.5], [42.5,  -74.5]] },
];
