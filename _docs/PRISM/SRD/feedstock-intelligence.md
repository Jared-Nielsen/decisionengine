---
title: Feedstock Intelligence
slug: feedstock-intelligence
category: Supply & Feedstock
priority: standard
---

# Feedstock Intelligence

## 1. Purpose
Feedstock Intelligence gives crude planners and economics teams a single workspace to evaluate, rank, and pre-qualify every barrel that could enter MPC's refining circuit. It transforms raw assay libraries, market signals, and logistics costs into a forward-looking economic ranking so the enterprise can lock in advantaged barrels before competitors and avoid surprise quality issues at the unit.

## 2. Primary Users & Roles
- **Crude Economist** — runs LP-style net-back screening and approves opportunity crudes.
- **Assay Manager** — curates the assay library and validates lab-confirmed cuts.
- **Supply Planner** — translates approved crudes into nominations and term commitments.
- **Trading Desk Analyst** — checks indicative economics against live market spreads.
- **Refinery Process Engineer** — reviews unit-level compatibility flags before approval.

## 3. Key Capabilities
- Live assay library with versioning, lab-confirmed vs. modeled cut tracking.
- Net-back ranking that combines yield value, transport cost, sulfur penalties, and CO2.
- Compatibility scoring against current unit constraints (tower temps, metallurgy, FCC poisons).
- Spread-aware screening that ingests Argus/Platts and re-ranks intra-day.
- Crude similarity clustering to suggest substitutes when a preferred grade is unavailable.
- Watchlist alerts when a crude crosses an economic or quality threshold.
- "What-if assay" workspace to test blended or modeled barrels.
- Audit trail of every accepted/rejected barrel for post-mortem reviews.

## 4. Data Inputs
- Lab/assay system (batch, daily for new cargoes).
- Market price feeds — Argus, Platts, ICE (real-time).
- PI System unit constraint snapshots (5-minute).
- SAP commercial contracts and term commitments (batch, hourly).
- Internal economic models (LP shadow prices) (batch, daily).
- MPLX inbound logistics costs and terminal availability (15-minute).

## 5. Data Outputs & Downstream Consumers
Publishes a ranked feedstock candidate list, compatibility flags, and net-back curves consumed by **Crude Scheduling**, the **Stochastic Optimizer** (as decision variables), **Margin Intelligence** (for attribution baselines), and **Yield & Product Slate Maximizer**. Approved-crude lists are exported to SAP procurement.

## 6. KPIs & Success Metrics
- Net-back uplift vs. baseline LP: target +$0.15/bbl average.
- Forecast vs. actual yield variance: under 1.5% on key cuts.
- Time from new-cargo offer to economic decision: under 30 minutes.
- Assay coverage of inbound barrels: 98%+.
- Reject-rate of barrels that later cause unit upsets: below 0.5%.

## 7. Integration Points
Pushes ranked-crude scenarios into the Stochastic Optimizer; consumes shadow prices back. Publishes compatibility nodes into the central knowledge graph so other apps can traverse "crude → unit → product" relationships. Exposes assay deltas to the What-If Simulator.

## 8. UI / Multimonitor Considerations
Primary view is a sortable ranked grid with a paired net-back waterfall chart. Supporting panels: assay drilldown, compatibility heatmap, spread tracker. In second-monitor chromeless mode the ranked grid expands full-width with a sticky watchlist rail; refresh cadence is 60 seconds for prices and 5 minutes for net-backs.

## 9. Constraints & Open Questions
- Assay licensing terms restrict redistribution outside MPC.
- Some opportunity crudes lack lab-confirmed assays — modeled values must be flagged.
- Open: should trading-desk indicative bids be visible to operations users?
- Open: governance for accepting third-party crude similarity models.
