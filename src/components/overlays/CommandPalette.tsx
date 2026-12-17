import React, { useMemo, useState } from 'react';
import {
  Anchor,
  Box,
  Building2,
  Compass,
  Cookie,
  Layers,
  LayoutGrid,
  Moon,
  Search,
  Ship,
  Sun,
} from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  meta: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    vessels,
    containers,
    customers,
    ports,
    prefs,
    selectVessel,
    focusPort,
    setLayoutMode,
    setActiveNav,
    setBasemap,
    toggleTheme,
    setCookieInspectorOpen,
  } = useOperations();

  const [query, setQuery] = useState('');

  const items = useMemo<CommandItem[]>(() => {
    const actions: CommandItem[] = [
      {
        id: 'mode-hybrid',
        group: 'Workspaces',
        label: 'Switch to Hybrid Command Layout',
        meta: 'MapLibre + Analytics + Deck Quick View',
        icon: <LayoutGrid className="h-4 w-4 text-[var(--mrd-accent)]" />,
        run: () => setLayoutMode('hybrid'),
      },
      {
        id: 'mode-split',
        group: 'Workspaces',
        label: 'Switch to Split-Pane Live Tracking',
        meta: '5-Step Stepper + Full-Height Satellite Map',
        icon: <Compass className="h-4 w-4 text-emerald-500" />,
        run: () => setLayoutMode('split'),
      },
      {
        id: 'mode-bento',
        group: 'Workspaces',
        label: 'Switch to Modular Bento Grid',
        meta: 'Drag-and-drop analytics saved to cookie',
        icon: <LayoutGrid className="h-4 w-4 text-sky-500" />,
        run: () => setLayoutMode('bento'),
      },
      {
        id: 'view-deck',
        group: 'Workspaces',
        label: 'Open Interactive Ship Deck Slot Grid',
        meta: 'Bay 18–26 · Click + slots to book to cookie',
        icon: <Box className="h-4 w-4 text-sky-400" />,
        run: () => setActiveNav('deck'),
      },
      {
        id: 'toggle-theme',
        group: 'Preferences',
        label:
          prefs.theme === 'dark' ? 'Switch to Daylight Chart (Light)' : 'Switch to Night Bridge (Dark)',
        meta: 'Persists in mrd_prefs cookie',
        icon:
          prefs.theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-500" />
          ),
        run: () => toggleTheme(),
      },
      {
        id: 'basemap-sat',
        group: 'Map Layers',
        label: 'Basemap: Esri World Imagery (Satellite)',
        meta: '0 API Key WebGL Raster',
        icon: <Layers className="h-4 w-4 text-emerald-500" />,
        run: () => {
          setBasemap('satellite');
          setActiveNav('operations');
        },
      },
      {
        id: 'basemap-light',
        group: 'Map Layers',
        label: 'Basemap: CARTO Positron (Chart Light)',
        meta: 'Minimalist Hydrographic Vector',
        icon: <Layers className="h-4 w-4 text-sky-500" />,
        run: () => {
          setBasemap('light');
          setActiveNav('operations');
        },
      },
      {
        id: 'basemap-dark',
        group: 'Map Layers',
        label: 'Basemap: CARTO Dark Matter (Bridge Dark)',
        meta: 'Night Bridge Vector Style',
        icon: <Layers className="h-4 w-4 text-indigo-400" />,
        run: () => {
          setBasemap('dark');
          setActiveNav('operations');
        },
      },
      {
        id: 'open-cookies',
        group: 'Preferences',
        label: 'Inspect Browser Cookie Storage',
        meta: 'View 4 namespaces & byte budget',
        icon: <Cookie className="h-4 w-4 text-amber-500" />,
        run: () => setCookieInspectorOpen(true),
      },
      ...vessels.map((v) => ({
        id: `vsl-${v.id}`,
        group: 'Vessels',
        label: v.name,
        meta: `${v.imo} · ${v.originPort} → ${v.destinationPort} · ${v.sogKnots} kn`,
        icon: <Ship className="h-4 w-4 text-[var(--mrd-accent)]" />,
        run: () => {
          setActiveNav('operations');
          selectVessel(v.id, 4.8);
        },
      })),
      ...ports.map((p) => ({
        id: `port-${p.code}`,
        group: 'Global Ports',
        label: `${p.code} — ${p.name}`,
        meta: `${p.terminal} · ${p.country}`,
        icon: <Anchor className="h-4 w-4 text-sky-500" />,
        run: () => {
          setActiveNav('operations');
          focusPort(p.code);
        },
      })),
      ...customers.slice(0, 6).map((c) => ({
        id: `cust-${c.id}`,
        group: 'Customers',
        label: c.name,
        meta: `${c.sector} · ${c.primaryPort} · ${c.shipmentsCount} shpts`,
        icon: <Building2 className="h-4 w-4 text-emerald-500" />,
        run: () => setActiveNav('customers'),
      })),
      ...containers.slice(0, 8).map((c) => ({
        id: `cnt-${c.id}`,
        group: 'Containers',
        label: `${c.id} (${c.shortCode})`,
        meta: `${c.vesselName} · Bay ${c.bay}-${c.slotCode} · ${c.customerName}`,
        icon: <Box className="h-4 w-4 text-slate-400" />,
        run: () => setActiveNav('containers'),
      })),
    ];

    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 14);
    return actions
      .filter(
        (a) =>
          a.label.toLowerCase().includes(q) ||
          a.meta.toLowerCase().includes(q) ||
          a.group.toLowerCase().includes(q),
      )
      .slice(0, 14);
  }, [
    query,
    vessels,
    containers,
    customers,
    ports,
    prefs.theme,
    selectVessel,
    focusPort,
    setLayoutMode,
    setActiveNav,
    setBasemap,
    toggleTheme,
    setCookieInspectorOpen,
  ]);

  if (!commandPaletteOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-20 backdrop-blur-sm"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="mrd-card w-full max-w-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--mrd-border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--mrd-text-muted)]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search vessels, ISO containers, ports, customers, or switch layouts..."
            className="w-full bg-transparent text-[13px] text-[var(--mrd-text)] placeholder:text-[var(--mrd-text-muted)] outline-none"
          />
          <kbd className="font-mono-tabular rounded border border-[var(--mrd-border)] px-1.5 py-0.5 text-[10px] text-[var(--mrd-text-muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                item.run();
                setCommandPaletteOpen(false);
                setQuery('');
              }}
              className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-[var(--mrd-accent-soft)]"
            >
              <div className="flex min-w-0 items-center gap-3">
                {item.icon}
                <div className="min-w-0">
                  <div className="truncate text-[12.5px] font-semibold text-[var(--mrd-text)]">
                    {item.label}
                  </div>
                  <div className="font-mono-tabular truncate text-[10.5px] text-[var(--mrd-text-muted)]">
                    {item.meta}
                  </div>
                </div>
              </div>
              <span className="shrink-0 rounded-md bg-[var(--mrd-surface-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--mrd-text-muted)]">
                {item.group}
              </span>
            </button>
          ))}
          {items.length === 0 && (
            <div className="p-8 text-center text-[12px] text-[var(--mrd-text-muted)]">
              No matching vessels, containers, ports, or commands.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
