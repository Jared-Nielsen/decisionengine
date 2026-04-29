// Shared location selector for cross-cutting wall widgets.
// `enterprise` is the aggregate-of-all-sites default; the rest map 1:1 to
// the satellite Region enum so widgets can filter facilities cleanly.

import type { Region } from '../satellite/types';

export type LocationId =
  | 'enterprise'
  | 'gulf-coast'
  | 'midwest'
  | 'mid-continent'
  | 'west-coast'
  | 'northeast';

export interface LocationDescriptor {
  id: LocationId;
  label: string;
  /** Short description used in subtitles */
  blurb: string;
  /** Headline-grade nameplate string for the Mission Control subtitle */
  nameplate: string;
  /** Approx site count surfaced in the subtitle */
  sites: number;
  /** Region key (null for the aggregate `enterprise` view) */
  region: Region | null;
}

export const LOCATIONS: LocationDescriptor[] = [
  {
    id: 'enterprise',
    label: 'Enterprise',
    blurb: 'Aggregate of all 96 sites',
    nameplate: '2.9 MMbpd nameplate',
    sites: 96,
    region: null,
  },
  {
    id: 'gulf-coast',
    label: 'Gulf Coast',
    blurb: 'Galveston Bay · Garyville · El Paso · Martinez',
    nameplate: '1.4 MMbpd nameplate',
    sites: 23,
    region: 'gulf-coast',
  },
  {
    id: 'midwest',
    label: 'Midwest',
    blurb: 'Catlettsburg · Robinson · Detroit · Canton · St. Paul Park',
    nameplate: '891 kbpd nameplate',
    sites: 31,
    region: 'midwest',
  },
  {
    id: 'mid-continent',
    label: 'Mid-Continent',
    blurb: 'Cushing-area + Permian midstream',
    nameplate: '0.18 MMbpd refining + Permian gas',
    sites: 8,
    region: 'mid-continent',
  },
  {
    id: 'west-coast',
    label: 'West Coast',
    blurb: 'Los Angeles · Carson / Wilmington complex',
    nameplate: '365 kbpd nameplate',
    sites: 10,
    region: 'west-coast',
  },
  {
    id: 'northeast',
    label: 'Northeast',
    blurb: 'Marcellus / Utica midstream',
    nameplate: 'Gas processing & NGL takeaway',
    sites: 17,
    region: 'northeast',
  },
];

const LOCATION_BY_ID: Record<LocationId, LocationDescriptor> = LOCATIONS.reduce(
  (acc, l) => {
    acc[l.id] = l;
    return acc;
  },
  {} as Record<LocationId, LocationDescriptor>,
);

export function getLocation(id: LocationId): LocationDescriptor {
  return LOCATION_BY_ID[id];
}

/** Tiny stable hash so each location seeds the PRNG to a visibly different shape. */
export function hashLocation(id: LocationId): number {
  let h = 2166136261 >>> 0; // FNV-ish
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/** Per-location seed combining a widget base seed with the location hash. */
export function locationSeed(baseSeed: number, id: LocationId): number {
  return (baseSeed ^ hashLocation(id)) >>> 0;
}
