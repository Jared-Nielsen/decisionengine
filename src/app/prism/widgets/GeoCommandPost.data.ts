// Geo Command Post — compact CONUS map data.
// Reuses the satellite/facilities catalogue if present; falls back to a
// small built-in list of MPC anchors.

import { facilities as satelliteFacilities } from '../satellite/facilities.data';
import type { Facility, FacilityType } from '../satellite/types';
import { makeRng } from './prng';

export type GeoStatus = 'ok' | 'warn' | 'danger' | 'offline';

export interface GeoPin {
  id: string;
  name: string;
  type: FacilityType;
  state: string;
  lat: number;
  lng: number;
  status: GeoStatus;
  /** Headline metric shown on hover/legend (synthesized) */
  metric: string;
}

const FALLBACK: Pick<Facility, 'id' | 'name' | 'type' | 'state' | 'lat' | 'lng'>[] = [
  { id: 'fb-galveston', name: 'Galveston Bay',   type: 'refinery', state: 'TX', lat: 29.37, lng: -94.93 },
  { id: 'fb-garyville', name: 'Garyville',       type: 'refinery', state: 'LA', lat: 30.05, lng: -90.63 },
  { id: 'fb-catlettsburg', name: 'Catlettsburg', type: 'refinery', state: 'KY', lat: 38.40, lng: -82.61 },
  { id: 'fb-robinson', name: 'Robinson',         type: 'refinery', state: 'IL', lat: 39.00, lng: -87.73 },
  { id: 'fb-detroit',  name: 'Detroit',          type: 'refinery', state: 'MI', lat: 42.29, lng: -83.16 },
  { id: 'fb-canton',   name: 'Canton',           type: 'refinery', state: 'OH', lat: 40.80, lng: -81.36 },
  { id: 'fb-stpaul',   name: 'St. Paul Park',    type: 'refinery', state: 'MN', lat: 44.84, lng: -93.00 },
  { id: 'fb-lar',      name: 'Los Angeles',      type: 'refinery', state: 'CA', lat: 33.80, lng: -118.26 },
  { id: 'fb-anacortes',name: 'Anacortes',        type: 'refinery', state: 'WA', lat: 48.49, lng: -122.66 },
  { id: 'fb-mandan',   name: 'Mandan',           type: 'refinery', state: 'ND', lat: 46.83, lng: -100.91 },
  { id: 'fb-slc',      name: 'Salt Lake City',   type: 'refinery', state: 'UT', lat: 40.80, lng: -111.93 },
  { id: 'fb-elpaso',   name: 'El Paso',          type: 'refinery', state: 'TX', lat: 31.76, lng: -106.47 },
];

/** Pick a balanced set of pins for the wall map (refineries + a few hubs). */
export function buildPins(seed = 41): GeoPin[] {
  const rng = makeRng(seed);
  const source: Pick<Facility, 'id' | 'name' | 'type' | 'state' | 'lat' | 'lng'>[] =
    satelliteFacilities && satelliteFacilities.length > 0
      ? satelliteFacilities
      : (FALLBACK as Facility[]);

  // Prioritise refineries (always show), then add a sample of plants & CDPs.
  const refineries = source.filter((f) => f.type === 'refinery');
  const plants = source.filter((f) => f.type === 'plant');
  const cdps = source.filter((f) => f.type === 'cdp');

  const sampledPlants = sampleN(plants, Math.min(8, plants.length), rng);
  const sampledCdps = sampleN(cdps, Math.min(6, cdps.length), rng);

  const all = [...refineries, ...sampledPlants, ...sampledCdps];

  return all.map((f, i) => {
    const r = rng();
    let status: GeoStatus = 'ok';
    if (r < 0.08) status = 'danger';
    else if (r < 0.28) status = 'warn';
    else if (r < 0.31) status = 'offline';
    const metric =
      f.type === 'refinery'
        ? `${Math.floor(60 + rng() * 40)}% util`
        : f.type === 'plant'
        ? `${Math.floor(rng() * 950) + 50} MMcf/d`
        : `${Math.floor(rng() * 80 + 20)}% flow`;
    return {
      id: f.id ?? `pin-${i}`,
      name: f.name,
      type: f.type,
      state: f.state,
      lat: f.lat,
      lng: f.lng,
      status,
      metric,
    };
  });
}

function sampleN<T>(arr: T[], n: number, rng: () => number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  while (out.length < n && copy.length > 0) {
    const i = Math.floor(rng() * copy.length);
    out.push(copy.splice(i, 1)[0]);
  }
  return out;
}

export const STATUS_COLOR: Record<GeoStatus, string> = {
  ok: '#34d399',
  warn: '#fbbf24',
  danger: '#fb7185',
  offline: '#94a3b8',
};

export const STATUS_LABEL: Record<GeoStatus, string> = {
  ok: 'Healthy',
  warn: 'Watch',
  danger: 'Critical',
  offline: 'Offline',
};
