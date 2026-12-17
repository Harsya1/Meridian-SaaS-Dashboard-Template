---
name: saas-dashboard
description: Use when working on the MERIDIAN maritime dashboard repo.
---

# MERIDIAN Maritime Ops (`saas-dashboard`)

Cross-cutting engineering baseline for the **MERIDIAN V2** Maritime & Container Shipping Operations SaaS dashboard (Vite + React 19 + TypeScript + Tailwind CSS v4 + MapLibre GL + client-side cookie persistence, zero backend/DB).

## Architecture & Entry Points

- **Boot & FOUC-free theme:** `index.html` runs an inline script reading `mrd_prefs` before mount so `.dark` applies prior to first paint; `src/main.tsx` mounts `src/App.tsx` (`OperationsProvider` -> `AppShell`).
- **Central state:** `src/context/OperationsContext.tsx` (`useOperations`) owns fleet telemetry, AIS ticking, empty-vessel auto-loading, cookie persistence, stowage slot moves/deal locks, and overlays.
- **Workspaces (`src/components/layout/`):** `AppShell.tsx` hosts 3 switchable layouts (`HybridWorkspace.tsx`, `SplitTrackingWorkspace.tsx`, `BentoWorkspace.tsx`) plus full views in `src/components/views/` and overlays in `src/components/overlays/`.
- **Reusable visual layers:**
  - `src/assets/maritime/` + `src/components/icons/MaritimeAssets.tsx` — custom SVG markers (`ShipMarkerAsset`), brand marks (`MeridianLogoMark`), and equipment micro-icons (`EquipmentTypeAsset`).
  - `src/components/fx/` — zero-extra-dependency motion primitives (`CountUp`, `SpotlightCard`, `DecryptedText`, `ClickSpark`, `StarBorder`, `Magnet`, `VelocityTiltOverlay`).

## Commands

Run from repo root:

```bash
npm run dev        # Vite dev server
npm run typecheck  # tsc --noEmit
npm run test       # vitest run (jsdom, src/**/*.test.{ts,tsx})
npm run build      # tsc --noEmit && vite build (chunked in vite.config.ts)
npm run preview    # Serve production dist/
```

## Non-Obvious Invariants & Pitfalls

### 1. Cookie Persistence (`src/lib/cookieStore.ts`)
All user state persists in 4 schema-versioned (`v: 2`) browser cookies (`mrd_prefs`, `mrd_layout`, `mrd_mutations`, `mrd_alerts`), each capped at `COOKIE_SAFE_CAP_BYTES = 3600` (hard browser cap `4096 B`).

- **Wrong:** Mutating `document.cookie` directly or storing large objects/arrays inside `mrd_mutations`.
- **Right:** Write via `writePrefsCookie` / `writeLayoutCookie` / `writeMutationsCookie` / `writeAlertsCookie`, check `result.ok`, and keep `mrd_mutations` compact (`bookings`, `statusEdits`, `slotMoves`, `dealLockedVessels`).

### 2. Light / Night Bridge Dark & View Transitions (`src/index.css`, `src/lib/themeTransition.ts`)
Tailwind v4 dark mode uses `@custom-variant dark (&:where(.dark, .dark *));` paired with `--mrd-*` tokens in `:root` and `.dark`.

- **Wrong:** Toggling `.dark` inside `startViewTransition()` while Tailwind `transition` utilities run (freezes 600+ elements mid-interpolation with light borders/text inside the dark snapshot), or using `AnimatePresence mode="wait"` on the theme icon (blanks the button at frame 0).
- **Right:** Always switch themes via `runCircularThemeTransition()` in `src/lib/themeTransition.ts` (sets `html.mrd-theme-switching` with `transition: none !important` during snapshot capture, uses `flushSync`, and cleans up via `transition.finished` + 650ms safety guard). Keep the Sun/Moon toggle icon opaque at frame 0.

### 3. MapLibre Esri Satellite & AIS Markers (`src/components/map/SatelliteMaritimeMap.tsx`)
Default basemap is Esri World Imagery (`buildSatelliteStyle`), which already embeds `world-fallback` vector layers underneath `esri-satellite-layer`.

- **Wrong:** Triggering `setOfflineFallback(true)` on any `Failed to fetch` error (an OpenSeaMap tile failure kills the Esri Satellite basemap), animating `setPaintProperty` in a 60fps `requestAnimationFrame` loop (starves View Transitions under software WebGL), or adding slow CSS `transition: transform` to `.maplibregl-marker`.
- **Right:** Restrict `offlineFallback` to non-satellite remote style failures excluding `sourceId === 'openseamap-seamarks'`, keep sea-lane dash updates on a throttled interval, and omit CSS transform transitions on `<Marker>`.

### 4. Ship Deck Stowage DnD & Deal Lock (`src/lib/stowageLogic.ts`)
Deck slot moves, swaps, and cross-bay transfers are pure functions (`applySlotMovesToContainers`, `computeSlotMoveOrSwap`, `computeCrossBayMove`).

- **Wrong:** Mutating container coordinates in UI components or allowing slot edits after a client approves stowage.
- **Right:** Route all deck moves through `stowageLogic.ts` helpers, enforce `isDealLocked`, prefer `reeferPlugReady` cells for `40RF` cross-bay transfers, and generate empty-vessel auto-load batches via `generateAutoLoadBatchForEmptyVessel()`.

### 5. Library & Styling Quirks
- `react-resizable-panels` v4 uses `Group`, `Panel`, `Separator`, `orientation`, string percentage sizes (`minSize="32%"`), and `onLayoutChanged(layout, meta)`.
- Recharts negative-temperature area sparklines (cold-chain reefers) must set `baseValue="dataMin"` so area fill anchors downward.
- Keep `src/vite-env.d.ts` (`/// <reference types="vite/client" />`) so CSS and `.svg?url` / asset imports pass `tsc --noEmit`.

## Verification

Before claiming any change complete:

```bash
npm run typecheck && npm run test && npm run build
```

For map, dark-mode transition, DnD, or layout changes, also verify rendered output in headless Chromium against `npm run preview` with zero console/page errors.

## Related Skills

- `impeccable` *(optional, if installed in active harness)* — UI critique, polish, contrast, and responsive layout review.
- `context7-mcp` *(optional, if installed in active harness)* — up-to-date docs for React 19, Tailwind CSS v4, MapLibre GL, and `@dnd-kit`.

Agents may continue using existing or companion skills and cross-check here; when an older or general skill conflicts with current code on disk, this verified `SKILL.md` wins.
