---
title: Yield & Product Slate Maximizer
slug: yield-slate
category: Production Optimization
priority: standard
---

# Yield & Product Slate Maximizer

## 1. Purpose
The Yield & Product Slate Maximizer continuously evaluates how each refinery's unit-by-unit yield mix compares to the economically optimal slate given current crudes, market netbacks, and unit constraints. It surfaces where shifting a few percentage points of cut can capture margin that would otherwise be left on the table.

## 2. Primary Users & Roles
- **Refinery Economist** — owns slate optimization and target setting.
- **Process Engineer** — translates targets into unit-operating recommendations.
- **Operations Lead** — reviews and approves slate moves on shift.
- **Planning Manager** — aligns weekly slate with monthly LP and term obligations.
- **Product Movement Coordinator** — confirms downstream tank/movement capacity.

## 3. Key Capabilities
- Live yield attribution per unit vs. LP target.
- Marginal-value-of-cut calculator showing $/bbl impact of shifting a stream.
- Constraint-aware optimization respecting metallurgy, environmental, and quality limits.
- Octane/cetane/sulfur giveaway tracker with monetary translation.
- Slate scenario builder for short-cycle (24–72 hour) trade-offs.
- Auto-generated SOC (suggested operating change) cards for shift hand-off.
- Cross-refinery comparison to redirect a stream to the higher-value site.
- Backtest harness comparing recommended vs. realized yield decisions.

## 4. Data Inputs
- PI System unit yields, severities, and stream qualities (1–5 minute).
- Lab/assay system product specs and giveaway data (batch, hourly).
- Market price feeds for products and blendstocks (real-time).
- Internal LP economics (batch, daily plus event-driven).
- Feedstock Intelligence current crude mix (event-driven).
- SAP product commitments (batch, hourly).

## 5. Data Outputs & Downstream Consumers
Publishes target yields, marginal values, and SOC recommendations consumed by **Digital Twin & Closed-Loop Execution**, **Blending & Offsites Optimization**, **Margin Intelligence** (attribution), and the **Stochastic Optimizer** (as warm-start variables).

## 6. KPIs & Success Metrics
- Yield-driven margin uplift: target +$0.20/bbl run rate.
- Quality giveaway reduction: 25% on octane and sulfur.
- SOC adoption rate by operations: 70%+.
- Time from price move to refreshed target: under 5 minutes.
- LP-to-actual yield variance: under 1%.

## 7. Integration Points
Provides target streams to the Digital Twin for closed-loop control candidates; consumes asset-availability constraints from Asset Reliability. Updates the knowledge graph with stream-to-product economic edges and feeds the What-If Simulator with current marginal values.

## 8. UI / Multimonitor Considerations
Primary view is a unit-by-unit yield deviation board with $/bbl bubbles. Supporting panels: SOC cards, giveaway tracker, scenario sandbox. Second-monitor mode shows the deviation board chromeless with a horizontal SOC ticker; refresh cadence is 60 seconds.

## 9. Constraints & Open Questions
- Some lab data lags 60+ minutes, limiting how aggressively targets can move.
- Recommendations must respect environmental permit limits hard-coded in the constraint set.
- Open: automatic vs. operator-confirmed promotion of SOCs.
- Open: how to weight cross-refinery moves against logistics cost.
