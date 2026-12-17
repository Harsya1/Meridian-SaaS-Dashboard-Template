import React, { useState } from 'react';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Box, GripVertical } from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';
import { PORT_BUSY_HEATMAP } from '../../data/seedData';
import { AvgTransitChart } from '../charts/AvgTransitChart';
import { HatchedBarChart } from '../charts/HatchedBarChart';
import { CookieStorageInspector } from '../ops/CookieStorageInspector';
import { CountUp } from '../fx/CountUp';
import { SpotlightCard } from '../fx/SpotlightCard';
import { VelocityTiltOverlay } from '../fx/VelocityTiltOverlay';
import type { BentoPreset, BentoWidgetId } from '../../types/maritime';

const PRESETS: Array<{ id: BentoPreset; label: string }> = [
  { id: 'customer_revenue', label: 'Customer & Revenue' },
  { id: 'all_operations', label: 'All Operations' },
  { id: 'cold_chain', label: 'Cold-Chain Focus' },
];

const AVATAR_TONES: Record<string, string> = {
  navy: 'bg-[#0F172A] text-white dark:bg-slate-700',
  cobalt: 'bg-[#2563EB] text-white',
  emerald: 'bg-emerald-600 text-white',
  slate: 'bg-slate-600 text-white',
  amber: 'bg-amber-600 text-white',
};

const PORT_BUSY_SCALE: Record<number, string> = {
  0: 'bg-slate-100 dark:bg-slate-800/70',
  1: 'bg-blue-100 dark:bg-blue-950/70',
  2: 'bg-blue-300 dark:bg-blue-800/80',
  3: 'bg-[#2563EB] dark:bg-[#3B82F6]',
  4: 'bg-[#0F172A] dark:bg-[#60A5FA]',
};

const PORT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const PORT_HOURS = ['8a', '10a', '12p', '2p', '4p', '6p', '8p', '10p'];

interface SortableBentoItemProps {
  id: BentoWidgetId;
  colSpan: string;
  children: React.ReactNode;
}

const SortableBentoItem: React.FC<SortableBentoItemProps> = ({ id, colSpan, children }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-testid={`bento-widget-${id}`}
      className={`group relative rounded-2xl ${colSpan} ${
        isDragging ? 'border-2 border-dashed border-[#2563EB]/60 opacity-35' : ''
      }`}
    >
      <button
        type="button"
        aria-label={`Drag to reorder ${id}`}
        data-testid={`bento-handle-${id}`}
        {...attributes}
        {...listeners}
        className="absolute top-3 right-3 z-10 flex h-6 w-6 cursor-grab items-center justify-center rounded-md bg-[var(--mrd-surface-subtle)]/90 text-[var(--mrd-text-muted)] opacity-75 transition hover:bg-[var(--mrd-accent-soft)] hover:text-[var(--mrd-accent)] hover:opacity-100 active:cursor-grabbing"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      {children}
    </div>
  );
};

