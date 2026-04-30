// =============================================================================
// Satellite View Analyzer  (formula catalog)
//
// vizId scheme: `satellite-view:<viz-slug>`. The page is a single full-bleed
// Leaflet map with three logical lenses layered on top of one another:
//
//   1. map            — the geospatial canvas (facilities + pipelines + region
//                       presets + curtailment what-if)
//
// Curtailment math is the deterministic recovery-factor walk implemented in
// `src/app/prism/satellite/curtailment.ts`. Pipeline rendering geometry is
// the great-circle / waypoint route used by Leaflet's Polyline layer.
// =============================================================================
import type { VizFormulaSet } from '../types';

export const satelliteViewFormulas: VizFormulaSet[] = [
  {
    vizId: 'satellite-view:map',
    label: 'Satellite map — facilities, pipelines, curtailment',
    appSlug: 'satellite-view',
    appLabel: 'Satellite View Analyzer',
    explanation:
      "The satellite view is a single Leaflet map that draws every refinery, plant, terminal, dock, and pipeline in the footprint as one geospatial picture. Facility markers are coloured by asset class and sized by capacity. Pipelines are coloured by product — amber for crude, cyan for gas, violet for NGLs, green for refined products — and drawn along stored waypoints rather than straight lines so the route follows the actual right-of-way. When you click a facility the page runs a curtailment what-if: the optimiser ranks up to three diversion paths through neighbouring assets, classifies each by recovery factor, and overlays the routes as solid green (primary), dashed amber (secondary), and dotted slate (fallback). The card at the side reports gross loss per day, net exposure after recovery, and the cumulative dollars over the downtime window. Region presets pan and zoom the map; layer toggles isolate facility classes or pipeline products without losing geographic context.",
    dataSourceIds: [
      'cognite-cdf',
      'sap-s4',
      'sirion-clm',
      'tips-terminals',
      'flowcal-marine',
      'flowcal-pipe',
      'rest-optimizer-svc',
      'rest-margin-svc',
      'ais-marine',
      'noaa-weather',
      'ferc-noms',
    ],
    formulas: [
      {
        id: 'facility-marker',
        label: 'Facility marker placement and sizing',
        plain: 'marker(f) = leaflet.circleMarker( [f.lat, f.lng], { radius = clamp(sqrt(capacity_bpd / 2000), 4, 14), color = palette[f.type] } )',
        inputs: [
          { symbol: 'f', label: 'facility record', source: 'satellite/facilities.data.ts' },
          { symbol: 'capacity_bpd', label: 'rated throughput', unit: 'bpd', source: 'asset registry / SAP S/4 plant master' },
          { symbol: 'palette[f.type]', label: 'colour by FacilityType (refinery, plant, ctb, cdp, port, dock, truck-unload, rail-unload)' },
        ],
        output: { symbol: 'marker(f)', label: 'rendered Leaflet circleMarker' },
        notes: 'Radius is clamped to keep small terminals visible at low zoom and to stop a 600-kbpd refinery from swallowing its neighbours at high zoom.',
      },
      {
        id: 'pipeline-route',
        label: 'Pipeline polyline along stored waypoints',
        plain: 'route(p) = [ from_latlng, ...p.waypoints, to_latlng ];\nstroke(p) = product_colour[p.productType], weight = log10(capacity / 10_000) · 1.6',
        inputs: [
          { symbol: 'p', label: 'pipeline record', source: 'satellite/pipelines.data.ts' },
          { symbol: 'p.waypoints', label: 'intermediate [lat,lng] vertices for right-of-way fidelity' },
          { symbol: 'product_colour', label: 'colour map { crude → amber, gas → cyan, ngl → violet, products → green }' },
          { symbol: 'capacity', label: 'capacity_bpd or capacity_mmcfd', unit: 'bpd | MMcf/d', source: 'FERC nominations + operator filings' },
        ],
        output: { symbol: 'route(p)', label: 'Leaflet polyline geometry' },
        notes: 'Bidirectional pipes render the same polyline twice with a subtle dash offset so direction reversals during curtailment can flip without redrawing geometry.',
      },
      {
        id: 'volume-label-midpoint',
        label: 'Pipeline volume label placement',
        latex: 'mid(a, b, t) = a + t \\cdot (b - a)',
        plain: 'label_pos(p) = midpoint( route(p), t = 0.5 );\nlabel_text(p) = format( capacity_bpd | capacity_mmcfd )',
        inputs: [
          { symbol: 'a, b', label: 'consecutive vertex pair on the route', unit: '[lat, lng]' },
          { symbol: 't', label: 'interpolation parameter (0..1)' },
        ],
        output: { symbol: 'label_pos(p)', label: 'midpoint where the volume chip is anchored' },
        notes: 'Anchors at the geometric midpoint of the longest segment so the label rarely collides with markers; chips render via Leaflet DivIcon.',
      },
      {
        id: 'curtailment-recovery',
        label: 'Outage curtailment recovery walk',
        latex: 'L_{net} = L_{gross} \\cdot \\Big(1 - \\sum_{k} \\rho_k \\Big)',
        plain: 'gross_loss = capacity_offline · margin_per_bbl;\nfor rank k in {1,2,3}: ρ_k = recovery_factor(path_k);\nnet_exposure = gross_loss · max(0, 1 − Σ ρ_k);\ncumulative_$ = net_exposure · downtime_days',
        inputs: [
          { symbol: 'capacity_offline', label: 'rated throughput of selected facility', unit: 'bpd', source: 'SAP S/4 + asset registry' },
          { symbol: 'margin_per_bbl', label: 'realised margin', unit: '$/bbl', source: 'rest-margin-svc' },
          { symbol: 'ρ_k', label: 'recovery factor of diversion path k (0..1)', source: 'rest-optimizer-svc shadow-price walk' },
          { symbol: 'downtime_days', label: 'expected outage window', unit: 'd', source: 'event ledger / planner input' },
        ],
        output: { symbol: 'L_net, cumulative_$', label: 'net daily exposure + total dollars at risk', unit: '$/d, $' },
        notes: 'Recovery factors are capped so Σρ_k ≤ 1; remaining loss is the net exposure surfaced on the curtailment card.',
        references: ['multi-site-decomp formula set §master-sub for the underlying reallocation walk'],
      },
      {
        id: 'diversion-rank',
        label: 'Diversion path ranking',
        plain: 'rank(path) = solid-green if recoveryFactor ≥ 0.6 (rank 1)\n            dashed-amber if 0.3 ≤ recoveryFactor < 0.6 (rank 2)\n            dotted-slate if recoveryFactor < 0.3 (rank 3)',
        inputs: [
          { symbol: 'recoveryFactor', label: 'fraction of lost throughput recoverable on the alternate route', source: 'curtailment.ts' },
          { symbol: 'hops', label: 'pipeline-segment count between source and destination', source: 'pipeline graph traversal' },
        ],
        output: { symbol: 'rank ∈ {1,2,3}', label: 'visual classification + tone for the polyline' },
        notes: 'Ties broken first by hops (fewer is better), then by recoveredUsdPerDay descending. Caps the visible diversion set at 3 to keep the map readable.',
      },
      {
        id: 'region-bounds',
        label: 'Region preset bounds + flyTo',
        plain: 'fitBounds( [ [latMin, lngMin], [latMax, lngMax] ], padding = 24px );\nbounds = REGION_PRESETS[region]',
        inputs: [
          { symbol: 'region', label: 'one of midwest | gulf-coast | mid-continent | west-coast | northeast', source: 'satellite/layers.ts REGION_PRESETS' },
        ],
        output: { symbol: 'viewport', label: 'animated camera fit on the chosen region' },
        notes: 'Triggered by FlyToBounds when the preset key changes; debounced to avoid stutter when toggling layers in quick succession.',
      },
    ],
  },
];
