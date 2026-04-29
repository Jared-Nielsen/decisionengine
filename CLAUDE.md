# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Vite dev server → http://localhost:5173
npm run build        # tsc -b + vite build
npm run typecheck    # Type-check only (no emit)
npm test             # Vitest unit tests (run once)
npm run test:watch   # Vitest in watch mode
npm run test:e2e     # Playwright E2E (auto-starts dev server)
```

**Single test file:**
```bash
npx vitest run src/projects/compressor-pdm/lib/analytics.test.ts
```

## Architecture

### Shell + pluggable sub-projects

`src/app/` is the shell. Sub-projects live under `src/projects/<id>/` and register themselves in `src/projects/registry.ts` by exporting a `ProjectManifest` (defined in `src/projects/types.ts`). The shell reads the registry to build the top-bar dropdown, home page cards, and routes — no other wiring required.

A `ProjectManifest` carries:
- `id` — URL segment (`/p/<id>/`)
- `layout` — top-level React component wrapping `<Outlet />`
- `routes` — `RouteObject[]` (React Router v6)
- `defaultChild` — redirect target for the project root
- optional `reference` — plugs the project into the Reference section

### Routing

`src/app/router.tsx` builds the full route tree at startup from the registry. Project routes mount at `/p/<id>/…` and reference pages at `/p/<id>/ref/…`.

### State management (compressor-pdm)

`src/projects/compressor-pdm/stores/useCompressorStore.ts` is the single Zustand store. It manages stations, compressors, alerts, and selection state. Data is persisted to IndexedDB via `idb-keyval` (`lib/persistence.ts`). On startup, `initialize()` loads from IDB; if the persisted schema is incompatible (`isUsableDataset` check), it falls back to the deterministic demo dataset in `data/demoData.ts`.

### Business logic (compressor-pdm/lib/)

| File | Purpose |
|---|---|
| `analytics.ts` | `sensorStats`, `compressorHealth`, `estimateRul` |
| `decisions.ts` | `generateMaintenanceTasks` — maps failure modes to maintenance blueprints |
| `optimization.ts` | Maintenance schedule via HiGHS LP/MIP; greedy fallback if WASM fails |
| `persistence.ts` | IndexedDB helpers (idb-keyval wrapper) |
| `tts.ts` | Web Speech API; optional ElevenLabs via env vars |

### Design tokens

Tailwind is extended with a custom palette: `ink-950`–`ink-500` (dark grays), `accent` (cyan), `warn` (amber), `danger` (red), `ok` (green). Custom box-shadow `glow`. Fonts: Inter (sans), JetBrains Mono (mono). Stay within these tokens rather than using raw Tailwind color classes.

### TypeScript

Path alias: `@/*` → `src/*`. Strict mode + `noUnusedLocals` + `noUnusedParameters` are enabled — the type-check will fail on unused identifiers.

## Environment variables

Optional — only needed for ElevenLabs TTS (falls back to Web Speech API otherwise):

```
VITE_ELEVENLABS_API_KEY=
VITE_ELEVENLABS_VOICE_ID=
```

Place in `.env.local` (gitignored).

## Adding a new sub-project

1. Create `src/projects/<id>/index.tsx` exporting a `ProjectManifest`.
2. Add it to the array in `src/projects/registry.ts`.

The shell picks it up automatically — no changes to routing or the top-bar needed.
