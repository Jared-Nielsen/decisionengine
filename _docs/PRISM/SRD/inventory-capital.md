---
title: Inventory & Working Capital Optimization
slug: inventory-capital
category: Logistics Network
priority: standard
---

# Inventory & Working Capital Optimization

## 1. Purpose
Inventory & Working Capital Optimization treats every barrel sitting in a tank, line-fill, or rail car as deployed capital and quantifies the carrying cost against margin opportunity. It helps the enterprise hold less inventory while preserving operational flexibility, freeing working capital that compounds at the cost-of-capital rate.

## 2. Primary Users & Roles
- **Treasury / Finance Analyst** — tracks working-capital deployed and carry cost.
- **Inventory Planner** — sets target tank levels and minimum heels.
- **Supply Manager** — coordinates upstream nominations to drawdown rates.
- **Tax & Regulatory Specialist** — manages LIFO/FIFO and exchange-balance impacts.
- **Operations Lead** — flags constraints (segregation, heel, blending needs).

## 3. Key Capabilities
- Live working-capital deployed dashboard (volume × price + carry).
- Target-level optimizer balancing service level vs. carry cost.
- Line-fill and in-transit barrel visibility across the network.
- Exchange-balance tracker with counterparty drift alerts.
- LIFO/FIFO and tax-lot impact simulator.
- Carry-cost-aware re-balance recommendations.
- Stress test for price-shock impact on working-capital.
- Aged-inventory and slow-mover identification.

## 4. Data Inputs
- PI System tank levels and movement flows (1-minute).
- SAP inventory master and tax-lot data (near real-time).
- Treasury cost-of-capital and curve data (daily).
- Logistics & MPLX in-transit data (15-minute).
- Market product and crude prices (real-time).
- Blending finished-tank readiness and Crude Scheduling forecasts (event-driven).

## 5. Data Outputs & Downstream Consumers
Publishes working-capital metrics, target levels, and re-balance recommendations to **Margin Intelligence** (carry-cost component), **Stochastic Optimizer** (as inventory constraints), **Crude Scheduling**, and **Logistics & MPLX**. Tax-lot data feeds **Production Accounting**.

## 6. KPIs & Success Metrics
- Working-capital deployed reduction: 5–10% over 18 months.
- Carry-cost reduction: $X million annual.
- Stockout / service-level breach events: zero target.
- Forecast vs. actual tank-level variance: under 2%.
- Aged inventory (over 60 days, non-strategic): under 1% of total.

## 7. Integration Points
Provides carry-cost components to Margin Intelligence's attribution and inventory constraints to the Stochastic Optimizer. Knowledge-graph edges link tanks to material types to commercial commitments to working-capital exposure.

## 8. UI / Multimonitor Considerations
Primary view is a tank-portfolio grid with $-deployed and aging columns. Supporting panels: target-vs-actual, exchange-balance, stress-test. Second-monitor mode shows the portfolio grid chromeless with a finance KPI rail at top; refresh cadence is 5 minutes for valuations and 1 minute for levels.

## 9. Constraints & Open Questions
- Tax-lot calculations must be auditable for SOX and external reporting.
- Strategic-reserve requirements override pure carry-cost optimization.
- Open: how to handle crude-quality bank balances in carry calculation.
- Open: integration depth with treasury cash-forecasting systems.
