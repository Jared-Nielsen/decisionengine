---
title: Stochastic Optimization Engine
slug: stochastic
category: Top-level
priority: standard
---

# Stochastic Optimization Engine

## 1. Purpose
The Stochastic Optimization Engine is the mathematical heart of PRISM. Where the surrounding subapps frame, attribute, and explain decisions, this engine solves them. It ingests targets, prices, constraints, and uncertainty distributions and emits an optimal decision plan: an LP relaxation as a warm-start, a deterministic MILP/MINLP solve for the committed plan, a stochastic refinement against scenario trees, and — where justified — an RL-tuned execution policy. It is the engine **Yield & Product Slate**, **Blending & Offsites**, **Crude Scheduling**, **Inventory & Working Capital**, **Turnaround & Capex Scheduler**, **Decarbonization & Transition Simulator**, and the **What-If Simulator** call into when they need to *solve*, not merely *analyze*. Solutions, dual values, scenarios, and policy artifacts produced here are first-class objects elsewhere in PRISM — audited by **Model Explainability** and executed through **Digital Twin & Closed-Loop Execution**.

## 2. Primary Users & Roles
- **Optimization Lead** — owns the model portfolio, formulation choices, and acceptance criteria.
- **Operations Research Engineer** — authors and maintains formulations, decompositions, and cuts.
- **APC Engineer** — translates engine setpoint outputs into controller-ready moves and validates feasibility.
- **Planner (LP / CDU)** — drives the planning-horizon LP/MILP and reconciles to the monthly LP.
- **Trading / Commercial Analyst** — supplies and interprets price-uncertainty inputs and consumes risk outputs.
- **Solver Operator (DevOps / SRE)** — runs the solve fleet, manages licensing, queues, and SLAs.
- **Data Scientist (RL)** — trains, evaluates, and governs reinforcement-learning policies against the twin.
- **Solution Architect** — designs how subapps call the engine and how artifacts flow back through the platform.

## 3. Key Capabilities
The engine is a portfolio of formulations exposed through a common Pyomo modeling layer, dispatched to the appropriate solver, and orchestrated by a scenario manager and policy trainer. The subsections enumerate the formulations and concrete refinery use cases each covers.

### A. Deterministic LP / MILP
1. **Refinery LP — slate optimization.** Full-refinery LP picking crude mix, unit charges, and product disposition. Vars: crude lifts, feed rates, cut yields, blend recipes, sales. Objective: revenue minus crude, energy, logistics, carry. Constraints: capacity, metallurgy, permits, product specs, tankage. 10k–50k vars / 8k–40k constraints; under 60s on Gurobi simplex/barrier.
2. **CDU-charge tuning sub-LP.** Given a fixed crude diet, retunes charge rates and cut points across one or two CDUs. 2k–6k vars; under 5s.
3. **Cut-point economics LP.** Marginal-value analysis on cut-point shifts; produces dual values consumed by Yield & Slate. 1k–3k vars; under 2s.
4. **Multi-period planning LP.** S&OP-horizon model over 4–13 weeks with inventory carry and demand contracts as period-linking constraints. 50k–200k vars; under 5min.
5. **Pooling problem (recursive LP).** Quality-pooled blending with property pseudo-components, solved as iterated LPs with property recursion. 5k–20k vars per pass; 3–8 passes; under 30s total.
6. **Network-flow LP.** Pipeline/MPLX dispatch and mode-mix logistics; vars are arc-time flows. 20k–100k vars; under 2min.
7. **Inventory-balance LP.** Working-capital optimization with carry cost in the objective and service-level floors as constraints. 10k–40k vars; under 30s.
8. **Turnaround-window MILP.** Binaries on unit-down windows over 12–36 months with crew, capex, and margin-loss linkages. 5k–15k binaries; 1% gap; under 10min.
9. **Crew & resource MILP.** Assigns contractor crews and long-lead equipment to TA windows; often solved inside a Benders cut.
10. **Cargo-nomination MILP.** Discrete vessel-laycan and berth-slot assignments with continuous tankage. 2k–10k binaries; under 5min.

