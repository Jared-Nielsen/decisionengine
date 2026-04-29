---
title: Decarbonization & Transition Simulator
slug: decarbonization
category: Sustainability & Transition
priority: standard
---

# Decarbonization & Transition Simulator

## 1. Purpose
The Decarbonization & Transition Simulator lets MPC stress-test multi-decade investment paths — from energy-efficiency retrofits to renewable diesel, hydrogen, CCS, and SAF — against carbon prices, demand-shift scenarios, and policy regimes. It connects today's operating decisions to tomorrow's portfolio so capital allocation reflects both near-term margin and long-horizon transition risk.

## 2. Primary Users & Roles
- **Sustainability Strategy Lead** — owns transition roadmap and scenarios.
- **Capital Planner** — evaluates project economics and sequencing.
- **Carbon / Policy Analyst** — models regulatory and price scenarios.
- **Executive Leadership** — reviews portfolio outlook for board materials.
- **Technology Lead** — assesses readiness of new pathways (RD, SAF, blue/green H2).

## 3. Key Capabilities
- Scenario library covering policy, carbon-price, and demand cases (e.g., IEA NZE, current policies).
- Project portfolio simulator with NPV, IRR, and abatement-cost ($/ton) ranking.
- Pathway modeling: renewable diesel, SAF, hydrogen (blue/green), CCS, electrification.
- Marginal abatement cost curve generator.
- Reference-asset library populated by Energy & Carbon Intelligence baselines.
- Transition-risk stress test on existing assets.
- Multi-decade financial roll-up with scope 1/2/3 emissions glidepath.
- Sensitivity heatmaps for major drivers (carbon price, RIN value, capex).

## 4. Data Inputs
- Energy & Carbon Intelligence baseline emissions and costs (batch, daily).
- Capital project library and capex estimates (batch).
- Market and policy feeds (carbon, RIN, LCFS, hydrogen) (daily).
- External demand and macro scenarios from research providers (batch).
- Asset Reliability and lifecycle data for replacement timing (event-driven).
- SAP capex actuals for calibration (monthly).

## 5. Data Outputs & Downstream Consumers
Publishes portfolio NPV, abatement curves, and transition-risk metrics to the **Turnaround & Capex Scheduler**, **Margin Intelligence** (long-horizon view), and external sustainability reporting. Scenario outputs feed the **What-If Simulator** for cross-cutting analysis.

## 6. KPIs & Success Metrics
- Portfolio carbon-intensity glidepath aligned to MPC public commitments.
- Average abatement cost per ton in selected portfolio: target.
- Capital allocation aligned with stress-tested NPV: 100% of new sanctions.
- Scenario refresh cycle: quarterly with on-demand re-runs.
- Forecast vs. actual emissions on completed projects: under 10% variance.

## 7. Integration Points
Hands prioritized projects to the Turnaround & Capex Scheduler. Pulls operating baselines from Energy & Carbon and Asset Reliability. Knowledge-graph edges link projects to assets to scenarios to financial outcomes.

## 8. UI / Multimonitor Considerations
Primary view is a marginal abatement cost curve with an interactive project portfolio panel. Supporting panels: scenario picker, glidepath chart, sensitivity heatmap. Second-monitor mode shows the abatement curve chromeless full-screen with the project list as a sidebar; refresh cadence is on-demand (scenario-driven).

## 9. Constraints & Open Questions
- Long-horizon scenarios depend on third-party assumptions that must be cited.
- Some pathway costs (green H2, SAF) carry wide uncertainty bands.
- Open: governance for which scenarios are "official" for board reporting.
- Open: integration with enterprise risk management framework.
