# TODO — "Project" executive top-menu rollout

Implementation plan for the new top-right **Project** dropdown — the executive surface aimed at getting PRISM implemented within Marathon. Source SRDs live in `_docs/PRISM/Project/`.

> **Status: PLAN ONLY — do not begin implementation until the user previews and approves this doc.**

---

## What we're building

A sixth top-right cluster control in `CommandBar.tsx` (sibling to `ReferenceDropdown`, `Lenses`, etc.) that opens a dropdown with five executive modules, in this order (per the SRDs):

1. **Lean Business Case** — single-screen SAFe LBC, auto-populated from POA + core PRISM (`LBCSRD.txt`)
2. **Solution Intent** — fixed/variable intent, ADRs, traceability matrix (`SolutionIntent.txt`)
3. **Solution Vision** — full-screen executive one-pager, hero + OKRs (`SolutionVisionSRD.txt`)
4. **Solution Roadmap** — visual time-phased roadmap with Monte Carlo P50/P70/P90 bands (`SolutionRoadmapSRD.txt`)
5. **Executive Approval Hub** (CEO View) — single-screen approval cockpit consolidating all of the above with one-click sign-off (`ApprovalHubSRD.txt`)

Each module ships as a full-screen page under `/prism/project/<slug>` with PRISM's pinned header (voice tour + popout + reference trio per the recent rollout).

There's also an underlying **Project Orchestration Add-on** (POA) defined in `ProjectSRD.txt` that supplies the shared data model — WBS, tasks, 3-point estimates, risks, EVM, Monte Carlo runs. The dropdown surfaces are read-mostly executive lenses on top of POA. POA's own management UI (Gantt editor, resource leveling, budget editor) is treated as a Phase 2 deliverable.

---

## Architecture & file layout

```
src/app/prism/
├── project/                          # NEW top-level directory for the Project surface
│   ├── ProjectDropdown.tsx           # Top-bar dropdown trigger + menu (mounted in CommandBar)
│   ├── nav.ts                        # Project module catalog (slug → title, icon, route)
│   ├── ProjectLayout.tsx             # Optional shared layout for /prism/project/* pages
│   ├── data/                         # Deterministic synthetic data (matches stochastic/* convention)
│   │   ├── poaProject.data.ts        # Tasks, 3-point estimates, risks, dependencies
│   │   ├── monteCarlo.data.ts        # Pre-computed S-curve/tornado for the demo project
│   │   ├── lbc.data.ts               # LBC field auto-population values
│   │   ├── solutionIntent.data.ts
│   │   ├── solutionVision.data.ts
│   │   └── solutionRoadmap.data.ts
│   ├── lib/
│   │   ├── pert.ts                   # forward/backward CPM pass + 3-point PERT μ/σ
│   │   ├── monteCarlo.ts             # 10k-iteration project simulation (reuse compressor-pdm pattern)
│   │   ├── evm.ts                    # CPI / SPI / EAC / TCPI helpers
│   │   ├── wsjf.ts                   # WSJF score (BV + TC + RR / Job Size)
│   │   └── persistence.ts            # IndexedDB hooks for LBC/Intent/Vision/Roadmap edits + version history
│   └── pages/
│       ├── LeanBusinessCase.tsx
│       ├── SolutionIntent.tsx
│       ├── SolutionVision.tsx
│       ├── SolutionRoadmap.tsx
│       └── ExecutiveApprovalHub.tsx
└── reference/formulas/
    └── project/                      # NEW folder — one formula file per page
        ├── lean-business-case.ts
        ├── solution-intent.ts
        ├── solution-vision.ts
        ├── solution-roadmap.ts
        └── executive-approval-hub.ts
```

Routes added to `src/app/router.tsx` mounted under the existing `PrismLayout`:
- `/prism/project/lean-business-case`
- `/prism/project/solution-intent`
- `/prism/project/solution-vision`
- `/prism/project/solution-roadmap`
- `/prism/project/approval-hub`

---

## Sequencing — phases

### Phase 0 — Plumbing (no UI yet)
- [ ] `src/app/prism/project/nav.ts` — define `ProjectModule[]` with slug, title, blurb, icon, route (mirrors `stochastic/nav.ts`)
- [ ] `src/app/prism/project/data/poaProject.data.ts` — sample WBS for "PRISM Marathon implementation" with ~120 tasks, 3-point estimates, risk register, dependency graph; deterministic via mulberry32 seed (matches existing pattern in `TurnaroundCapex.data.ts`)
- [ ] `src/app/prism/project/lib/pert.ts` — CPM forward/backward pass, slack, critical path, PERT μ = (O+4M+P)/6, σ² = ((P−O)/6)²
- [ ] `src/app/prism/project/lib/monteCarlo.ts` — 10k-iteration project simulation; outputs S-curve, tornado, completion-probability distribution; cached
- [ ] `src/app/prism/project/lib/evm.ts`, `wsjf.ts`, `persistence.ts`
- [ ] Router wiring in `src/app/router.tsx` for the five new routes (initially pointing to "coming soon" stubs so we can verify the dropdown navigation before each page is built)
- [ ] `src/app/prism/project/ProjectDropdown.tsx` — trigger button + menu list, modeled on `ReferenceDropdown.tsx`. Wired into `CommandBar.tsx` right cluster, between `ReferenceDropdown` and `Lenses`. Each menu item navigates via `react-router-dom` `useNavigate`.

