# MERIDIAN — Maritime & Container Shipping SaaS Dashboard Template

A modern, interactive **Maritime Fleet & Container Operations SaaS Dashboard** built with **React 19**, **TypeScript**, **Vite 6**, **Tailwind CSS v4**, and **MapLibre GL**. Designed as a production-ready frontend template featuring live satellite AIS tracking, 3 switchable workspace layouts, interactive ship-deck stowage drag-and-drop, PDF/CSV operational exports, and zero-backend browser cookie persistence.

![React 19](https://img.shields.io/badge/React-19.1-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.1-06B6D4?logo=tailwindcss&logoColor=white)
![MapLibre GL](https://img.shields.io/badge/MapLibre_GL-5.3-396CB2?logo=maplibre&logoColor=white)

---

## Key Features

### Live Satellite Maritime Map (`MapLibre GL`)
- **Multi-basemap switcher:** Esri World Imagery Satellite (default, with embedded offline vector fallback), CARTO Positron (*Chart Light*), and CARTO Dark Matter (*Bridge Dark*).
- **Operational overlays:** OpenSeaMap nautical seamarks, maritime weather & sea-state stations, 3D tilt camera, fullscreen map expansion, `All Fleet` camera bounds fit, and an interactive **Voyage Replay Scrubber**.
- **Custom SVG Vessel Markers:** Top-down container ship SVG markers (`src/assets/maritime/`) rotating dynamically along live AIS headings with status-coded beacons (*Underway*, *Reefer Alert*, *Weather Delay*, *At Berth*, and *Empty Auto-Loading*).

### 3 Switchable Interactive Workspaces
- **Hybrid Command:** Resizable vertical split (`react-resizable-panels` v4) pairing the satellite fleet map & vessel quick-inspector with KPI cards, throughput curves, customer booking activity, and corridor arc gauge.
- **Live Tracking Split:** Resizable horizontal split with an animated voyage tracking stepper list alongside a full-height tactical map.
- **Analytics Bento:** Reorderable widget grid (`@dnd-kit/sortable` + velocity-tilting drag overlay) with role presets (*Customer & Revenue*, *All Operations*, *Cold-Chain Focus*) and per-widget sidebar toggles.

### Interactive Ship Deck Stowage & Client Deal Lock
- **2D / 3D / Bay Views:** Inspect Bay 12, Bay 24, and Bay 36 across Port Tier 86 and Starboard Tier 84 alongside an interactive bow-to-stern hull blueprint.
- **Drag-and-Drop Stowage Planning (`@dnd-kit/core`):** Move containers to open slots, swap occupied slots, or transfer containers across bays (prioritizing `40RF` reefer plugs) during negotiation.
- **Client Deal Lock:** Lock the finalized stowage plan after client approval (with undo/reopen support) and export a formatted **Bay Stowage Plan PDF**.
- **Empty Vessel Auto-Loader:** Empty vessels automatically load queued port containers slot-by-slot onto the deck with live telemetry updates.

### Operational Views, Exports & Command Palette
- **Containers & B/L Manifest:** Searchable/sortable `@tanstack/react-table` with custom `40HC` / `40RF` / `20DG` SVG icons, RFC-4180 **CSV export**, **Official Bill of Lading PDF** (`jspdf` + `jspdf-autotable`), and a detail drawer featuring a 24h reefer telemetry sparkline and ISO Gate-In QR pass (`qrcode.react`).
- **Corporate Customers, Ports & Schedule, and Cold-Chain Reefer Monitor:** Dedicated operational views with excursion resolution logs and `StarBorder` high-signal alert cards.
- **Global Command Palette (`Ctrl+K` / `Cmd+K`):** Instant jump to any vessel, container ISO ID, port, customer, or workspace layout.

### Daylight ↔ Night Bridge Dark & Reusable FX
- **Circular Sonar View Transition:** Smooth radial Light/Dark reveal from the theme toggle button using the native View Transitions API with zero FOUC on reload.
- **Reusable Motion Primitives (`src/components/fx/`):** Zero-extra-dependency components built on `motion/react` and CSS (`SpotlightCard`, `CountUp`, `DecryptedText`, `ClickSpark`, `StarBorder`, `Magnet`, `VelocityTiltOverlay`) with full `prefers-reduced-motion` support.

---

## Zero-Backend Cookie Persistence

All demo mutations and UI preferences persist directly in 4 versioned (`v: 2`) browser cookies (`src/lib/cookieStore.ts`), each enforced below a `3,600 B` safe cap (within the `4,096 B` browser limit), inspectable live via the built-in **Cookie Storage Inspector**:

| Cookie Namespace | Stored State |
| :--- | :--- |
| `mrd_prefs` | Theme (`light`/`dark`), basemap (`satellite`/`light`/`dark`), seamarks, 3D tilt, AIS speed, selected vessel/bay, deck view mode |
| `mrd_layout` | Active workspace (`hybrid`/`split`/`bento`), active nav view, sidebar collapse, Bento preset/order/visibility, split pane ratios |
| `mrd_mutations` | Custom deck container bookings, status edits, drag-and-drop `slotMoves`, and `dealLockedVessels` |
| `mrd_alerts` | Resolved reefer excursion IDs and operator resolution notes |

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20` and **npm** `>= 10`

### Installation & Local Development

```bash
git clone https://github.com/Harsya1/Meridian-SaaS-Dashboard-Template.git
cd Meridian-SaaS-Dashboard-Template
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server with HMR |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm run test` | Run Vitest unit suite (`jsdom`, cookie store, geo math, stowage logic, CSV/PDF exports) |
| `npm run test:watch` | Run Vitest in interactive watch mode |
| `npm run build` | Typecheck and build chunked production bundle into `dist/` |
| `npm run preview` | Preview the production `dist/` build locally |

---

## Project Structure

```text
├── index.html                        # Inline SVG favicon & zero-FOUC dark-mode cookie boot script
├── vite.config.ts                    # Vite + React + Tailwind v4 + manual vendor chunks + Vitest config
└── src/
    ├── assets/maritime/              # Custom top-down ship, brand mark, and equipment SVG assets
    ├── components/
    │   ├── charts/                   # Recharts throughput curve, transit chart, hatched bars, arc gauge
    │   ├── fx/                       # Reusable SpotlightCard, CountUp, DecryptedText, ClickSpark, StarBorder, Magnet, VelocityTiltOverlay
    │   ├── icons/                    # Typed SVG asset wrappers (MaritimeAssets.tsx)
    │   ├── layout/                   # AppShell, HybridWorkspace, SplitTrackingWorkspace, BentoWorkspace
    │   ├── map/                      # SatelliteMaritimeMap (MapLibre GL + Esri/CARTO/OpenSeaMap)
    │   ├── ops/                      # ShipDeckSlotGrid, ShipHullBlueprint, VoyageStepper, CookieStorageInspector
    │   ├── overlays/                 # CommandPalette, BookContainerModal, ContainerDetailDrawer
    │   └── views/                    # ContainersView, CustomersView, PortsView, ReeferView
    ├── context/
    │   └── OperationsContext.tsx     # Unified fleet, AIS ticker, stowage DnD, auto-loader & cookie state
    ├── data/
    │   └── seedData.ts               # Seed ports, vessels, containers, customers, weather & analytics series
    ├── lib/
    │   ├── cookieStore.ts            # 4-namespace cookie persistence with 3,600 B budget guard
    │   ├── exportUtils.ts            # RFC-4180 CSV & jsPDF Bill of Lading / Bay Stowage generators
    │   ├── geo.ts                    # Great-circle / waypoint interpolation & heading utilities
    │   ├── stowageLogic.ts           # Pure slot move, swap, cross-bay, Deal Lock & auto-load logic
    │   ├── themeTransition.ts        # Circular Sonar View Transitions controller
    │   └── __tests__/                # Vitest unit tests (cookieStore, geo, exportUtils, stowageLogic)
    └── types/
        └── maritime.ts               # Domain & cookie schema TypeScript definitions
```

---

## Customization Notes

- **Connect a real backend:** Replace the seed arrays in `src/data/seedData.ts` and swap cookie mutations inside `src/context/OperationsContext.tsx` with your REST/WebSocket API client while keeping `src/types/maritime.ts` as the UI contract.
- **Add new Bento widgets or views:** Register new `BentoWidgetId` / `NavSection` members across `src/types/maritime.ts`, `src/lib/cookieStore.ts` (`ALL_BENTO_WIDGETS`), `src/context/OperationsContext.tsx`, `src/components/layout/AppShell.tsx`, and `src/components/layout/BentoWorkspace.tsx`.
- **Theming tokens:** Customize Daylight (`:root`) and Night Bridge Dark (`.dark`) surfaces, borders, and semantic colors via `--mrd-*` CSS variables in `src/index.css`.
