import React, { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  GripVertical,
  Handshake,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Unlock,
} from 'lucide-react';
import { toast } from 'sonner';
import { useOperations } from '../../context/OperationsContext';
import { SEED_PORTS } from '../../data/seedData';
import { downloadBayStowagePdf } from '../../lib/exportUtils';
import { ShipHullBlueprint } from './ShipHullBlueprint';
import { EquipmentTypeAsset } from '../icons/MaritimeAssets';
import { ClickSpark } from '../fx/ClickSpark';
import { Magnet } from '../fx/Magnet';
import { StarBorder } from '../fx/StarBorder';
import { VelocityTiltOverlay } from '../fx/VelocityTiltOverlay';
import type {
  ContainerRecord,
  ContainerStatus,
  ContainerType,
  DeckViewMode,
  ResolvedDeckSlot,
} from '../../types/maritime';

interface ShipDeckSlotGridProps {
  compact?: boolean;
}

const BAYS = [18, 20, 24, 26];

interface DroppableBayPillProps {
  bay: number;
  active: boolean;
  isDragging: boolean;
  isDealLocked: boolean;
  onClick: () => void;
}

const DroppableBayPill: React.FC<DroppableBayPillProps> = ({
  bay,
  active,
  isDragging,
  isDealLocked,
  onClick,
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `bay:${bay}`,
    disabled: isDealLocked,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      data-testid={`bay-pill-${bay}`}
      onClick={onClick}
      className={`font-mono-tabular rounded-full px-3 py-1 text-[11.5px] font-semibold transition ${
        isOver
          ? 'bg-emerald-500 text-white shadow-md ring-2 ring-emerald-400/60'
          : active
            ? 'bg-[#2563EB] text-white dark:bg-[#4B7BF5] dark:text-[#0A0F1A]'
            : isDragging && !isDealLocked
              ? 'border border-dashed border-[#2563EB] bg-[var(--mrd-accent-soft)] text-[var(--mrd-accent)]'
              : 'text-[var(--mrd-text-secondary)] hover:text-[var(--mrd-text)]'
      }`}
    >
      {isOver ? `Drop → Bay ${bay}` : `Bay ${bay}`}
    </button>
  );
};

interface InteractiveDeckSlotCardProps {
  slot: ResolvedDeckSlot;
  isSelected: boolean;
  justLanded: boolean;
  dimmed: boolean;
  isDealLocked: boolean;
  onSelect: () => void;
}