### Phase 1 — Lean Business Case (`LBCSRD.txt`)
Highest-priority deliverable per the SRD ("first item in dropdown… first deliverable under the POA backlog"). Single-screen canvas with collapsible sections.

Panels (each with the Explain/DataSources/Formulas trio + voice tour step):
- [ ] `lbc:hero` — Epic Hypothesis + WSJF score badge + status pip
- [ ] `lbc:problem-opportunity` — pain-point list, drill-throughs to PRISM use-case library
- [ ] `lbc:solution-outcome` — auto-summary from POA WBS roll-up
- [ ] `lbc:business-benefits` — KPI cards (margin uplift, downtime reduction, safety incidents avoided) with sparklines
- [ ] `lbc:wsjf` — WSJF breakdown (BV + TC + RR / JS) with sliders for what-if
- [ ] `lbc:assumptions-constraints-risks` — three-column list, status pills, link to POA risk register
- [ ] `lbc:nfrs` — non-functional requirement table
- [ ] `lbc:cost-estimate` — multi-level budget tree (phase → task → line-item) with EAC vs plan
- [ ] `lbc:timeline` — mini Gantt with Monte Carlo S-curve summary inset
- [ ] `lbc:roi-summary` — NPV, payback, IRR; tornado on top sensitivities
- [ ] `lbc:approval-controls` — version history, comments, export PDF/Word/Excel/JSON, approval workflow

### Phase 2 — Solution Intent (`SolutionIntent.txt`)
Tabbed canvas (Fixed Intent / Variable Intent / ADRs / Specs / NFRs / Traceability / Assumptions / Enablers).

- [ ] `solution-intent:fixed` — locked requirements pulled from PRISM Core SRD + LBC NFRs
- [ ] `solution-intent:variable` — current designs/decisions, evolves
- [ ] `solution-intent:adrs` — Architectural Decision Records list (id, title, status, decision, consequences)
- [ ] `solution-intent:specs` — system + component specs with embedded diagrams
- [ ] `solution-intent:nfrs` — performance/security/scalability table
- [ ] `solution-intent:traceability` — bidirectional matrix between LBC features → POA tasks → tests; clickable cells
- [ ] `solution-intent:assumptions-constraints` — list with validation status
- [ ] `solution-intent:enablers` — POA backlog items tagged "Enabler"; architectural runway view

### Phase 3 — Solution Vision (`SolutionVisionSRD.txt`)
Full-screen, visually rich one-pager. Hero canvas, not a panel grid.

- [ ] `solution-vision:hero` — vision statement (large), hero image, status pill
- [ ] `solution-vision:strategic-alignment` — refinery goals → PRISM contributions table
- [ ] `solution-vision:target-users` — refinery role personas (planner, operator, exec) with pain points and value moments
- [ ] `solution-vision:capabilities` — 6–8 capability tiles with icons
- [ ] `solution-vision:transformative-outcomes` — quantified before/after visuals (margin, uptime, safety)
- [ ] `solution-vision:okrs` — leading + lagging KPI cards from LBC + POA EVM
- [ ] `solution-vision:roadmap-snapshot` — mini timeline (next 3–5 PIs) with Monte Carlo confidence band
- [ ] `solution-vision:competitive-edge` — narrative + comparison ribbon
- [ ] Export: PDF / PowerPoint / printable poster (use existing PDF export plumbing if present, else stub the button)

### Phase 4 — Solution Roadmap (`SolutionRoadmapSRD.txt`)
Visual time-phased canvas with Monte Carlo bands. The "executive Gantt." This is the most chart-heavy of the five.

- [ ] `solution-roadmap:timeline` — horizontal 18–36 month axis with PI bands (PI 1–8)
- [ ] `solution-roadmap:capability-waves` — grouped bars per major PRISM capability
- [ ] `solution-roadmap:milestones` — go-live, first value, full rollout markers
- [ ] `solution-roadmap:value-curve` — cumulative S-curve (margin + uptime $) with P50/P70/P90 shaded bands
- [ ] `solution-roadmap:scenario-toggle` — Base / Optimistic / Pessimistic switcher; re-runs MC ≤ 8 s
- [ ] `solution-roadmap:value-markers` — icons where specific KPIs flip positive
- [ ] `solution-roadmap:drill-down` — hover any bar/band → POA task / LBC metric / Solution Intent panel
- [ ] Export PDF/PowerPoint/PNG/Excel

