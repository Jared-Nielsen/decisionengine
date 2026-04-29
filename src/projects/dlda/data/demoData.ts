import type {
  Driver, DriverSchedule, Tractor, Trailer, Site, Terminal,
  TankInventory, Product, Order, TravelTimeEntry, ServiceTimeEntry,
  OverflowCarrier, ProductClass,
} from '../types';
import { DEFAULT_PROFILES } from '../lib/profiles';
export { DEFAULT_PROFILES };

export interface DemoDLDADataset {
  drivers: Driver[];
  driverSchedules: DriverSchedule[];
  tractors: Tractor[];
  trailers: Trailer[];
  sites: Site[];
  terminals: Terminal[];
  tankInventories: TankInventory[];
  products: Product[];
  orders: Order[];
  travelTimeMatrix: TravelTimeEntry[];
  serviceTimes: ServiceTimeEntry[];
  overflowCarriers: OverflowCarrier[];
}

// ─── Reference timestamp: 2026-04-28T06:00:00Z ───────────────────────────────
const NOW_MS = new Date('2026-04-28T06:00:00.000Z').getTime();
const TODAY = '2026-04-28';

function iso(offsetHours: number): string {
  return new Date(NOW_MS + offsetHours * 3_600_000).toISOString();
}

// ─── Internal haversine (km) ──────────────────────────────────────────────────
function hvKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface LocPoint { id: string; lat: number; lng: number }

function genTravelMatrix(locs: LocPoint[]): TravelTimeEntry[] {
  const entries: TravelTimeEntry[] = [];
  // time-of-day multipliers: midnight=0.9, morning=1.1, midday=1.2, evening=1.1
  const mult: Record<number, number> = { 0: 0.9, 6: 1.1, 12: 1.2, 18: 1.1 };
  for (const from of locs) {
    for (const to of locs) {
      if (from.id === to.id) continue;
      const km = hvKm(from.lat, from.lng, to.lat, to.lng);
      const miles = km * 0.621371;
      for (const [h, m] of Object.entries(mult)) {
        const dh = Number(h);
        const minutes = Math.max(5, Math.round((miles / 50) * 60 * m));
        entries.push({ from: from.id, to: to.id, departHour: dh, minutes, miles: Math.round(miles * 10) / 10 });
      }
    }
  }
  return entries;
}

// ─── Products ─────────────────────────────────────────────────────────────────
const PRODUCTS: Product[] = [
  { productCode: 'ULSD',        name: 'Ultra-Low Sulfur Diesel', class: 'fuel',      dotName: 'Diesel Fuel',    weightPerGallon: 7.1  },
  { productCode: 'REG87',       name: 'Regular 87 Octane',       class: 'fuel',      dotName: 'Gasoline',       weightPerGallon: 6.15 },
  { productCode: 'MID89',       name: 'Midgrade 89 Octane',      class: 'fuel',      dotName: 'Gasoline',       weightPerGallon: 6.15 },
  { productCode: 'PREM91',      name: 'Premium 91 Octane',       class: 'fuel',      dotName: 'Gasoline',       weightPerGallon: 6.15 },
  { productCode: 'CRUDE_SWEET', name: 'Sweet Crude Oil',         class: 'crude',     dotName: 'Petroleum Crude',weightPerGallon: 7.3  },
  { productCode: 'ETHANOL_E85', name: 'Ethanol E85 Blend',       class: 'ethanol',   dotName: 'Denatured Ethanol', weightPerGallon: 6.59 },
  { productCode: 'JET_A',       name: 'Jet-A Turbine Fuel',      class: 'jet',       dotName: 'Kerosene',       weightPerGallon: 6.72 },
  { productCode: 'ASPHALT',     name: 'Asphalt Base',            class: 'specialty', dotName: 'Asphalt',        weightPerGallon: 8.5  },
];

// ─── Terminals ────────────────────────────────────────────────────────────────
const TERMINALS: Terminal[] = [
  { terminalId: 'TERM_MIDLAND', name: 'Midland Terminal',  address: '4500 Industrial Blvd, Midland TX',   lat: 31.9974, lng: -102.0779, region: 'NORTH', operatingHours: { open: '05:00', close: '23:00' }, requiredCertifications: ['TERM_CARD'], availableProducts: ['fuel','ethanol'] },
  { terminalId: 'TERM_ODESSA',  name: 'Odessa Hub',        address: '800 Refinery Rd, Odessa TX',         lat: 31.8457, lng: -102.3676, region: 'NORTH', operatingHours: { open: '05:00', close: '23:00' }, requiredCertifications: ['TERM_CARD'], availableProducts: ['fuel','crude','ethanol'] },
  { terminalId: 'TERM_ANDREWS', name: 'Andrews Loading',   address: '1200 Loading Way, Andrews TX',       lat: 32.3182, lng: -102.5524, region: 'NORTH', operatingHours: { open: '06:00', close: '22:00' }, requiredCertifications: [],             availableProducts: ['fuel'] },
  { terminalId: 'TERM_KERMIT',  name: 'Kermit Depot',      address: '500 Depot St, Kermit TX',            lat: 31.8457, lng: -103.0938, region: 'SOUTH', operatingHours: { open: '06:00', close: '22:00' }, requiredCertifications: ['TERM_CARD'], availableProducts: ['fuel','crude'] },
  { terminalId: 'TERM_CRANE',   name: 'Crane Terminal',    address: '300 Terminal Ave, Crane TX',         lat: 31.3985, lng: -102.3530, region: 'SOUTH', operatingHours: { open: '05:00', close: '23:00' }, requiredCertifications: ['TERM_CARD'], availableProducts: ['fuel','crude','jet','specialty'] },
];