### B. MINLP / Nonlinear
11. **FCC yield MINLP.** Empirical SQL-fitted polynomials and sigmoids on severity, cat-to-oil, riser temp embedded as Pyomo constraints. Vars: severity setpoints; objective: product-weighted margin. 500–2k vars; SCIP or BARON; under 30min to 1% gap.
12. **Hydrocracker severity MINLP.** Conversion-vs-yield-vs-H2 nonlinearity with hydrogen-network coupling. Nonconvex; warm-started from twin-validated points.
13. **Reformer severity tradeoff.** Octane vs. hydrogen yield vs. throughput, all nonlinear in WAIT/space velocity. Couples to gasoline pool and hydrogen network simultaneously.
14. **Heat-exchanger network synthesis (HEN).** When-to-clean and which-bypass binaries with quadratic fouling-driven duty loss. Trades efficiency loss against cleaning cost and downtime. 200–1k binaries plus continuous duties.
15. **Pump / compressor scheduling.** Quadratic head-flow curves with on/off binaries across parallel machines; objective is energy cost subject to delivery curves. 1k–5k vars; under 10min.
16. **Hydrogen network MINLP.** Purity-pressure across producers (reformer, SMR), consumers (HCK, HDS), and purifiers (PSA, membrane); nonlinear because purity blends nonlinearly under recycle. 300–1k vars; under 5min.
17. **Steam balance MINLP.** Turbine extraction, letdown valves, and boiler firing with nonlinear enthalpy relations; couples to **Energy & Carbon Intelligence**.
18. **Crude-blend property nonlinearities.** Nonlinear blend rules for cetane, viscosity, cloud via blending indices with nonconvex inverse mapping.

### C. Stochastic Programming & Chance-Constrained
19. **2-stage stochastic LP for crude purchase.** Stage 1 commits cargo lifts under price uncertainty; stage 2 recourses on slate, blends, sales. 50–500-atom tree from a 10k-path Monte Carlo; 1M–5M vars in extensive form; L-shaped/Benders; under 30min.
20. **Multi-stage stochastic for assay variability.** Stagewise scenarios on assay realization vs. nominal with recourse on cut points and recipes; SDDP for longer horizons.
21. **Multi-stage stochastic for crude availability.** Cargo offers appear stochastically; stages map to trading-cycle decision windows. Used by **Crude Scheduling**.
22. **Chance-constrained turnaround scheduling.** *P(slip ≤ Δ) ≥ 0.9* on TA durations via scenario-based MILP or SOC reformulation under Gaussian assumptions. Used by **Turnaround & Capex Scheduler**.
23. **Robust optimization for product-spec compliance.** Uncertainty budget on component qualities so the recipe is feasible for any realization in the budget; reformulates as a slightly larger LP.
24. **Distributionally-robust margin LP.** Wasserstein ball around the empirical price distribution; tail protection without parametric overcommitment.
25. **Chance-constrained logistics.** P(receipt-by-deadline) ≥ threshold under tight tankage. Used by **Integrated Logistics & MPLX**.

### D. Monte Carlo & Risk Analysis
26. **Margin distribution under correlated price moves.** Cargo-basis, crack-spread, exchange-spread paths via copula-correlated normals or block bootstrap; 10k–100k paths; mean, P10/P50/P90, conditional moments.
27. **Outage-risk simulation against the LP plan.** Hazards from **Asset Reliability** drive availability draws; each rerun of the warm-started LP quantifies margin-at-risk.
28. **VaR / CVaR on margin.** 1-day, 1-week, and 1-month VaR and conditional VaR on the plan's realized margin distribution.
29. **Demurrage simulation against vessel ETAs.** ETA distributions (AIS noise, weather, port congestion) drive Monte Carlo on laytime and demurrage; consumed by Crude Scheduling.
30. **Price-shock stress test.** Discrete-event scenarios (e.g., +$10/bbl WTI, –$5/bbl crack) propagate through the LP; reports capital-at-risk to **Inventory & Working Capital Optimization**.
31. **Reblend-risk simulation.** Online-analyzer noise plus lab-lag distributions on tank certification probability; feeds **Blending & Offsites**.

### E. Reinforcement Learning
32. **Setpoint policy learning.** Policies trained against the twin simulator translate optimizer targets into small controller moves respecting rate and constraint-distance penalties; consumed by **Digital Twin**. PPO/SAC via Ray RLlib.
33. **Inventory-position policy under stochastic demand.** Per-tank reorder/move triggers under demand and price signals with service-level chance constraints; cuts working capital below static LP targets.
34. **Cargo-nomination policy.** Sequential decisions on cargo lifts under shifting trading P&L and tank state; trained on historical and synthetic offer streams.
35. **Dynamic spot-vs-term mix policy.** Adapts spot/term blend as curve and basis evolve; complements the deterministic LP's term commitments.
36. **Crew-dispatch / maintenance-window-shifting policy.** Shifts maintenance windows hours-to-days as constraints and prices evolve, with hard safety guards from **Process Safety**.

