---
title: Integrated Logistics & MPLX
slug: logistics-mplx
category: Logistics Network
priority: standard
---

# Integrated Logistics & MPLX

## 1. Purpose
Integrated Logistics & MPLX gives planners a single view of the midstream network — pipelines, terminals, marine, rail, and truck — that connects MPC's refineries to customers and joint-venture assets. It treats the MPLX network as an active optimization variable, exposing where tariff economics, capacity constraints, and joint-interest splits create margin or risk.

## 2. Primary Users & Roles
- **Logistics Planner** — owns the integrated movement plan.
- **Pipeline Scheduler** — manages line-fill, batching, and tariff selection.
- **Terminal Manager** — monitors throughput and ullage.
- **Commercial Analyst** — evaluates third-party transport vs. MPLX-owned options.
- **JV Coordinator** — reconciles joint-interest movements and billing splits.

## 3. Key Capabilities
- Network map with live flow, capacity, and constraint overlays.
- Tariff-aware routing optimizer comparing affiliate vs. third-party options.
- Joint-interest allocation and split-billing visibility.
- Terminal throughput and ullage forecasting.
- Outage and maintenance impact simulator on netbacks.
- Marine and rail dispatch coordination with demurrage exposure.
- Capacity-rights tracker (firm, interruptible, displacement).
- Tariff change impact analyzer.

## 4. Data Inputs
- MPLX SCADA and movement data (real-time).
- Pipeline scheduling system batch books (15-minute).
- AIS marine and rail dispatch feeds (real-time / hourly).
- SAP commercial movements and tariff master (near real-time).
- Terminal automation systems and tank gauging via PI (1-minute).
- Crude Scheduling and Blending finished-product readiness (event-driven).

## 5. Data Outputs & Downstream Consumers
Publishes routing recommendations, capacity forecasts, and tariff-impact deltas to **Crude Scheduling**, **Inventory & Working Capital**, **Margin Intelligence**, and the **Stochastic Optimizer**. Outage simulations feed the **What-If Simulator** and **Turnaround Scheduler**.

## 6. KPIs & Success Metrics
- Transportation cost per barrel: 3% reduction year-over-year.
- Pipeline capacity utilization (firm rights): 95%+.
- Demurrage avoided through proactive routing: $X million annual.
- Joint-interest billing reconciliation cycle: under 5 business days.
- Outage-impact forecast vs. actual: under 10% error.

## 7. Integration Points
Feeds movement-cost components into Margin Intelligence. Provides capacity constraints and tariff-aware decision variables to the Stochastic Optimizer. Knowledge-graph edges connect refineries to nodes to terminals to customers, with tariff weights.

## 8. UI / Multimonitor Considerations
Primary view is an interactive network map with flow widths and constraint badges. Supporting panels: tariff comparison, capacity-rights ledger, outage impact. Second-monitor mode shows the network map chromeless full-screen for logistics command-room walls; refresh cadence is 60 seconds.

## 9. Constraints & Open Questions
- Joint-venture data sharing requires governance per JOA terms.
- Tariff master data lives in multiple systems — single-source-of-truth alignment needed.
- Open: how to model interruptible capacity stochastically without overstating reliability.
- Open: integration with third-party pipeline shipper systems.