// ─── Sites ────────────────────────────────────────────────────────────────────
const SITES: Site[] = [
  // North region
  { siteId:'SITE_N01', name:'Midland West Fuel',      address:'4812 W Loop 250, Midland TX',          lat:32.0134, lng:-102.1500, region:'NORTH', fleet:'FLEET_A', operatingHours:{open:'06:00',close:'22:00'}, allowedProducts:['fuel','ethanol'],          requiredCertifications:[],             inventoryControl:'fleet' },
  { siteId:'SITE_N02', name:'Greenwood Gas',           address:'1450 Greenwood Ave, Midland TX',       lat:32.1234, lng:-102.2341, region:'NORTH', fleet:'FLEET_A', operatingHours:{open:'05:00',close:'23:00'}, allowedProducts:['fuel'],                    requiredCertifications:[],             inventoryControl:'fleet' },
  { siteId:'SITE_N03', name:'Odessa Industrial Fuel',  address:'2200 Industrial Blvd, Odessa TX',      lat:31.8012, lng:-102.4123, region:'NORTH', fleet:'FLEET_A', operatingHours:{open:'06:00',close:'22:00'}, allowedProducts:['fuel','crude'],            requiredCertifications:['SITE_HAZMAT'],inventoryControl:'3pl'   },
  { siteId:'SITE_N04', name:'Stanton Fuel Depot',      address:'901 Commerce St, Stanton TX',          lat:32.1345, lng:-101.7891, region:'NORTH', fleet:'FLEET_A', operatingHours:{open:'06:00',close:'20:00'}, allowedProducts:['fuel'],                    requiredCertifications:[],             inventoryControl:'fleet' },
  { siteId:'SITE_N05', name:'Big Spring Truck Stop',   address:'4500 Hwy 87, Big Spring TX',           lat:32.2500, lng:-101.4789, region:'NORTH', fleet:'FLEET_A', operatingHours:{open:'00:00',close:'23:59'}, allowedProducts:['fuel','ethanol'],          requiredCertifications:[],             inventoryControl:'3pl'   },
  { siteId:'SITE_N06', name:'Andrews Farm Supply',     address:'600 N Main, Andrews TX',               lat:32.3456, lng:-102.5678, region:'NORTH', fleet:'FLEET_A', operatingHours:{open:'07:00',close:'19:00'}, allowedProducts:['fuel'],                    requiredCertifications:[],             inventoryControl:'fleet' },
  { siteId:'SITE_N07', name:'Midland Airport Fuel',    address:'9000 Airport Rd, Midland TX',          lat:31.9456, lng:-102.1789, region:'NORTH', fleet:'FLEET_A', operatingHours:{open:'05:00',close:'23:00'}, allowedProducts:['jet'],                     requiredCertifications:['TERM_CARD'],  inventoryControl:'fleet' },
  { siteId:'SITE_N08', name:'Goldsmith Gas Station',   address:'Hwy 158, Goldsmith TX',                lat:31.9789, lng:-102.6123, region:'NORTH', fleet:'FLEET_A', operatingHours:{open:'06:00',close:'21:00'}, allowedProducts:['fuel'],                    requiredCertifications:[],             inventoryControl:'fleet' },
  { siteId:'SITE_N09', name:'Penwell Energy Center',   address:'Interstate 20, Penwell TX',            lat:31.7123, lng:-102.5789, region:'NORTH', fleet:'FLEET_B', operatingHours:{open:'06:00',close:'22:00'}, allowedProducts:['fuel','crude'],            requiredCertifications:['SITE_HAZMAT'],inventoryControl:'3pl'   },
  { siteId:'SITE_N10', name:'Gardendale Fueling',      address:'FM 868, Gardendale TX',                lat:32.0789, lng:-102.3456, region:'NORTH', fleet:'FLEET_A', operatingHours:{open:'06:00',close:'20:00'}, allowedProducts:['fuel'],                    requiredCertifications:[],             inventoryControl:'fleet' },
  // South region
  { siteId:'SITE_S01', name:'Crane Industrial Park',   address:'1200 N Crane Ave, Crane TX',           lat:31.4234, lng:-102.3789, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'06:00',close:'22:00'}, allowedProducts:['fuel','crude','specialty'], requiredCertifications:['SITE_HAZMAT'],inventoryControl:'fleet' },
  { siteId:'SITE_S02', name:'Kermit Gas Stop',         address:'500 S Poplar St, Kermit TX',           lat:31.8789, lng:-103.1023, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'05:00',close:'23:00'}, allowedProducts:['fuel'],                    requiredCertifications:[],             inventoryControl:'fleet' },
  { siteId:'SITE_S03', name:'Monahans Truck Fuel',     address:'2200 S Stockton Ave, Monahans TX',     lat:31.5912, lng:-102.8934, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'06:00',close:'22:00'}, allowedProducts:['fuel','ethanol'],          requiredCertifications:[],             inventoryControl:'3pl'   },
  { siteId:'SITE_S04', name:'Wickett Midstream',       address:'Hwy 80, Wickett TX',                   lat:31.5678, lng:-103.0123, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'06:00',close:'20:00'}, allowedProducts:['fuel','crude'],            requiredCertifications:['SITE_HAZMAT'],inventoryControl:'fleet' },
  { siteId:'SITE_S05', name:'Fort Stockton Bulk',      address:'3400 E Dickinson Blvd, Ft Stockton TX',lat:30.8912, lng:-102.8789, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'05:00',close:'23:00'}, allowedProducts:['fuel'],                    requiredCertifications:[],             inventoryControl:'3pl'   },
  { siteId:'SITE_S06', name:'Pecos Valley Fuel',       address:'1800 S Cedar St, Pecos TX',            lat:31.4456, lng:-103.5034, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'06:00',close:'22:00'}, allowedProducts:['fuel','crude'],            requiredCertifications:[],             inventoryControl:'fleet' },
  { siteId:'SITE_S07', name:'Balmorhea Tank Farm',     address:'Hwy 17, Balmorhea TX',                 lat:30.9789, lng:-103.7234, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'07:00',close:'19:00'}, allowedProducts:['crude'],                   requiredCertifications:['SITE_HAZMAT'],inventoryControl:'fleet' },
  { siteId:'SITE_S08', name:'Pyote Fueling Station',   address:'FM 1776, Pyote TX',                    lat:31.5234, lng:-103.1345, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'06:00',close:'21:00'}, allowedProducts:['fuel'],                    requiredCertifications:[],             inventoryControl:'3pl'   },
  { siteId:'SITE_S09', name:'Mentone Crude Terminal',  address:'Hwy 302, Mentone TX',                  lat:31.7012, lng:-103.5678, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'06:00',close:'22:00'}, allowedProducts:['crude'],                   requiredCertifications:['SITE_HAZMAT'],inventoryControl:'fleet' },
  { siteId:'SITE_S10', name:'Toyah Energy Hub',        address:'Hwy 290, Toyah TX',                    lat:31.3456, lng:-103.8012, region:'SOUTH', fleet:'FLEET_B', operatingHours:{open:'06:00',close:'20:00'}, allowedProducts:['fuel','specialty'],        requiredCertifications:[],             inventoryControl:'fleet' },
];

