---
title: Digital Twin & Closed-Loop Execution
slug: digital-twin
category: Production Optimization
priority: highest
---

# Digital Twin & Closed-Loop Execution

## 1. Purpose
The Digital Twin & Closed-Loop Execution subapp is the highest-ROI feature of PRISM. It maintains a live, calibrated process model of each refinery and translates economic targets from upstream apps into validated setpoints that can be pushed to APC and DCS systems with operator confirmation. This is where the platform's recommendations actually become realized margin.

## 2. Primary Users & Roles
- **APC Engineer** — owns model calibration and controller health.
- **Process Engineer** — validates twin predictions and tunes constraints.
- **Operations Lead** — accepts, modifies, or rejects setpoint moves.
- **Reliability Engineer** — reviews twin-flagged operating risk.
- **Optimization Lead** — closes the loop between optimizer outputs and execution.

## 3. Key Capabilities
- Live first-principles + ML hybrid models for major units (CDU, FCC, hydrocrackers, reformers).
- Continuous twin calibration against PI System tags with drift alerts.
- Setpoint recommendation queue with confidence, expected $/hr, and constraint guardrails.
- Operator-in-the-loop accept/reject workflow with reason codes.
- Direct write-back to APC (DMC, RMPCT, Aspen DMC3) under permission control.
- Backcasting view comparing twin prediction vs. actual outcome per move.
- Constraint-violation forecasting (hours to limit) on critical variables.
- Replay and what-if branch for post-incident learning.

## 4. Data Inputs
- PI System process tags (1-second to 1-minute).
- APC controller status, limits, and move history (real-time).
- Lab data for periodic recalibration (batch, hourly to daily).
- Yield & Product Slate target streams (event-driven).
- Energy & Carbon target firing rates (event-driven).
- Asset Reliability availability and constraint flags (event-driven).

## 5. Data Outputs & Downstream Consumers
Pushes validated setpoints to APC/DCS; publishes realized vs. expected outcomes to **Margin Intelligence** for attribution, to **Model Explainability & Audit Trail** for governance, and to the **Stochastic Optimizer** as feedback. Calibrated twin states feed the **What-If Simulator**.

## 6. KPIs & Success Metrics
- Closed-loop margin capture: target $1.50–$3.00/bbl on enabled units.
- Twin prediction error on key variables: under 2% MAPE.
- Operator acceptance rate of recommendations: 75%+ on mature units.
- Time from optimizer signal to setpoint write: under 60 seconds.
- Constraint-violation incidents caused by twin moves: zero.

## 7. Integration Points
Central execution layer for the entire platform — consumes targets from Yield, Energy, Blending, and the Stochastic Optimizer; sends every move and outcome to Model Explainability. Knowledge-graph edges link twin predictions to realized outcomes for traceability.

## 8. UI / Multimonitor Considerations
Primary view is a unit schematic with live tag overlays, recommendation cards, and a constraint-distance meter. Supporting panels: model health, move queue, backcast. Second-monitor mode shows the unit schematic chromeless full-screen with a side rail of pending moves; refresh cadence is 5 seconds for tags and event-driven for recommendations. Designed for control-room wallboards.

## 9. Constraints & Open Questions
- Write-back to APC requires site-by-site MOC and cybersecurity sign-off.
- Models must degrade gracefully when calibration drift exceeds threshold.
- Open: liability and audit framework for autonomous setpoint moves.
- Open: how much human review is required per unit type and shift.
