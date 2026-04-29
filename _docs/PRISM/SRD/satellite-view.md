---
title: Satellite View Analyzer
slug: satellite-view
category: Top-level
priority: standard
---

# Satellite View Analyzer

## 1. Purpose
The Satellite View Analyzer is PRISM's enterprise geospatial command post — the single map-based entry point a planner, ops director, or executive opens to understand the entire MPC + MPLX network at a glance. It supports both **national-scale** analysis across the full asset footprint (refineries, plants, CTBs, CDPs, ports, docks, truck and rail unload stations) and **regional-scale** drill-down into Gulf Coast, Mid-Continent, Bakken, Marcellus/Utica, West Coast, Rockies, and Northeast operating zones. It serves as the cross-functional canvas where commercial, logistics, operations, and incident-response teams converge on one geographic picture.

## 2. Primary Users & Roles
- **Network Planner** — evaluates flow balance and capacity across the network.
- **Logistics Dispatcher** — monitors marine, pipeline, rail, and truck movements in motion.
- **Refinery Director** — sees plant status in regional context with neighbor and supply visibility.
- **Trading / Commercial Lead** — overlays market signals against physical flow.
- **Executive (CEO / COO)** — uses the wallboard view for daily enterprise health.
- **Crisis / Incident Coordinator** — pivots to disruption mode during weather, outages, or safety events.

## 3. Key Capabilities
- Layered facility rendering by type (refineries, plants, CTBs, CDPs, ports, docks, truck unloads, rail unloads) with independent toggles and clustering at zoom.
- Region presets: CONUS, Midwest, Gulf Coast, Mid-Continent, West Coast, Rockies / Bakken, Northeast / Marcellus.
- Flow overlays for pipelines, marine routes, and rail corridors with directional and volumetric styling.
- Heat overlays for margin density, asset utilization, and active alerts.
- Time-slider replay across 24h, 7d, and 30d windows.
- Multi-select facility comparison with side-by-side KPI strip.
- Click-to-drill-down navigation into other PRISM apps.
- KPI badges per facility (throughput, utilization, margin, alert count).
- Weather and disruption overlays (NOAA radar, hurricane tracks, road/rail closures).
- Satellite imagery basemap toggle (street, terrain, satellite, dark).

## 4. Data Inputs
- Facility master data (geocodes, capacities, ownership, type).
- Real-time PI System and Seeq aggregates per facility.
- MPLX SCADA pipeline flow rates and station states.
- AIS marine vessel positions and ETAs.
- Rail movement and railcar tracking feeds.
- NOAA weather and hazard feeds.
- Pipeline nominations and scheduling data.
- Market price feeds (crude, products, basis).
- Alert streams from Process Safety, Asset Reliability, Cybersecurity, and Margin Intelligence.

## 5. Data Outputs & Downstream Consumers
Publishes selected-region context, facility selections, and saved map states to all other PRISM apps so cross-app navigation preserves geographic intent. Emits geofenced alert acknowledgements back to source apps. Saved views and replays feed executive briefings and post-incident reviews.

## 6. KPIs & Success Metrics
- Facility status coverage: 99%+ of in-scope assets reporting live state.
- Alert acknowledgement time from map: under 90 seconds median.
- Drill-down click-through rate from map to detail apps: 40%+ of sessions.
- Geospatial query latency: under 500 ms at national zoom.
- Layer-toggle response: under 100 ms.

## 7. Integration Points
Clicking a refinery opens its **Margin Intelligence** card; clicking a CTB or CDP opens the **Logistics & MPLX** detail; clicking a port or dock opens the marine schedule and AIS track; clicking a rail or truck unload opens the inbound movement queue. Receives alert pins from **Process Safety**, **Asset Reliability**, and **Cybersecurity**, and publishes selected-region scope to **Stochastic Optimizer**, **Turnaround & Capex**, and **Feedstock Intelligence** so downstream analyses inherit map context.

## 8. UI / Multimonitor Considerations
The view is heavily used in multimonitor war-room mode: one monitor displays the national overview, a second shows the active region drill-down, and a third hosts the side panel for the selected facility or comparison set. Designed for control-room wallboards with chromeless full-screen, dark basemap, and high-contrast facility glyphs. Layer state and region presets sync across monitors via a shared session so a coordinator can steer the room from any seat.

## 9. Constraints & Open Questions
- Tile and vector rendering must remain responsive with 1,000+ facility glyphs and live flow overlays.
- AIS and rail feeds have variable latency; staleness must be visually indicated.
- Open: governance for who can publish saved "incident" views to the executive layer.
- Open: depth of historical replay retention (30d hot vs. archived) and storage tier.