### F. Hybrid & Decomposition
37. **Benders decomposition for plant + logistics.** Master MILP on logistics binaries; sub-LPs on refinery operations; cut iteration until convergence. Splits a 2M-variable joint problem when Crude Scheduling and the Refinery LP must reconcile tightly.
38. **Lagrangian relaxation for multi-site coordination.** Relaxes inter-site crude-allocation and product-exchange constraints; price iteration converges on a near-optimal allocation across MPC's refinery footprint.
39. **Column generation for complex blend recipes.** Blend columns generated on-the-fly when recipe templates are combinatorially large; used inside the pooling problem for premium-grade pools.
40. **Rolling-horizon MPC.** Outer loop resolves a shrinking-horizon scheduling problem every 5–15min, committing only the first stage; engine handles warm-start and basis transfer.
41. **Scenario decomposition (progressive hedging).** Per-scenario subproblems with augmented-Lagrangian penalties; large scenario trees parallelize across the solve fleet.
42. **Hybrid LP→MILP→stochastic→RL pipeline.** Default end-to-end: LP relaxation seeds MILP, MILP seeds the stochastic refinement, stochastic optimum seeds RL fine-tune. Stages are optional and short-circuitable.

**Tech stack.** Pyomo as the algebraic modeling layer; Gurobi as the default LP/MILP solver; SCIP and BARON for nonconvex MINLP; Pyomo.DAE for dynamic units; a custom scenario generator built on copulas + scenario reduction; Ray RLlib for RL training; MLflow for experiment tracking and policy lineage; Cognite CDF as the canonical input-data plane. Solver licensing and fleet management is owned by the Solver Operator role.

## 4. Data Inputs
- **Refinery streams & properties** — PI tags (1s–1min flows/temps, 1–5min compositions) plus lab data (batch, hourly–daily); tag-to-variable mapping governed by the Data Foundation knowledge graph.
- **Yield correlations** — calibrated against historical ops and live-validated by **Digital Twin**; surfaced as constraint blocks includable per run.
- **Market price feeds** — Argus, Platts, internal forecast curves; real-time ticks plus end-of-day marks; uncertainty distributions per commodity and tenor.
- **Crude availability / cargo offers** — stream of tradable offers (windows, qualities, prices) from **Crude Scheduling**.
- **Constraint data** — unit limits, tankage, segregation, environmental permits, hydraulic limits, regulatory caps; versioned and auditable.
- **Reliability / availability** — unit-level hazard rates and outage distributions from **Asset Reliability**.
- **Logistics windows** — pipeline batches, berth windows, terminal lineups from **Integrated Logistics & MPLX**.
- **Uncertainty distributions** — price (correlated multivariate), demand, outage hazards, weather; reproducible from seeds.
- **RL training environment** — twin-driven simulator with calibrated unit models and disturbance generators; isolated from the production twin.

## 5. Data Outputs & Downstream Consumers
- **Recommended slate, blend recipes, and schedules** → **Yield & Product Slate**, **Blending & Offsites**, **Crude Scheduling**, **Turnaround & Capex Scheduler**.
- **Setpoint targets** → **Digital Twin & Closed-Loop Execution** (which validates and writes to APC/DCS).
- **Margin attribution / decomposed dual values** → **Margin Intelligence** for live attribution.
- **Audit artifacts** (formulation hash, solver log, parameter file, container image digest) → **Model Explainability & Audit Trail**.
- **Scenario library** (tree, atoms, weights, generator seeds) → **What-If Simulator**.
- **Capital-release recommendations** → **Inventory & Working Capital Optimization**.
- **CO2 abatement portfolio results** → **Decarbonization & Transition Simulator**.
- **Reliability-aware schedules** → **Asset Reliability** and **Process Safety** for cross-checks.

