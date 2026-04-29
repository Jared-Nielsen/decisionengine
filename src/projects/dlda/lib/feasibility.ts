import type {
  Order, Driver, DriverSchedule, Tractor, Trailer,
  Site, Terminal, TravelTimeEntry, ServiceTimeEntry, FeasibilityEdge, ProductClass,
} from '../types';
import { getTravelTime, buildLocationMap } from './travelTime';

function inferProductClass(productCode: string): ProductClass {
  const code = productCode.toUpperCase();
  if (code.includes('CRUDE')) return 'crude';
  if (code.includes('JET')) return 'jet';
  if (code.includes('ETHANOL') || code.includes('E85')) return 'ethanol';
  if (code.includes('ASPHALT')) return 'specialty';
  return 'fuel';
}

function trailerCompatible(trailer: Trailer, neededClasses: ProductClass[]): boolean {
  if (trailer.dedicatedProduct) {
    return neededClasses.every((c) => c === trailer.dedicatedProduct);
  }
  return neededClasses.every((needed) =>
    trailer.compartments.some((comp) => comp.productCompat.includes(needed))
  );
}

export function buildFeasibilityEdges(params: {
  orders: Order[];
  drivers: Driver[];
  schedules: DriverSchedule[];
  tractors: Tractor[];
  trailers: Trailer[];
  sites: Map<string, Site>;
  terminals: Map<string, Terminal>;
  travelMatrix: TravelTimeEntry[];
  serviceTimes: ServiceTimeEntry[];
  planningWindow: { start: string; end: string };
  date: string;
}): FeasibilityEdge[] {
  const { orders, drivers, schedules, tractors, trailers, sites, terminals, travelMatrix, serviceTimes, date } = params;
  const edges: FeasibilityEdge[] = [];
  const locationMap = buildLocationMap(
    [...params.sites.values()].map((s) => ({ siteId: s.siteId, lat: s.lat, lng: s.lng })),
    [...params.terminals.values()].map((t) => ({ terminalId: t.terminalId, lat: t.lat, lng: t.lng }))
  );
  const availableTractors = tractors.filter((t) => t.available && t.inService);
  const availableTrailers = trailers.filter((t) => t.available && t.inService);

  for (const order of orders) {
    if (order.status !== 'available') continue;
    const terminal = terminals.get(order.pickupTerminal);
    if (!terminal) continue;

    const orderClasses: ProductClass[] = [
      ...new Set(order.deliveries.flatMap((d) => d.products.map((p) => inferProductClass(p.code)))),
    ];

    for (const driver of drivers) {
      if (driver.status !== 'active') continue;

      const schedule = schedules.find((s) => s.driverId === driver.driverId && s.date === date);

      if (!schedule?.onDuty) {
        edges.push({
          orderId: order.orderId, driverId: driver.driverId, tractorId: '', trailerId: '',
          feasible: false, violations: ['driver_off_duty'],
          estimatedStartTime: schedule?.shiftStart ?? '', estimatedEndTime: '',
          estimatedMiles: 0, estimatedDurationMin: 0,
        });
        continue;
      }

      const missingTermCerts = terminal.requiredCertifications.filter((c) => !driver.certifications.includes(c));
      if (missingTermCerts.length > 0) {
        edges.push({
          orderId: order.orderId, driverId: driver.driverId, tractorId: '', trailerId: '',
          feasible: false, violations: ['missing_cert_terminal'],
          estimatedStartTime: schedule.shiftStart, estimatedEndTime: '',
          estimatedMiles: 0, estimatedDurationMin: 0,
        });
        continue;
      }

      let siteCertViolation = false;
      for (const delivery of order.deliveries) {
        const site = sites.get(delivery.siteId);
        if (site && site.requiredCertifications.some((c) => !driver.certifications.includes(c))) {
          siteCertViolation = true;
          break;
        }
      }
      if (siteCertViolation) {
        edges.push({
          orderId: order.orderId, driverId: driver.driverId, tractorId: '', trailerId: '',
          feasible: false, violations: ['missing_cert_site'],
          estimatedStartTime: schedule.shiftStart, estimatedEndTime: '',
          estimatedMiles: 0, estimatedDurationMin: 0,
        });
        continue;
      }

      // Find a compatible trailer
      const compatTrailer = availableTrailers.find((tr) => trailerCompatible(tr, orderClasses));
      if (!compatTrailer) {
        edges.push({
          orderId: order.orderId, driverId: driver.driverId, tractorId: '', trailerId: '',
          feasible: false, violations: ['trailer_incompatible'],
          estimatedStartTime: schedule.shiftStart, estimatedEndTime: '',
          estimatedMiles: 0, estimatedDurationMin: 0,
        });
        continue;
      }

      const tractor = availableTractors[0];
      if (!tractor) {
        edges.push({
          orderId: order.orderId, driverId: driver.driverId, tractorId: '', trailerId: '',
          feasible: false, violations: ['no_trailer'],
          estimatedStartTime: schedule.shiftStart, estimatedEndTime: '',
          estimatedMiles: 0, estimatedDurationMin: 0,
        });
        continue;
      }

      const departHour = new Date(schedule.shiftStart).getHours();
      const deadhead = getTravelTime(driver.homeDepot, order.pickupTerminal, departHour, travelMatrix, locationMap);
      const loadSvc = serviceTimes.find((st) => st.locationId === order.pickupTerminal);
      let totalMin = 15 + deadhead.minutes + (loadSvc?.minutes ?? 25);
      let totalMiles = deadhead.miles;
      let prevId = order.pickupTerminal;

      for (const delivery of order.deliveries) {
        const drive = getTravelTime(prevId, delivery.siteId, departHour, travelMatrix, locationMap);
        const unloadSvc = serviceTimes.find((st) => st.locationId === delivery.siteId);
        totalMin += drive.minutes + (unloadSvc?.minutes ?? 20);
        totalMiles += drive.miles;
        prevId = delivery.siteId;
      }

      if (totalMin > driver.hos.remainingDutyMin) {
        edges.push({
          orderId: order.orderId, driverId: driver.driverId,
          tractorId: tractor.tractorId, trailerId: compatTrailer.trailerId,
          feasible: false, violations: ['hos_exceeded'],
          estimatedStartTime: schedule.shiftStart, estimatedEndTime: '',
          estimatedMiles: totalMiles, estimatedDurationMin: totalMin,
        });
        continue;
      }

      const shiftStartMs = new Date(schedule.shiftStart).getTime();
      const estEndMs = shiftStartMs + totalMin * 60_000;
      const latestWindowMs = Math.min(...order.deliveries.map((d) => new Date(d.window.latest).getTime()));

      if (estEndMs > latestWindowMs) {
        edges.push({
          orderId: order.orderId, driverId: driver.driverId,
          tractorId: tractor.tractorId, trailerId: compatTrailer.trailerId,
          feasible: false, violations: ['window_too_tight'],
          estimatedStartTime: schedule.shiftStart,
          estimatedEndTime: new Date(estEndMs).toISOString(),
          estimatedMiles: totalMiles, estimatedDurationMin: totalMin,
        });
        continue;
      }

      edges.push({
        orderId: order.orderId, driverId: driver.driverId,
        tractorId: tractor.tractorId, trailerId: compatTrailer.trailerId,
        feasible: true, violations: [],
        estimatedStartTime: schedule.shiftStart,
        estimatedEndTime: new Date(estEndMs).toISOString(),
        estimatedMiles: totalMiles, estimatedDurationMin: totalMin,
      });
    }
  }

  return edges;
}
