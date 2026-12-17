---
name: dashboard-integration
description: Use when wiring widgets, views, assets, or FX in MERIDIAN.
---

# Dashboard Integration Playbook

End-to-end procedure for wiring new views, Bento widgets, custom SVG assets, reusable motion FX, `@dnd-kit` drag-and-drop, and CSV/PDF exports into MERIDIAN without breaking layout persistence, dark-mode contrast, or build chunking.

## 1. Wire a New Navigation View or Bento Widget

Keep type unions, cookie schema defaults, and shell registries synchronized in one pass:

1. **Types (`src/types/maritime.ts`):** Add the union member to `NavSection` (for a full view) or `BentoWidgetId` (for a Bento card).
2. **Cookie registry (`src/lib/cookieStore.ts`):** If adding a `BentoWidgetId`, append it to `ALL_BENTO_WIDGETS` so `readLayoutCookie()` auto-appends it for existing user cookies without breaking stored `bentoOrder`.
3. **Presets (`src/context/OperationsContext.tsx`):** Add the new `BentoWidgetId` to `PRESET_ORDER` (and `PRESET_HIDDEN` if excluded from a preset). Expose any new state/actions via `OperationsContextValue` (`useOperations()`).
4. **Shell wiring (`src/components/layout/AppShell.tsx`):**
   - Full view: register in `navItems`, `pageTitle`, and `renderMainContent()`.
   - Bento widget: register in `BENTO_WIDGET_LABELS` (enables the sidebar toggle pill).
5. **Bento render (`src/components/layout/BentoWorkspace.tsx`):** Add a `case` to `renderWidget(id)` and span rule in `getColSpan(id)` (`xl:col-span-4` default, `7`/`5` for top row). Remember `cookie_inspector` is intentionally excluded from `sortableIds` and rendered in Band 3 alongside the Progress Board.

## 2. Integrate Custom SVG Assets (`MaritimeAssets.tsx`)

Place optimized static SVGs in `src/assets/maritime/` and import them as URL strings in `src/components/icons/MaritimeAssets.tsx` (Vite inlines small SVGs cleanly without bloating TSX):

- **Vessel markers:** Use `<ShipMarkerAsset status={v.status} headingDeg={v.liveHeadingDeg} selected={isSelected} />` inside MapLibre `<Marker>`.
- **Brand mark:** Use `<MeridianLogoMark theme={prefs.theme} size={32} />` so Daylight vs Night Bridge switches cleanly with `prefs.theme`.
- **Equipment icons:** Use `<EquipmentTypeAsset type={container.type} size={22} />` (`40HC`, `40RF`, `20DG`) in tables and detail drawers.

**Wrong vs Right:**
```tsx
// Wrong: inlining raw <svg> paths inside table rows or mutating MapLibre Marker transform
<Marker className="transition-transform duration-1000" ...>
  <svg viewBox="0 0 96 96">...</svg>
</Marker>

// Right: static SVG URL wrapper rotated cleanly inside an un-transitioned Marker
<Marker longitude={v.currentCoords[0]} latitude={v.currentCoords[1]} anchor="center">
  <ShipMarkerAsset status={v.status} headingDeg={v.liveHeadingDeg} selected={isSelected} />
</Marker>
```

## 3. Apply Reusable Motion FX (`src/components/fx/`)

Reuse existing zero-dependency primitives instead of installing new animation libraries:

| Component | Intended Surface | Notes |
| :--- | :--- | :--- |
| `SpotlightCard` | KPI & Bento cards | Uses `.mrd-card`; wraps children in `z-[1]` above radial hover sheen. |
| `CountUp` | Headline numeric KPIs | Tabular monospace spring counter; pass `decimals` / `suffix`. |
| `DecryptedText` | IMO numbers & AIS GPS coords | Maritime hex/digit decode on vessel change. |
| `ClickSpark` | Deal Lock & Slot Load CTAs | Canvas particle burst on click; wrap interactive button cleanly. |
| `StarBorder` | Reefer Excursion & Auto-Load banners | Uses `.mrd-star-orbit` (auto-disabled under `prefers-reduced-motion`). |
| `Magnet` | Primary CTA (`+ Book Container`), map HUD | Subtle pointer pull; avoid on drag handles or table rows. |
| `VelocityTiltOverlay` | `@dnd-kit` `<DragOverlay>` | Tilts dragged card ±4.5° from horizontal pointer velocity (`pointer-events-none`). |

