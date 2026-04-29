---
title: Crude Scheduling & Trading Integration
slug: crude-scheduling
category: Supply & Feedstock
priority: standard
---

# Crude Scheduling & Trading Integration

## 1. Purpose
Crude Scheduling & Trading Integration converts approved feedstock decisions into an executable movement plan across vessels, pipelines, terminals, and tank farms while keeping the trading desk's hedges and obligations in sync. It closes the gap between "what we want to run" and "what we can physically deliver" so margin opportunities aren't lost to logistics friction.

## 2. Primary Users & Roles
- **Crude Scheduler** — owns the day-by-day movement plan and tank book.
- **Trading Desk Operator** — manages physical-financial alignment and hedge coverage.
- **Terminal Coordinator** — confirms berth, lineup, and tank availability.
- **Refinery Feed Planner** — sets receipt windows and unit feed rates.
- **Demurrage Analyst** — tracks vessel exposure and laytime risk.

## 3. Key Capabilities
- Visual scheduling Gantt covering vessels, pipeline batches, terminal tanks, and refinery receipt.
- Automatic conflict detection (tank heel, segregation, berth window, ullage).
- Hedge-coverage view that ties physical barrels to trading book positions.
- Demurrage cost forecasting with vessel ETA Monte Carlo bands.
- Slot-swap suggestions when a feedstock priority changes mid-cycle.
- "Pre-clear" workflow that validates a movement against terminal and unit constraints before commitment.
- Trade ticket round-trip with the trading system so book positions update on schedule changes.
- Replay mode to compare planned vs. actual movements for post-cycle analysis.

## 4. Data Inputs
- AIS vessel tracking and ETA feeds (real-time).
- MPLX pipeline batch schedules and terminal availability (15-minute).
- SAP nominations, contracts, and trade tickets (near real-time).
- Tank gauging from PI System (1-minute).
- Feedstock Intelligence approved-crude list (event-driven).
- Weather and port closure feeds (hourly).

## 5. Data Outputs & Downstream Consumers
Publishes the active movement schedule, tank-book forecasts, and demurrage exposure to **Margin Intelligence**, **Inventory & Working Capital Optimization**, **Integrated Logistics & MPLX**, and the **Stochastic Optimizer**. Confirmed receipt windows feed the **Yield & Product Slate Maximizer** and **Digital Twin**.

## 6. KPIs & Success Metrics
- Demurrage cost vs. budget: 10%+ reduction year-over-year.
- Schedule adherence (planned vs. actual receipt date): 95% within 24 hours.
- Tank-segregation incidents: zero.
- Hedge-to-physical reconciliation drift: under 0.5% by cycle close.
- Time to re-plan after a disruption: under 15 minutes.

## 7. Integration Points
Two-way bridge with Trading and SAP for trade-ticket updates; publishes movement events to the knowledge graph as logistics edges. Consumes optimizer recommendations and writes back accepted plan revisions for traceability.

## 8. UI / Multimonitor Considerations
Primary view is a multi-swimlane Gantt with tank-level overlay; supporting panels include vessel map, hedge ladder, and demurrage exposure. On a second monitor the Gantt fills the screen chromeless with a left rail of disruption alerts; refresh cadence is 30 seconds for vessel positions and event-driven for schedule changes.

## 9. Constraints & Open Questions
- Trading-system write-back must respect existing approval authority limits.
- AIS data is not authoritative for pilotage windows — manual confirmation required.
- Open: how to model joint-venture pipeline allocations during constraint events.
- Open: regulatory boundary for sharing hedge data with operations users.
