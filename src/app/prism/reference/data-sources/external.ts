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

  // ── Topology reference maps ─────────────────────────────────────────────────

  {
    id: 'mpc-operations-map-2015',
    name: 'MPC / MPLX Operations Map — January 2015',
    kind: 'other',
    vendor: 'Marathon Petroleum Corporation / MPLX LP',
    description:
      'Official MPC and MPLX LP network operations map filed with the SEC (MPLX LP Form S-11, accession 000151029515000007, January 2015). Shows MPC refinery locations across the CONUS, the initial MPLX Marcellus/Utica gas gathering footprint in WV/PA/OH, Ohio Valley product pipeline system, and marine dock assets at Garyville and Texas City. Used as a primary topology reference for pipeline graph data in the Satellite View Curtailment Simulator.',
    freshness: 'static — SEC regulatory filing snapshot (January 2015)',
    jsonSample: `{
  "source": "SEC EDGAR",
  "entity": "MPLX LP",
  "cik": "1510295",
  "accession": "000151029515000007",
  "filename": "mpcoperationsmap012815v2.jpg",
  "type": "topology-reference-map",
  "asOf": "2015-01-28"
}`,
    qualityMetrics: [
      { label: 'Coverage — MPC refineries', value: '11 of 11', tone: 'ok' },
      { label: 'Coverage — MPLX gathering (2015 footprint)', value: 'NE / Ohio Valley', tone: 'ok' },
      { label: 'Data vintage', value: 'Jan 2015', tone: 'warn' },
      { label: 'Format', value: 'JPEG (EDGAR filing)', tone: 'neutral' },
    ],
    schema: 'JPEG image — topology reference only; not a machine-readable data feed',
    group: 'Reference',
  },
  {
    id: 'mplx-operations-map-2022',
    name: 'MPLX Operations Map — January 2022',
    kind: 'other',
    vendor: 'Marathon Petroleum Corporation / MPLX LP',
    description:
      'MPLX LP investor-relations operations map published January 2022. Shows the full expanded MPLX midstream footprint after the Andeavor / Tesoro Logistics (ANDX) acquisition: Marcellus/Utica (NE), Permian Delaware Basin (NM/TX), Eagle Ford (TX), SCOOP/STACK (OK), Bakken/Three Forks gathering (ND), Rockies, and San Juan Basin / Four Corners NGL system (NM/CO). Also shows NGL fractionation at Hopedale (OH) and Mont Belvieu (TX), and the Utopia NGL pipeline. Used as primary reference for the post-2019 MPLX gathering system topology in the Satellite View.',
    freshness: 'static — investor presentation snapshot (January 2022)',
    jsonSample: `{
  "source": "MarathonPetroleum.com",
  "entity": "MPLX LP",
  "path": "/content/inline-images/marathonpetroleum/News/Image_Gallery/MPLX/1409/MPLX-Operation-MAP_1-25.Jan22_1000w.jpg",
  "type": "topology-reference-map",
  "asOf": "2022-01-25",
  "systems": ["Marcellus/Utica","Permian Delaware","Eagle Ford","SCOOP-STACK","Bakken","Rockies","San Juan Basin"]
}`,
    qualityMetrics: [
      { label: 'Coverage — MPLX gathering systems', value: '7 basins', tone: 'ok' },
      { label: 'Coverage — NGL fractionation', value: 'Hopedale + Mont Belvieu', tone: 'ok' },
      { label: 'Data vintage', value: 'Jan 2022', tone: 'warn' },
      { label: 'Format', value: 'JPEG (IR website)', tone: 'neutral' },
    ],
    schema: 'JPEG image — topology reference only; not a machine-readable data feed',
    group: 'Reference',
  },
];