export const BentoWorkspace: React.FC = () => {
  const {
    layout,
    setBentoPreset,
    reorderBentoWidgets,
    customers,
    containers,
    mutations,
    setActiveNav,
    setActiveCustomerFilter,
    openContainerDrawer,
  } = useOperations();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [activeBentoId, setActiveBentoId] = useState<BentoWidgetId | null>(null);

  const visibleWidgets = layout.bentoOrder.filter(
    (id) => !layout.hiddenBentoWidgets.includes(id),
  );
  const sortableIds = visibleWidgets.filter((id) => id !== 'cookie_inspector');

  const handleDragStart = (event: DragStartEvent) => {
    setActiveBentoId(event.active.id as BentoWidgetId);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveBentoId(null);
    if (over && active.id !== over.id) {
      reorderBentoWidgets(active.id as BentoWidgetId, over.id as BentoWidgetId);
    }
  };

  const totalShipments = 1284 + mutations.bookings.length;

  const progressBoardRows = [
    ...containers.filter((c) => c.createdViaCookie).slice(0, 1),
    ...['MRDU-849201-7', 'MRDU-771042-9', 'MRDU-662018-5']
      .map((id) => containers.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c)),
  ].slice(0, 4);

  const renderWidget = (id: BentoWidgetId) => {
    switch (id) {
      case 'shipments_customers':
        return (
          <div className="grid h-full grid-cols-1 gap-3.5 md:grid-cols-12">
            {/* Hero Dark Card */}
            <div className="flex flex-col justify-between rounded-2xl bg-[#0F172A] p-4.5 text-white shadow-sm md:col-span-5 dark:border dark:border-[#24324A] dark:bg-[#111B2E]">
              <div className="flex items-start justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                  <Box className="h-4.5 w-4.5" />
                </span>
              </div>
              <div className="mt-4">
                <div className="text-[13.5px] font-semibold text-white">Total Shipments</div>
                <div className="text-[11px] text-slate-400">Across 8 active vessels</div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2">
                <CountUp
                  value={totalShipments}
                  className="text-[26px] font-bold tracking-tight"
                />
                <span className="font-mono-tabular rounded-md border border-emerald-500/40 bg-emerald-950/70 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-400">
                  +8.7% ↑
                </span>
              </div>
            </div>

            {/* 2x2 Sub-KPI Grid with SpotlightCard & CountUp */}
            <div className="grid grid-cols-2 gap-3 md:col-span-7">
              <SpotlightCard className="mrd-card flex flex-col justify-between p-3.5">
                <span className="text-[11px] font-medium text-[var(--mrd-text-muted)]">
                  Ocean Dry (40HC)
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <CountUp
                    value={842 + mutations.bookings.filter((b) => b.type === '40HC').length}
                    className="text-[20px] font-bold text-[var(--mrd-text)]"
                  />
                  <span className="font-mono-tabular text-[10.5px] font-semibold text-[var(--mrd-emerald)]">
                    +4.3% ↗
                  </span>
                </div>
              </SpotlightCard>

              <SpotlightCard className="mrd-card flex flex-col justify-between p-3.5 pr-9">
                <span className="text-[11px] font-semibold text-[var(--mrd-accent)]">
                  Reefer Cold-Chain
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <CountUp
                    value={218 + mutations.bookings.filter((b) => b.type === '40RF').length}
                    className="text-[20px] font-bold text-[var(--mrd-text)]"
                  />
                  <span className="font-mono-tabular text-[10.5px] font-semibold text-[var(--mrd-emerald)]">
                    +2.8% ↗
                  </span>
                </div>
              </SpotlightCard>

              <SpotlightCard
                onClick={() => setActiveNav('customers')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActiveNav('customers');
                }}
                className="mrd-card flex cursor-pointer flex-col justify-between border-[1.5px] border-[#2563EB] p-3.5 text-left transition hover:shadow-md dark:border-[#4B7BF5]"
              >
                <span className="text-[11px] font-semibold text-[var(--mrd-accent)]">
                  Active Customers
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <CountUp
                    value={428}
                    className="text-[20px] font-bold text-[var(--mrd-text)]"
                  />
                  <span className="font-mono-tabular text-[10.5px] font-semibold text-[var(--mrd-emerald)]">
                    +6.4% ↗
                  </span>
                </div>
              </SpotlightCard>

              <SpotlightCard className="mrd-card flex flex-col justify-between p-3.5">
                <span className="text-[11px] font-semibold text-[var(--mrd-amber)]">
                  Hazmat (IMDG DG)
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <CountUp
                    value={94 + mutations.bookings.filter((b) => b.type === '20DG').length}
                    className="text-[20px] font-bold text-[var(--mrd-text)]"
                  />
                  <span className="font-mono-tabular text-[10.5px] font-semibold text-[var(--mrd-crimson)]">
                    -1.2% ↘
                  </span>
                </div>
              </SpotlightCard>
            </div>
          </div>
        );

      case 'avg_transit':
        return <AvgTransitChart />;

      case 'top_cargo':
        return <HatchedBarChart />;

      case 'top_shippers':
        return (
          <div className="mrd-card flex h-full flex-col p-4">
            <h3 className="pr-7 text-[13.5px] font-bold text-[var(--mrd-text)]">
              Top Corporate Customers (Shippers)
            </h3>
            <div className="mt-3 flex-1 space-y-2.5">
              {customers.slice(0, 5).map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveCustomerFilter(c.id);
                    setActiveNav('customers');
                  }}
                  className="flex w-full items-center justify-between gap-2.5 rounded-xl px-1.5 py-1 text-left transition hover:bg-[var(--mrd-surface-subtle)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`font-mono-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        AVATAR_TONES[c.avatarTone]
                      }`}
                    >
                      {c.initials}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-semibold text-[var(--mrd-text)]">
                        {c.name}
                      </div>
                      <div className="truncate text-[10.5px] text-[var(--mrd-text-muted)]">
                        {c.sector} · <span className="font-mono-tabular">{c.primaryPort}</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-mono-tabular shrink-0 text-[12px] font-bold ${
                      idx === 0 ? 'text-[var(--mrd-accent)]' : 'text-[var(--mrd-text)]'
                    }`}
                  >
                    {c.shipmentsCount} shpts
                  </span>
                </button>
              ))}
            </div>
          </div>
        );

      case 'port_heatmap':
        return (
          <div className="mrd-card flex h-full flex-col p-4">
            <div className="pr-7">
              <h3 className="text-[13.5px] font-bold text-[var(--mrd-text)]">
                Port Dispatch Busy Periods
              </h3>
              <p className="font-mono-tabular mt-0.5 text-[11px] text-[var(--mrd-text-muted)]">
                Peak Window · 12 pm – 3 pm UTC
              </p>
            </div>

            <div className="mt-4 flex flex-1 flex-col justify-center">
              <div className="space-y-1.5">
                {PORT_DAYS.map((day) => {
                  const rowCells = PORT_BUSY_HEATMAP.filter((c) => c.day === day);
                  return (
                    <div key={day} className="flex items-center gap-2">
                      <span className="font-mono-tabular w-7 text-[10px] font-medium text-[var(--mrd-text-muted)]">
                        {day}
                      </span>
                      <div className="grid flex-1 grid-cols-8 gap-1.5">
                        {rowCells.map((cell) => (
                          <div
                            key={cell.hour}
                            title={`${cell.day} ${cell.hour}: ${cell.dispatches} crane dispatches`}
                            className={`h-6 rounded-md transition hover:scale-105 ${
                              PORT_BUSY_SCALE[cell.intensity]
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="font-mono-tabular mt-2 flex items-center justify-between pl-9 text-[9.5px] text-[var(--mrd-text-muted)]">
                {PORT_HOURS.map((h) => (
                  <span key={h}>{h}</span>
                ))}
              </div>
            </div>
          </div>
        );

      case 'cookie_inspector':
        return <CookieStorageInspector mode="card" />;
    }
  };

  const getColSpan = (id: BentoWidgetId): string => {
    if (id === 'shipments_customers') return 'xl:col-span-7';
    if (id === 'avg_transit') return 'xl:col-span-5';
    return 'xl:col-span-4';
  };

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-[var(--mrd-canvas)] p-5">
      {/* Sub-Header Preset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => {
            const active = layout.bentoPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setBentoPreset(preset.id)}
                className={`rounded-xl px-3.5 py-1.5 text-[12px] font-semibold transition ${
                  active
                    ? 'bg-[#0F172A] text-white shadow-sm dark:bg-[#4B7BF5] dark:text-[#0A0F1A]'
                    : 'border border-[var(--mrd-border)] bg-[var(--mrd-surface)] text-[var(--mrd-text-secondary)] hover:text-[var(--mrd-text)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <span className="font-mono-tabular text-[11px] text-[var(--mrd-text-muted)]">
          Drag ⠿ handles (@dnd-kit) to reorder · Auto-saved to <strong>mrd_layout</strong> cookie
        </span>
      </div>

      {/* Sortable Bento Canvas powered by @dnd-kit + VelocityTiltOverlay */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={sortableIds} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {sortableIds.map((id) => (
              <SortableBentoItem key={id} id={id} colSpan={getColSpan(id)}>
                {renderWidget(id)}
              </SortableBentoItem>
            ))}
          </div>
        </SortableContext>

        <DragOverlay>
          {activeBentoId ? (
            <VelocityTiltOverlay className="w-[340px]">
              <div className="rounded-2xl border-2 border-[#2563EB] bg-[var(--mrd-surface)]/95 p-4 shadow-2xl backdrop-blur-md">
                <div className="font-mono-tabular text-[10px] font-bold tracking-wider text-[var(--mrd-accent)] uppercase">
                  Reordering Widget
                </div>
                <div className="mt-1 text-[14px] font-bold text-[var(--mrd-text)]">
                  {activeBentoId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </div>
                <div className="mt-1 text-[11px] text-[var(--mrd-text-muted)]">
                  Release to snap &amp; save to mrd_layout cookie
                </div>
              </div>
            </VelocityTiltOverlay>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Band 3: Active Shipments Progress Board (8 cols) + Cookie Storage Inspector (4 cols) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div
          className={`mrd-card p-4.5 ${
            visibleWidgets.includes('cookie_inspector') ? 'xl:col-span-8' : 'xl:col-span-12'
          }`}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-bold text-[var(--mrd-text)]">
              Active Shipments · Customer Progress Board
            </h3>
            <button
              type="button"
              onClick={() => setActiveNav('containers')}
              className="text-[11.5px] font-semibold text-[var(--mrd-accent)] hover:underline"
            >
              View all {containers.length} B/Ls →
            </button>
          </div>

          <div className="divide-y divide-[var(--mrd-border)]">
            {progressBoardRows.map((row) => {
              const isAlert = row.status === 'excursion';
              const isDelivered = row.status === 'delivered';
              const barColor = isAlert
                ? 'bg-rose-500'
                : isDelivered
                  ? 'bg-emerald-500'
                  : 'bg-[#2563EB] dark:bg-[#4B7BF5]';
              const pillCls = isAlert
                ? 'border-[var(--mrd-crimson-border)] bg-[var(--mrd-crimson-soft)] text-[var(--mrd-crimson)]'
                : row.createdViaCookie
                  ? 'border-[var(--mrd-accent-border)] bg-[var(--mrd-accent-soft)] text-[var(--mrd-accent)]'
                  : 'border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] text-[var(--mrd-emerald)]';
              const pillLabel = isAlert
                ? 'Reefer!'
                : row.createdViaCookie
                  ? 'Cookie New'
                  : isDelivered
                    ? 'Delivered'
                    : 'In Transit';

              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => openContainerDrawer(row.id)}
                  className="grid w-full grid-cols-1 items-center gap-2 rounded-lg px-1 py-2.5 text-left text-[12px] transition hover:bg-[var(--mrd-surface-subtle)] md:grid-cols-12"
                >
                  <span className="font-mono-tabular font-bold text-[var(--mrd-text)] md:col-span-3">
                    {row.id}
                  </span>
                  <span className="truncate font-medium text-[var(--mrd-text-secondary)] md:col-span-3">
                    {row.customerName}
                  </span>
                  <span className="font-mono-tabular text-[11.5px] text-[var(--mrd-text-muted)] md:col-span-2">
                    {row.originPort} → {row.destinationPort}
                  </span>
                  <div className="flex items-center gap-2 md:col-span-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${row.progressPct}%` }}
                      />
                    </div>
                    <span className="font-mono-tabular w-8 text-right text-[11px] font-semibold text-[var(--mrd-text-secondary)]">
                      {row.progressPct}%
                    </span>
                  </div>
                  <div className="md:col-span-2 md:text-right">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${pillCls}`}
                    >
                      {pillLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {visibleWidgets.includes('cookie_inspector') && (
          <div data-testid="bento-widget-cookie_inspector" className="xl:col-span-4">
            <CookieStorageInspector mode="card" />
          </div>
        )}
      </div>
    </div>
  );
};
