---
title: Blending & Offsites Optimization
slug: blending-offsites
category: Production Optimization
priority: standard
---

# Blending & Offsites Optimization

## 1. Purpose
Blending & Offsites Optimization is where realized margin is most often won or lost — small quality giveaways, off-spec re-blends, and tank-management mistakes erase yield gains made upstream. This subapp continuously optimizes recipes, monitors tanks, and protects against giveaway and reblend events across gasoline, diesel, jet, and specialty pools.

## 2. Primary Users & Roles
- **Blender Operator** — executes recipes and adjusts component flows.
- **Offsites Coordinator** — manages tank assignments and movements.
- **Product Quality Engineer** — sets spec margins and reviews certificates.
- **Economist** — tunes giveaway targets against component values.
- **Movement Scheduler** — coordinates outbound shipments with finished-tank readiness.

## 3. Key Capabilities
- Live recipe optimization with property and economic constraints.
- Quality giveaway dashboard per pool, per spec, with $/day cost.
- Tank inventory and certificate-readiness tracking.
- Re-blend prediction model warning before a tank goes off-spec.
- Component value pricing using marginal yields from upstream units.
- Auto-generated certificates of analysis with audit trail.
- Multi-grade blend planner for upcoming shipment windows.
- Component-availability check against tank heels and inbound feeds.

## 4. Data Inputs
- PI System tank levels, flows, and online analyzer data (1-minute).
- Lab spec results and certified properties (batch, per draw).
- SAP shipment commitments and grade specs (hourly).
- Yield & Product Slate marginal component values (event-driven).
- Market product prices (real-time).
- Movement schedule from Crude Scheduling / Logistics (15-minute).

## 5. Data Outputs & Downstream Consumers
Publishes optimal recipes, giveaway alerts, finished-product readiness, and certificates consumed by **Inventory & Working Capital Optimization**, **Integrated Logistics & MPLX**, **Margin Intelligence**, and **Production Accounting**. Re-blend forecasts feed the **Stochastic Optimizer**.

## 6. KPIs & Success Metrics
- Octane and cetane giveaway: target under 0.3 above spec.
- Re-blend events per quarter: 50% reduction in year one.
- Blend-to-ship cycle time: under 24 hours for 90% of batches.
- Recipe optimization solve time: under 30 seconds.
- Certificate first-pass approval rate: 99%+.

## 7. Integration Points
Pulls component marginal values from Yield & Product Slate; pushes finished-tank readiness to Logistics and Inventory apps. Updates the knowledge graph with blend-to-tank-to-shipment edges. Sends recipe candidates to the What-If Simulator and Digital Twin for closed-loop execution.

## 8. UI / Multimonitor Considerations
Primary view is a tank-and-recipe board with property bars and spec margins. Supporting panels: giveaway tracker, certificate queue, shipment timeline. Second-monitor mode emphasizes the tank board with real-time recipe sliders and chromeless framing; refresh cadence is 30 seconds.

## 9. Constraints & Open Questions
- Lab turnaround time is the primary bottleneck on closed-loop blending.
- Specifications vary by terminal/customer and require versioned spec library.
- Open: how aggressively to act on online-analyzer data without lab confirmation.
- Open: ownership of certificate sign-off in automated mode.
