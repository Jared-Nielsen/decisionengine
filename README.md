# Midstream Portal

Multi-project React shell with a top-bar project dropdown. The first sub-project
is **Compressor PdM Decision Engine** (codename *Midstream Guardian*),
implementing the SRD in `_docs/D1-CompressionVibrationAnalyzer.txt`.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173
```

Open the portal home, then either click a project card or use the dropdown in
the top bar to navigate into a sub-project.

## Scripts

| Command            | What it does                                    |
| ------------------ | ----------------------------------------------- |
| `npm run dev`      | Vite dev server                                 |
| `npm run build`    | Type-check + production build                   |
| `npm run preview`  | Preview the production build                    |
| `npm run typecheck`| Type-check only                                 |
| `npm run test`     | Vitest unit tests (analytics, optimization)     |
| `npm run test:e2e` | Playwright smoke (boots dev server)             |

## Adding a new sub-project

Each project is self-contained under `src/projects/<id>/` and exports a
`ProjectManifest`. To add one:

1. Create `src/projects/<my-project>/index.tsx` exporting a manifest.
2. Add it to `src/projects/registry.ts`:

   ```ts
   import { myProject } from './my-project';
   export const projects: ProjectManifest[] = [
     compressorPdmProject,
     myProject,
   ];
   ```

The shell automatically:

- adds it to the top-bar dropdown,
- adds a card on the portal home page,
- mounts its routes under `/p/<id>/...`.

## Compressor PdM (Midstream Guardian)

Implements the SRD's functional requirements client-side:

| FR    | Feature                       | Where                                                         |
| ----- | ----------------------------- | ------------------------------------------------------------- |
| FR-01 | Dashboard & overview          | `pages/DashboardPage.tsx`                                     |
| FR-02 | Sensor monitoring + FFT       | `pages/MonitoringPage.tsx`, `components/TimeSeriesChart.tsx`, `components/FftChart.tsx` |
| FR-03 | 3D digital twin               | `components/CompressorTwin3D.tsx` (R3F + Drei)                |
| FR-04 | P&ID / flow diagrams          | `components/PIDDiagram.tsx` (React Flow)                      |
| FR-05 | Predictive analytics + RUL    | `lib/analytics.ts`                                            |
| FR-06 | Prescriptive decision engine  | `lib/decisions.ts` + `lib/optimization.ts` (HiGHS WASM + greedy fallback) |
| FR-07 | Alerts + voice TTS            | `components/AlertsBell.tsx`, `lib/tts.ts`                     |
| FR-08 | Data: demo + idb-keyval       | `data/demoData.ts`, `lib/persistence.ts`                      |
| FR-09 | Reporting / export            | JSON + CSV download buttons in `MonitoringPage`               |

### Voice / TTS

Defaults to the browser **Web Speech API** (no key required). To use ElevenLabs,
set the following in `.env.local`:

```
VITE_ELEVENLABS_API_KEY=xxxxxxxx
VITE_ELEVENLABS_VOICE_ID=xxxxxxxx
```

### HiGHS optimizer

The maintenance scheduler builds an LP/MIP (binary task-start variables, capacity
and budget constraints) and solves it via `highs` WASM. If the WASM module fails
to load, the page transparently falls back to a deterministic greedy scheduler
and shows a note.

### Demo data

The first time you load the project, a deterministic 14-day dataset across two
stations and five compressors (recip + centrifugal, including a degrading rod
drop on Unit 2 and a surge-prone Centrifugal B) is generated and persisted in
IndexedDB. Use the **Reload demo data** button in the toolbar to reset.

## Tech stack

React 18 · Vite · TypeScript (strict) · Zustand · React Router 6 · React Flow ·
React Three Fiber + Drei · Framer Motion · Tailwind CSS · Lucide React ·
idb-keyval · HiGHS WASM · Vitest · Playwright.

## Out of scope (Phase 1)

- Backend API / real IoT ingestion
- Auth / multi-tenant
- ML model training (rule-based + statistical only)
- Native mobile (PWA-friendly but not configured here)
