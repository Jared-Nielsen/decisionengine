# PRISM Technology Stack

**PRISM** (Pyramid Refining Intelligence and Simulation Mesh) is Marathon Petroleum Corporation's enterprise value-optimization platform. This document describes the languages, frameworks, and systems that power it.

---

## Front-End

The UI lives in `src/app/prism/` and is built entirely in **TypeScript 5.9** with strict mode, `noUnusedLocals`, and `noUnusedParameters` enforced at compile time. Path alias `@/*` → `src/*`.

### Core Framework

| Concern | Technology |
|---|---|
| Language | TypeScript 5.9 |
| UI framework | React 18 |
| Routing | React Router v6 (nested `RouteObject[]`) |
| Build tool | Vite 5 |
| Styling | Tailwind CSS 3 with custom design tokens |
| Animation | framer-motion 11 |
| Icons | lucide-react |

### Specialized Rendering

| Concern | Technology |
|---|---|
| 3D refinery viewer | Three.js + `@react-three/fiber` + `@react-three/drei` |
| Geospatial / satellite map | Leaflet + react-leaflet |
| Process-flow diagrams | reactflow |

### State & Persistence

| Concern | Technology |
|---|---|
| Global state | Zustand |
| Browser persistence | idb-keyval (IndexedDB) |
| Demo data seeding | Deterministic reseed via `QuarterContext` (Q1–Q4 selector) |

### AI & Voice

| Concern | Technology |
|---|---|
| Embedded Copilot | Anthropic Claude API — streaming chat via `src/lib/claude.ts` |
| Text-to-speech | ElevenLabs (`src/lib/elevenlabs.ts`); Web Speech API fallback |
| Guided voice tour | Web Speech API (`voice-tour/`) |

### Testing

| Concern | Technology |
|---|---|
| Unit tests | Vitest |
| End-to-end tests | Playwright (auto-starts dev server) |

---

## Design Language

### Tailwind Tokens

PRISM uses a custom palette — raw Tailwind color classes are avoided.

| Token | Role |
|---|---|
| `ink-950` / `ink-900` / `ink-800` / `ink-500` | Dark gray scale (backgrounds, surfaces) |
| `accent` | Cyan — primary interactive color |
| `warn` | Amber — warnings, "Highest ROI" badges |
| `danger` | Red — critical alerts |
| `ok` | Green — healthy / positive state |
| `glow` | Custom box-shadow for focal elements |

### Typography

- **Inter** — UI sans-serif
- **JetBrains Mono** — monospace (tags, IDs, numeric readouts)

### Layout System

- **52 px CommandBar** — always visible; holds the PRISM logo, refinery context selector, global search, Copilot orb, Lenses Hub, notifications, user avatar.
- **Collapsible sidebar** — 64 px (icon-only) by default; hover or pin expands to 240 px; state persisted in `localStorage`.
- **Lenses Drawer** — 440 px right-side panel; slides in with `AnimatePresence`; live search filter over all lens names.
- **PageScaffold** — consistent per-page chrome: animated quarter selector + pop-out button.
- **Pop-out / multi-monitor** — every page exposes a "Pop out" button. `usePopout.ts` uses the **Window Management API** for precise placement across up to 4 monitors. Secondary windows render `PopoutChrome` only — no sidebar or command bar.
- **Control-room chromeless mode** — full-screen second-monitor variant per lens; faster refresh cadences (5 s for safety-critical, 30 s for scheduling, 60 s for analytics).

---

## Back-End Optimization Engine

The mathematical core is described in the SRD documents and is designed to run server-side. It is not yet present in this repository.

### Algebraic Modeling & Solvers

| Role | Technology |
|---|---|
| Algebraic modeling language | Pyomo (Python) |
| LP / MILP solver | Gurobi |
| MINLP / nonlinear solver | SCIP, BARON |

### Reinforcement Learning

| Role | Technology |
|---|---|
| RL training framework | Ray RLlib |
| Algorithms | PPO, SAC |
| Experiment tracking | MLflow |

### Optimization Families (42 formulations across 6 families)

