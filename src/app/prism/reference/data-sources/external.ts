// =============================================================================
// External / third-party feeds — AIS marine, NOAA weather, FERC pipeline
// nominations. These feeds are not under MPC operational control but appear
// as constraints (and uncertainty distributions) inside the optimizer.
// =============================================================================
import type { DataSource } from '../types';

export const EXTERNAL_SOURCES: DataSource[] = [
  {
    id: 'ais-marine',
    name: 'AIS — Marine Vessel Tracker',
    kind: 'other',
    vendor: 'Spire Global',
    description:
      'Satellite + terrestrial AIS feed for the global tanker fleet. Provides position, course, speed, ETA, and IMO identity for crude and product cargoes inbound to MPC docks.',
    freshness: 'real-time — open ocean ~3 min, port ~30 s',
    jsonSample: `{
  "mmsi": 538008214,
  "imo": 9784521,
  "vessel": "MARAN ALEXANDRA",
  "ts": "2026-04-28T14:11:50Z",
  "lat": 29.3142,
  "lon": -94.7821,
  "sog_kn": 9.8,
  "cog_deg": 312,
  "destination": "USGAL",
  "eta": "2026-04-29T11:00:00Z",
  "draught_m": 13.4
}`,
    qualityMetrics: [
      { label: 'Position freshness p95', value: '4.1 min', tone: 'ok' },
      { label: 'Coverage of MPC cargoes', value: '98.4%', tone: 'ok' },
      { label: 'ETA noise σ', value: '±6.4 h', tone: 'warn' },
      { label: 'IMO match to SAP nomination', value: '99.1%', tone: 'ok' },
    ],
    schema: 'AIS message types 1/2/3 (position) + 5 (static)',
    integrationDetails: {
      'rest-api': {
        resource: 'GET /logistics/v1/vessels/{mmsi}',
        notes: 'Internal logistics API normalises AIS, port-call, and tug schedules.',
      },
      'cognite-cdf': {
        resource: 'cognite/events (vessel_movement)',
      },
      eventhubs: {
        resource: 'event hub logistics-ais-positions-v1',
      },
    },
    group: 'Markets',
  },
  {
    id: 'noaa-weather',
    name: 'NOAA — Weather & Marine Hazards',
    kind: 'other',
    vendor: 'NOAA / NWS',
    description:
      'Weather, marine, and hazard feeds covering Gulf, Great Lakes, and inland refinery sites. Used for ambient corrections, hurricane preparedness, and demurrage Monte-Carlo inputs.',
    freshness: 'hourly observations + 6-hourly NWP refreshes',
    jsonSample: `{
  "station": "KGLS",
  "ts": "2026-04-28T14:00:00Z",
  "temp_f": 81.2,
  "dewpoint_f": 71.4,
  "wind_kn": 14,
  "wind_dir_deg": 145,
  "pressure_mb": 1014.2,
  "alerts": ["small_craft_advisory"]
}`,
    qualityMetrics: [
      { label: 'Station reachability', value: '99.7%', tone: 'ok' },
      { label: 'Forecast skill (24h)', value: '0.81', tone: 'ok' },
      { label: 'Active alerts (Gulf)', value: '2', tone: 'warn' },
      { label: 'Ingest cost / mo', value: '$0 (public)', tone: 'neutral' },
    ],
    schema: 'NOAA METAR + Marine Forecast XML',
    integrationDetails: {
      'rest-api': {
        resource: 'GET /weather/v1/observations?station={code}',
      },
      eventhubs: {
        resource: 'event hub env-weather-observations-v1',
      },
    },
    group: 'Markets',
  },
  {
    id: 'ferc-noms',
    name: 'FERC — Pipeline Nominations',
    kind: 'other',
    vendor: 'US FERC eLibrary + EDI VAN',
    description:
      'Interstate pipeline nomination filings (capacity, scheduled flow, operationally-available capacity) for pipelines MPC ships on. Read-only public + counterparty-specific EDI traffic.',
    freshness: 'every 4 hours during gas day; ad-hoc EDI for amendments',
    jsonSample: `{
  "tsp": "Colonial Pipeline Co",
  "cycle": "Cycle 3 — 2026-04-28",
  "shipper": "MPC",
  "path": "Pasadena -> Greensboro",
  "scheduled_bbl": 142000,
  "nominated_bbl": 148000,
  "oac_bbl": 156000,
  "filed_at": "2026-04-28T12:30:00Z"
}`,
    qualityMetrics: [
      { label: 'Filings parsed (24h)', value: '142', tone: 'neutral' },
      { label: 'EDI VAN uptime', value: '99.4%', tone: 'ok' },
      { label: 'Scheduled vs nominated gap', value: '4.1% avg', tone: 'warn' },
      { label: 'XSD validation rate', value: '99.7%', tone: 'ok' },
    ],
    schema: 'NAESB EDI 873 / 824 + FERC eTariff XML',
    integrationDetails: {
      'rest-api': {
        resource: 'GET /logistics/v1/nominations?tsp={code}',
      },
      edw: {
        resource: 'Synapse: raw.ferc_nom_filing',
      },
    },
    group: 'Markets',
  },
];