// ─── Tank inventories (subset of sites with tracked tanks) ───────────────────
function makeTank(tankId: string, siteId: string, product: ProductClass, capG: number, curPct: number, dailyG: number, defaultTerm: string): TankInventory {
  const curG = Math.round(capG * curPct);
  const minG = Math.round(capG * 0.10);
  const maxG = Math.round(capG * 0.95);
  const hoursToRetain = ((curG - minG) / dailyG) * 24;
  const hoursToRunout = (curG / dailyG) * 24;
  return { tankId, siteId, product, capacityGallons: capG, currentGallons: curG, minGallons: minG, maxGallons: maxG, dailyUsageGallons: dailyG, retainTimestamp: iso(hoursToRetain), runoutTimestamp: iso(hoursToRunout), defaultTerminal: defaultTerm };
}

const TANK_INVENTORIES: TankInventory[] = [
  // Urgent — low stock
  makeTank('TNK_N01_ULSD',   'SITE_N01', 'fuel',      12000, 0.13, 1800, 'TERM_MIDLAND'),
  makeTank('TNK_N02_REG',    'SITE_N02', 'fuel',      10000, 0.11, 1500, 'TERM_MIDLAND'),
  makeTank('TNK_S01_ULSD',   'SITE_S01', 'fuel',      15000, 0.12, 2000, 'TERM_CRANE'),
  makeTank('TNK_S02_CRUDE',  'SITE_S04', 'crude',     20000, 0.09, 2400, 'TERM_KERMIT'),
  makeTank('TNK_N09_CRUDE',  'SITE_N09', 'crude',     18000, 0.14, 2200, 'TERM_ODESSA'),
  makeTank('TNK_N03_FUEL',   'SITE_N03', 'fuel',      12000, 0.15, 1600, 'TERM_ODESSA'),
  // Normal stock
  makeTank('TNK_N04_ULSD',   'SITE_N04', 'fuel',       8000, 0.30, 900,  'TERM_MIDLAND'),
  makeTank('TNK_N05_ETH',    'SITE_N05', 'ethanol',   10000, 0.28, 1100, 'TERM_MIDLAND'),
  makeTank('TNK_N08_ULSD',   'SITE_N08', 'fuel',       9000, 0.35, 800,  'TERM_ODESSA'),
  makeTank('TNK_S03_FUEL',   'SITE_S03', 'fuel',      11000, 0.32, 1300, 'TERM_KERMIT'),
  makeTank('TNK_S05_ULSD',   'SITE_S05', 'fuel',      14000, 0.40, 1700, 'TERM_CRANE'),
  makeTank('TNK_N07_JET',    'SITE_N07', 'jet',        8000, 0.45, 700,  'TERM_CRANE'),
];