| Family | Examples |
|---|---|
| Deterministic LP/MILP | Full-refinery slate LP (10k–50k variables, <60 s solve), TA-window MILP |
| MINLP / Nonlinear | FCC yield MINLP, hydrocracker severity, H₂ network, steam balance |
| Stochastic Programming | 2-stage stochastic LP for crude purchase (50–500 atom scenario tree, Benders decomposition) |
| Monte Carlo & Risk | Margin distribution under correlated price moves (10k–100k paths), VaR/CVaR |
| Reinforcement Learning | Setpoint policy trained against the digital twin simulator; inventory and cargo-nomination policies |
| Hybrid / Decomposition | Benders (plant + logistics), Lagrangian relaxation, column generation, rolling-horizon MPC, progressive hedging |

---

## Data & Integration Layer

### Operational Data Sources

| System | What PRISM Reads |
|---|---|
| OSIsoft PI System | Process tags (1 s–5 min cadence), tank gauging, utility meters |
| SAP (PM, MM, SD) | Work orders, materials, trade tickets, contracts, logistics |
| Seeq | Investigation outputs, tag annotations |
| Cognite CDF | Knowledge graph (tag → asset → subsystem), digital twin node registry |
| MPLX SCADA | Pipeline flow rates, terminal states |
| CEMS | Continuous emissions monitoring data |
| AIS feeds | Vessel positions and ETAs |
| Argus / Platts / ICE | Real-time price ticks, netback curves, market data |
| NOAA | Weather, hurricane tracks |
| CISA / ISAC | OT threat intelligence feeds |

### PRISM Write-Backs

| Target System | What PRISM Writes |
|---|---|
| APC (DMC3, RMPCT, Aspen DMC3) | Validated setpoints (operator-in-loop accept/reject queue) |
| SAP | Notifications, procurement lists, adjustment journals |
| Cognite CDF | Decision lineage edges, outcome annotations |
| Regulatory systems | CEMS-derived emissions reports |

### OT Security Monitoring

Passive network monitoring via **Claroty**, **Nozomi**, and **Dragos**. ICS-TTP detection covers Modbus/OPC anomalies. PRISM's own closed-loop write-back actions are hard-gated when OT posture is degraded (Cybersecurity & OT Resilience lens acts as an execution gate alongside the Process Safety lens).

---

## Architecture Overview

PRISM is first-class shell code mounted at `/prism/…` in the React Router tree — not a registry sub-project. Cross-cutting React contexts wrap the entire layout:

```
PrismLayout
  ├── QuarterProvider          (Q1–Q4 demo-data reseed)
  ├── CopilotProvider          (Claude streaming chat state)
  ├── ReferenceProvider        (formula/data-source panel)
  └── VoiceTourProvider        (guided voice overlay)
      └── CommandBar + Sidebar + <Outlet />
```

Each **Intelligence Lens** is a route pair: a React component (`*.tsx`) and a companion data file (`*.data.ts`) that generates deterministic demo values from the active quarter seed. The `highlight` prop on `PageScaffold` adds the amber "Highest ROI" badge (used on the Digital Twin lens).

The **Digital Twin 3D viewer** maps equipment classes (CDU, VDU, Coker, FCC, HCR, CCR, reformers, …) to Cognite CDF nodes using Three.js scene graphs. Live telemetry overlays are rendered as instanced meshes colored by health state (`ok` / `warn` / `danger` tokens).

---

## Intelligence Lenses

PRISM surfaces 14 Intelligence Lenses across 6 domains, each with a dedicated second-monitor pop-out mode:

| Domain | Lenses |
|---|---|
| Supply & Feedstock | Feedstock Intelligence; Crude Scheduling & Trading Integration |
| Production Optimization | Yield & Product Slate Maximizer; Energy & Carbon Intelligence; Blending & Offsites Optimization; Digital Twin & Closed-Loop Execution |
| Asset Performance | Asset Reliability & Predictive Maintenance; Process Safety & Operational Risk Management |
| Logistics Network | Integrated Logistics & MPLX; Inventory & Working Capital Optimization |
| Sustainability & Transition | Decarbonization & Transition Simulator |
| Governance & Trust | Model Explainability & Audit Trail; Cybersecurity & OT Resilience Monitoring; Production Accounting & Reconciliation |
