import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { toast as sonnerToast } from 'sonner';
import {
  DECK_SLOT_TEMPLATES,
  PORT_BY_CODE,
  SEED_CONTAINERS,
  SEED_CUSTOMERS,
  SEED_PORTS,
  SEED_REEFER_ALERTS,
  SEED_VESSELS,
} from '../data/seedData';
import { downloadBillOfLadingPdf } from '../lib/exportUtils';
import {
  DEFAULT_ALERTS_COOKIE,
  DEFAULT_LAYOUT_COOKIE,
  DEFAULT_MUTATIONS_COOKIE,
  DEFAULT_PREFS_COOKIE,
  getCookieInspectorStats,
  readAlertsCookie,
  readLayoutCookie,
  readMutationsCookie,
  readPrefsCookie,
  resetAllDemoCookies,
  writeAlertsCookie,
  writeLayoutCookie,
  writeMutationsCookie,
  writePrefsCookie,
} from '../lib/cookieStore';
import { interpolateAlongWaypoints } from '../lib/geo';
import {
  applySlotMovesToContainers,
  computeCrossBayMove,
  computeSlotMoveOrSwap,
  generateAutoLoadBatchForEmptyVessel,
} from '../lib/stowageLogic';
import type {
  AisSpeedMultiplier,
  BasemapStyle,
  BentoPreset,
  BentoWidgetId,
  ContainerRecord,
  ContainerStatus,
  ContainerType,
  CookieDeckBooking,
  CookieNamespaceStats,
  CorridorFilter,
  CustomerAccount,
  DeckViewMode,
  LayoutMode,
  MrdAlertsCookie,
  MrdLayoutCookie,
  MrdMutationsCookie,
  MrdPrefsCookie,
  NavSection,
  Port,
  ReeferAlert,
  ResolvedDeckSlot,
  ThemeMode,
  Vessel,
} from '../types/maritime';

export interface LiveVessel extends Vessel {
  currentCoords: [number, number];
  liveHeadingDeg: number;
  autoLoadingProgress?: { loaded: number; target: number };
}

export interface BookContainerInput {
  id: string;
  shortCode: string;
  vesselId: string;
  bay: number;
  tier: 86 | 84;
  slotCode: string;
  customerId: string;
  type: ContainerType;
  cargoDescription: string;
  bookingRef: string;
  originPort: string;
  destinationPort: string;
  weightMt: number;
  tempSetpointC?: number;
  humidityPct?: number;
}

export interface OperationsToast {
  id: number;
  message: string;
  tone: 'emerald' | 'cobalt' | 'amber' | 'crimson';
}

interface MapCameraTarget {
  coords: [number, number];
  zoom: number;
  pitch?: number;
  seq: number;
}

interface OperationsContextValue {
  prefs: MrdPrefsCookie;
  layout: MrdLayoutCookie;
  mutations: MrdMutationsCookie;
  alertsState: MrdAlertsCookie;
  ports: Port[];
  vessels: LiveVessel[];
  selectedVessel: LiveVessel;
  containers: ContainerRecord[];
  customers: CustomerAccount[];
  reeferAlerts: Array<ReeferAlert & { resolved: boolean; note?: string }>;
  unresolvedAlertCount: number;
  cookieStats: {
    items: CookieNamespaceStats[];
    totalBytes: number;
    maxTotalBytes: number;
    activeCount: number;
  };
  corridorFilter: CorridorFilter;
  setCorridorFilter: (filter: CorridorFilter) => void;
  activeCustomerFilter: string | null;
  setActiveCustomerFilter: (customerId: string | null) => void;
  activeHeatmapBand: string | null;
  setActiveHeatmapBand: (band: string | null) => void;
  mapTarget: MapCameraTarget | null;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  cookieInspectorOpen: boolean;
  setCookieInspectorOpen: (open: boolean) => void;
  bookModalOpen: boolean;
  setBookModalOpen: (open: boolean) => void;
  selectedDeckSlotCode: string;
  setSelectedDeckSlotCode: (code: string) => void;
  inspectedContainerId: string | null;
  openContainerDrawer: (containerId: string) => void;
  closeContainerDrawer: () => void;
  showWeatherOverlay: boolean;
  toggleWeatherOverlay: () => void;
  scrubVesselProgress: (vesselId: string, progress: number) => void;
  toast: OperationsToast | null;
  dismissToast: () => void;

  // Actions
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setBasemap: (basemap: BasemapStyle) => void;
  toggleSeamarks: () => void;
  togglePitch3d: () => void;
  cycleAisSpeed: () => void;
  setAisSpeed: (speed: AisSpeedMultiplier) => void;
  selectVessel: (vesselId: string, flyZoom?: number) => void;
  focusPort: (portCode: string) => void;
  setSelectedBay: (bay: number) => void;
  setDeckViewMode: (mode: DeckViewMode) => void;
  setLayoutMode: (mode: LayoutMode) => void;
  setActiveNav: (nav: NavSection) => void;
  toggleSidebar: () => void;
  setBentoPreset: (preset: BentoPreset) => void;
  reorderBentoWidgets: (fromId: BentoWidgetId, toId: BentoWidgetId) => void;
  toggleBentoWidget: (id: BentoWidgetId) => void;
  setHybridSplitPct: (pct: number) => void;
  setSplitPanePct: (pct: number) => void;
  getDeckSlots: (vesselId: string, bay: number) => ResolvedDeckSlot[];
  bookContainerInSlot: (input: BookContainerInput) => { ok: boolean; reason?: string };
  updateContainerStatus: (containerId: string, status: ContainerStatus) => void;
  isVesselDealLocked: (vesselId: string) => boolean;
  getDraftMoveCount: (vesselId: string) => number;
  moveOrSwapDeckSlot: (
    vesselId: string,
    sourceContainerId: string,
    targetBay: number,
    targetSlotCode: string,
  ) => { ok: boolean; reason?: string };
  moveContainerToBay: (
    vesselId: string,
    sourceContainerId: string,
    targetBay: number,
  ) => { ok: boolean; reason?: string };
  approveClientDeal: (vesselId: string) => void;
  reopenClientDeal: (vesselId: string) => void;
  revertDraftMoves: (vesselId: string) => void;
  triggerEmptyAndAutoLoad: (vesselId: string) => void;
  resolveReeferAlert: (alertId: string, note?: string) => void;
  reopenReeferAlert: (alertId: string) => void;
  resetDemoState: () => void;
}