const InteractiveDeckSlotCard: React.FC<InteractiveDeckSlotCardProps> = ({
  slot,
  isSelected,
  justLanded,
  dimmed,
  isDealLocked,
  onSelect,
}) => {
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `slot:${slot.bay}:${slot.slotCode}`,
    disabled: isDealLocked,
  });

  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: slot.container ? slot.container.id : `empty-${slot.bay}-${slot.slotCode}`,
    disabled: !slot.container || isDealLocked,
    data: { container: slot.container, bay: slot.bay, slotCode: slot.slotCode },
  });

  const setCombinedRef = (node: HTMLButtonElement | null) => {
    setDropRef(node);
    setDragRef(node);
  };

  if (slot.status === 'empty' || !slot.container) {
    return (
      <button
        ref={setDropRef}
        type="button"
        data-testid={`deck-slot-${slot.slotCode}`}
        onClick={onSelect}
        className={`flex min-h-[116px] flex-col items-center justify-center rounded-xl border p-3 text-center transition ${
          isOver
            ? 'border-2 border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-400/40'
            : isSelected
              ? 'border-[1.5px] border-[#2563EB] bg-[#EFF6FF] shadow-xs dark:border-[#4B7BF5] dark:bg-[#14223B]'
              : 'border-dashed border-slate-300 bg-white hover:border-[#2563EB] dark:border-slate-700 dark:bg-[#0B111E] dark:hover:border-[#4B7BF5]'
        } ${dimmed ? 'opacity-30' : ''}`}
      >
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
            isOver
              ? 'bg-emerald-500 text-white'
              : isSelected
                ? 'bg-[#2563EB] text-white dark:bg-white dark:text-[#0A0F1A]'
                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
        </span>
        <span
          className={`mt-2 text-[11.5px] font-semibold ${
            isSelected
              ? 'text-[#1D4ED8] dark:text-white'
              : 'text-[var(--mrd-text-secondary)]'
          }`}
        >
          {isOver
            ? `Drop into ${slot.slotCode}`
            : isSelected
              ? `Booking Slot ${slot.slotCode}`
              : `Open Slot ${slot.slotCode}`}
        </span>
        <span className="mt-0.5 text-[10px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
          {slot.reeferPlugReady ? 'Reefer Plug Ready' : 'Standard 40HC Cell'}
        </span>
      </button>
    );
  }

  const c = slot.container;
  const cardTone =
    slot.status === 'excursion'
      ? 'border-rose-400 bg-[#FFF1F2] dark:border-rose-500/85 dark:bg-[#26131C]'
      : slot.status === 'pending_customs'
        ? 'border-rose-300 bg-[#FFF1F2] dark:border-rose-400/70 dark:bg-[#23141D]'
        : slot.status === 'reserved'
          ? 'border-amber-400 bg-[#FFFBEB] dark:border-amber-500/80 dark:bg-[#1C1814]'
          : 'border-sky-400 bg-[#F0F9FF] dark:border-sky-500/80 dark:bg-[#0F1F2E]';

  const statusLabel =
    slot.status === 'excursion'
      ? 'Excursion!'
      : slot.status === 'pending_customs'
        ? 'Pending Customs'
        : slot.status === 'reserved'
          ? c.type === '20DG'
            ? 'Reserved · DG'
            : 'Reserved'
          : `Loaded · ${c.type}`;

  const statusColor =
    slot.status === 'excursion' || slot.status === 'pending_customs'
      ? 'text-rose-600 dark:text-rose-400'
      : slot.status === 'reserved'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-sky-700 dark:text-sky-400';

  return (
    <button
      ref={setCombinedRef}
      type="button"
      data-testid={`deck-slot-${slot.slotCode}`}
      onClick={onSelect}
      {...(!isDealLocked ? attributes : {})}
      {...(!isDealLocked ? listeners : {})}
      className={`group relative flex min-h-[116px] flex-col justify-between rounded-xl border p-3 text-left transition ${cardTone} ${
        !isDealLocked ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      } ${isDragging ? 'border-dashed opacity-30 ring-2 ring-[#2563EB]' : 'hover:brightness-98 dark:hover:brightness-110'} ${
        isOver ? 'scale-[0.98] ring-2 ring-emerald-500 ring-offset-2 ring-offset-[var(--mrd-surface)]' : ''
      } ${justLanded ? 'mrd-slot-land-pulse' : ''} ${
        isSelected && !isOver
          ? 'ring-2 ring-[#2563EB] ring-offset-2 ring-offset-[var(--mrd-surface)] dark:ring-[#4B7BF5]'
          : ''
      } ${dimmed ? 'opacity-30' : ''}`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className={`truncate text-[9.5px] font-bold ${statusColor}`}>{statusLabel}</span>
        <div className="flex shrink-0 items-center gap-1">
          {c.createdViaCookie && (
            <span className="rounded bg-[#2563EB] px-1 py-0.5 text-[8px] font-bold text-white">
              NEW
            </span>
          )}
          {!isDealLocked && (
            <GripVertical className="h-3 w-3 text-slate-400 opacity-60 group-hover:opacity-100" />
          )}
        </div>
      </div>

      <div className="font-mono-tabular mt-1 text-[14px] font-bold text-[var(--mrd-text)]">
        {c.shortCode}
      </div>

      <div className="mt-1 space-y-0.5">
        {isOver ? (
          <div className="font-mono-tabular text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
            Drop to Swap ↔
          </div>
        ) : c.tempCurrentC !== undefined ? (
          <div
            className={`font-mono-tabular text-[10.5px] font-semibold ${
              slot.status === 'excursion'
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {c.tempCurrentC > 0 ? '+' : ''}
            {c.tempCurrentC.toFixed(1)}°C{' '}
            {slot.status === 'excursion'
              ? `(+${(c.tempCurrentC - (c.tempSetpointC ?? -18)).toFixed(1)}°)`
              : '(OK)'}
          </div>
        ) : c.imdgClass ? (
          <div className="font-mono-tabular text-[10.5px] font-semibold text-amber-600 dark:text-amber-400">
            {c.imdgClass}
          </div>
        ) : (
          <div className="font-mono-tabular truncate text-[10.5px] text-[var(--mrd-text-secondary)]">
            {c.bookingRef} · {c.weightMt}MT
          </div>
        )}
        <div className="truncate text-[10px] text-[var(--mrd-text-muted)]">{c.customerName}</div>
      </div>
    </button>
  );
};

export const ShipDeckSlotGrid: React.FC<ShipDeckSlotGridProps> = ({ compact = false }) => {
  const {
    prefs,
    vessels,
    selectedVessel,
    selectVessel,
    setSelectedBay,
    setDeckViewMode,
    getDeckSlots,
    customers,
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
    setActiveNav,
    selectedDeckSlotCode,
    setSelectedDeckSlotCode,
    openContainerDrawer,
  } = useOperations();

  const [slotSearch, setSlotSearch] = useState('');
  const [activeDragContainer, setActiveDragContainer] = useState<ContainerRecord | null>(null);
  const [recentLandedSlot, setRecentLandedSlot] = useState<string | null>(null);

  // Quick booking form state for empty `+` slots
  const [isoId, setIsoId] = useState('MRDU-192044-0');
  const [customerId, setCustomerId] = useState('cust-nusantara');
  const [equipType, setEquipType] = useState<ContainerType>('40RF');
  const [tempSetpoint, setTempSetpoint] = useState('12.0');
  const [humidityPct, setHumidityPct] = useState('65');
  const [originPort, setOriginPort] = useState('IDJKT');
  const [destinationPort, setDestinationPort] = useState('NLRTM');
  const [weightMt, setWeightMt] = useState('22.4');
  const [bookingRef, setBookingRef] = useState('BL-9104');
  const [cargoDesc, setCargoDesc] = useState('Specialty Arabica Coffee Lots');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const slots = useMemo(
    () => getDeckSlots(selectedVessel.id, prefs.selectedBay),
    [getDeckSlots, selectedVessel.id, prefs.selectedBay],
  );

  const isDealLocked = isVesselDealLocked(selectedVessel.id);
  const draftMoveCount = getDraftMoveCount(selectedVessel.id);

  const selectedSlot: ResolvedDeckSlot = useMemo(() => {
    const found = slots.find((s) => s.slotCode === selectedDeckSlotCode);
    if (found) return found;
    return slots.find((s) => s.status === 'empty') ?? slots[0];
  }, [slots, selectedDeckSlotCode]);

  useEffect(() => {
    if (!selectedSlot || selectedSlot.status !== 'empty') return;
    if (selectedSlot.bay === 24 && selectedSlot.slotCode === 'C12') {
      setIsoId('MRDU-192044-0');
      setCustomerId('cust-nusantara');
      setEquipType('40RF');
      setTempSetpoint('12.0');
      setHumidityPct('65');
      setOriginPort('IDJKT');
      setDestinationPort('NLRTM');
      setWeightMt('22.4');
      setBookingRef('BL-9104');
      setCargoDesc('Specialty Arabica Coffee Lots');
    } else {
      const codeDigits = selectedSlot.slotCode.replace(/\D/g, '').padStart(2, '0');
      setIsoId(`MRDU-${selectedSlot.bay}${codeDigits}88-4`);
      setBookingRef(`BL-${selectedSlot.bay}${codeDigits}`);
    }
  }, [selectedSlot]);

  const portTierSlots = useMemo(() => slots.filter((s) => s.tier === 86), [slots]);
  const stbdTierSlots = useMemo(() => slots.filter((s) => s.tier === 84), [slots]);

  const counts = useMemo(() => {
    let loaded = 0;
    let reserved = 0;
    let excursion = 0;
    let customs = 0;
    let open = 0;
    for (const s of slots) {
      if (s.status === 'empty') open++;
      else if (s.status === 'excursion') excursion++;
      else if (s.status === 'pending_customs') customs++;
      else if (s.status === 'reserved') reserved++;
      else loaded++;
    }
    return { loaded, reserved, excursion, customs, open };
  }, [slots]);

  const matchesSearch = (slot: ResolvedDeckSlot) => {
    const q = slotSearch.trim().toLowerCase();
    if (!q) return true;
    if (slot.slotCode.toLowerCase().includes(q)) return true;
    const c = slot.container;
    if (!c) return false;
    return (
      c.id.toLowerCase().includes(q) ||
      c.shortCode.toLowerCase().includes(q) ||
      c.customerName.toLowerCase().includes(q) ||
      c.cargoDescription.toLowerCase().includes(q)
    );
  };

  // --- COMPACT QUICK-VIEW (Used inside Hybrid Command Vessel Inspector — Light & Dark Native!) ---
  if (compact) {
    const bay24Slots = getDeckSlots(selectedVessel.id, 24);
    const previewIndices = [0, 1, 2, 5, 3, 7, 8, 9];
    const previewSlots = previewIndices
      .map((i) => bay24Slots[i])
      .filter((s): s is ResolvedDeckSlot => Boolean(s));

    return (
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[var(--mrd-text-secondary)]">
            Ship Deck Slots · Bay 24 (Quick View)
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedBay(24);
              setActiveNav('deck');
            }}
            className="flex items-center gap-1 text-[11px] font-semibold text-[var(--mrd-accent)] hover:underline"
          >
            <span>Full Deck</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-[var(--mrd-border)] bg-slate-50 p-2 dark:border-[#1E293B] dark:bg-[#0F172A]">
          {previewSlots.map((slot) => {
            if (slot.status === 'empty' || !slot.container) {
              const isPrimaryOpen = slot.slotCode === 'C12';
              return (
                <button
                  key={slot.slotCode}
                  type="button"
                  onClick={() => {
                    setSelectedBay(24);
                    setSelectedDeckSlotCode(slot.slotCode);
                    setActiveNav('deck');
                  }}
                  className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-1 py-1.5 text-center transition hover:border-[#2563EB] hover:bg-blue-50/70 dark:border-slate-600/80 dark:bg-[#131C31] dark:hover:border-[#4B7BF5] dark:hover:bg-[#192847]"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full ${
                      isPrimaryOpen
                        ? 'bg-[#2563EB] text-white dark:bg-white dark:text-slate-900'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <Plus className="h-2.5 w-2.5 stroke-[2.5]" />
                  </span>
                  <span className="mt-1 text-[9px] font-medium text-slate-600 dark:text-slate-300">
                    {isPrimaryOpen ? 'Load Slot' : 'Available'}
                  </span>
                </button>
              );
            }

            const c = slot.container;
            const tone =
              slot.status === 'excursion'
                ? 'border-rose-300 bg-rose-50 dark:border-rose-500/80 dark:bg-[#26131C]'
                : slot.status === 'reserved'
                  ? 'border-amber-300 bg-amber-50 dark:border-amber-500/75 dark:bg-[#1C1814]'
                  : 'border-sky-300 bg-sky-50 dark:border-sky-500/75 dark:bg-[#0F1F2E]';
            const badgeColor =
              slot.status === 'excursion'
                ? 'text-rose-600 dark:text-rose-400'
                : slot.status === 'reserved'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-sky-700 dark:text-sky-400';

            return (
              <button
                key={slot.slotCode}
                type="button"
                onClick={() => {
                  setSelectedBay(24);
                  setSelectedDeckSlotCode(slot.slotCode);
                  setActiveNav('deck');
                }}
                className={`flex flex-col justify-between rounded-xl border px-1.5 py-1.5 text-left transition hover:brightness-95 dark:hover:brightness-110 ${tone}`}
              >
                <span className={`truncate text-[8.5px] font-semibold ${badgeColor}`}>
                  {slot.status === 'excursion'
                    ? 'Excursion'
                    : slot.status === 'reserved'
                      ? 'Reserved'
                      : c.type === '40RF'
                        ? 'Loaded RF'
                        : 'Loaded'}
                </span>
                <span className="font-mono-tabular mt-0.5 text-[10.5px] font-bold text-slate-900 dark:text-white">
                  {c.shortCode}
                </span>
                <span
                  className={`font-mono-tabular truncate text-[8.5px] ${
                    slot.status === 'excursion'
                      ? 'text-rose-600 dark:text-rose-300'
                      : c.tempCurrentC !== undefined
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {slot.status === 'excursion'
                    ? '+2.4°C Drift'
                    : c.tempCurrentC !== undefined
                      ? `${c.tempCurrentC > 0 ? '+' : ''}${c.tempCurrentC.toFixed(1)}°C OK`
                      : `${c.bookingRef} · ${c.type}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // --- FULL INTERACTIVE SHIP DECK VIEW ---
  const handleBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot || selectedSlot.status !== 'empty') return;
    if (isDealLocked) {
      toast.warning('Client Deal is locked — reopen negotiation to load new slots.');
      return;
    }
    const res = bookContainerInSlot({
      id: isoId,
      shortCode: `CNT-${selectedSlot.slotCode}`,
      vesselId: selectedVessel.id,
      bay: selectedSlot.bay,
      tier: selectedSlot.tier,
      slotCode: selectedSlot.slotCode,
      customerId,
      type: equipType,
      cargoDescription: cargoDesc,
      bookingRef,
      originPort,
      destinationPort,
      weightMt: Number(weightMt) || 22.0,
      tempSetpointC: equipType === '40RF' ? Number(tempSetpoint) : undefined,
      humidityPct: equipType === '40RF' ? Number(humidityPct) : undefined,
    });
    if (res.ok) {
      setSelectedDeckSlotCode(selectedSlot.slotCode);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as { container?: ContainerRecord } | undefined;
    if (data?.container) {
      setActiveDragContainer(data.container);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const dragged = activeDragContainer;
    setActiveDragContainer(null);
    if (!dragged || !event.over) return;

    const overId = String(event.over.id);
    if (overId.startsWith('slot:')) {
      const [, bayStr, slotCode] = overId.split(':');
      const res = moveOrSwapDeckSlot(selectedVessel.id, dragged.id, Number(bayStr), slotCode);
      if (res.ok) {
        setRecentLandedSlot(slotCode);
        window.setTimeout(() => setRecentLandedSlot(null), 500);
      }
    } else if (overId.startsWith('bay:') || overId.startsWith('hull-bay:')) {
      const bayNum = Number(overId.split(':')[1]);
      if (!Number.isNaN(bayNum)) {
        moveContainerToBay(selectedVessel.id, dragged.id, bayNum);
      }
    }
  };

  const bayContainers = slots
    .map((s) => s.container)
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const teuPct = ((selectedVessel.teuLoaded / selectedVessel.teuCapacity) * 100).toFixed(1);

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex h-full flex-col gap-4 overflow-y-auto p-5">
        {/* Top Bar Controls (Vessel Switcher, Bay Droppable Pills, Search, 2D | 3D | BAY, Bay PDF) */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[18px] font-bold tracking-tight text-[var(--mrd-text)]">
                  {selectedVessel.name} · Ship Deck
                </h1>
                <select
                  aria-label="Switch active vessel"
                  data-testid="deck-vessel-selector"
                  value={selectedVessel.id}
                  onChange={(e) => selectVessel(e.target.value)}
                  className="rounded-lg border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--mrd-text-secondary)] outline-none focus:border-[var(--mrd-accent)]"
                >
                  {vessels.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({Math.round((v.teuLoaded / v.teuCapacity) * 100)}% TEU)
                    </option>
                  ))}
                </select>
              </div>
              <p className="font-mono-tabular mt-0.5 text-[11.5px] text-[var(--mrd-text-muted)]">
                {selectedVessel.imo} · Bay {prefs.selectedBay} Stowage Plan · {teuPct}% TEU
              </p>
            </div>
          </div>

          {/* Bay Switcher Pill (Also Live Cross-Bay Drop Zones!) */}
          <div className="flex items-center gap-1 rounded-full border border-[var(--mrd-border)] bg-[var(--mrd-surface)] p-1">
            {BAYS.map((bay) => (
              <DroppableBayPill
                key={bay}
                bay={bay}
                active={prefs.selectedBay === bay}
                isDragging={Boolean(activeDragContainer)}
                isDealLocked={isDealLocked}
                onClick={() => setSelectedBay(bay)}
              />
            ))}
          </div>

          {/* Search + View Mode Switcher + Empty Auto-Load + Bay PDF */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mrd-text-muted)]" />
              <input
                type="text"
                value={slotSearch}
                onChange={(e) => setSlotSearch(e.target.value)}
                placeholder="Container search..."
                className="w-40 rounded-full border border-[var(--mrd-border)] bg-[var(--mrd-surface)] py-1.5 pr-3 pl-8 text-[11.5px] text-[var(--mrd-text)] outline-none focus:border-[var(--mrd-accent)]"
              />
            </div>

            <div className="flex items-center gap-1 rounded-full border border-[var(--mrd-border)] bg-[var(--mrd-surface)] p-1">
              {(['2d', '3d', 'bay'] as DeckViewMode[]).map((mode) => {
                const active = prefs.deckViewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setDeckViewMode(mode)}
                    className={`font-mono-tabular flex h-7 w-9 items-center justify-center rounded-full text-[10.5px] font-bold uppercase transition ${
                      active
                        ? 'bg-[#0F172A] text-white dark:bg-white dark:text-[#0A0F1A]'
                        : 'text-[var(--mrd-text-muted)] hover:text-[var(--mrd-text)]'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-testid="trigger-empty-autoload"
              onClick={() => triggerEmptyAndAutoLoad(selectedVessel.id)}
              title="Simulate empty hull auto-loading from berth crane queue"
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/60 bg-sky-500/10 px-3 py-1.5 text-[11.5px] font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
            >
              <Loader2
                className={`h-3.5 w-3.5 ${
                  selectedVessel.status === 'empty_loading' ? 'animate-spin' : ''
                }`}
              />
              <span>Empty &amp; Auto-Load</span>
            </button>

            <button
              type="button"
              data-testid="export-bay-pdf"
              onClick={() => {
                downloadBayStowagePdf(selectedVessel, prefs.selectedBay, slots);
                toast.success(`Exported Bay ${prefs.selectedBay} Stowage Plan PDF`);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--mrd-text-secondary)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-accent)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Bay PDF</span>
            </button>
          </div>
        </div>

        {/* Client Stowage Negotiation & Deal Approval Bar */}
        <div
          className={`mrd-card flex shrink-0 flex-wrap items-center justify-between gap-3 border-[1.5px] px-4 py-3 ${
            isDealLocked
              ? 'border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)]'
              : 'border-[var(--mrd-accent-border)] bg-[var(--mrd-accent-soft)]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isDealLocked ? (
              <Lock className="h-4 w-4 shrink-0 text-[var(--mrd-emerald)]" />
            ) : (
              <Handshake className="h-4 w-4 shrink-0 text-[var(--mrd-accent)]" />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-bold text-[var(--mrd-text)]">
                <span>
                  {isDealLocked
                    ? 'Client Deal Approved · Final Stowage Plan Locked'
                    : 'Draft Stowage Negotiation · Drag & Drop Enabled'}
                </span>
                {draftMoveCount > 0 && (
                  <span className="font-mono-tabular rounded-full bg-[#2563EB] px-2 py-0.5 text-[10px] font-bold text-white">
                    {draftMoveCount} draft move{draftMoveCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--mrd-text-secondary)]">
                {isDealLocked
                  ? 'Slot transfers and bookings are sealed in mrd_mutations cookie until negotiation is reopened.'
                  : 'Drag containers onto another slot to move/swap, or drop onto Bay 18–26 pills/hull profile before locking Client Deal.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isDealLocked && draftMoveCount > 0 && (
              <button
                type="button"
                data-testid="revert-draft-moves"
                onClick={() => revertDraftMoves(selectedVessel.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3 py-1.5 text-[11.5px] font-semibold text-[var(--mrd-text-secondary)] transition hover:text-[var(--mrd-text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Revert Draft</span>
              </button>
            )}

            {isDealLocked ? (
              <button
                type="button"
                data-testid="reopen-client-deal"
                onClick={() => reopenClientDeal(selectedVessel.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--mrd-amber-border)] bg-[var(--mrd-surface)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--mrd-amber)] transition hover:brightness-95"
              >
                <Unlock className="h-3.5 w-3.5" />
                <span>Reopen Negotiation</span>
              </button>
            ) : (
              <ClickSpark sparkColor="#10B981">
                <Magnet>
                  <button
                    type="button"
                    data-testid="approve-client-deal"
                    onClick={() => approveClientDeal(selectedVessel.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Client Deal Approved (Lock)</span>
                  </button>
                </Magnet>
              </ClickSpark>
            )}
          </div>
        </div>

        {/* Empty Vessel Auto-Loading Progress Banner with StarBorder Cyan Orbit */}
        {selectedVessel.autoLoadingProgress &&
          selectedVessel.autoLoadingProgress.loaded <
            selectedVessel.autoLoadingProgress.target && (
            <StarBorder tone="cyan" className="shrink-0">
              <div
                data-testid="empty-vessel-autoload-banner"
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14.5px] bg-[var(--mrd-surface)] px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <Loader2 className="h-4.5 w-4.5 animate-spin text-sky-500" />
                  <div>
                    <div className="text-[12.5px] font-bold text-[var(--mrd-text)]">
                      Empty Vessel Auto-Loading Active · {selectedVessel.name}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-sky-700 dark:text-sky-300">
                      STS Gantry Cranes loading berth queue:{' '}
                      {selectedVessel.autoLoadingProgress.loaded} /{' '}
                      {selectedVessel.autoLoadingProgress.target} containers stowed into Bay 24
                    </div>
                  </div>
                </div>
                <div className="h-2 w-48 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all duration-500"
                    style={{
                      width: `${Math.round(
                        (selectedVessel.autoLoadingProgress.loaded /
                          selectedVessel.autoLoadingProgress.target) *
                          100,
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </StarBorder>
          )}

        {/* Naval Engineering Bow-to-Stern Interactive Hull Blueprint + Cross-Bay Drop Zones */}
        <ShipHullBlueprint
          isDraggingContainer={Boolean(activeDragContainer)}
          isDealLocked={isDealLocked}
        />

        {/* Main Interactive Hull Deck + Docked Form */}
        <div className="mrd-card grid shrink-0 grid-cols-1 gap-5 p-5 xl:grid-cols-12">
          {/* Left Hull Grid (9/12 cols) */}
          <div className="xl:col-span-9">
            <div
              className="rounded-2xl border border-[var(--mrd-border-strong)] bg-[var(--mrd-surface-subtle)] p-4 transition-transform duration-500"
              style={
                prefs.deckViewMode === '3d'
                  ? {
                      transform: 'perspective(1200px) rotateX(8deg)',
                      transformStyle: 'preserve-3d',
                      boxShadow: '0 18px 34px -18px rgba(15, 23, 42, 0.45)',
                    }
                  : undefined
              }
            >
              {/* Port Deck Tier 86 */}
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono-tabular text-[10.5px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                  Port Deck · Tier 86 (Above Hatch)
                </span>
                <span className="font-mono-tabular text-[10px] text-[var(--mrd-text-muted)]">
                  {prefs.deckViewMode === 'bay'
                    ? 'Cross-Section Elevation'
                    : prefs.deckViewMode === '3d'
                      ? '2.5D Hull Perspective'
                      : 'Orthographic 2D Plan (Default)'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                {portTierSlots.map((slot) => (
                  <InteractiveDeckSlotCard
                    key={slot.slotCode}
                    slot={slot}
                    isSelected={selectedSlot?.slotCode === slot.slotCode}
                    justLanded={recentLandedSlot === slot.slotCode}
                    dimmed={!matchesSearch(slot)}
                    isDealLocked={isDealLocked}
                    onSelect={() => setSelectedDeckSlotCode(slot.slotCode)}
                  />
                ))}
              </div>

              {/* Metallic Hatch Coaming Beam */}
              <div className="my-4 flex items-center gap-3">
                <div className="h-2.5 flex-1 rounded-full bg-slate-200 dark:bg-[#162033]" />
                <span className="font-mono-tabular text-[9.5px] font-semibold tracking-widest text-[var(--mrd-text-muted)] uppercase">
                  Hatch Cover · Bay {prefs.selectedBay}
                </span>
                <div className="h-2.5 flex-1 rounded-full bg-slate-200 dark:bg-[#162033]" />
              </div>

              {/* Starboard Deck Tier 84 */}
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono-tabular text-[10.5px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                  Starboard Deck · Tier 84 (Reefer &amp; Hazmat Runs)
                </span>
                <span className="font-mono-tabular text-[10px] text-sky-500">
                  440V Reefer Busbar Active
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                {stbdTierSlots.map((slot) => (
                  <InteractiveDeckSlotCard
                    key={slot.slotCode}
                    slot={slot}
                    isSelected={selectedSlot?.slotCode === slot.slotCode}
                    justLanded={recentLandedSlot === slot.slotCode}
                    dimmed={!matchesSearch(slot)}
                    isDealLocked={isDealLocked}
                    onSelect={() => setSelectedDeckSlotCode(slot.slotCode)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right Docked Panel: Booking Form for Open Slot OR Inspector for Occupied Slot */}
          <div className="xl:col-span-3">
            {selectedSlot && selectedSlot.status === 'empty' ? (
              <form
                onSubmit={handleBookSubmit}
                className="flex h-full flex-col rounded-2xl border-[1.5px] border-[#3B64B8] bg-[var(--mrd-surface)] p-4 dark:bg-[#10192A]"
              >
                <div>
                  <h3 className="text-[14px] font-bold text-[var(--mrd-text)]">
                    Load Container · Bay {selectedSlot.bay}-{selectedSlot.slotCode}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#2563EB] dark:text-[#60A5FA]">
                    Saves directly to <code className="font-mono-tabular">mrd_mutations</code> cookie
                  </p>
                </div>

                <div className="mt-3.5 space-y-2.5 text-[11.5px]">
                  <div>
                    <label className="block text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                      Container ISO ID
                    </label>
                    <input
                      type="text"
                      required
                      value={isoId}
                      onChange={(e) => setIsoId(e.target.value)}
                      className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-3 py-2 text-[12px] font-semibold text-[var(--mrd-text)] outline-none focus:border-[#4B7BF5]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                      Customer / Shipper Account
                    </label>
                    <select
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-2 text-[12px] font-medium text-[var(--mrd-text)] outline-none focus:border-[#4B7BF5]"
                    >
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                      Equipment &amp; Cold-Chain Setpoint
                    </label>
                    <div className="mt-1 grid grid-cols-2 gap-1.5">
                      <select
                        value={equipType}
                        onChange={(e) => setEquipType(e.target.value as ContainerType)}
                        className="font-mono-tabular rounded-xl border border-sky-500/70 bg-sky-500/10 px-2 py-2 text-[11.5px] font-semibold text-sky-600 outline-none dark:text-sky-300"
                      >
                        <option value="40RF">40RF Reefer</option>
                        <option value="40HC">40HC Dry</option>
                        <option value="20DG">20DG Hazmat</option>
                      </select>
                      <input
                        type="text"
                        disabled={equipType !== '40RF'}
                        value={equipType === '40RF' ? `${tempSetpoint}` : 'Ambient'}
                        onChange={(e) => setTempSetpoint(e.target.value)}
                        placeholder="+12.0"
                        className="font-mono-tabular rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-2 text-[11.5px] text-[var(--mrd-text)] outline-none disabled:opacity-50"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="block text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                        Origin
                      </label>
                      <select
                        value={originPort}
                        onChange={(e) => setOriginPort(e.target.value)}
                        className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-1.5 text-[11.5px] text-[var(--mrd-text)]"
                      >
                        {SEED_PORTS.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.code}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                        Destination
                      </label>
                      <select
                        value={destinationPort}
                        onChange={(e) => setDestinationPort(e.target.value)}
                        className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-1.5 text-[11.5px] text-[var(--mrd-text)]"
                      >
                        {SEED_PORTS.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="block text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                        Gross MT
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={weightMt}
                        onChange={(e) => setWeightMt(e.target.value)}
                        className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-1.5 text-[11.5px] text-[var(--mrd-text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                        B/L Ref
                      </label>
                      <input
                        type="text"
                        value={bookingRef}
                        onChange={(e) => setBookingRef(e.target.value)}
                        className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-1.5 text-[11.5px] text-[var(--mrd-text)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                      Cargo Manifest Note
                    </label>
                    <input
                      type="text"
                      value={cargoDesc}
                      onChange={(e) => setCargoDesc(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-1.5 text-[11.5px] text-[var(--mrd-text)]"
                    />
                  </div>
                </div>

                <ClickSpark sparkColor="#2563EB" className="mt-4 w-full">
                  <button
                    type="submit"
                    disabled={isDealLocked}
                    className="w-full rounded-xl bg-[#2563EB] px-3 py-2.5 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#5487FF] dark:text-[#0A0F1A] dark:hover:bg-[#6D9AFF]"
                  >
                    {isDealLocked
                      ? 'Deal Locked (Reopen to Book)'
                      : `Load into Slot ${selectedSlot.slotCode} (Save Cookie)`}
                  </button>
                </ClickSpark>
              </form>
            ) : selectedSlot?.container ? (
              <div className="flex h-full flex-col rounded-2xl border border-[var(--mrd-border-strong)] bg-[var(--mrd-surface-subtle)] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-tabular text-[10px] font-bold tracking-wider text-[var(--mrd-accent)] uppercase">
                      Bay {selectedSlot.bay}-{selectedSlot.slotCode} · Tier {selectedSlot.tier}
                    </span>
                    <h3 className="font-mono-tabular mt-0.5 text-[15px] font-bold text-[var(--mrd-text)]">
                      {selectedSlot.container.id}
                    </h3>
                  </div>
                  <EquipmentTypeAsset type={selectedSlot.container.type} size={28} />
                </div>

                <div className="mt-3 space-y-2 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-[var(--mrd-text-muted)]">Shipper</span>
                    <span className="font-semibold text-[var(--mrd-text)]">
                      {selectedSlot.container.customerName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--mrd-text-muted)]">Cargo</span>
                    <span className="text-right font-medium text-[var(--mrd-text)]">
                      {selectedSlot.container.cargoDescription}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--mrd-text-muted)]">Corridor</span>
                    <span className="font-mono-tabular font-semibold text-[var(--mrd-text)]">
                      {selectedSlot.container.originPort} → {selectedSlot.container.destinationPort}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--mrd-text-muted)]">Gross Weight</span>
                    <span className="font-mono-tabular text-[var(--mrd-text)]">
                      {selectedSlot.container.weightMt} MT · {selectedSlot.container.bookingRef}
                    </span>
                  </div>
                  {selectedSlot.container.tempCurrentC !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-[var(--mrd-text-muted)]">Reefer Temp</span>
                      <span
                        className={`font-mono-tabular font-bold ${
                          selectedSlot.status === 'excursion'
                            ? 'text-[var(--mrd-crimson)]'
                            : 'text-[var(--mrd-emerald)]'
                        }`}
                      >
                        {selectedSlot.container.tempCurrentC.toFixed(1)}°C (Set{' '}
                        {selectedSlot.container.tempSetpointC?.toFixed(1)}°C)
                      </span>
                    </div>
                  )}
                </div>

                {/* Quick Cross-Bay Transfer Buttons (when Negotiation Draft is open) */}
                {!isDealLocked && (
                  <div className="mt-3.5 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] p-2.5">
                    <div className="text-[10px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                      Quick Transfer to Another Bay
                    </div>
                    <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                      {BAYS.filter((b) => b !== prefs.selectedBay).map((targetBay) => (
                        <button
                          key={targetBay}
                          type="button"
                          onClick={() =>
                            moveContainerToBay(
                              selectedVessel.id,
                              selectedSlot.container!.id,
                              targetBay,
                            )
                          }
                          className="font-mono-tabular rounded-lg border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] py-1 text-[10.5px] font-semibold text-[var(--mrd-text-secondary)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-accent)]"
                        >
                          → Bay {targetBay}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-3">
                  <label className="block text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                    Update Status (Persists to Cookie)
                  </label>
                  <select
                    value={selectedSlot.container.status}
                    onChange={(e) =>
                      updateContainerStatus(
                        selectedSlot.container!.id,
                        e.target.value as ContainerStatus,
                      )
                    }
                    className="mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3 py-2 text-[12px] font-semibold text-[var(--mrd-text)]"
                  >
                    <option value="loaded">Loaded OK</option>
                    <option value="reserved">Reserved</option>
                    <option value="in_transit">In Transit</option>
                    <option value="pending_customs">Pending Customs</option>
                    <option value="excursion">Excursion Alert</option>
                    <option value="delivered">Delivered</option>
                  </select>
                </div>

                {selectedSlot.status === 'excursion' && (
                  <button
                    type="button"
                    onClick={() =>
                      resolveReeferAlert(
                        'alert-reefer-c01',
                        'Setpoint re-stabilized via Bay 24 deck console',
                      )
                    }
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-rose-700"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Acknowledge &amp; Resolve Excursion</span>
                  </button>
                )}

                <div className="mt-auto space-y-2 pt-3">
                  <button
                    type="button"
                    data-testid="open-slot-bl-drawer"
                    onClick={() => openContainerDrawer(selectedSlot.container!.id)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1D63ED] px-3 py-2 text-[11.5px] font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] dark:bg-[#4B7BF5] dark:text-[#0A0F1A]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Open B/L, QR &amp; 24h Telemetry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const open = slots.find((s) => s.status === 'empty');
                      if (open) setSelectedDeckSlotCode(open.slotCode);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3 py-2 text-[11.5px] font-semibold text-[var(--mrd-text-secondary)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-accent)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Jump to Open Slot</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Bottom Panel — Linked Bay Manifest Table */}
        <div className="mrd-card shrink-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--mrd-border)] px-5 py-3.5">
            <h3 className="text-[13.5px] font-bold text-[var(--mrd-text)]">
              Bay {prefs.selectedBay} Live Manifest &amp; Stowage Trim Balance
            </h3>
            <div className="font-mono-tabular flex flex-wrap items-center gap-2 text-[11px] font-medium text-[var(--mrd-emerald)]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                Trim +0.2° Balanced · Loaded {counts.loaded} · Reserved {counts.reserved} ·
                Excursion {counts.excursion}
                {counts.customs > 0 ? ` · Customs ${counts.customs}` : ''} · Open {counts.open}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--mrd-border)] text-[10px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                  <th className="px-5 py-2.5">Slot</th>
                  <th className="px-4 py-2.5">Container ISO</th>
                  <th className="px-4 py-2.5">Customer Account</th>
                  <th className="px-4 py-2.5">Cargo &amp; Telemetry</th>
                  <th className="px-4 py-2.5">Route</th>
                  <th className="px-5 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--mrd-border)]">
                {bayContainers.map((c) => {
                  const isExc = c.status === 'excursion';
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedDeckSlotCode(c.slotCode)}
                      className={`cursor-pointer transition ${
                        isExc
                          ? 'bg-[#FEF2F2] dark:bg-[#24131D]'
                          : 'hover:bg-[var(--mrd-surface-subtle)]'
                      }`}
                    >
                      <td className="font-mono-tabular px-5 py-2.5 font-semibold text-[var(--mrd-text)]">
                        {c.bay}-{c.slotCode}
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 font-bold text-[var(--mrd-text)]">
                        {c.id}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[var(--mrd-text)]">
                        {c.customerName}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--mrd-text-secondary)]">
                        <span className="font-mono-tabular font-semibold">{c.type}</span> ·{' '}
                        {c.cargoDescription}
                        {c.tempCurrentC !== undefined && (
                          <span
                            className={`font-mono-tabular ml-1.5 font-semibold ${
                              isExc ? 'text-[var(--mrd-crimson)]' : 'text-[var(--mrd-emerald)]'
                            }`}
                          >
                            · {c.tempCurrentC.toFixed(1)}°C ({isExc ? 'Drift!' : 'Nominal'})
                          </span>
                        )}
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-[var(--mrd-text-secondary)]">
                        {c.originPort} → {c.destinationPort}
                      </td>
                      <td
                        className="px-5 py-2.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Change status for ${c.id}`}
                          value={c.status}
                          onChange={(e) =>
                            updateContainerStatus(c.id, e.target.value as ContainerStatus)
                          }
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold outline-none ${
                            isExc
                              ? 'border-[var(--mrd-crimson-border)] bg-[var(--mrd-crimson-soft)] text-[var(--mrd-crimson)]'
                              : c.createdViaCookie
                                ? 'border-[var(--mrd-accent-border)] bg-[var(--mrd-accent-soft)] text-[var(--mrd-accent)]'
                                : c.status === 'reserved'
                                  ? 'border-[var(--mrd-amber-border)] bg-[var(--mrd-amber-soft)] text-[var(--mrd-amber)]'
                                  : 'border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] text-[var(--mrd-emerald)]'
                          }`}
                        >
                          <option value="loaded">
                            {c.createdViaCookie ? 'New Cookie' : 'Loaded OK'}
                          </option>
                          <option value="reserved">Reserved</option>
                          <option value="excursion">Excursion</option>
                          <option value="pending_customs">Pending Customs</option>
                          <option value="in_transit">In Transit</option>
                          <option value="delivered">Delivered</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Floating Container Drag Overlay with Physical Velocity Tilt (±4.5 deg) */}
      <DragOverlay>
        {activeDragContainer ? (
          <VelocityTiltOverlay>
            <div className="w-[164px] rounded-xl border-2 border-[#2563EB] bg-[#0F172A]/95 p-3 text-white shadow-[0_24px_48px_-12px_rgba(37,99,235,0.45)] backdrop-blur-md">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[9.5px] font-bold text-sky-400">
                  Crane Lift · {activeDragContainer.type}
                </span>
                <EquipmentTypeAsset type={activeDragContainer.type} size={18} />
              </div>
              <div className="font-mono-tabular mt-0.5 text-[14px] font-bold">
                {activeDragContainer.shortCode}
              </div>
              <div className="font-mono-tabular text-[10px] text-slate-300">
                {activeDragContainer.id}
              </div>
              <div className="mt-1 truncate text-[9.5px] font-semibold text-emerald-400">
                Drop on Slot or Bay 18–26
              </div>
            </div>
          </VelocityTiltOverlay>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};
