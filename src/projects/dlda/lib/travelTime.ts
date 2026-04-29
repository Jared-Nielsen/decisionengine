import type { TravelTimeEntry } from '../types';

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function buildLocationMap(
  sites: { siteId: string; lat: number; lng: number }[],
  terminals: { terminalId: string; lat: number; lng: number }[]
): Map<string, { lat: number; lng: number }> {
  const map = new Map<string, { lat: number; lng: number }>();
  for (const s of sites) map.set(s.siteId, { lat: s.lat, lng: s.lng });
  for (const t of terminals) map.set(t.terminalId, { lat: t.lat, lng: t.lng });
  return map;
}

export function getTravelTime(
  fromId: string,
  toId: string,
  departHour: number,
  matrix: TravelTimeEntry[],
  locationMap: Map<string, { lat: number; lng: number }>
): { minutes: number; miles: number } {
  if (fromId === toId) return { minutes: 0, miles: 0 };

  const candidates = matrix.filter((e) => e.from === fromId && e.to === toId);
  if (candidates.length > 0) {
    const best = candidates.reduce((prev, curr) =>
      Math.abs(curr.departHour - departHour) < Math.abs(prev.departHour - departHour) ? curr : prev
    );
    return { minutes: best.minutes, miles: best.miles };
  }

  // Fallback: haversine at 50 mph average
  const from = locationMap.get(fromId);
  const to = locationMap.get(toId);
  if (!from || !to) return { minutes: 60, miles: 50 };
  const km = haversineKm(from.lat, from.lng, to.lat, to.lng);
  const miles = km * 0.621371;
  const minutes = (miles / 50) * 60;
  return { minutes: Math.round(minutes), miles: Math.round(miles * 10) / 10 };
}
