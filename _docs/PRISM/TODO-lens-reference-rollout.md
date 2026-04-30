# TODO — Lens reference rollout

Track which PRISM lenses still need the **Margin Intelligence** treatment:

1. **Voice tour** in the pinned page header (`headerActions` slot of `PageScaffold`, sits to the left of the Pop-out icon).
2. **Triple icon trio** (Explain / Data Sources / Formulas) in the top-right of every visualization panel header.
3. **Formula registration** under `src/app/prism/reference/formulas/<lens-slug>.ts`, registered in `src/app/prism/reference/formulas/index.ts`. Each `VizFormulaSet` must include a plain-English `explanation` string — without it `ExplainButton` silently returns `null`.

Reference templates: `src/app/prism/pages/MarginIntelligence.tsx` (lens layout), `src/app/prism/reference/formulas/margin-intelligence.ts` (formula tone & depth), `src/app/prism/stochastic/StochasticPanel.tsx` (panel chrome rendering the trio).

---

## ✅ Done

- Margin Intelligence (`pages/MarginIntelligence.tsx`)
- Analytics & KPIs (`pages/Analytics.tsx`)
- Satellite View Analyzer (`pages/SatelliteView.tsx`)
- Turnaround & Capex Scheduler (`pages/TurnaroundCapex.tsx`)
- Reports (`pages/Reports.tsx`) — voice tour present (verify trio coverage)
- Feedstock Intelligence (`pages/intelligence/FeedstockIntelligence.tsx`)
- Energy & Carbon (`pages/intelligence/EnergyCarbon.tsx`) — voice tour present (verify trio coverage)
- All 10 Layer-1 stochastic detail pages (`stochastic/pages/*.tsx`) — RefineryLp, PoolingBlend, MultiPeriod, YieldMinlp, HydrogenNetwork, HenCleaning, CrudeStochastic, MarginMonteCarlo, RlSetpoint, MultiSiteDecomp
- Crude Transport Network (`stochastic/pages/CrudeTransportNetwork.tsx`)

## ⏳ Pending — top-level lens pages

- [ ] **Command Center** — `pages/CommandCenter.tsx`
- [ ] **Mission Control** — `pages/MissionControl.tsx` (+ `MissionControl.grid.tsx`, `MissionControl.palette.tsx`)
- [ ] **Stochastic Optimizer hub** — `pages/StochasticOptimizer.tsx` (the SRD/landing variant; the per-optimizer detail pages are already done)
- [ ] **What-If Simulator** — `pages/WhatIfSimulator.tsx` (+ everything under `pages/whatif/`)
- [ ] **Data Foundation** — `pages/DataFoundation.tsx`

## ⏳ Pending — intelligence sub-lenses

- [ ] **Asset Reliability** — `pages/intelligence/AssetReliability.tsx`
- [ ] **Blending & Offsites** — `pages/intelligence/BlendingOffsites.tsx`
- [ ] **Crude Scheduling** — `pages/intelligence/CrudeScheduling.tsx`
- [ ] **Cybersecurity / OT** — `pages/intelligence/CybersecurityOt.tsx`
- [ ] **Decarbonization** — `pages/intelligence/Decarbonization.tsx`
- [ ] **Digital Twin** — `pages/intelligence/DigitalTwin.tsx`
- [ ] **Digital Twin 3D** — `pages/intelligence/DigitalTwin3D.tsx` (+ `DigitalTwin3D.scene.tsx`)
- [ ] **Inventory & Capital** — `pages/intelligence/InventoryCapital.tsx`
- [ ] **Logistics (MPLX)** — `pages/intelligence/LogisticsMplx.tsx`
- [ ] **Model Explainability** — `pages/intelligence/ModelExplainability.tsx`
- [ ] **Process Safety** — `pages/intelligence/ProcessSafety.tsx`
- [ ] **Production Accounting** — `pages/intelligence/ProductionAccounting.tsx`
- [ ] **Yield Slate** — `pages/intelligence/YieldSlate.tsx`

