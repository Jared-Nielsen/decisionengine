// Static knowledge base compiled from all PRISM documentation.
// Shared by SearchDropdown and CopilotPanel — do NOT add internet-sourced content here.

export const PRISM_CORPUS = `
=== PRISM PLATFORM OVERVIEW ===
PRISM (Process & Refinery Intelligence System) is Marathon Petroleum Corporation's (MPC) enterprise refinery intelligence platform. It covers 13 MPC refineries, exposes 14 Intelligence Lenses, and integrates PI System, Seeq, SAP, MPLX SCADA, Cognite CDF, and market-price feeds. The platform architecture is built around six execution silos: (1) Business Requirements & Success Metrics, (2) Data Foundation & Integration, (3) Core Stochastic Optimization Engine, (4) Real-Time Margin Capture & Prescriptive Layer, (5) Operator-Facing UX & Visualization, (6) Governance, Audit & Explainability.

Tech stack: React + TypeScript (Vite) frontend; Python / Pyomo / Gurobi back-end optimization; Cognite CDF as the canonical data plane; Azure cloud; Tailwind CSS with ink-950 dark palette; Framer Motion animations; React Router v6.

=== MPC REFINERIES (13 ACTIVE) ===
Galveston Bay TX (GB) — 593 kbd — Gulf Coast
Garyville LA (GVL) — 596 kbd — Gulf Coast
Catlettsburg KY (CAT) — 291 kbd — Midwest
Robinson IL (ROB) — 253 kbd — Midwest
Detroit MI (DET) — 140 kbd — Midwest
Canton OH (CAN) — 102 kbd — Midwest
St. Paul Park MN (SPP) — 105 kbd — Midwest
Mandan ND (MAN) — 71 kbd — Midwest
Los Angeles CA (LAR) — 365 kbd — West Coast
Anacortes WA (ANA) — 119 kbd — West Coast
Martinez RFF CA (MTZ) — 730 MMgpy renewable diesel — West Coast
Salt Lake City UT (SLC) — 58 kbd — West Coast (Mid-Continent)
El Paso TX (ELP) — 133 kbd — Mid-Continent
Fleet total: ~2.9 MMbpd conventional + 730 MMgpy RD.

=== NAVIGATION STRUCTURE ===
Top-Level: Mission Control · Command Center · Satellite View Analyzer · Margin Intelligence · Stochastic Optimizer · Turnaround & Capex Scheduler · What-If Simulator
Intelligence — Supply & Feedstock: Feedstock Intelligence · Crude Scheduling & Trading
Intelligence — Production Optimization: Yield & Product Slate Maximizer · Energy & Carbon Intelligence · Blending & Offsites Optimization · Digital Twin & Closed-Loop Execution (highest ROI)
Intelligence — Asset Performance: Asset Reliability & Predictive Maintenance · Process Safety & Operational Risk
Intelligence — Logistics Network: Integrated Logistics & MPLX · Inventory & Working Capital Optimization
Intelligence — Sustainability & Transition: Decarbonization & Transition Simulator
Intelligence — Governance & Trust: Model Explainability & Audit Trail · Cybersecurity & OT Resilience · Production Accounting & Reconciliation
Utility: Analytics & KPIs · Data Foundation · Reports & Exports

=== KPI GROUPS (8) ===
margin — Net realized margin ($/bbl), gross margin ($/bbl), crack-to-realized gap ($/bbl), 3-2-1 crack capture (%), gasoline blend giveaway ($/d), distillate giveaway ($/d), slate optimization gap ($/bbl)
yield — Liquid volume yield (vol%), distillate yield (vol%), FCC gasoline yield (vol%), coke make (wt%), hydrogen consumption (scf/bbl), LP-to-actual yield variance
energy — Energy Intensity Index (EII, dimensionless vs. Solomon baseline), scope 1+2 CO2 intensity (kg/bbl), steam balance (kpph), fired-heater efficiency (%)
reliability — Mechanical availability (%), Overall Equipment Effectiveness (OEE %), bad-actor downtime count, MTBF (days), corrosion allowance remaining
safety — Tier 1+2 PSE events, SIF proof-test overdue count, alarm rate (per operator/hr), operating envelope time-in-violation (%), bypass registry standing
accounting — Daily material-balance close rate, unexplained loss/gain (% of throughput), custody-transfer meter proving compliance (%)
inventory — Working-capital deployed ($/bbl × price + carry), aged inventory (>60 d, %), days-of-supply at critical terminals
capture — Optimization acceptance rate (%), closed-loop margin capture ($/bbl), setpoint write latency (s), model prediction error (MAPE %)

=== LENS 1 — MARGIN INTELLIGENCE ===
Purpose: Real-time attribution of refinery margin to individual decisions — crude mix, yields, product specs, logistics, energy. Surfaces gaps vs. LP plan and isolates dollar-value drivers.
Key capabilities: live margin waterfall by driver; crack-spread and crude-diff tracking; blend giveaway monetization; scenario comparison vs. LP baseline.
KPI targets: net realized margin target $12.50/bbl; 3-2-1 capture target 92%; gasoline giveaway target <$50k/d.
Integrations: receives attribution feeds from Yield & Slate, Blending, Energy; publishes to Stochastic Optimizer and Production Accounting.

=== LENS 2 — STOCHASTIC OPTIMIZATION ENGINE ===
Purpose: Mathematical core — LP/MILP/MINLP solves for slate, blending, logistics; 2-stage stochastic programs for crude purchase under price uncertainty; Monte Carlo for margin-at-risk; RL policies for setpoint execution.
Key formulations: Refinery LP (10k–50k vars, <60s Gurobi); Multi-period planning LP (50k–200k vars, <5min); FCC yield MINLP (SCIP/BARON, <30min); 2-stage stochastic crude LP (L-shaped/Benders, <30min); RL setpoint policy (PPO/SAC, Ray RLlib).
Tech stack: Pyomo modeling layer; Gurobi (LP/MILP); SCIP/BARON (MINLP); MLflow experiment tracking; Cognite CDF data plane.
Solve SLAs: small LP <5s; full plant LP <60s; multi-site MILP <15min; stochastic <30min; MINLP <2h.
Integrations: calls into by Yield, Blending, Crude Scheduling, Inventory, Turnaround, Decarbonization, What-If; outputs to Digital Twin (setpoints), Margin Intelligence (duals), Model Explainability (audit).

=== LENS 3 — YIELD & PRODUCT SLATE MAXIMIZER ===
Purpose: Continuously compares unit-by-unit yield mix to economically optimal slate; surfaces shift opportunities measured in $/bbl.
Key capabilities: live yield attribution vs. LP target; marginal-value-of-cut calculator ($/bbl per stream shift); SOC (suggested operating change) card generation; cross-refinery stream redirect comparison; backtest harness.
KPI targets: yield-driven margin uplift +$0.20/bbl; quality giveaway reduction 25%; SOC adoption rate 70%+; LP-to-actual yield variance <1%.
Data inputs: PI System unit yields (1–5 min); lab/assay product specs; market price feeds; internal LP economics; Feedstock Intelligence crude mix; SAP product commitments.
Integrations: pushes targets to Digital Twin; receives asset-availability flags from Asset Reliability; feeds What-If Simulator marginal values.

=== LENS 4 — ENERGY & CARBON INTELLIGENCE ===
Purpose: Tracks and optimizes energy consumption, steam balance, fired-heater efficiency, and GHG emissions. Benchmarks against Solomon EII and MPC internal targets.
Key capabilities: live EII vs. Solomon benchmark; scope 1+2 CO2 intensity tracking (kg/bbl); steam balance (kpph) and turbine extraction optimization; fouling detection and heat-exchanger clean-cycle recommendations; energy cost attribution ($/MMBtu); carbon-credit and LCFS tracking.
KPI targets: EII target (Solomon peer group); scope 1+2 intensity reduction roadmap; steam export efficiency >85%; fouling-driven throughput loss <0.5%.
Data inputs: PI System flow/temp tags (1s–1min); combustion analyzer (5 min); lab data for correction factors; SAP energy purchase data; carbon-market feeds.
Integrations: feeds fired-heater and steam targets to Digital Twin; provides GHG baselines to Decarbonization Simulator; publishes energy cost to Margin Intelligence.
Units used: EII (dimensionless index vs. 100 = Solomon median), kpph (thousand pounds per hour steam), MMBtu/bbl, kg CO2/bbl.

=== LENS 5 — ASSET RELIABILITY & PREDICTIVE MAINTENANCE ===
Purpose: Detects incipient equipment failures, ranks bad actors by margin-at-risk, and generates predictive maintenance work orders.
Key capabilities: ML-driven anomaly detection on PI System tags; remaining useful life (RUL) estimation (Weibull, XGBoost); bad-actor pareto with $/day margin impact; automated PM work-order generation to SAP PM; corrosion-circuit monitoring with thickness trending; MTBF/MTTR tracking per asset class; maintenance schedule optimizer (crew + parts + window).
KPI targets: mechanical availability target (site-dependent, typically 96–98%); OEE %; bad-actor downtime <X hrs/quarter; MTBF improvement 15% year-over-year; predictive catch rate vs. reactive events 80%+.
Data inputs: PI System vibration, temp, pressure tags (1s–1min); inspection findings (event-driven); SAP PM history (batch); reliability engineering data (batch).
Integrations: publishes availability flags to Yield & Slate, Digital Twin, Stochastic Optimizer, Turnaround Scheduler; feeds hazard rates to Stochastic Monte Carlo; pushes work orders to SAP PM.

=== LENS 6 — PROCESS SAFETY & OPERATIONAL RISK ===
Purpose: Continuous early-warning layer for process safety events — monitors safety-critical instrumentation, alarm KPIs, and operating envelope deviations in real time.
Key capabilities: live operating-envelope monitoring with SOL (safe operating limit) status; barrier-health scorecard (instrumented, mechanical, procedural) per LOPA scenario; alarm KPIs per ISA 18.2 (rate, flood, standing, chattering); SIF/SIS proof-test tracking with overdue alerts; bypass and override registry with auto-expiry; loss-of-containment leading indicators (Tier 3/4 PSM); incident investigation workspace.
KPI targets: Tier 1+2 PSE events = zero; overdue SIF proof tests = zero; alarm rate <6/operator/hr; standing alarms >30d <5 per console; envelope time-in-violation <0.5%.
Integrations: hard veto on Digital Twin setpoint moves when barriers are degraded; feeds risk context to Stochastic Optimizer constraint set; aligns proof-test windows with Turnaround Scheduler.
Standards: API 754 (PSE reporting), OSHA PSM, ISA 18.2 (alarm management).

=== LENS 7 — CRUDE SCHEDULING & TRADING INTEGRATION ===
Purpose: Converts approved feedstock decisions into an executable movement plan across vessels, pipelines, terminals, and tank farms; keeps trading book hedges in sync.
Key capabilities: multi-swimlane Gantt (vessels, pipeline batches, terminal tanks, refinery receipt); automatic conflict detection (tank heel, segregation, berth window, ullage); hedge-coverage view tying physical barrels to trading book; demurrage cost forecasting with vessel ETA Monte Carlo; slot-swap suggestions; pre-clear workflow; trade-ticket round-trip to trading system; replay mode for planned vs. actual.
KPI targets: demurrage cost reduction 10%+ YoY; schedule adherence 95% within 24h; tank-segregation incidents = zero; hedge-to-physical reconciliation drift <0.5% by cycle close; re-plan time after disruption <15 min.
Data inputs: AIS vessel tracking (real-time); MPLX pipeline/terminal (15 min); SAP nominations and trade tickets; PI System tank gauging (1 min); Feedstock Intelligence approved-crude list.

=== LENS 8 — BLENDING & OFFSITES OPTIMIZATION ===
Purpose: Continuously optimizes gasoline, diesel, jet, and specialty blend recipes; protects against giveaway, off-spec re-blends, and tank-management losses.
Key capabilities: live recipe optimization with property and economic constraints; quality giveaway dashboard ($/day per pool per spec); tank inventory and certificate-readiness tracking; re-blend prediction model; component value pricing from marginal LP yields; auto-generated certificates of analysis; multi-grade blend planner.
KPI targets: octane/cetane giveaway <0.3 above spec; re-blend events/quarter 50% reduction year 1; blend-to-ship cycle time <24h for 90% of batches; recipe solve time <30s; certificate first-pass approval 99%+.
Data inputs: PI System tank levels/flows/online analyzer (1 min); lab spec results (batch per draw); SAP shipment commitments (hourly); market product prices (real-time).
Units: octane (R+M/2), cetane index, RVP (psi), sulfur (ppm), vol%, wt%.

=== LENS 9 — DECARBONIZATION & TRANSITION SIMULATOR ===
Purpose: Stress-tests multi-decade investment paths — efficiency retrofits to renewable diesel, hydrogen, CCS, SAF — against carbon prices, demand-shift scenarios, and policy regimes.
Key capabilities: scenario library (IEA NZE, current policies, custom); project portfolio simulator (NPV, IRR, abatement cost $/ton); pathway modeling (RD, SAF, blue/green H2, CCS, electrification); marginal abatement cost curve generator; transition-risk stress test; multi-decade financial roll-up with scope 1/2/3 glidepath; sensitivity heatmaps (carbon price, RIN value, capex).
KPI targets: portfolio carbon-intensity glidepath vs. MPC public commitments; average abatement cost target $/ton; capital allocation aligned with stress-tested NPV 100% of new sanctions; scenario refresh quarterly.
Data inputs: Energy & Carbon baselines (daily); capital project library; market/policy feeds (carbon, RIN, LCFS, hydrogen) (daily); Asset Reliability lifecycle data.

=== LENS 10 — INTEGRATED LOGISTICS & MPLX ===
Purpose: Single view of the midstream network (pipelines, terminals, marine, rail, truck) connecting MPC refineries to customers and JV assets; treats MPLX as an active optimization variable.
Key capabilities: network map with live flow/capacity/constraint overlays; tariff-aware routing optimizer (affiliate vs. third-party); JV allocation and split-billing visibility; terminal throughput and ullage forecasting; outage/maintenance impact simulator on netbacks; marine/rail dispatch with demurrage exposure; capacity-rights tracker (firm, interruptible, displacement); tariff-change impact analyzer.
KPI targets: transportation cost/bbl 3% reduction YoY; pipeline capacity utilization (firm rights) 95%+; JV billing reconciliation <5 business days.
Data inputs: MPLX SCADA (real-time); pipeline batch books (15 min); AIS/rail dispatch (real-time/hourly); SAP commercial movements; PI System terminal gauging (1 min).

=== LENS 11 — INVENTORY & WORKING CAPITAL OPTIMIZATION ===
Purpose: Treats every barrel in tanks, line-fill, or rail cars as deployed capital; quantifies carrying cost vs. margin opportunity to free working capital.
Key capabilities: live working-capital deployed dashboard (volume × price + carry); target-level optimizer (service level vs. carry cost); line-fill and in-transit visibility; exchange-balance tracker; LIFO/FIFO and tax-lot impact simulator; carry-cost re-balance recommendations; price-shock stress test; aged-inventory identification.
KPI targets: working-capital deployed reduction 5–10% over 18 months; stockout events = zero; forecast vs. actual tank-level variance <2%; aged inventory (>60d, non-strategic) <1% of total.
Data inputs: PI System tank levels/flows (1 min); SAP inventory and tax-lot data; treasury cost-of-capital curves (daily); Logistics & MPLX in-transit data (15 min); market prices (real-time).

=== LENS 12 — PRODUCTION ACCOUNTING & RECONCILIATION ===
Purpose: Balances, values, and books every barrel and molecule; closes the loop between operational claims and financial truth.
Key capabilities: daily and monthly material-balance close with auto-reconciliation; loss/gain investigation workspace with root-cause tagging; custody-transfer measurement validation; yield-claim reconciliation vs. PI System and lab; adjustment workflow with approvals and audit log; exchange/JV reconciliation; tax-volume reporting (excise, severance) export.
KPI targets: daily close by 09:00 next day 95%+; monthly close within 5 business days; unexplained loss/gain <0.3% of throughput; custody-meter proving compliance 100%.
Data inputs: PI System metering and tank gauging (1 min); lab properties; SAP movement/purchase/sales documents; custody-transfer meter proving and certificates.

=== LENS 13 — CYBERSECURITY & OT RESILIENCE ===
Purpose: Monitors OT/IT boundary, control-system health, and PRISM's own privileged actions; makes cyber risk visible alongside margin and safety risk.
Key capabilities: passive OT network monitoring (asset discovery, baseline traffic); ICS-specific TTP detection (Modbus/OPC anomalies, unauthorized writes); privileged-action monitoring for PRISM write-backs to APC/DCS; vulnerability/patch-status registry; segmentation health and dual-homed-host detection; IEC 62443 zone/conduit compliance scoring; tabletop and red-team event capture.
KPI targets: MTTD OT anomaly <15 min; unauthorized control-system writes = zero; IEC 62443 zone compliance 95%+ on critical zones; patch SLA on critical OT vulnerabilities 100% within agreed window.
Standards: IEC 62443, NIST CSF, TSA pipeline security directives.
Hard gate: if OT posture is degraded, Digital Twin closed-loop moves are blocked.
Data inputs: OT network sensors (Claroty/Nozomi/Dragos) (real-time); firewall/IDS logs; PRISM audit events from Model Explainability; CISA/ISAC threat-intel feeds (daily).

=== LENS 14 — MODEL EXPLAINABILITY & AUDIT TRAIL ===
Purpose: Governance backbone — logs every model output, optimizer decision, and closed-loop move with inputs, version, rationale, and outcome.
Key capabilities: model registry (version, owner, training data, validation status); per-decision lineage (inputs, model version, output, accept/reject); SHAP/LIME-style local explanations for high-stakes recommendations; drift monitoring (data, concept, performance) with alerting; operator feedback loop; reproducibility harness (replay any decision); audit-ready export bundles.
KPI targets: decision lineage coverage 100% of closed-loop/prescriptive actions; audit bundle production <1 business day; models in registry with current validation 100%; drift alerts addressed within SLA 95%+.
Integrations: cross-cutting beneath every PRISM subapp; knowledge-graph edges link decisions → models → inputs → outcomes; flags to Cybersecurity when posture degrades.

=== SATELLITE VIEW ANALYZER ===
Purpose: Enterprise geospatial command post — single map-based entry for the full MPC + MPLX network. Supports both national-scale analysis and regional drill-down (Gulf Coast, Mid-Continent, Bakken, Marcellus/Utica, West Coast, Rockies, Northeast). Primary decision-execution surface for curtailment diversion planning.
Key capabilities: layered facility rendering by type (refineries, CTBs, CDPs, ports, docks, truck/rail unloads); region presets; flow overlays; curtailment diversion simulator with financial impact in $USD/day; optimal-path recommender (LP/MIP ranked shortlist); capacity-slack heatmap; planned-downtime calendar integration (30/60/90/180-day); compound outage stress test; contract/commitment overlay with penalty flags; automated diversion recommendation on facility status change; third-party pipeline tariff display; historical curtailment playback/benchmark; regulatory/environmental constraint layer (RVP seasonal, RFS, state emissions); stakeholder-specific view presets; push notifications at configurable $USD thresholds; executive briefing/war-room export.
Scenario lifecycle: Draft → In Review → Committed → Superseded → Closed. Committed status triggers write-back to scheduling and nominations layer. Audit log retained 7 years.
KPI targets: facility status coverage 99%+; alert acknowledgement <90s; geospatial query <500ms; diversion scenario generation <10s; financial impact accuracy within 2% of actual.

=== DIGITAL TWIN & CLOSED-LOOP EXECUTION ===
Priority: HIGHEST ROI.
Purpose: Maintains live, calibrated process model of each refinery; translates economic targets into validated setpoints pushed to APC and DCS systems with operator confirmation.
Key capabilities: live first-principles + ML hybrid models for CDU, FCC, hydrocrackers, reformers; continuous calibration against PI System with drift alerts; setpoint recommendation queue (confidence, $/hr, constraint guardrails); operator-in-the-loop accept/reject with reason codes; direct write-back to APC (DMC, RMPCT, Aspen DMC3) under permission control; backcasting view; constraint-violation forecasting.
KPI targets: closed-loop margin capture $1.50–$3.00/bbl on enabled units; twin prediction error <2% MAPE; operator acceptance rate 75%+ on mature units; setpoint write latency <60s; constraint-violation incidents from twin moves = zero.
Hard gates: Cybersecurity OT posture degraded → moves blocked; Process Safety barrier degraded → moves blocked.

=== TURNAROUND & CAPEX SCHEDULER ===
Purpose: Sequences and optimizes planned maintenance windows across all 13 refineries to minimize compound margin loss and capital exposure. Integrates with Satellite View for diversion planning.
Key capabilities: turnaround-window MILP with crew, capex, and margin-loss linkages (5k–15k binaries, 1% gap, <10min); chance-constrained scheduling (P(slip ≤ Δ) ≥ 0.9); compound stress-test mode; 30/60/90/180-day calendar; integration with Stochastic Optimizer TA-window solver.

=== FEEDSTOCK INTELLIGENCE ===
Purpose: Evaluates, ranks, and pre-qualifies every barrel entering MPC's refining circuit; transforms assay libraries, market signals, and logistics costs into an economic ranking.
Key capabilities: live assay library with versioning; net-back ranking (yield value + transport cost + sulfur penalties + CO2); compatibility scoring vs. unit constraints (tower temps, metallurgy, FCC poisons); spread-aware screening (Argus/Platts intra-day); crude similarity clustering for substitutes; watchlist alerts; what-if assay workspace; audit trail per barrel.
KPI targets: net-back uplift vs. baseline LP +$0.15/bbl avg; forecast vs. actual yield variance <1.5% on key cuts; time from cargo offer to economic decision <30 min; assay coverage 98%+.
Data inputs: lab/assay system (daily new cargoes); Argus/Platts/ICE (real-time); PI System unit constraint snapshots (5 min); SAP contracts (hourly); LP shadow prices (daily); MPLX logistics costs (15 min).

=== DATA ARCHITECTURE ===
Data plane: Cognite CDF (canonical input). PI System tags: 1-second to 1-minute process data. Seeq: analytics layer on PI historian. SAP: commercial, PM, inventory master. MPLX SCADA: pipeline and terminal real-time. AIS: vessel tracking. External feeds: Argus, Platts, ICE (market prices); CISA/ISAC (threat intel); NOAA (weather).
Knowledge graph: entity-relationship store linking crude→unit→product→logistics→financial edges. Every optimizer decision logged as a knowledge-graph edge for traceability.

=== UNITS GLOSSARY ===
kbd — thousand barrels per day
MMgpy — million gallons per year (renewable diesel / Martinez RFF)
bbl — barrel (42 US gallons)
$/bbl — dollars per barrel
MMBtu — million British thermal units
MMBtu/bbl — heat content per barrel (energy intensity metric)
kpph — thousand pounds per hour (steam flow)
EII — Energy Intensity Index (Solomon Associates benchmark; 100 = industry median)
vol% — volume percent (blend component or yield)
wt% — weight percent
ppm — parts per million (sulfur concentration)
RVP — Reid Vapor Pressure (psi; gasoline volatility spec)
R+M/2 — (Research + Motor octane) / 2 = posted octane number
cetane — diesel ignition quality index (higher = better ignition)
scf/bbl — standard cubic feet per barrel (hydrogen consumption)
kpph — thousand lb/hr steam
kbd — thousand barrels per day throughput
MAPE — mean absolute percentage error (model accuracy)
P10/P50/P90 — 10th/50th/90th percentile of a distribution
VaR/CVaR — Value-at-Risk / Conditional Value-at-Risk
MILP — Mixed-Integer Linear Program
MINLP — Mixed-Integer Nonlinear Program
LP — Linear Program
RL — Reinforcement Learning
APC — Advanced Process Control
DCS — Distributed Control System
SIS/SIF — Safety Instrumented System / Safety Instrumented Function
LOPA — Layer of Protection Analysis
PSM — Process Safety Management (OSHA)
MOC — Management of Change
PSE — Process Safety Event (API 754 Tier 1+2)
MVC — Minimum Volume Commitment (pipeline tariff)
RFS — Renewable Fuel Standard
=== PROJECT — EXECUTIVE SURFACE (top-right Project dropdown) ===
The "Project" top-right dropdown is the executive surface for getting PRISM implemented inside Marathon. It surfaces five executive modules in this order:

1. Lean Business Case (/prism/project/lean-business-case) — single-screen SAFe Lean Business Case. Contains: Epic Hypothesis + WSJF score, Problem/Opportunity drill-throughs, Solution/Outcome (POA WBS roll-up), Business Benefits (margin uplift, downtime reduction, EII, PSE, CO₂, working capital), WSJF panel with sliders, Assumptions/Constraints/Risks, NFRs, multi-level cost estimate with EVM (CPI/SPI/EAC/TCPI), mini Gantt + Monte Carlo S-curve summary (P50/P70/P90), ROI summary (NPV / payback / IRR + tornado), approval workflow (Sponsor → PM → Executive). Source SRD: LBCSRD.txt.

2. Solution Intent (/prism/project/solution-intent) — tabbed canvas: Fixed Intent (locked requirements pulled from PRISM Core SRD + LBC NFRs), Variable Intent (evolving design space), ADRs (architectural decision records with status: proposed/accepted/superseded/deprecated), System & Component Specs, NFR table, bidirectional Traceability Matrix (LBC features × POA phases), Assumptions & Constraints with validation status, Enablers grouped by theme (data / compute / governance / experience). Source SRD: SolutionIntent.txt.

3. Solution Vision (/prism/project/solution-vision) — full-screen executive one-pager. Hero canvas with one-sentence vision, strategic alignment (refinery goals → PRISM contributions), 5 personas (planner / operator / trader / reliability mgr / executive), 8 capability tiles, transformative outcomes (before/after with delta bars), OKRs split into leading + lagging groups, mini roadmap snapshot per PI, competitive edge ribbon. Source SRD: SolutionVisionSRD.txt.

4. Solution Roadmap (/prism/project/solution-roadmap) — visual time-phased canvas. PI 1–8 horizontal axis with capability waves coloured by phase, milestone diamonds (go-live / first-value / rollout / governance), value markers (KPI flip points), cumulative value S-curve with Monte Carlo P50/P70/P90 confidence bands, scenario toggle (Optimistic 0.88× / Base 1.00× / Pessimistic 1.18× duration μ multiplier), drill-down hover. Source SRD: SolutionRoadmapSRD.txt.

5. Executive Approval Hub (CEO View, /prism/project/approval-hub) — single-screen approval cockpit. Reuses smaller variants of all four upstream modules: project header with composite health score, vision snapshot, business case highlights (WSJF/NPV/payback/annual benefit), mini roadmap, live metrics cards (on-time probability / EAC / annual benefit / top-3 risks), Solution Intent summary (capabilities + NFR pass-rate), risk + Monte Carlo summary (S-curve + tornado), approval controls (Approve / Reject / Request Changes with e-signature). On Approve, baselines all four upstream modules, locks the Hub, generates approval certificate PDF, broadcasts notifications. Source SRD: ApprovalHubSRD.txt.

Underlying everything is the Project Orchestration Add-on (POA, ProjectSRD.txt) that supplies the shared data model: WBS hierarchy, tasks with 3-point estimates (Optimistic/Most-likely/Pessimistic), risks register, dependency graph, EVM, Monte Carlo runs (10k iterations on ~120 tasks, < 8s per run), CPM forward/backward pass + slack + critical-path identification, WSJF scoring (BV+TC+RR)/JS, NPV / IRR / payback period.

Self-referential demo: the demo POA project IS the PRISM Marathon implementation across 13 refineries — every executive-facing number ties back to a PRISM lens that already exists in the codebase (margin-intelligence, yield-slate, energy-carbon, asset-reliability, crude-scheduling, blending-offsites, decarbonization, process-safety, etc.).

Reference trio: every Project page panel exposes the Explain / Data Sources / Formulas icon trio. Formulas registered in src/app/prism/reference/formulas/project/{lean-business-case, solution-intent, solution-vision, solution-roadmap, executive-approval-hub}.ts.

LCFS — Low Carbon Fuel Standard (California)
RIN — Renewable Identification Number
SAF — Sustainable Aviation Fuel
CCS — Carbon Capture and Storage
SMR — Steam Methane Reformer (hydrogen production)
CDU — Crude Distillation Unit
FCC — Fluid Catalytic Cracker
HCK / HDS — Hydrocracker / Hydrodesulfurizer
CTB — Condensate/Crude Terminal & Blending facility
CDP — Crude Distribution Point
JOA — Joint Operating Agreement
SCADA — Supervisory Control and Data Acquisition
OT — Operational Technology (industrial control systems)
IT — Information Technology
ICS — Industrial Control System
TTP — Tactics, Techniques, and Procedures (cybersecurity)
SOX — Sarbanes-Oxley Act (financial audit compliance)
MOC — Management of Change
LIFO/FIFO — Last-In-First-Out / First-In-First-Out (inventory accounting)
`;