// ─── Drivers ─────────────────────────────────────────────────────────────────
const DRIVERS: Driver[] = [
  { driverId:'DRV_001', name:'Marcus Johnson',  fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_MIDLAND', hosRule:'8day_70hr', status:'active', certifications:['TERM_CARD','FUEL'],                    outOfRegionEligible:true,  hos:{remainingDriveMin:540, remainingDutyMin:660, remainingCycleMin:3600} },
  { driverId:'DRV_002', name:'Sarah Chen',      fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_MIDLAND', hosRule:'7day_60hr', status:'active', certifications:['TERM_CARD','FUEL','CRUDE'],            outOfRegionEligible:false, hos:{remainingDriveMin:480, remainingDutyMin:600, remainingCycleMin:3000} },
  { driverId:'DRV_003', name:'Derek Williams',  fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_ODESSA',  hosRule:'8day_70hr', status:'active', certifications:['TERM_CARD','FUEL','JET','SITE_HAZMAT'],outOfRegionEligible:true,  hos:{remainingDriveMin:600, remainingDutyMin:720, remainingCycleMin:4200} },
  { driverId:'DRV_004', name:'Lisa Martinez',   fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_ODESSA',  hosRule:'7day_60hr', status:'active', certifications:['TERM_CARD','FUEL','ETHANOL'],          outOfRegionEligible:false, hos:{remainingDriveMin:420, remainingDutyMin:540, remainingCycleMin:2400} },
  { driverId:'DRV_005', name:'Ryan Thompson',   fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_ANDREWS', hosRule:'8day_70hr', status:'active', certifications:['FUEL'],                               outOfRegionEligible:true,  hos:{remainingDriveMin:570, remainingDutyMin:690, remainingCycleMin:3900} },
  { driverId:'DRV_006', name:'Kevin Brown',     fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_MIDLAND', hosRule:'8day_70hr', status:'active', certifications:['TERM_CARD','FUEL','CRUDE','SITE_HAZMAT'],outOfRegionEligible:true, hos:{remainingDriveMin:510, remainingDutyMin:630, remainingCycleMin:3300} },
  { driverId:'DRV_007', name:'Amanda Davis',    fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_ODESSA',  hosRule:'7day_60hr', status:'active', certifications:['TERM_CARD','FUEL'],                    outOfRegionEligible:false, hos:{remainingDriveMin:390, remainingDutyMin:510, remainingCycleMin:2100} },
  { driverId:'DRV_008', name:'Robert Taylor',   fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_ANDREWS', hosRule:'8day_70hr', status:'active', certifications:['TERM_CARD','FUEL','CRUDE'],            outOfRegionEligible:true,  hos:{remainingDriveMin:450, remainingDutyMin:570, remainingCycleMin:2700} },
  { driverId:'DRV_009', name:'Jessica Wilson',  fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_MIDLAND', hosRule:'7day_60hr', status:'active', certifications:['TERM_CARD','FUEL','ETHANOL'],          outOfRegionEligible:false, hos:{remainingDriveMin:360, remainingDutyMin:480, remainingCycleMin:1800} },
  { driverId:'DRV_010', name:'Daniel Moore',    fleet:'FLEET_A', region:'NORTH', homeDepot:'TERM_ODESSA',  hosRule:'8day_70hr', status:'active', certifications:['FUEL'],                               outOfRegionEligible:true,  hos:{remainingDriveMin:600, remainingDutyMin:720, remainingCycleMin:4200} },
  { driverId:'DRV_011', name:'Carlos Garcia',   fleet:'FLEET_B', region:'SOUTH', homeDepot:'TERM_KERMIT',  hosRule:'8day_70hr', status:'active', certifications:['TERM_CARD','FUEL','CRUDE','SITE_HAZMAT'],outOfRegionEligible:true, hos:{remainingDriveMin:540, remainingDutyMin:660, remainingCycleMin:3600} },
  { driverId:'DRV_012', name:'Emily Anderson',  fleet:'FLEET_B', region:'SOUTH', homeDepot:'TERM_CRANE',   hosRule:'7day_60hr', status:'active', certifications:['TERM_CARD','FUEL','JET'],              outOfRegionEligible:false, hos:{remainingDriveMin:480, remainingDutyMin:600, remainingCycleMin:3000} },
  { driverId:'DRV_013', name:'Michael Jackson', fleet:'FLEET_B', region:'SOUTH', homeDepot:'TERM_KERMIT',  hosRule:'8day_70hr', status:'active', certifications:['TERM_CARD','FUEL','CRUDE','SITE_HAZMAT'],outOfRegionEligible:true, hos:{remainingDriveMin:600, remainingDutyMin:720, remainingCycleMin:4200} },
  { driverId:'DRV_014', name:'Ashley Harris',   fleet:'FLEET_B', region:'SOUTH', homeDepot:'TERM_CRANE',   hosRule:'7day_60hr', status:'active', certifications:['TERM_CARD','FUEL'],                    outOfRegionEligible:false, hos:{remainingDriveMin:420, remainingDutyMin:540, remainingCycleMin:2400} },
  { driverId:'DRV_015', name:'Christopher Lee', fleet:'FLEET_B', region:'SOUTH', homeDepot:'TERM_KERMIT',  hosRule:'8day_70hr', status:'inactive', certifications:['TERM_CARD','FUEL'],                  outOfRegionEligible:false, hos:{remainingDriveMin:0,   remainingDutyMin:0,   remainingCycleMin:0}    },
];

// ─── Driver schedules (2026-04-28) ───────────────────────────────────────────
const DRIVER_SCHEDULES: DriverSchedule[] = [
  // AM shift on-duty
  { driverId:'DRV_001', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:true  },
  { driverId:'DRV_002', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:true  },
  { driverId:'DRV_003', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:true  },
  { driverId:'DRV_004', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:true  },
  { driverId:'DRV_005', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:true  },
  { driverId:'DRV_006', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:true  },
  { driverId:'DRV_007', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:true  },
  { driverId:'DRV_008', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:true  },
  // PM shift on-duty
  { driverId:'DRV_011', date:TODAY, shift:'PM', shiftStart:iso(12), shiftEnd:iso(24), onDuty:true  },
  { driverId:'DRV_012', date:TODAY, shift:'PM', shiftStart:iso(12), shiftEnd:iso(24), onDuty:true  },
  { driverId:'DRV_013', date:TODAY, shift:'PM', shiftStart:iso(12), shiftEnd:iso(24), onDuty:true  },
  { driverId:'DRV_014', date:TODAY, shift:'PM', shiftStart:iso(12), shiftEnd:iso(24), onDuty:true  },
  // Off duty
  { driverId:'DRV_009', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:false },
  { driverId:'DRV_010', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:false },
  { driverId:'DRV_015', date:TODAY, shift:'AM', shiftStart:iso( 0), shiftEnd:iso(12), onDuty:false },
];

// ─── Tractors ─────────────────────────────────────────────────────────────────
const TRACTORS: Tractor[] = [
  { tractorId:'T001', fleet:'FLEET_A', homeTerminal:'TERM_MIDLAND', available:true,  inService:true,  hasPump:false, type:'SEMI',        certifications:[]           },
  { tractorId:'T002', fleet:'FLEET_A', homeTerminal:'TERM_MIDLAND', available:true,  inService:true,  hasPump:true,  type:'TANKER_SEMI', certifications:['PUMP_OUT'] },
  { tractorId:'T003', fleet:'FLEET_A', homeTerminal:'TERM_ODESSA',  available:true,  inService:true,  hasPump:false, type:'SEMI',        certifications:[]           },
  { tractorId:'T004', fleet:'FLEET_A', homeTerminal:'TERM_ODESSA',  available:true,  inService:true,  hasPump:true,  type:'TANKER_SEMI', certifications:['PUMP_OUT'] },
  { tractorId:'T005', fleet:'FLEET_A', homeTerminal:'TERM_ANDREWS', available:false, inService:false, hasPump:false, type:'SEMI',        certifications:[]           },
  { tractorId:'T006', fleet:'FLEET_B', homeTerminal:'TERM_KERMIT',  available:true,  inService:true,  hasPump:true,  type:'TANKER_SEMI', certifications:['PUMP_OUT'] },
  { tractorId:'T007', fleet:'FLEET_B', homeTerminal:'TERM_CRANE',   available:true,  inService:true,  hasPump:false, type:'SEMI',        certifications:[]           },
  { tractorId:'T008', fleet:'FLEET_B', homeTerminal:'TERM_CRANE',   available:true,  inService:true,  hasPump:true,  type:'TANKER_SEMI', certifications:['PUMP_OUT'] },
];

// ─── Trailers ─────────────────────────────────────────────────────────────────
const TRAILERS: Trailer[] = [
  // Fuel trailers
  { trailerId:'TRL001', fleet:'FLEET_A', homeTerminal:'TERM_MIDLAND', available:true,  inService:true,  vttCertified:false, compartments:[{compartmentId:'C1',capacityGallons:2800,productCompat:['fuel','ethanol']},{compartmentId:'C2',capacityGallons:2800,productCompat:['fuel','ethanol']},{compartmentId:'C3',capacityGallons:2800,productCompat:['fuel','ethanol']}] },
  { trailerId:'TRL002', fleet:'FLEET_A', homeTerminal:'TERM_MIDLAND', available:true,  inService:true,  vttCertified:false, compartments:[{compartmentId:'C1',capacityGallons:2800,productCompat:['fuel','ethanol']},{compartmentId:'C2',capacityGallons:2800,productCompat:['fuel','ethanol']},{compartmentId:'C3',capacityGallons:2800,productCompat:['fuel','ethanol']}] },
  { trailerId:'TRL003', fleet:'FLEET_A', homeTerminal:'TERM_ODESSA',  available:true,  inService:true,  vttCertified:false, compartments:[{compartmentId:'C1',capacityGallons:3000,productCompat:['fuel','ethanol']},{compartmentId:'C2',capacityGallons:3000,productCompat:['fuel','ethanol']},{compartmentId:'C3',capacityGallons:3000,productCompat:['fuel','ethanol']}] },
  { trailerId:'TRL004', fleet:'FLEET_A', homeTerminal:'TERM_ANDREWS', available:true,  inService:true,  vttCertified:false, compartments:[{compartmentId:'C1',capacityGallons:2500,productCompat:['fuel']},{compartmentId:'C2',capacityGallons:2500,productCompat:['fuel']},{compartmentId:'C3',capacityGallons:2500,productCompat:['fuel']}] },
  // Crude trailers
  { trailerId:'TRL005', fleet:'FLEET_A', homeTerminal:'TERM_ODESSA',  available:true,  inService:true,  vttCertified:true,  compartments:[{compartmentId:'C1',capacityGallons:8000,productCompat:['crude']}] },
  { trailerId:'TRL006', fleet:'FLEET_B', homeTerminal:'TERM_KERMIT',  available:true,  inService:true,  vttCertified:true,  compartments:[{compartmentId:'C1',capacityGallons:8000,productCompat:['crude']}] },
  { trailerId:'TRL007', fleet:'FLEET_B', homeTerminal:'TERM_KERMIT',  available:false, inService:false, vttCertified:true,  compartments:[{compartmentId:'C1',capacityGallons:8000,productCompat:['crude']}] },
  // Jet trailers
  { trailerId:'TRL008', fleet:'FLEET_A', homeTerminal:'TERM_CRANE',   available:true,  inService:true,  vttCertified:true,  dedicatedProduct:'jet', compartments:[{compartmentId:'C1',capacityGallons:4000,productCompat:['jet']},{compartmentId:'C2',capacityGallons:4000,productCompat:['jet']}] },
  { trailerId:'TRL009', fleet:'FLEET_B', homeTerminal:'TERM_CRANE',   available:true,  inService:true,  vttCertified:true,  dedicatedProduct:'jet', compartments:[{compartmentId:'C1',capacityGallons:4000,productCompat:['jet']},{compartmentId:'C2',capacityGallons:4000,productCompat:['jet']}] },
  // Multi-product
  { trailerId:'TRL010', fleet:'FLEET_B', homeTerminal:'TERM_CRANE',   available:true,  inService:true,  vttCertified:false, compartments:[{compartmentId:'C1',capacityGallons:2000,productCompat:['fuel']},{compartmentId:'C2',capacityGallons:2000,productCompat:['fuel','ethanol']},{compartmentId:'C3',capacityGallons:2000,productCompat:['crude']},{compartmentId:'C4',capacityGallons:2000,productCompat:['specialty']}] },
  { trailerId:'TRL011', fleet:'FLEET_B', homeTerminal:'TERM_KERMIT',  available:true,  inService:true,  vttCertified:false, compartments:[{compartmentId:'C1',capacityGallons:2500,productCompat:['fuel','ethanol']},{compartmentId:'C2',capacityGallons:2500,productCompat:['fuel']},{compartmentId:'C3',capacityGallons:2500,productCompat:['crude']},{compartmentId:'C4',capacityGallons:1500,productCompat:['specialty']}] },
  // Specialty
  { trailerId:'TRL012', fleet:'FLEET_B', homeTerminal:'TERM_CRANE',   available:true,  inService:true,  vttCertified:false, dedicatedProduct:'specialty', compartments:[{compartmentId:'C1',capacityGallons:5000,productCompat:['specialty']}] },
];

// ─── Orders ───────────────────────────────────────────────────────────────────
const ORDERS: Order[] = [
  // Urgent AM (runoutHours < 5)
  { orderId:'ORD-001', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N01',window:{earliest:iso(-1),latest:iso(3)},products:[{code:'ULSD',gallons:7500}]}],  priority:{runoutHours:2.8,retainHours:0}, freightRevenue:1450, freightCost:680,  referenceId:'REF-001', createdAt:iso(-2) },
  { orderId:'ORD-002', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N02',window:{earliest:iso(-1),latest:iso(4)},products:[{code:'REG87',gallons:6000}]}], priority:{runoutHours:3.1,retainHours:0}, freightRevenue:1180, freightCost:540,  referenceId:'REF-002', createdAt:iso(-2) },
  { orderId:'ORD-003', status:'available', pickupTerminal:'TERM_ODESSA',  deliveries:[{siteId:'SITE_N03',window:{earliest:iso(-1),latest:iso(4)},products:[{code:'ULSD',gallons:8000},{code:'CRUDE_SWEET',gallons:0}]}], priority:{runoutHours:3.5,retainHours:0}, freightRevenue:1600, freightCost:750,  referenceId:'REF-003', createdAt:iso(-3) },
  { orderId:'ORD-004', status:'available', pickupTerminal:'TERM_CRANE',   deliveries:[{siteId:'SITE_S01',window:{earliest:iso(-1),latest:iso(5)},products:[{code:'ULSD',gallons:9000}]}],  priority:{runoutHours:4.2,retainHours:1}, freightRevenue:1800, freightCost:820,  referenceId:'REF-004', createdAt:iso(-1) },
  { orderId:'ORD-005', status:'available', pickupTerminal:'TERM_ODESSA',  deliveries:[{siteId:'SITE_N09',window:{earliest:iso(-1),latest:iso(4)},products:[{code:'CRUDE_SWEET',gallons:8000}]}], priority:{runoutHours:3.8,retainHours:0}, freightRevenue:2100, freightCost:980,  referenceId:'REF-005', createdAt:iso(-2) },
  { orderId:'ORD-006', status:'available', pickupTerminal:'TERM_KERMIT',  deliveries:[{siteId:'SITE_S04',window:{earliest:iso(-1),latest:iso(3)},products:[{code:'CRUDE_SWEET',gallons:7500}]}], priority:{runoutHours:2.5,retainHours:0}, freightRevenue:2000, freightCost:920,  referenceId:'REF-006', createdAt:iso(-1) },
  { orderId:'ORD-007', status:'available', pickupTerminal:'TERM_CRANE',   deliveries:[{siteId:'SITE_N07',window:{earliest:iso(-1),latest:iso(4)},products:[{code:'JET_A',gallons:6000}]}],    priority:{runoutHours:3.0,retainHours:0}, freightRevenue:2200, freightCost:1050, referenceId:'REF-007', createdAt:iso(-2) },
  { orderId:'ORD-008', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N05',window:{earliest:iso(-1),latest:iso(5)},products:[{code:'ETHANOL_E85',gallons:7000}]}], priority:{runoutHours:4.5,retainHours:1}, freightRevenue:1350, freightCost:620,  referenceId:'REF-008', createdAt:iso(-1) },
  // Urgent multi-stop
  { orderId:'ORD-009', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N04',window:{earliest:iso(-1),latest:iso(4)},products:[{code:'REG87',gallons:4000}]},{siteId:'SITE_N06',window:{earliest:iso(-1),latest:iso(5)},products:[{code:'REG87',gallons:3500}]}], priority:{runoutHours:3.2,retainHours:0}, freightRevenue:1900, freightCost:870,  referenceId:'REF-009', createdAt:iso(-2) },
  { orderId:'ORD-010', status:'available', pickupTerminal:'TERM_ODESSA',  deliveries:[{siteId:'SITE_N08',window:{earliest:iso(-1),latest:iso(4)},products:[{code:'ULSD',gallons:6000}]},{siteId:'SITE_N10',window:{earliest:iso(-1),latest:iso(5)},products:[{code:'ULSD',gallons:4500}]}], priority:{runoutHours:4.0,retainHours:0}, freightRevenue:2100, freightCost:960,  referenceId:'REF-010', createdAt:iso(-2) },
  { orderId:'ORD-011', status:'available', pickupTerminal:'TERM_KERMIT',  deliveries:[{siteId:'SITE_S02',window:{earliest:iso(-1),latest:iso(5)},products:[{code:'ULSD',gallons:7000}]}],    priority:{runoutHours:4.8,retainHours:1}, freightRevenue:1500, freightCost:700,  referenceId:'REF-011', createdAt:iso(-1) },
  { orderId:'ORD-012', status:'available', pickupTerminal:'TERM_CRANE',   deliveries:[{siteId:'SITE_S01',window:{earliest:iso(-1),latest:iso(4)},products:[{code:'ASPHALT',gallons:5000}]}], priority:{runoutHours:3.5,retainHours:0}, freightRevenue:2400, freightCost:1100, referenceId:'REF-012', createdAt:iso(-3) },
  // Normal AM (5–12h)
  { orderId:'ORD-013', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N01',window:{earliest:iso(0),latest:iso(8)},products:[{code:'PREM91',gallons:5000}]}],   priority:{runoutHours:7.0, retainHours:2}, freightRevenue:1100, freightCost:500, referenceId:'REF-013', createdAt:iso(-1) },
  { orderId:'ORD-014', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N02',window:{earliest:iso(1),latest:iso(9)},products:[{code:'MID89',gallons:6000}]}],    priority:{runoutHours:8.5, retainHours:3}, freightRevenue:1200, freightCost:550, referenceId:'REF-014', createdAt:iso(-1) },
  { orderId:'ORD-015', status:'available', pickupTerminal:'TERM_ODESSA',  deliveries:[{siteId:'SITE_N03',window:{earliest:iso(1),latest:iso(10)},products:[{code:'ULSD',gallons:8000}]}],   priority:{runoutHours:9.0, retainHours:3}, freightRevenue:1600, freightCost:730, referenceId:'REF-015', createdAt:iso(-1) },
  { orderId:'ORD-016', status:'available', pickupTerminal:'TERM_ANDREWS', deliveries:[{siteId:'SITE_N04',window:{earliest:iso(0),latest:iso(8)},products:[{code:'REG87',gallons:7000}]}],   priority:{runoutHours:6.5, retainHours:2}, freightRevenue:1400, freightCost:640, referenceId:'REF-016', createdAt:iso(-1) },
  { orderId:'ORD-017', status:'available', pickupTerminal:'TERM_ODESSA',  deliveries:[{siteId:'SITE_N09',window:{earliest:iso(2),latest:iso(10)},products:[{code:'CRUDE_SWEET',gallons:8000}]}], priority:{runoutHours:8.0,retainHours:3}, freightRevenue:2100, freightCost:960, referenceId:'REF-017', createdAt:iso(-2) },
  { orderId:'ORD-018', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N05',window:{earliest:iso(1),latest:iso(9)},products:[{code:'ETHANOL_E85',gallons:7500}]}], priority:{runoutHours:7.5,retainHours:2}, freightRevenue:1450, freightCost:660, referenceId:'REF-018', createdAt:iso(-1) },
  { orderId:'ORD-019', status:'available', pickupTerminal:'TERM_KERMIT',  deliveries:[{siteId:'SITE_S03',window:{earliest:iso(0),latest:iso(8)},products:[{code:'ULSD',gallons:6000},{code:'REG87',gallons:3000}]}], priority:{runoutHours:6.0,retainHours:2}, freightRevenue:1700, freightCost:780, referenceId:'REF-019', createdAt:iso(-2) },
  { orderId:'ORD-020', status:'available', pickupTerminal:'TERM_CRANE',   deliveries:[{siteId:'SITE_S05',window:{earliest:iso(1),latest:iso(9)},products:[{code:'ULSD',gallons:8500}]}],    priority:{runoutHours:8.0,retainHours:3}, freightRevenue:1700, freightCost:790, referenceId:'REF-020', createdAt:iso(-1) },
  { orderId:'ORD-021', status:'available', pickupTerminal:'TERM_KERMIT',  deliveries:[{siteId:'SITE_S04',window:{earliest:iso(2),latest:iso(10)},products:[{code:'CRUDE_SWEET',gallons:7500}]}], priority:{runoutHours:9.0,retainHours:4}, freightRevenue:2000, freightCost:900, referenceId:'REF-021', createdAt:iso(-2) },
  { orderId:'ORD-022', status:'available', pickupTerminal:'TERM_CRANE',   deliveries:[{siteId:'SITE_N07',window:{earliest:iso(0),latest:iso(8)},products:[{code:'JET_A',gallons:7000}]}],   priority:{runoutHours:7.0,retainHours:2}, freightRevenue:2300, freightCost:1050, referenceId:'REF-022', createdAt:iso(-2) },
  { orderId:'ORD-023', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N08',window:{earliest:iso(1),latest:iso(10)},products:[{code:'ULSD',gallons:6500}]}],   priority:{runoutHours:9.5,retainHours:4}, freightRevenue:1300, freightCost:590, referenceId:'REF-023', createdAt:iso(-1) },
  { orderId:'ORD-024', status:'available', pickupTerminal:'TERM_ODESSA',  deliveries:[{siteId:'SITE_N10',window:{earliest:iso(0),latest:iso(7)},products:[{code:'ULSD',gallons:5500}]}],   priority:{runoutHours:6.0,retainHours:2}, freightRevenue:1100, freightCost:500, referenceId:'REF-024', createdAt:iso(-1) },
  { orderId:'ORD-025', status:'available', pickupTerminal:'TERM_CRANE',   deliveries:[{siteId:'SITE_S01',window:{earliest:iso(2),latest:iso(11)},products:[{code:'ASPHALT',gallons:4500}]}], priority:{runoutHours:10.0,retainHours:4}, freightRevenue:2200, freightCost:1000, referenceId:'REF-025', createdAt:iso(-1) },
  // Flexible PM (12–24h)
  { orderId:'ORD-026', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N01',window:{earliest:iso(6),latest:iso(18)},products:[{code:'ULSD',gallons:8000}]}],  priority:{runoutHours:16,retainHours:8}, freightRevenue:1600, freightCost:740, referenceId:'REF-026', createdAt:iso(-1) },
  { orderId:'ORD-027', status:'available', pickupTerminal:'TERM_ODESSA',  deliveries:[{siteId:'SITE_N03',window:{earliest:iso(6),latest:iso(20)},products:[{code:'CRUDE_SWEET',gallons:8000}]}], priority:{runoutHours:18,retainHours:8}, freightRevenue:2100, freightCost:950, referenceId:'REF-027', createdAt:iso(-2) },
  { orderId:'ORD-028', status:'available', pickupTerminal:'TERM_KERMIT',  deliveries:[{siteId:'SITE_S02',window:{earliest:iso(6),latest:iso(20)},products:[{code:'ULSD',gallons:7000}]}],  priority:{runoutHours:18,retainHours:8}, freightRevenue:1400, freightCost:640, referenceId:'REF-028', createdAt:iso(-1) },
  { orderId:'ORD-029', status:'available', pickupTerminal:'TERM_CRANE',   deliveries:[{siteId:'SITE_S05',window:{earliest:iso(8),latest:iso(22)},products:[{code:'ULSD',gallons:9000}]}],  priority:{runoutHours:20,retainHours:10}, freightRevenue:1800, freightCost:820, referenceId:'REF-029', createdAt:iso(-2) },
  { orderId:'ORD-030', status:'available', pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N05',window:{earliest:iso(6),latest:iso(18)},products:[{code:'ETHANOL_E85',gallons:7000}]}], priority:{runoutHours:14,retainHours:6}, freightRevenue:1350, freightCost:620, referenceId:'REF-030', createdAt:iso(-1) },
  { orderId:'ORD-031', status:'available', pickupTerminal:'TERM_CRANE',   deliveries:[{siteId:'SITE_N07',window:{earliest:iso(6),latest:iso(20)},products:[{code:'JET_A',gallons:6500}]}],  priority:{runoutHours:18,retainHours:8}, freightRevenue:2200, freightCost:1000, referenceId:'REF-031', createdAt:iso(-2) },
  { orderId:'ORD-032', status:'available', pickupTerminal:'TERM_KERMIT',  deliveries:[{siteId:'SITE_S06',window:{earliest:iso(8),latest:iso(22)},products:[{code:'CRUDE_SWEET',gallons:7000}]}], priority:{runoutHours:20,retainHours:10}, freightRevenue:1900, freightCost:860, referenceId:'REF-032', createdAt:iso(-1) },
  { orderId:'ORD-033', status:'available', pickupTerminal:'TERM_CRANE',   deliveries:[{siteId:'SITE_S10',window:{earliest:iso(6),latest:iso(18)},products:[{code:'ASPHALT',gallons:4000}]}], priority:{runoutHours:14,retainHours:6}, freightRevenue:2000, freightCost:900, referenceId:'REF-033', createdAt:iso(-2) },
  // Already planned/in-progress
  { orderId:'ORD-034', status:'planned',     pickupTerminal:'TERM_MIDLAND', deliveries:[{siteId:'SITE_N02',window:{earliest:iso(-2),latest:iso(2)},products:[{code:'REG87',gallons:5000}]}],  priority:{runoutHours:1.5,retainHours:0}, freightRevenue:1000, freightCost:450, referenceId:'REF-034', createdAt:iso(-4), assignedDriverId:'DRV_001', assignedTractorId:'T001', assignedTrailerId:'TRL001', assignedCarrierType:'fleet' },
  { orderId:'ORD-035', status:'in_progress', pickupTerminal:'TERM_ODESSA',  deliveries:[{siteId:'SITE_N03',window:{earliest:iso(-3),latest:iso(1)},products:[{code:'ULSD',gallons:8000}]}],  priority:{runoutHours:0.5,retainHours:0}, freightRevenue:1600, freightCost:720, referenceId:'REF-035', createdAt:iso(-5), assignedDriverId:'DRV_003', assignedTractorId:'T003', assignedTrailerId:'TRL003', assignedCarrierType:'fleet' },
];

// ─── Service times ────────────────────────────────────────────────────────────
function genServiceTimes(): ServiceTimeEntry[] {
  const entries: ServiceTimeEntry[] = [];
  const termLoad: Record<string, number> = { 'fuel':25, 'crude':35, 'ethanol':25, 'jet':30, 'specialty':40 };
  const siteUnload: Record<string, number> = { 'fuel':20, 'crude':45, 'ethanol':20, 'jet':30, 'specialty':40 };
  const classes: ProductClass[] = ['fuel','crude','ethanol','jet','specialty'];
  for (const t of TERMINALS) {
    for (const cls of classes) { entries.push({ locationId: t.terminalId, commodity: cls, minutes: termLoad[cls] }); }
  }
  for (const s of SITES) {
    for (const cls of classes) { entries.push({ locationId: s.siteId, commodity: cls, minutes: siteUnload[cls] }); }
  }
  return entries;
}

// ─── Overflow carriers ────────────────────────────────────────────────────────
const OVERFLOW_CARRIERS: OverflowCarrier[] = [
  { carrierId:'OC_SWIFT',    carrierName:'Swift Overflow LLC',  costPerMile:3.20 },
  { carrierId:'OC_CARDINAL', carrierName:'Cardinal Transport',  costPerMile:2.95 },
  { carrierId:'OC_KEYSTONE', carrierName:'Keystone Carriers',   costPerMile:3.50 },
];

// ─── Main export ──────────────────────────────────────────────────────────────
export function buildDemoDLDADataset(): DemoDLDADataset {
  const allLocs: LocPoint[] = [
    ...TERMINALS.map((t) => ({ id: t.terminalId, lat: t.lat, lng: t.lng })),
    ...SITES.map((s) => ({ id: s.siteId, lat: s.lat, lng: s.lng })),
  ];

  return {
    drivers: DRIVERS,
    driverSchedules: DRIVER_SCHEDULES,
    tractors: TRACTORS,
    trailers: TRAILERS,
    sites: SITES,
    terminals: TERMINALS,
    tankInventories: TANK_INVENTORIES,
    products: PRODUCTS,
    orders: ORDERS,
    travelTimeMatrix: genTravelMatrix(allLocs),
    serviceTimes: genServiceTimes(),
    overflowCarriers: OVERFLOW_CARRIERS,
  };
}