const OperationsContext = createContext<OperationsContextValue | null>(null);

const PRESET_HIDDEN: Record<BentoPreset, BentoWidgetId[]> = {
  customer_revenue: [],
  all_operations: [],
  cold_chain: ['top_shippers'],
};

const PRESET_ORDER: Record<BentoPreset, BentoWidgetId[]> = {
  customer_revenue: [
    'shipments_customers',
    'avg_transit',
    'top_cargo',
    'top_shippers',
    'port_heatmap',
    'cookie_inspector',
  ],
  all_operations: [
    'avg_transit',
    'shipments_customers',
    'port_heatmap',
    'top_cargo',
    'cookie_inspector',
    'top_shippers',
  ],
  cold_chain: [
    'top_cargo',
    'shipments_customers',
    'avg_transit',
    'port_heatmap',
    'cookie_inspector',
    'top_shippers',
  ],
};

export const OperationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefsState] = useState<MrdPrefsCookie>(() => readPrefsCookie());
  const [layout, setLayoutState] = useState<MrdLayoutCookie>(() => readLayoutCookie());
  const [mutations, setMutationsState] = useState<MrdMutationsCookie>(() => readMutationsCookie());
  const [alertsState, setAlertsState] = useState<MrdAlertsCookie>(() => readAlertsCookie());

  const [vesselProgress, setVesselProgress] = useState<Record<string, number>>(() =>
    Object.fromEntries(SEED_VESSELS.map((v) => [v.id, v.progress])),
  );

  // Empty vessel auto-loading state: vessels starting empty automatically load port queue containers
  const [autoLoadQueue, setAutoLoadQueue] = useState<Record<string, ContainerRecord[]>>(() => {
    const init: Record<string, ContainerRecord[]> = {};
    for (const v of SEED_VESSELS) {
      if (v.teuLoaded === 0 || v.status === 'empty_loading') {
        init[v.id] = generateAutoLoadBatchForEmptyVessel(v, DECK_SLOT_TEMPLATES, 24, 8);
      }
    }
    return init;
  });
  const [autoLoadedCounts, setAutoLoadedCounts] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const v of SEED_VESSELS) {
      if (v.teuLoaded === 0 || v.status === 'empty_loading') {
        init[v.id] = 0;
      }
    }
    return init;
  });
  const [emptiedVesselIds, setEmptiedVesselIds] = useState<string[]>([]);

  const [corridorFilter, setCorridorFilter] = useState<CorridorFilter>('all');
  const [activeCustomerFilter, setActiveCustomerFilter] = useState<string | null>(null);
  const [activeHeatmapBand, setActiveHeatmapBand] = useState<string | null>(null);
  const [mapTarget, setMapTarget] = useState<MapCameraTarget | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [cookieInspectorOpen, setCookieInspectorOpen] = useState(false);
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [selectedDeckSlotCode, setSelectedDeckSlotCode] = useState<string>('C12');
  const [inspectedContainerId, setInspectedContainerId] = useState<string | null>(null);
  const [showWeatherOverlay, setShowWeatherOverlay] = useState<boolean>(false);
  const [toast, setToast] = useState<OperationsToast | null>(null);
  const [cookieTick, setCookieTick] = useState(0);

  const openContainerDrawer = useCallback((containerId: string) => {
    setInspectedContainerId(containerId);
  }, []);

  const closeContainerDrawer = useCallback(() => {
    setInspectedContainerId(null);
  }, []);

  const toggleWeatherOverlay = useCallback(() => {
    setShowWeatherOverlay((prev) => !prev);
  }, []);

  const scrubVesselProgress = useCallback((vesselId: string, progress: number) => {
    const clamped = Math.max(0.02, Math.min(0.98, progress));
    setVesselProgress((prev) => ({ ...prev, [vesselId]: clamped }));
  }, []);

  const showToast = useCallback(
    (message: string, tone: OperationsToast['tone'] = 'cobalt') => {
      if (tone === 'emerald') sonnerToast.success(message);
      else if (tone === 'crimson') sonnerToast.error(message);
      else if (tone === 'amber') sonnerToast.warning(message);
      else sonnerToast.info(message);
    },
    [],
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Ensure initial 4 cookies exist so Cookie Inspector displays live browser cookies on boot
  useEffect(() => {
    const stats = getCookieInspectorStats();
    if (stats.activeCount === 0) {
      writePrefsCookie(prefs);
      writeLayoutCookie(layout);
      writeMutationsCookie(mutations);
      writeAlertsCookie(alertsState);
      setCookieTick((n) => n + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.theme === 'dark');
  }, [prefs.theme]);

  // Global keyboard shortcut: Ctrl+K / Cmd+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setCookieInspectorOpen(false);
        setBookModalOpen(false);
        setInspectedContainerId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Live AIS vessel ticker
  useEffect(() => {
    if (prefs.aisSpeed === 0) return;
    const interval = window.setInterval(() => {
      setVesselProgress((prev) => {
        const next: Record<string, number> = { ...prev };
        for (const vessel of SEED_VESSELS) {
          if (vessel.status === 'at_berth' || vessel.status === 'empty_loading') continue;
          const step = 0.0014 * prefs.aisSpeed;
          const updated = (prev[vessel.id] ?? vessel.progress) + step;
          next[vessel.id] = updated > 0.96 ? 0.08 : updated;
        }
        return next;
      });
    }, 2400);
    return () => window.clearInterval(interval);
  }, [prefs.aisSpeed]);

  // Empty Vessel Auto-Loader: when any vessel is empty, automatically load queued containers onto its deck
  useEffect(() => {
    const activeEntries = Object.entries(autoLoadQueue).filter(([vesselId, batch]) => {
      const loaded = autoLoadedCounts[vesselId] ?? 0;
      return loaded < batch.length;
    });
    if (activeEntries.length === 0) return;

    const timer = window.setInterval(() => {
      setAutoLoadedCounts((prev) => {
        const next = { ...prev };
        for (const [vesselId, batch] of activeEntries) {
          const cur = prev[vesselId] ?? 0;
          if (cur < batch.length) {
            const updated = cur + 1;
            next[vesselId] = updated;
            if (updated === batch.length) {
              const v = SEED_VESSELS.find((item) => item.id === vesselId);
              if (v) {
                sonnerToast.success(
                  `${v.name} auto-load complete (${batch.length} containers loaded at ${v.originPort})`,
                );
              }
            }
          }
        }
        return next;
      });
    }, 1800);

    return () => window.clearInterval(timer);
  }, [autoLoadQueue, autoLoadedCounts]);

  const updatePrefs = useCallback((updater: (prev: MrdPrefsCookie) => MrdPrefsCookie) => {
    setPrefsState((prev) => {
      const next = updater(prev);
      writePrefsCookie(next);
      setCookieTick((n) => n + 1);
      return next;
    });
  }, []);

  const updateLayout = useCallback((updater: (prev: MrdLayoutCookie) => MrdLayoutCookie) => {
    setLayoutState((prev) => {
      const next = updater(prev);
      writeLayoutCookie(next);
      setCookieTick((n) => n + 1);
      return next;
    });
  }, []);

  const vessels: LiveVessel[] = useMemo(() => {
    const resolvedSet = new Set(alertsState.resolvedIds);
    const emptiedSet = new Set(emptiedVesselIds);
    return SEED_VESSELS.map((v) => {
      const progress = vesselProgress[v.id] ?? v.progress;
      const interp = interpolateAlongWaypoints(v.waypoints, progress);
      const hasUnresolvedAlert =
        v.hasReeferAlert && !resolvedSet.has('alert-reefer-c01');

      const queue = autoLoadQueue[v.id];
      const loadedBatchCount = autoLoadedCounts[v.id] ?? 0;
      const isAutoLoadingVessel = Boolean(queue);
      const isStillLoading = isAutoLoadingVessel && loadedBatchCount < queue.length;

      let teuLoaded = v.teuLoaded;
      let status = v.status;
      let currentStage = v.currentStage;
      let approachLabel = v.approachLabel;

      if (isAutoLoadingVessel) {
        const ratio = queue.length > 0 ? loadedBatchCount / queue.length : 0;
        teuLoaded = Math.round(v.teuCapacity * 0.85 * ratio);
        if (isStillLoading) {
          status = 'empty_loading';
          currentStage = loadedBatchCount === 0 ? 'booked' : 'loaded';
          approachLabel = `Empty Hull Auto-Loading · ${loadedBatchCount}/${queue.length} slots filled`;
        } else {
          status = 'at_berth';
          currentStage = 'loaded';
          approachLabel = `Auto-Loaded (${queue.length} units) · Ready for Departure`;
        }
      } else if (emptiedSet.has(v.id)) {
        teuLoaded = 0;
        status = 'empty_loading';
      }

      return {
        ...v,
        status,
        teuLoaded,
        currentStage,
        approachLabel,
        progress,
        currentCoords: interp.coords,
        liveHeadingDeg:
          status === 'at_berth' || status === 'empty_loading' ? v.headingDeg : interp.headingDeg,
        hasReeferAlert: hasUnresolvedAlert,
        reefersOk:
          v.id === 'vsl-meridian-harmony' && !hasUnresolvedAlert
            ? v.reefersTotal
            : v.reefersOk,
        autoLoadingProgress: isAutoLoadingVessel
          ? { loaded: loadedBatchCount, target: queue.length }
          : undefined,
      };
    });
  }, [vesselProgress, alertsState.resolvedIds, autoLoadQueue, autoLoadedCounts, emptiedVesselIds]);

  const selectedVessel = useMemo(
    () => vessels.find((v) => v.id === prefs.selectedVesselId) ?? vessels[0],
    [vessels, prefs.selectedVesselId],
  );

  const containers: ContainerRecord[] = useMemo(() => {
    const resolvedSet = new Set(alertsState.resolvedIds);
    const emptiedSet = new Set(emptiedVesselIds);
    const seedWithEdits = SEED_CONTAINERS.filter((c) => !emptiedSet.has(c.vesselId)).map((c) => {
      let status = mutations.statusEdits[c.id] ?? c.status;
      if (c.id === 'MRDU-771042-9' && resolvedSet.has('alert-reefer-c01') && status === 'excursion') {
        status = 'loaded';
      }
      return {
        ...c,
        status,
        tempCurrentC:
          c.id === 'MRDU-771042-9' && resolvedSet.has('alert-reefer-c01')
            ? -18.0
            : c.tempCurrentC,
      };
    });

    const autoLoadedRecords: ContainerRecord[] = Object.entries(autoLoadQueue).flatMap(
      ([vesselId, batch]) => {
        const count = autoLoadedCounts[vesselId] ?? 0;
        return batch.slice(0, count).map((c) => ({
          ...c,
          status: mutations.statusEdits[c.id] ?? c.status,
        }));
      },
    );

    const cookieRecords: ContainerRecord[] = mutations.bookings.map((b: CookieDeckBooking) => {
      const vessel = SEED_VESSELS.find((v) => v.id === b.vesselId) ?? SEED_VESSELS[0];
      const origin = PORT_BY_CODE[b.originPort];
      const dest = PORT_BY_CODE[b.destinationPort];
      const editedStatus = mutations.statusEdits[b.id];
      return {
        id: b.id,
        shortCode: b.shortCode,
        vesselId: b.vesselId,
        vesselName: vessel.name,
        bay: b.bay,
        tier: b.tier,
        slotCode: b.slotCode,
        type: b.type,
        status: editedStatus ?? 'loaded',
        customerId: b.customerId,
        customerName: b.customerName,
        cargoDescription: b.cargoDescription,
        bookingRef: b.bookingRef,
        originPort: b.originPort,
        originCity: origin?.city ?? b.originPort,
        originTerminal: origin?.terminal ?? b.originPort,
        destinationPort: b.destinationPort,
        destinationCity: dest?.city ?? b.destinationPort,
        destinationTerminal: dest?.terminal ?? b.destinationPort,
        etaLabel: vessel.etaLabel,
        weightMt: b.weightMt,
        progressPct: 22,
        stage: 'loaded',
        tempSetpointC: b.tempSetpointC,
        tempCurrentC: b.tempSetpointC,
        humidityPct: b.humidityPct,
        createdViaCookie: true,
      };
    });

    return applySlotMovesToContainers(
      [...cookieRecords, ...autoLoadedRecords, ...seedWithEdits],
      mutations.slotMoves,
    );
  }, [mutations, alertsState.resolvedIds, emptiedVesselIds, autoLoadQueue, autoLoadedCounts]);

  const customers: CustomerAccount[] = useMemo(() => {
    const resolvedSet = new Set(alertsState.resolvedIds);
    const extraByCustomer: Record<string, number> = {};
    for (const b of mutations.bookings) {
      extraByCustomer[b.customerId] = (extraByCustomer[b.customerId] ?? 0) + 1;
    }
    return SEED_CUSTOMERS.map((cust) => ({
      ...cust,
      shipmentsCount: cust.shipmentsCount + (extraByCustomer[cust.id] ?? 0),
      activeAlerts:
        cust.id === 'cust-nordic' && resolvedSet.has('alert-reefer-c01')
          ? 0
          : cust.activeAlerts,
    }));
  }, [mutations.bookings, alertsState.resolvedIds]);

  const reeferAlerts = useMemo(() => {
    const resolvedSet = new Set(alertsState.resolvedIds);
    return SEED_REEFER_ALERTS.map((a) => ({
      ...a,
      resolved: resolvedSet.has(a.id),
      note: alertsState.notes[a.id],
    }));
  }, [alertsState]);

  const unresolvedAlertCount = useMemo(
    () => reeferAlerts.filter((a) => !a.resolved).length,
    [reeferAlerts],
  );

  const cookieStats = useMemo(() => {
    void cookieTick;
    return getCookieInspectorStats();
  }, [cookieTick]);

  const getDeckSlots = useCallback(
    (vesselId: string, bay: number): ResolvedDeckSlot[] => {
      const templates = DECK_SLOT_TEMPLATES.filter((t) => t.bay === bay);
      return templates.map((tpl) => {
        const container = containers.find(
          (c) => c.vesselId === vesselId && c.bay === bay && c.slotCode === tpl.slotCode,
        );
        if (!container) {
          return { ...tpl, status: 'empty' };
        }
        const slotStatus: ResolvedDeckSlot['status'] =
          container.status === 'excursion'
            ? 'excursion'
            : container.status === 'pending_customs'
              ? 'pending_customs'
              : container.status === 'reserved'
                ? 'reserved'
                : 'loaded';
        return { ...tpl, status: slotStatus, container };
      });
    },
    [containers],
  );

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      updatePrefs((prev) => ({ ...prev, theme }));
    },
    [updatePrefs],
  );

  const toggleTheme = useCallback(
    () =>
      updatePrefs((prev) => {
        const nextTheme: ThemeMode = prev.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.classList.toggle('dark', nextTheme === 'dark');
        return { ...prev, theme: nextTheme };
      }),
    [updatePrefs],
  );

  const setBasemap = useCallback(
    (basemap: BasemapStyle) => updatePrefs((prev) => ({ ...prev, basemap })),
    [updatePrefs],
  );

  const toggleSeamarks = useCallback(
    () => updatePrefs((prev) => ({ ...prev, showSeamarks: !prev.showSeamarks })),
    [updatePrefs],
  );

  const togglePitch3d = useCallback(
    () => updatePrefs((prev) => ({ ...prev, pitch3d: !prev.pitch3d })),
    [updatePrefs],
  );

  const setAisSpeed = useCallback(
    (aisSpeed: AisSpeedMultiplier) => updatePrefs((prev) => ({ ...prev, aisSpeed })),
    [updatePrefs],
  );

  const cycleAisSpeed = useCallback(() => {
    const order: AisSpeedMultiplier[] = [1, 2, 4, 0];
    updatePrefs((prev) => {
      const next = order[(order.indexOf(prev.aisSpeed) + 1) % order.length];
      return { ...prev, aisSpeed: next };
    });
  }, [updatePrefs]);

  const selectVessel = useCallback(
    (vesselId: string, flyZoom = 4.2) => {
      updatePrefs((prev) => ({ ...prev, selectedVesselId: vesselId }));
      const target = vessels.find((v) => v.id === vesselId);
      if (target) {
        setMapTarget({
          coords: target.currentCoords,
          zoom: flyZoom,
          seq: Date.now(),
        });
      }
    },
    [updatePrefs, vessels],
  );

  const focusPort = useCallback((portCode: string) => {
    const port = PORT_BY_CODE[portCode];
    if (!port) return;
    setMapTarget({
      coords: port.coords,
      zoom: 11.4,
      pitch: 45,
      seq: Date.now(),
    });
  }, []);

  const setSelectedBay = useCallback(
    (selectedBay: number) => {
      updatePrefs((prev) => ({ ...prev, selectedBay }));
      const firstOpen = DECK_SLOT_TEMPLATES.find((t) => t.bay === selectedBay);
      if (firstOpen) setSelectedDeckSlotCode(firstOpen.slotCode);
    },
    [updatePrefs],
  );

  const setDeckViewMode = useCallback(
    (deckViewMode: DeckViewMode) => updatePrefs((prev) => ({ ...prev, deckViewMode })),
    [updatePrefs],
  );

  const setLayoutMode = useCallback(
    (layoutMode: LayoutMode) => {
      updateLayout((prev) => ({
        ...prev,
        layoutMode,
        activeNav: 'operations',
      }));
    },
    [updateLayout],
  );

  const setActiveNav = useCallback(
    (activeNav: NavSection) => updateLayout((prev) => ({ ...prev, activeNav })),
    [updateLayout],
  );

  const toggleSidebar = useCallback(
    () => updateLayout((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed })),
    [updateLayout],
  );

  const setBentoPreset = useCallback(
    (bentoPreset: BentoPreset) =>
      updateLayout((prev) => ({
        ...prev,
        bentoPreset,
        bentoOrder: [...PRESET_ORDER[bentoPreset]],
        hiddenBentoWidgets: [...PRESET_HIDDEN[bentoPreset]],
      })),
    [updateLayout],
  );

  const reorderBentoWidgets = useCallback(
    (fromId: BentoWidgetId, toId: BentoWidgetId) => {
      if (fromId === toId) return;
      updateLayout((prev) => {
        const next = [...prev.bentoOrder];
        const fromIdx = next.indexOf(fromId);
        const toIdx = next.indexOf(toId);
        if (fromIdx === -1 || toIdx === -1) return prev;
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        return { ...prev, bentoOrder: next };
      });
    },
    [updateLayout],
  );

  const toggleBentoWidget = useCallback(
    (id: BentoWidgetId) => {
      updateLayout((prev) => {
        const exists = prev.hiddenBentoWidgets.includes(id);
        const hiddenBentoWidgets = exists
          ? prev.hiddenBentoWidgets.filter((w) => w !== id)
          : [...prev.hiddenBentoWidgets, id];
        return { ...prev, hiddenBentoWidgets };
      });
    },
    [updateLayout],
  );

  const setHybridSplitPct = useCallback(
    (hybridSplitPct: number) =>
      updateLayout((prev) => ({
        ...prev,
        hybridSplitPct: Math.max(30, Math.min(70, Math.round(hybridSplitPct))),
      })),
    [updateLayout],
  );

  const setSplitPanePct = useCallback(
    (splitPanePct: number) =>
      updateLayout((prev) => ({
        ...prev,
        splitPanePct: Math.max(22, Math.min(48, Math.round(splitPanePct))),
      })),
    [updateLayout],
  );

  const bookContainerInSlot = useCallback(
    (input: BookContainerInput): { ok: boolean; reason?: string } => {
      const customer =
        SEED_CUSTOMERS.find((c) => c.id === input.customerId) ?? SEED_CUSTOMERS[0];
      const booking: CookieDeckBooking = {
        id: input.id.trim().toUpperCase(),
        shortCode: input.shortCode,
        vesselId: input.vesselId,
        bay: input.bay,
        tier: input.tier,
        slotCode: input.slotCode,
        customerId: customer.id,
        customerName: customer.name,
        type: input.type,
        cargoDescription: input.cargoDescription.trim() || 'General Maritime Cargo',
        bookingRef: input.bookingRef.trim() || 'BL-9104',
        originPort: input.originPort,
        destinationPort: input.destinationPort,
        weightMt: input.weightMt,
        tempSetpointC: input.type === '40RF' ? input.tempSetpointC ?? 12.0 : undefined,
        humidityPct: input.type === '40RF' ? input.humidityPct ?? 65 : undefined,
      };

      const filtered = mutations.bookings.filter(
        (b) =>
          !(
            b.vesselId === booking.vesselId &&
            b.bay === booking.bay &&
            b.slotCode === booking.slotCode
          ) && b.id !== booking.id,
      );

      const nextPayload: MrdMutationsCookie = {
        ...mutations,
        v: 2,
        bookings: [booking, ...filtered],
      };

      const result = writeMutationsCookie(nextPayload);
      if (!result.ok) {
        showToast(result.reason ?? 'Cookie 4KB budget reached', 'crimson');
        return { ok: false, reason: result.reason };
      }

      setMutationsState(nextPayload);
      setCookieTick((n) => n + 1);
      const targetVessel = SEED_VESSELS.find((v) => v.id === booking.vesselId) ?? SEED_VESSELS[0];
      const originInfo = PORT_BY_CODE[booking.originPort];
      const destInfo = PORT_BY_CODE[booking.destinationPort];
      const newRecord: ContainerRecord = {
        id: booking.id,
        shortCode: booking.shortCode,
        vesselId: booking.vesselId,
        vesselName: targetVessel.name,
        bay: booking.bay,
        tier: booking.tier,
        slotCode: booking.slotCode,
        type: booking.type,
        status: 'loaded',
        customerId: booking.customerId,
        customerName: booking.customerName,
        cargoDescription: booking.cargoDescription,
        bookingRef: booking.bookingRef,
        originPort: booking.originPort,
        originCity: originInfo?.city ?? booking.originPort,
        originTerminal: originInfo?.terminal ?? booking.originPort,
        destinationPort: booking.destinationPort,
        destinationCity: destInfo?.city ?? booking.destinationPort,
        destinationTerminal: destInfo?.terminal ?? booking.destinationPort,
        etaLabel: targetVessel.etaLabel,
        weightMt: booking.weightMt,
        progressPct: 22,
        stage: 'loaded',
        tempSetpointC: booking.tempSetpointC,
        tempCurrentC: booking.tempSetpointC,
        humidityPct: booking.humidityPct,
        createdViaCookie: true,
      };
      sonnerToast.success(
        `Loaded ${booking.id} into Bay ${booking.bay}-${booking.slotCode} (${result.bytes} B cookie)`,
        {
          action: {
            label: 'Download B/L PDF',
            onClick: () => downloadBillOfLadingPdf(newRecord, targetVessel),
          },
        },
      );
      return { ok: true };
    },
    [mutations, showToast],
  );

  const updateContainerStatus = useCallback(
    (containerId: string, status: ContainerStatus) => {
      const nextPayload: MrdMutationsCookie = {
        ...mutations,
        statusEdits: {
          ...mutations.statusEdits,
          [containerId]: status,
        },
      };
      const result = writeMutationsCookie(nextPayload);
      if (!result.ok) {
        showToast(result.reason ?? 'Cookie 4KB budget reached', 'crimson');
        return;
      }
      setMutationsState(nextPayload);
      setCookieTick((n) => n + 1);
      showToast(`Updated ${containerId} → ${status.replace('_', ' ')} (saved to cookie)`, 'cobalt');
    },
    [mutations, showToast],
  );

  const isVesselDealLocked = useCallback(
    (vesselId: string) => mutations.dealLockedVessels.includes(vesselId),
    [mutations.dealLockedVessels],
  );

  const getDraftMoveCount = useCallback(
    (vesselId: string) => {
      const vesselContainerIds = new Set(
        containers.filter((c) => c.vesselId === vesselId).map((c) => c.id),
      );
      return Object.keys(mutations.slotMoves).filter((id) => vesselContainerIds.has(id)).length;
    },
    [containers, mutations.slotMoves],
  );

  const moveOrSwapDeckSlot = useCallback(
    (
      vesselId: string,
      sourceContainerId: string,
      targetBay: number,
      targetSlotCode: string,
    ): { ok: boolean; reason?: string } => {
      const baseWithoutMoves = containers.map((c) => {
        const origSeed = SEED_CONTAINERS.find((s) => s.id === c.id);
        if (origSeed) return { ...c, bay: origSeed.bay, tier: origSeed.tier, slotCode: origSeed.slotCode };
        const origBook = mutations.bookings.find((b) => b.id === c.id);
        if (origBook) return { ...c, bay: origBook.bay, tier: origBook.tier, slotCode: origBook.slotCode };
        return c;
      });

      const res = computeSlotMoveOrSwap({
        containers: baseWithoutMoves,
        templates: DECK_SLOT_TEMPLATES,
        vesselId,
        sourceContainerId,
        targetBay,
        targetSlotCode,
        existingMoves: mutations.slotMoves,
        isDealLocked: mutations.dealLockedVessels.includes(vesselId),
      });

      if (!res.ok || !res.nextSlotMoves) {
        if (res.reason) showToast(res.reason, 'amber');
        return { ok: false, reason: res.reason };
      }

      const nextPayload: MrdMutationsCookie = {
        ...mutations,
        slotMoves: res.nextSlotMoves,
      };
      const writeRes = writeMutationsCookie(nextPayload);
      if (!writeRes.ok) {
        showToast(writeRes.reason ?? 'Cookie 4KB budget reached', 'crimson');
        return { ok: false, reason: writeRes.reason };
      }

      setMutationsState(nextPayload);
      setCookieTick((n) => n + 1);
      setSelectedDeckSlotCode(targetSlotCode);
      showToast(
        res.action === 'swapped'
          ? `Swapped ${sourceContainerId} ↔ ${res.swappedWithId} in Bay ${targetBay} (Draft · Pending Client Deal)`
          : `Moved ${sourceContainerId} → Bay ${targetBay}-${targetSlotCode} (Draft · Pending Client Deal)`,
        'cobalt',
      );
      return { ok: true };
    },
    [containers, mutations, showToast],
  );

  const moveContainerToBay = useCallback(
    (
      vesselId: string,
      sourceContainerId: string,
      targetBay: number,
    ): { ok: boolean; reason?: string } => {
      const baseWithoutMoves = containers.map((c) => {
        const origSeed = SEED_CONTAINERS.find((s) => s.id === c.id);
        if (origSeed) return { ...c, bay: origSeed.bay, tier: origSeed.tier, slotCode: origSeed.slotCode };
        const origBook = mutations.bookings.find((b) => b.id === c.id);
        if (origBook) return { ...c, bay: origBook.bay, tier: origBook.tier, slotCode: origBook.slotCode };
        return c;
      });

      const res = computeCrossBayMove({
        containers: baseWithoutMoves,
        templates: DECK_SLOT_TEMPLATES,
        vesselId,
        sourceContainerId,
        targetBay,
        existingMoves: mutations.slotMoves,
        isDealLocked: mutations.dealLockedVessels.includes(vesselId),
      });

      if (!res.ok || !res.nextSlotMoves || !res.targetSlot) {
        if (res.reason) showToast(res.reason, 'amber');
        return { ok: false, reason: res.reason };
      }

      const nextPayload: MrdMutationsCookie = {
        ...mutations,
        slotMoves: res.nextSlotMoves,
      };
      const writeRes = writeMutationsCookie(nextPayload);
      if (!writeRes.ok) {
        showToast(writeRes.reason ?? 'Cookie 4KB budget reached', 'crimson');
        return { ok: false, reason: writeRes.reason };
      }

      setMutationsState(nextPayload);
      setCookieTick((n) => n + 1);
      const destCode = res.targetSlot.slotCode;
      sonnerToast.success(
        `Transferred ${sourceContainerId} → Bay ${targetBay}-${destCode} (Draft Negotiation)`,
        {
          action: {
            label: `Open Bay ${targetBay}`,
            onClick: () => {
              setSelectedBay(targetBay);
              setSelectedDeckSlotCode(destCode);
            },
          },
        },
      );
      return { ok: true };
    },
    [containers, mutations, setSelectedBay, showToast],
  );

  const approveClientDeal = useCallback(
    (vesselId: string) => {
      const nextLocked = Array.from(new Set([...mutations.dealLockedVessels, vesselId]));
      const nextPayload: MrdMutationsCookie = {
        ...mutations,
        dealLockedVessels: nextLocked,
      };
      const res = writeMutationsCookie(nextPayload);
      if (!res.ok) {
        showToast(res.reason ?? 'Cookie 4KB budget reached', 'crimson');
        return;
      }
      setMutationsState(nextPayload);
      setCookieTick((n) => n + 1);
      const v = SEED_VESSELS.find((item) => item.id === vesselId);
      showToast(
        `Client Deal Approved · ${v?.name ?? 'Vessel'} stowage plan locked & saved to cookie`,
        'emerald',
      );
    },
    [mutations, showToast],
  );

  const reopenClientDeal = useCallback(
    (vesselId: string) => {
      const nextPayload: MrdMutationsCookie = {
        ...mutations,
        dealLockedVessels: mutations.dealLockedVessels.filter((id) => id !== vesselId),
      };
      writeMutationsCookie(nextPayload);
      setMutationsState(nextPayload);
      setCookieTick((n) => n + 1);
      showToast('Stowage negotiation reopened · Drag & Drop enabled across slots & bays', 'cobalt');
    },
    [mutations, showToast],
  );

  const revertDraftMoves = useCallback(
    (vesselId: string) => {
      const vesselContainerIds = new Set(
        containers.filter((c) => c.vesselId === vesselId).map((c) => c.id),
      );
      const remainingMoves: Record<string, { bay: number; tier: 86 | 84; slotCode: string }> = {};
      for (const [cid, coord] of Object.entries(mutations.slotMoves)) {
        if (!vesselContainerIds.has(cid)) remainingMoves[cid] = coord;
      }
      const nextPayload: MrdMutationsCookie = {
        ...mutations,
        slotMoves: remainingMoves,
      };
      writeMutationsCookie(nextPayload);
      setMutationsState(nextPayload);
      setCookieTick((n) => n + 1);
      showToast('Reverted draft stowage changes to original plan', 'amber');
    },
    [containers, mutations, showToast],
  );

  const triggerEmptyAndAutoLoad = useCallback(
    (vesselId: string) => {
      const vessel = SEED_VESSELS.find((v) => v.id === vesselId);
      if (!vessel) return;
      const batch = generateAutoLoadBatchForEmptyVessel(vessel, DECK_SLOT_TEMPLATES, 24, 8);
      setEmptiedVesselIds((prev) => Array.from(new Set([...prev, vesselId])));
      setAutoLoadQueue((prev) => ({ ...prev, [vesselId]: batch }));
      setAutoLoadedCounts((prev) => ({ ...prev, [vesselId]: 0 }));
      setSelectedBay(24);
      showToast(
        `Empty vessel detected (${vessel.name}) — Auto-loading 8 port containers into Bay 24...`,
        'cobalt',
      );
    },
    [setSelectedBay, showToast],
  );

  const resolveReeferAlert = useCallback(
    (alertId: string, note?: string) => {
      const resolvedIds = Array.from(new Set([...alertsState.resolvedIds, alertId]));
      const nextPayload: MrdAlertsCookie = {
        v: 2,
        resolvedIds,
        notes: note ? { ...alertsState.notes, [alertId]: note } : alertsState.notes,
      };
      const res = writeAlertsCookie(nextPayload);
      if (!res.ok) {
        showToast(res.reason ?? 'Alert cookie budget reached', 'crimson');
        return;
      }
      setAlertsState(nextPayload);
      setCookieTick((n) => n + 1);
      showToast('Reefer excursion acknowledged & persisted to mrd_alerts', 'emerald');
    },
    [alertsState, showToast],
  );

  const reopenReeferAlert = useCallback(
    (alertId: string) => {
      const nextPayload: MrdAlertsCookie = {
        v: 2,
        resolvedIds: alertsState.resolvedIds.filter((id) => id !== alertId),
        notes: alertsState.notes,
      };
      writeAlertsCookie(nextPayload);
      setAlertsState(nextPayload);
      setCookieTick((n) => n + 1);
      showToast('Reefer excursion reopened', 'amber');
    },
    [alertsState, showToast],
  );

  const resetDemoState = useCallback(() => {
    resetAllDemoCookies();
    const freshPrefs = structuredClone(DEFAULT_PREFS_COOKIE);
    const freshLayout = structuredClone(DEFAULT_LAYOUT_COOKIE);
    const freshMutations = structuredClone(DEFAULT_MUTATIONS_COOKIE);
    const freshAlerts = structuredClone(DEFAULT_ALERTS_COOKIE);
    writePrefsCookie(freshPrefs);
    writeLayoutCookie(freshLayout);
    writeMutationsCookie(freshMutations);
    writeAlertsCookie(freshAlerts);
    setPrefsState(freshPrefs);
    setLayoutState(freshLayout);
    setMutationsState(freshMutations);
    setAlertsState(freshAlerts);
    setCorridorFilter('all');
    setActiveCustomerFilter(null);
    setActiveHeatmapBand(null);
    setSelectedDeckSlotCode('C12');
    setEmptiedVesselIds([]);
    setAutoLoadQueue(() => {
      const init: Record<string, ContainerRecord[]> = {};
      for (const v of SEED_VESSELS) {
        if (v.teuLoaded === 0 || v.status === 'empty_loading') {
          init[v.id] = generateAutoLoadBatchForEmptyVessel(v, DECK_SLOT_TEMPLATES, 24, 8);
        }
      }
      return init;
    });
    setAutoLoadedCounts(() => {
      const init: Record<string, number> = {};
      for (const v of SEED_VESSELS) {
        if (v.teuLoaded === 0 || v.status === 'empty_loading') {
          init[v.id] = 0;
        }
      }
      return init;
    });
    setVesselProgress(Object.fromEntries(SEED_VESSELS.map((v) => [v.id, v.progress])));
    setCookieTick((n) => n + 1);
    showToast('All 4 MERIDIAN demo cookies reset to defaults', 'amber');
  }, [showToast]);

  const value: OperationsContextValue = {
    prefs,
    layout,
    mutations,
    alertsState,
    ports: SEED_PORTS,
    vessels,
    selectedVessel,
    containers,
    customers,
    reeferAlerts,
    unresolvedAlertCount,
    cookieStats,
    corridorFilter,
    setCorridorFilter,
    activeCustomerFilter,
    setActiveCustomerFilter,
    activeHeatmapBand,
    setActiveHeatmapBand,
    mapTarget,
    commandPaletteOpen,
    setCommandPaletteOpen,
    cookieInspectorOpen,
    setCookieInspectorOpen,
    bookModalOpen,
    setBookModalOpen,
    selectedDeckSlotCode,
    setSelectedDeckSlotCode,
    inspectedContainerId,
    openContainerDrawer,
    closeContainerDrawer,
    showWeatherOverlay,
    toggleWeatherOverlay,
    scrubVesselProgress,
    toast,
    dismissToast,
    setTheme,
    toggleTheme,
    setBasemap,
    toggleSeamarks,
    togglePitch3d,
    cycleAisSpeed,
    setAisSpeed,
    selectVessel,
    focusPort,
    setSelectedBay,
    setDeckViewMode,
    setLayoutMode,
    setActiveNav,
    toggleSidebar,
    setBentoPreset,
    reorderBentoWidgets,
    toggleBentoWidget,
    setHybridSplitPct,
    setSplitPanePct,
    getDeckSlots,
    bookContainerInSlot,
    updateContainerStatus,
    isVesselDealLocked,
    getDraftMoveCount,
    moveOrSwapDeckSlot,
    moveContainerToBay,
    approveClientDeal,
    reopenClientDeal,
    revertDraftMoves,
    triggerEmptyAndAutoLoad,
    resolveReeferAlert,
    reopenReeferAlert,
    resetDemoState,
  };

  return <OperationsContext.Provider value={value}>{children}</OperationsContext.Provider>;
};

export function useOperations(): OperationsContextValue {
  const ctx = useContext(OperationsContext);
  if (!ctx) throw new Error('useOperations must be used within OperationsProvider');
  return ctx;
}