### Phase 5 — Executive Approval Hub (`ApprovalHubSRD.txt`)
The CEO cockpit. Single screen. Heavily reuses Phase 1–4 components (smaller variants).

- [ ] `approval-hub:header` — project name, status, overall health score
- [ ] `approval-hub:vision-snapshot` — embedded mini Vision (statement + hero)
- [ ] `approval-hub:business-case-highlights` — WSJF, NPV, ROI, payback (LBC mini)
- [ ] `approval-hub:roadmap-mini` — embedded Roadmap with confidence bands
- [ ] `approval-hub:metrics-cards` — completion probability P70, EAC, expected margin uplift, top 3 risks
- [ ] `approval-hub:intent-summary` — capabilities + NFR status
- [ ] `approval-hub:risk-mc-summary` — S-curve + tornado (last MC run)
- [ ] `approval-hub:approval-controls` — Approve / Reject / Request Changes buttons + e-signature + comments + audit trail
- [ ] On Approve → baseline LBC/Intent/Vision/Roadmap, lock the hub, generate certificate PDF, broadcast notifications

### Phase 6 — Cross-cutting

- [ ] **Voice tour** on every page (steps wrapped in `data-voice-tour` attributes, narration matching SRD intent)
- [ ] **Reference trio** in every panel header (Explain / Data Sources / Formulas) — using `MarginIntelligence`'s `Panel` pattern or a new shared `ProjectPanel` chrome
- [ ] **Formula registration** in `src/app/prism/reference/formulas/project/*.ts`, registered in `formulas/index.ts`. Each viz needs `explanation` + `dataSourceIds` + 3–5 substantive formulas. Formula candidates:
  - PERT mean/variance, CPM forward/backward pass, slack, critical-path identification
  - Monte Carlo iteration math, P50/P70/P90 percentile extraction, Latin-Hypercube vs naive
  - WSJF: `wsjf = (BV + TC + RR) / JS`
  - EVM: `CPI = EV/AC`, `SPI = EV/PV`, `EAC = AC + (BAC − EV)/CPI`, `TCPI = (BAC − EV)/(BAC − AC)`
  - NPV with discount rate, IRR via Newton iteration, payback period
  - S-curve cumulative integral, tornado sensitivity coefficient = ∂P/∂x_i
- [ ] **Search corpus** — add the 5 module routes to `src/app/prism/search/searchCorpus.ts` so global search finds them
- [ ] **Pitch deck** — add a slide referencing the new Project surface in `PitchDeck.tsx` (optional; only if relevant)
- [ ] **CLAUDE.md** — note the new sub-project under "shell + sub-projects" if needed (only if treating Project as its own sub-project; otherwise it's just a Prism surface and no doc change needed)

---

## Open questions for the user

1. **Persistence model.** LBC/Intent/Vision/Roadmap support edits, version history, comments, approvals, e-signature. Do we (a) build a real backend for this, (b) wire IndexedDB-only persistence following the `compressor-pdm` pattern, or (c) keep all five surfaces read-only with synthetic data for the demo? — Recommend **(b)** for the demo, with a clear seam where (a) plugs in later.
2. **POA editor surfaces** (Gantt drag/drop, resource leveling, budget editor) — explicit in `ProjectSRD.txt` but not in the dropdown list. Defer to a Phase 7? — Recommend **defer**; Phase 1–5 are read-mostly executive views and that's what the dropdown surfaces.
3. **Hub e-signature** — Marathon SSO integration or stubbed signature canvas? — Recommend **stub** for now.
4. **Demo project content** — should the demo POA project be "PRISM Marathon implementation" (self-referential, very compelling) or a generic refinery example? — Recommend **self-referential**: the demo project IS the PRISM rollout, so every executive-facing number ties to a story Marathon already wants to hear.

---

## Acceptance criteria (cross-page)

- All 5 pages reachable from the new Project dropdown in the top-right of `CommandBar.tsx`
- Each page loads in < 2 s with synthetic data; MC re-runs ≤ 8 s
- Each page carries voice tour + reference trio (Explain / Data Sources / Formulas) per the lens rollout standard
- Every viz registered in `VIZ_FORMULAS` with an `explanation` (so `ExplainButton` actually renders)
- Typecheck clean (`npx tsc --noEmit -p tsconfig.app.json`)
- Approval flow on the Hub baselines all four prior modules and locks the page