## ⏳ Pending — Layer-2 stochastic detail pages

These already share `_LayerTwoPanel.tsx` chrome (which renders the trio when a `vizId` resolves), but their formula files do **not** yet exist — the icons currently fall back to the unscoped registry. Each needs a dedicated formula file with `explanation` + `dataSourceIds` + `formulas`, plus its own voice tour (currently the shared scaffold takes none).

- [ ] **Catalyst Cycle** — `stochastic/pages/CatalystCycle.tsx`
- [ ] **Column Generation** — `stochastic/pages/ColumnGeneration.tsx`
- [ ] **Decarbonization Portfolio** — `stochastic/pages/DecarbonizationPortfolio.tsx`
- [ ] **Demurrage MC** — `stochastic/pages/DemurrageMc.tsx`
- [ ] **Fuel Gas Balance** — `stochastic/pages/FuelGasBalance.tsx`
- [ ] **Hedging Portfolio** — `stochastic/pages/HedgingPortfolio.tsx`
- [ ] **Inventory RL** — `stochastic/pages/InventoryRl.tsx`
- [ ] **Outage MC** — `stochastic/pages/OutageMc.tsx`
- [ ] **Steam Balance** — `stochastic/pages/SteamBalance.tsx`

---

## ⏳ Pending — unit-test coverage for the icon trio

Add unit tests that pin the Explain icon (and the rest of the trio) to every registered viz so silent regressions like the one we hit can't recur:

- [ ] **`ExplainButton` renders for every registered viz** — iterate `VIZ_FORMULAS` from `src/app/prism/reference/formulas/index.ts`; for each entry, render `<ExplainButton vizId={set.vizId} />` and assert the button is in the DOM. This is the canonical guard against missing `explanation` strings (since `ExplainButton` returns `null` when `explanation` is absent — the failure mode that drove most of this rollout).
- [ ] **`DataSourceIcon` and `FormulaIcon` render for every registered viz** — same iteration; both should always render (they don't depend on `explanation`), so this is a basic smoke test.
- [ ] **`findVizFormulas` round-trip** — for every `vizId` in `VIZ_FORMULAS`, `findVizFormulas(vizId)` returns the same set; catches duplicate or typo'd ids.
- [ ] **Per-lens panel coverage** — for each lens with the trio wired, render the page (or the local `Panel` / `SectionHeader` helper in isolation with each `vizId` from that lens) and assert all three icons appear in the document. Catches the case where a panel's `vizId` got dropped or mistyped.
- [ ] **Voice-tour selectors resolve** — for each lens with a voice tour, mount the page and assert every step's `selector` matches at least one element. Catches `data-voice-tour` attribute drift.

Place under `src/app/prism/reference/__tests__/` (and `src/app/prism/<lens>/__tests__/` for per-lens tests). Use Vitest + `@testing-library/react`, matching the existing testing conventions in the repo.

---

## Per-lens checklist

For each pending lens:

1. Identify the panels in the `.tsx` and assign each a stable `vizId` of the form `<lens-slug>:<viz-slug>`.
2. Make sure the panel chrome renders all three icons — either via `StochasticPanel`, `MarginIntelligence`'s local `Panel`, or by upgrading the lens's local `SectionHeader`.
3. Create `src/app/prism/reference/formulas/<lens-slug>.ts`. For each viz: 4–6 sentence plain-English `explanation`, 4–7 `dataSourceIds` from the registry, 3–5 substantive `formulas` (each with `id`, `label`, `plain`, optional `latex`, `inputs[]`, `output`).
4. Register the new file in `src/app/prism/reference/formulas/index.ts`.
5. Add a `VoiceTourButton` to `headerActions` with one step per panel; wrap each panel container with a matching `data-voice-tour="<lens-slug>-<viz-slug>"` attribute.
6. `npx tsc --noEmit -p tsconfig.app.json` clean (the pre-existing `Region` warning in `satellite/layers.ts` is unrelated).
