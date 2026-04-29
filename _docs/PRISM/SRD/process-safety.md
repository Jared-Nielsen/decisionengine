---
title: Process Safety & Operational Risk Management
slug: process-safety
category: Asset Performance
priority: standard
---

# Process Safety & Operational Risk Management

## 1. Purpose
Process Safety & Operational Risk Management is PRISM's continuous early-warning layer for the events that cause the largest financial and human consequences. It monitors safety-critical instrumentation, alarm rationalization, and operating-envelope deviations in real time, and translates risk into actionable barrier-health views aligned with PSM and OSHA requirements.

## 2. Primary Users & Roles
- **Process Safety Engineer** — owns barrier health and risk reviews.
- **Operations Lead** — receives envelope-violation alerts on shift.
- **HSE Manager** — tracks leading indicators and incident investigations.
- **Alarm Management Specialist** — tunes alarm flood and chattering metrics.
- **Site Leadership** — uses risk dashboards for governance reviews.

## 3. Key Capabilities
- Live operating-envelope monitoring with safe operating limit (SOL) status.
- Barrier-health scorecard (instrumented, mechanical, procedural) per LOPA scenario.
- Alarm performance KPIs (rate, flood, standing, chattering) per ISA 18.2.
- SIF/SIS proof-test tracking and overdue-test alerts.
- Bypass and override registry with auto-expiry and approval workflow.
- Loss-of-containment leading indicators (Tier 3/4 PSM).
- Incident investigation workspace with timeline reconstruction.
- Integration with MOC system for risk-relevant changes.

## 4. Data Inputs
- PI System process tags including SIS variables (1-second).
- Alarm and event historian (real-time).
- SAP PM proof-test schedules and results (near real-time).
- MOC system change records (event-driven).
- Operator round and inspection findings (event-driven).
- Asset Reliability bad-actor and corrosion data (event-driven).

## 5. Data Outputs & Downstream Consumers
Publishes barrier-health states, envelope deviations, and bypass registry to **Cybersecurity & OT Resilience**, **Digital Twin** (as hard constraints), **Turnaround Scheduler** (proof-test alignment), and **Margin Intelligence** (so margin moves are blocked when barriers are degraded).

## 6. KPIs & Success Metrics
- Tier 1+2 process-safety events: zero target.
- Overdue SIF proof tests: zero standing.
- Alarm rate per operator: under 6/hour average.
- Standing alarms over 30 days: under 5 per console.
- Operating envelope time-in-violation: under 0.5%.

## 7. Integration Points
Acts as a hard veto on Digital Twin moves when barriers are degraded; feeds risk context to the Stochastic Optimizer's constraint set. Knowledge-graph edges connect hazards to barriers to assets to operating modes for traceable safety-case views.

## 8. UI / Multimonitor Considerations
Primary view is a barrier-health bowtie display with traffic-light status. Supporting panels: alarm KPIs, bypass registry, envelope deviations. Second-monitor mode shows the bowtie chromeless full-screen for control-room walls; refresh cadence is 5 seconds for envelope status, 60 seconds for KPIs.

## 9. Constraints & Open Questions
- Must respect site PHA and LOPA review cadence — automated changes require SME sign-off.
- Reporting schemas align to API 754 and OSHA PSM definitions.
- Open: integration depth with site emergency response systems.
- Open: how to display human-factors leading indicators credibly.
