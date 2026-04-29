---
title: Cybersecurity & OT Resilience Monitoring
slug: cybersecurity-ot
category: Governance & Trust
priority: standard
---

# Cybersecurity & OT Resilience Monitoring

## 1. Purpose
Cybersecurity & OT Resilience Monitoring extends PRISM's value beyond economics into the trust layer that keeps the platform — and the refineries it touches — safe to operate. It monitors the OT/IT boundary, control-system health, and PRISM's own privileged actions (especially Digital Twin write-backs) so that cyber risk is visible alongside margin and safety risk.

## 2. Primary Users & Roles
- **OT Security Engineer** — owns ICS network monitoring and segmentation.
- **SOC Analyst** — investigates alerts and suspicious traffic.
- **Controls Engineer** — confirms benign operational changes vs. anomalies.
- **Compliance Lead** — manages NIST CSF, IEC 62443, and TSA pipeline directives.
- **Site IT/OT Manager** — coordinates response and patching cycles.

## 3. Key Capabilities
- Passive OT network monitoring (asset discovery, baseline traffic).
- Detection rules for ICS-specific TTPs (Modbus/OPC anomalies, unauthorized writes).
- Privileged-action monitoring for PRISM write-backs to APC/DCS.
- Vulnerability and patch-status registry mapped to assets.
- Segmentation health and dual-homed-host detection.
- Incident-response runbook integration with SOC ticketing.
- IEC 62443 zone/conduit compliance scoring.
- Tabletop and red-team event capture for resilience metrics.

## 4. Data Inputs
- OT network sensors (Claroty, Nozomi, Dragos, or equivalent) (real-time).
- Firewall and IDS logs (real-time).
- Endpoint telemetry from OT-approved agents (real-time).
- PRISM audit events from Model Explainability (event-driven).
- Patch-management and CMDB data (daily).
- Threat-intel feeds (CISA, ISAC) (daily).

## 5. Data Outputs & Downstream Consumers
Publishes OT risk posture, anomaly alerts, and write-back governance status to **Digital Twin** (as a hard gate on closed-loop execution), **Process Safety**, and the SOC. Resilience metrics feed enterprise risk and board reporting.

## 6. KPIs & Success Metrics
- Mean time to detect OT anomaly: under 15 minutes.
- Unauthorized control-system writes: zero.
- IEC 62443 zone compliance: 95%+ on critical zones.
- Patch SLA on critical OT vulnerabilities: 100% within agreed window.
- Tabletop exercises completed: quarterly cadence.

## 7. Integration Points
Hard gate on Digital Twin write-backs — if posture is degraded, closed-loop moves are blocked. Feeds risk context to Process Safety. Knowledge-graph edges link assets to zones to vulnerabilities to PRISM permissions.

## 8. UI / Multimonitor Considerations
Primary view is a zone-and-conduit map with traffic-light posture and live alert feed. Supporting panels: asset inventory, anomaly detail, response runbooks. Second-monitor mode shows the zone map chromeless full-screen for SOC walls; refresh cadence is 30 seconds for alerts and event-driven for incidents.

## 9. Constraints & Open Questions
- OT monitoring must remain passive — no active scanning of safety-critical assets.
- Data residency and segmentation rules vary by site and vendor.
- Open: depth of integration with enterprise SIEM vs. dedicated OT SOC.
- Open: how to present cyber posture to non-security users (operations, planning).