## 4. Wire Interactive DnD, Resizable Panes & Exports

- **Ship Deck DnD (`src/components/ops/ShipDeckSlotGrid.tsx`):**
  - Droppable IDs follow a strict prefix contract handled in `handleDragEnd`:
    - `slot:<bay>:<slotCode>` -> calls `moveOrSwapDeckSlot(vesselId, containerId, bay, slotCode)` and triggers `.mrd-slot-land-pulse`.
    - `bay:<bay>` or `hull-bay:<bay>` -> calls `moveContainerToBay(vesselId, containerId, bay)`.
  - Wrap the `<DragOverlay>` ghost in `<VelocityTiltOverlay>` and respect `isDealLocked` (`isVesselDealLocked(vesselId)`) before enabling drags.
  - Configure `PointerSensor` with `{ activationConstraint: { distance: 6 } }` so normal clicks still select slots or open drawers.
- **Resizable Split Panes (`HybridWorkspace.tsx`, `SplitTrackingWorkspace.tsx`):**
  - Persist pane splits only when `meta.isUserInteraction` is `true` inside `onLayoutChanged(nextLayout, meta)` so mount/resize events do not churn `mrd_layout`.
- **CSV & PDF Exports (`src/lib/exportUtils.ts`):**
  - Reuse `buildContainersCsv` / `buildCustomersCsv` + `triggerCsvDownload`, and `downloadBillOfLadingPdf` / `downloadBayStowagePdf` (`jspdf` + `jspdf-autotable`).

## Pitfalls

- **Dark Mode Theme Toggle Blank Icon:** Never wrap the topbar Sun/Moon icon in `<AnimatePresence mode="wait">` with `opacity: 0`; use `<motion.span key={prefs.theme}>` keeping `opacity: 1` at frame 0 so `runCircularThemeTransition()` never snapshots an empty button.
- **Bento Cookie Drift:** Adding a widget to `BentoWorkspace.tsx` without adding it to `ALL_BENTO_WIDGETS` in `src/lib/cookieStore.ts` strips it on cookie hydration (`validSet.has(id)`).
- **Light-Mode Dark Cards:** Avoid hardcoding dark background colors on shared widgets like `ShipDeckSlotGrid` Quick View; style with `--mrd-surface`, `--mrd-surface-subtle`, `--mrd-border`, and `--mrd-text` tokens so both themes stay native.

## Verification

```bash
npm run typecheck && npm run test && npm run build
```

When adding SVG assets, FX, or DnD drop zones, also verify against `npm run preview` in headless Chromium:
1. All `<img>` assets (`ShipMarkerAsset`, `MeridianLogoMark`, `EquipmentTypeAsset`) report `complete && naturalWidth > 0`.
2. Theme switch reaches dark tokens (`rgb(10, 15, 26)` canvas, `rgb(248, 250, 252)` text, `rgb(30, 41, 59)` border) with zero console/page errors.

## Related Skills

- [saas-dashboard](../saas-dashboard/SKILL.md) — cross-cutting repo baseline, cookie byte caps, MapLibre Esri fallback rules, and global build commands.
- `impeccable` *(optional, if installed in active harness)* — UI critique, contrast checks, and responsive layout polish.
- `context7-mcp` *(optional, if installed in active harness)* — up-to-date docs for `@dnd-kit`, `motion/react`, `react-resizable-panels`, and MapLibre GL.

Agents may continue using existing or companion skills and cross-check here; when an older or general skill conflicts with current code on disk, this verified `SKILL.md` wins.
