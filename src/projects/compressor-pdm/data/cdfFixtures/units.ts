import type { CdfUnit } from './types';

// synthetic mapping — CDF's real unit catalog has its own externalIds; these
// are stable, consistent stand-ins for the demo's unit strings.
export const CDF_UNITS: CdfUnit[] = [
  {
    externalId: 'temperature:deg_f',
    name: 'degF',
    longName: 'Degrees Fahrenheit',
    symbol: '°F',
    aliasNames: ['F', 'degree Fahrenheit'],
    quantity: 'Temperature',
    conversion: { multiplier: 5 / 9, offset: -32 * (5 / 9) },
    source: 'midstream-guardian:synthetic',
  },
  {
    externalId: 'pressure:psi',
    name: 'psi',
    longName: 'Pound per square inch',
    symbol: 'psi',
    aliasNames: ['lbf/in2', 'PSI'],
    quantity: 'Pressure',
    conversion: { multiplier: 6894.757, offset: 0 },
    source: 'midstream-guardian:synthetic',
  },
  {
    externalId: 'pressure:psi_pkpk',
    name: 'psi pk-pk',
    longName: 'Peak-to-peak pound per square inch',
    symbol: 'psi pk-pk',
    aliasNames: ['psi peak to peak'],
    quantity: 'Pressure',
    conversion: { multiplier: 6894.757, offset: 0 },
    source: 'midstream-guardian:synthetic',
  },
  {
    externalId: 'velocity:in_s',
    name: 'ips',
    longName: 'Inches per second',
    symbol: 'ips',
    aliasNames: ['in/s', 'IPS'],
    quantity: 'Velocity',
    conversion: { multiplier: 0.0254, offset: 0 },
    source: 'midstream-guardian:synthetic',
  },
  {
    externalId: 'length:mil',
    name: 'mil',
    longName: 'Thousandth of an inch',
    symbol: 'mil',
    aliasNames: ['mils', 'thou'],
    quantity: 'Length',
    conversion: { multiplier: 2.54e-5, offset: 0 },
    source: 'midstream-guardian:synthetic',
  },
  {
    externalId: 'dimensionless:percent',
    name: 'percent',
    longName: 'Percent',
    symbol: '%',
    aliasNames: ['percent', 'pct'],
    quantity: 'Dimensionless',
    conversion: { multiplier: 0.01, offset: 0 },
    source: 'midstream-guardian:synthetic',
  },
  {
    externalId: 'frequency:rpm',
    name: 'rpm',
    longName: 'Revolutions per minute',
    symbol: 'rpm',
    aliasNames: ['RPM', 'rev/min'],
    quantity: 'Frequency',
    conversion: { multiplier: 1 / 60, offset: 0 },
    source: 'midstream-guardian:synthetic',
  },
  {
    externalId: 'volumetric_flow:mmcfd',
    name: 'mmcfd',
    longName: 'Million standard cubic feet per day',
    symbol: 'MMcf/d',
    aliasNames: ['mmscfd', 'MMscfd'],
    quantity: 'VolumetricFlow',
    conversion: { multiplier: 0.327741, offset: 0 },
    source: 'midstream-guardian:synthetic',
  },
];

const SENSOR_UNIT_TO_CDF: Record<string, string> = {
  ips: 'velocity:in_s',
  '°F': 'temperature:deg_f',
  psi: 'pressure:psi',
  'psi pk-pk': 'pressure:psi_pkpk',
  mils: 'length:mil',
  '%': 'dimensionless:percent',
  rpm: 'frequency:rpm',
  mmcfd: 'volumetric_flow:mmcfd',
};

export function mapSensorUnitToCdf(unit: string): string | undefined {
  return SENSOR_UNIT_TO_CDF[unit];
}
