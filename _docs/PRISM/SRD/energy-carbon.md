---
title: Energy & Carbon Intelligence
slug: energy-carbon
category: Production Optimization
priority: standard
---

# Energy & Carbon Intelligence

## 1. Purpose
Energy & Carbon Intelligence treats fuel, steam, hydrogen, power, and CO2 as live economic variables, not after-the-fact accounting line items. It exposes where a refinery is burning more energy or emitting more carbon than the optimal operating point requires, and translates each gap into both dollars and tons.

## 2. Primary Users & Roles
- **Energy Manager** — owns site energy KPIs and fuel-balance targets.
- **Utilities Engineer** — runs steam/power balances and tunes boilers.
- **Sustainability Lead** — tracks emissions intensity and reporting.
- **Operations Lead** — adjusts unit firing and steam letdowns on shift.
- **Carbon Trading Analyst** — values CO2 against current allowance prices.

## 3. Key Capabilities
- Live site-wide energy balance (fuel gas, steam headers, power, hydrogen).
- Per-unit specific energy index (SEI) with deviation from best-of-quarter.
- CO2 attribution per stream and per product.
- Steam letdown and venting loss tracker with $/hr cost.
- Furnace efficiency monitor with O2/CO bias recommendations.
- Hydrogen-network optimizer suggesting purity/source moves.
- Carbon-price-aware scenario tool for what-if dispatch decisions.
- Regulatory emissions ledger feeding compliance reports.

## 4. Data Inputs
- PI System fuel, steam, power, and emissions tags (1-minute).
- CEMS continuous emissions monitors (1-minute).
- Fuel-gas analyzer / GC data (5–15 minute).
- Power market and carbon allowance prices (real-time).
- SAP utility cost allocations (batch, daily).
- Weather data for ambient corrections (hourly).

## 5. Data Outputs & Downstream Consumers
Publishes energy KPIs, CO2 attribution, and dispatch recommendations to **Decarbonization & Transition Simulator**, **Margin Intelligence**, **Digital Twin**, and **Stochastic Optimizer**. Emissions ledger feeds **Production Accounting & Reconciliation** and external regulatory reporting.

## 6. KPIs & Success Metrics
- Energy intensity (SEI) improvement: 3% annual reduction.
- Steam venting loss: under 1% of total generation.
- CO2 intensity (kg/bbl): track and reduce 2–4% annually.
- Furnace excess O2 within target band: 90%+ of operating hours.
- Forecast vs. actual fuel-gas balance: under 1.5% drift.

## 7. Integration Points
Feeds carbon and energy cost components into Margin Intelligence's attribution. Provides constraint inputs (fuel availability, CO2 budget) to the Stochastic Optimizer. Publishes energy-flow edges into the knowledge graph linking utilities to process units.

## 8. UI / Multimonitor Considerations
Primary view is a Sankey-style energy/CO2 flow diagram with cost overlays. Supporting panels: SEI scorecard, furnace efficiency, hydrogen network. Second-monitor mode displays the Sankey chromeless with a bottom KPI rail; refresh cadence is 60 seconds for tags and 5 minutes for cost translations.

## 9. Constraints & Open Questions
- CEMS calibration windows create gaps that must be flagged, not interpolated.
- Carbon allowance price source must be auditable for regulatory filings.
- Open: which scope-3 emissions to include in attribution.
- Open: how to handle inter-site steam exports in cost allocation.
