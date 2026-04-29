# MPC Enterprise Value Optimizer (EVO)

## 6 Silos for Divide-and-Conquer Execution

We have broken the EVO project into exactly 6 independent but interconnected silos. Each silo is deliberately scoped so a small cross-functional team (3–6 people) can hold a focused one-day workshop and produce a complete mini-project plan (including objectives, deliverables, tasks, resources, timeline, risks, and success metrics).

This structure enables parallel workstreams with clear ownership, minimal overlap, and fast momentum. All silos share the same overarching EVO vision and will feed into a central integration layer later.

---

## Silo 1: Business Requirements & Success Metrics

**One-Day Project Plan**

**Objective:** Define precise business needs, KPIs, use cases, and success criteria for the entire EVO platform.

### Key Deliverables

- Prioritized list of 15–20 use cases with input/output examples
- Enterprise-wide KPIs and target thresholds (margin uplift, downtime reduction, etc.)
- Decision-flow diagrams for planners, operators, and executives

### Tasks for the Day (divide among sub-teams)

- Morning stakeholder interviews (Ops, Planning, Finance, Turnaround)
- Map current pain points vs. EVO future state
- Draft KPI dashboard mockups and target values
- Prioritize use cases using MoSCoW method
- Document assumptions, constraints, and regulatory requirements

### Logistics

- **Team Roles:** 1 Business Lead, 2 Operations SMEs, 1 Finance Analyst, 1 Data Science rep, Facilitator.
- **Dependencies:** None (starting point).
- **Success Criteria:** Approved requirements document and KPI scorecard by end of day.
- **Estimated Effort:** 1 day workshop + 2 days light follow-up.

---

## Silo 2: Data Foundation & Integration

**One-Day Project Plan**

**Objective:** Design the data architecture that feeds all EVO modules from existing MPC systems.

### Key Deliverables

- Data source inventory and integration blueprint
- Updated knowledge-graph schema (building on current contextualization work)
- Real-time vs. batch data flow diagram
- Initial data quality & governance rules

### Tasks for the Day

- Catalog all required sources (PI System, Seeq, DRA, SAP, internal economics models, MPLX logistics)
- Define entity relationships and ontology extensions
- Map data latency and refresh requirements
- Identify gaps and quick-win enrichment scripts
- Draft security and access control matrix

### Logistics

- **Team Roles:** 2 Data Engineers, 1 Data Architect, 1 Seeq/PI SME, 1 Security Analyst.
- **Dependencies:** Silo 1 outputs (use cases).
- **Success Criteria:** Complete data blueprint ready for review.
- **Estimated Effort:** 1 day + 3 days prototyping.

---

## Silo 3: Core Stochastic Optimization Engine

**One-Day Project Plan**

**Objective:** Architect the mathematical heart of EVO (MILP/MINLP + Monte Carlo + reinforcement learning).

### Key Deliverables

- High-level model formulation (objective function, constraints, uncertainty variables)
- Technology stack decision (Pyomo/Gurobi + custom libraries)
- Prototype of a simplified stochastic scenario
- Scalability and solve-time performance targets

### Tasks for the Day

- Translate business requirements into math formulation
- Review and select solver/RL frameworks
- Build and test a small-scale proof-of-concept model
- Define scenario-generation logic for price/assays/outages
- Document integration points with other silos

### Logistics

- **Team Roles:** 2 Optimization/Data Scientists, 1 Operations Research expert, 1 Software Engineer.
- **Dependencies:** Silo 1 & 2.
- **Success Criteria:** Working mini-model + architecture diagram signed off.
- **Estimated Effort:** 1 day + 4–6 weeks for full engine.

---

## Silo 4: Real-Time Margin Capture & Prescriptive Layer

**One-Day Project Plan**

**Objective:** Design the live attribution engine and prescriptive AI that detects and recommends margin opportunities.

### Key Deliverables

- Real-time margin calculation logic and deviation detection rules
- Prescriptive action framework (ranked recommendations with confidence)
- Event-stream processing design
- Sample alert and recommendation templates

### Tasks for the Day

- Define margin attribution formulas tied to EVO economics
- Specify real-time data ingestion and anomaly thresholds
- Design AI agent logic for prescriptive actions
- Create wireframes for margin dashboard views
- Outline feedback loop for model improvement

### Logistics

- **Team Roles:** 2 Data Scientists (ML focus), 1 Process Engineer, 1 Real-Time Systems SME.
- **Dependencies:** Silo 2 & 3.
- **Success Criteria:** Complete logic specification and sample outputs.
- **Estimated Effort:** 1 day + 3–5 weeks development.

---

## Silo 5: Multi-Site Turnaround & Capex Scheduler

**One-Day Project Plan**

**Objective:** Build the dynamic scheduling module that treats turnarounds and capital projects as optimization variables.

### Key Deliverables

- Scheduling model formulation integrated with the core optimizer
- Risk/opportunity-cost scoring methodology
- Constraint catalog (resource, logistics, regulatory)
- Sample multi-site Gantt-style output format

### Tasks for the Day

- List all turnaround/capex decision variables and constraints
- Integrate stochastic elements (slip risk, weather, market impact)
- Define prioritization scoring algorithm
- Prototype simple scheduling scenario in code/spreadsheet
- Map integration points with margin and optimization engines

### Logistics

- **Team Roles:** 1 Turnaround Planner, 2 Schedulers, 1 Optimization Engineer, 1 Project Controls SME.
- **Dependencies:** Silo 1 & 3.
- **Success Criteria:** Approved scheduling model spec and sample output.
- **Estimated Effort:** 1 day + 4–6 weeks build.

---

## Silo 6: User Interface, Dashboards & GenAI Decision Copilot

**One-Day Project Plan**

**Objective:** Design the single front-end experience and natural-language GenAI layer for all EVO users.

### Key Deliverables

- Unified dashboard wireframes and navigation map
- GenAI copilot prompt library and response templates
- Role-based access and workflow design
- UI technology stack recommendation

### Tasks for the Day

- Create user journey maps for each role
- Design key dashboard views (what-if, margin live, schedule overview)
- Draft GenAI interaction patterns grounded in our proprietary LLM
- Define visualization standards and export capabilities
- Outline accessibility, mobile, and offline requirements

### Logistics

- **Team Roles:** 2 UX/UI Designers, 1 Front-End Developer, 1 GenAI Engineer, 1 Business Analyst.
- **Dependencies:** All prior silos (especially 1).
- **Success Criteria:** Interactive Figma prototype + copilot spec completed.
- **Estimated Effort:** 1 day + 4 weeks UI development.
