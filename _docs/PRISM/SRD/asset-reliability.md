---
title: Asset Reliability & Predictive Maintenance
slug: asset-reliability
category: Asset Performance
priority: standard
---

# Asset Reliability & Predictive Maintenance

## 1. Purpose
Asset Reliability & Predictive Maintenance fuses sensor-driven anomaly detection with maintenance history to predict equipment failures, prioritize work orders by economic impact, and protect throughput. It turns reliability from a reactive cost center into a quantifiable margin contributor by tying every asset risk to a $/day exposure.

## 2. Primary Users & Roles
- **Reliability Engineer** — owns failure-mode coverage and model tuning.
- **Maintenance Planner** — schedules work orders against risk and resource availability.
- **Rotating Equipment Specialist** — investigates compressor, pump, and turbine alerts.
- **Inspector** — manages fixed-equipment thickness and corrosion data.
- **Operations Lead** — receives risk-of-trip notifications during shift.

## 3. Key Capabilities
- Anomaly detection on rotating and fixed equipment via vibration, temperature, pressure, and process tags.
- Failure-mode models tied to ISO 14224 taxonomy.
- Risk-ranked work-order queue with $/day downside if deferred.
- Corrosion and thickness trend analysis with rate-of-loss alerts.
- Maintenance-window optimizer aligning multiple jobs to one outage.
- Bad-actor list and Pareto of repeat offenders.
- Spare-parts criticality flagging integrated with SAP MM.
- Integration with Seeq for engineer-driven investigation workflows.

## 4. Data Inputs
- PI System and vibration historians (1-second to 1-minute).
- Seeq investigation outputs and tag annotations (event-driven).
- SAP PM work-order and notification history (near real-time).
- Inspection database (UT, RT, visual) (batch, per inspection).
- OEM bulletins and reliability library (batch).
- Process-state context from Digital Twin (event-driven).

## 5. Data Outputs & Downstream Consumers
Publishes asset risk scores, predicted-failure timelines, and recommended work orders to **Turnaround & Capex Scheduler**, **Stochastic Optimizer** (as availability constraints), **Process Safety**, and **Margin Intelligence**. Bad-actor data feeds the **Decarbonization Simulator** for replacement business cases.

## 6. KPIs & Success Metrics
- Unplanned downtime reduction: 20% in two years.
- Predictive-alert true-positive rate: 70%+.
- Mean time to detect impending failure: 7+ days median lead time.
- Maintenance cost per available barrel: 5% reduction year one.
- Work-order schedule adherence: 90%+.

## 7. Integration Points
Provides equipment availability constraints to the Stochastic Optimizer and Turnaround Scheduler. Consumes operating context from Digital Twin to reduce false positives. Knowledge-graph edges connect tags to assets to maintenance history to economic exposure.

## 8. UI / Multimonitor Considerations
Primary view is an asset risk grid with criticality and $/day sorting. Supporting panels: vibration trends, work-order queue, inspection timeline. Second-monitor mode shows the risk grid chromeless with a side rail of active alerts; refresh cadence is 60 seconds for sensor-driven scores.

## 9. Constraints & Open Questions
- Vibration data sampling and storage policies vary by site.
- Some legacy assets lack instrumentation — model coverage will be uneven.
- Open: thresholds for auto-creating SAP notifications vs. engineer review.
- Open: how to incorporate operator round / mobile-inspection findings.