## 6. KPIs & Success Metrics
- **Solve-time SLA.** Small LPs under 5s; full plant LP under 60s; multi-site MILP under 15min; 2-stage stochastic under 30min; full MINLP under 2h.
- **Optimality gap targets.** 1% relative MIP gap for production runs; 0.1% for benchmark/audit runs.
- **Margin uplift.** Engine-attributed $/bbl improvement vs. baseline planning, measured in shadow mode for 90 days before activation and continuously thereafter.
- **Recommendation acceptance rate.** Fraction of engine outputs that planners and operators promote unmodified, by calling subapp.
- **Scenario coverage.** Number of simulated futures per stochastic solve and fraction of variance explained relative to a 100k-path reference.
- **RL policy regret.** Backtest regret of the RL policy versus an offline-optimal solution on the same trace.
- **Recovery time from infeasibility.** Median wall-clock from infeasible solve to a feasible repaired solution (via constraint relaxation and IIS analysis).
- **Reproducibility.** Bit-identical results given the same seed, container hash, and input snapshot — required for governance.

## 7. Integration Points
- **Targets in** — economic targets and dual signals from **Margin Intelligence** and **Yield & Slate**.
- **Setpoints out** — to **Digital Twin & Closed-Loop Execution** for feasibility check and APC/DCS write-back.
- **Scenarios out / in** — solutions and scenario trees to **What-If Simulator**; ad-hoc scenarios back for sensitivity studies.
- **Feedstock data** — assay, basis, and offer streams from **Feedstock Intelligence** and **Crude Scheduling**.
- **Logistics constraints** — pipeline, terminal, and berth windows from **Integrated Logistics & MPLX**.
- **Reliability & TA constraints** — availability hazards from **Asset Reliability**; TA-window structure from **Turnaround & Capex Scheduler**.
- **Attribution out** — margin decomposition to **Margin Intelligence**; reconciled volumes to **Production Accounting**.
- **Governance** — every solve logged to **Model Explainability** with formulation hash, solver log, duals, and feature attribution; **Cybersecurity & OT Resilience** governs OT-boundary egress.
- **Knowledge graph** — optimizer-decision edges linking input snapshot → formulation → solve → recommendation → realized outcome.

## 8. UI / Multimonitor Considerations
Primary view is a scenario-tree explorer paired with a solution browser: left rail is the active scenario tree (atoms, probabilities, branching variables); center is the solution table with decision variables, duals, and reduced costs; right rail is the constraint-pressure stack showing binding constraints and slack. Second monitor shows live solve metrics — incumbent vs. best bound, MIP gap over time, infeasibility radar, sub-solve fan-out, queue depth — plus a Pareto-front explorer for multi-objective runs (margin vs. carbon, margin vs. risk). A third monitor mode hosts the RL training console: episode reward curves, action heatmaps, safety-violation counters. All views are popout-friendly with chromeless mode for control-room walls; refresh is sub-second for telemetry, event-driven for solutions, and on-demand for full tree re-renders.

## 9. Constraints & Open Questions
- **Solver licensing.** Gurobi seat and machine costs at this scale are non-trivial; SCIP and HiGHS evaluated as fallbacks for non-critical workloads.
- **MINLP solver maturity.** BARON, Couenne, and SCIP each have known weaknesses on refinery-scale nonconvex problems; for some formulations the engine falls back to convex envelopes plus local refinement.
- **RL safety validation.** Policies influencing setpoints must be validated against shielded simulators and kept under operator-confirmed promotion until shadow-mode KPIs are met; **Process Safety** constraints are hard guards on the action space.
- **Change management for autonomous solves.** MOC, audit, and rollback procedures for autonomously deployed solutions are still being defined per site.
- **Data handling.** Some constraints encode commercially or regulatorily sensitive information (counterparty exposure, NDA-bound contracts, ITAR-relevant assets); per-artifact handling labels segregate outputs accordingly.
- **On-prem vs. cloud GPU.** RL training is GPU-bound; placement is negotiated against data-egress, latency, and licensing constraints.
- **Model lineage governance.** Every formulation, solver build, and policy checkpoint must be reproducible from a hash; **Model Explainability** is the enforcing contract, but cross-subapp lineage upstream is still maturing.
- **Open: warm-start economics.** How much warm-start signal can flow from calling subapps before warm-starting becomes a hidden coupling that breaks reproducibility.
- **Open: who owns objective weights.** Multi-objective runs (margin, carbon, risk, working capital) require an authoritative weighting policy; today this is per-run and not enterprise-governed.
