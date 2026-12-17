import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, Filter, Search } from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';
import { VoyageStepper } from './VoyageStepper';
import type { ContainerStatus } from '../../types/maritime';

export const TrackingStepperList: React.FC = () => {
  const { containers, selectedVessel, selectVessel } = useOperations();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContainerStatus>('all');
  const [selectedContainerId, setSelectedContainerId] = useState<string>('MRDU-849201-7');

  const trackedShipments = useMemo(() => {
    // Prioritize flagship containers shown in V2-02 + cookie-booked items first
    const priorityIds = ['MRDU-849201-7', 'MRDU-771042-9', 'MRDU-904112-8'];
    const sorted = [...containers].sort((a, b) => {
      if (a.createdViaCookie && !b.createdViaCookie) return -1;
      if (!a.createdViaCookie && b.createdViaCookie) return 1;
      const ai = priorityIds.indexOf(a.id);
      const bi = priorityIds.indexOf(b.id);
      if (ai !== -1 && bi !== -1) return ai - bi;
      if (ai !== -1) return -1;
      if (bi !== -1) return 1;
      return 0;
    });

    const q = query.trim().toLowerCase();
    return sorted.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.vesselName.toLowerCase().includes(q) ||
        c.originPort.toLowerCase().includes(q) ||
        c.destinationPort.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q)
      );
    });
  }, [containers, query, statusFilter]);

  return (
    <div className="flex h-full flex-col bg-[var(--mrd-sidebar)]">
      {/* Header */}
      <div className="border-b border-[var(--mrd-border)] p-4 pb-3.5">
        <h2 className="text-[16px] font-bold tracking-tight text-[var(--mrd-text)]">
          Tracking List
        </h2>
        <p className="mt-0.5 text-[11.5px] text-[var(--mrd-text-muted)]">
          Real-time visibility of vessel &amp; container voyages
        </p>

        {/* Search Input */}
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mrd-text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Container ID, Vessel, or Port..."
            className="w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] py-2 pr-3 pl-9 text-[12px] text-[var(--mrd-text)] placeholder:text-[var(--mrd-text-muted)] outline-none focus:border-[var(--mrd-accent)]"
          />
        </div>

        {/* Filter Row */}
        <div className="mt-2.5 grid grid-cols-5 gap-2">
          <div className="col-span-3 flex items-center gap-1.5 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-2.5 py-1.5 text-[11px] text-[var(--mrd-text-secondary)]">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--mrd-text-muted)]" />
            <span className="font-mono-tabular truncate">Dec 10 – Dec 24, 2026</span>
          </div>
          <div className="relative col-span-2 flex items-center rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-2 py-1.5">
            <Filter className="mr-1 h-3 w-3 shrink-0 text-[var(--mrd-text-muted)]" />
            <select
              aria-label="Filter shipment status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ContainerStatus)}
              className="w-full bg-transparent text-[11px] font-medium text-[var(--mrd-text-secondary)] outline-none"
            >
              <option value="all">All Status</option>
              <option value="excursion">Reefer Alert</option>
              <option value="in_transit">In Transit</option>
              <option value="loaded">Loaded</option>
              <option value="reserved">Reserved</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>
        </div>
      </div>

      {/* Scrollable Tracking Cards with capped AnimatedList stagger */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {trackedShipments.slice(0, 12).map((item, idx) => {
          const isAlert = item.status === 'excursion';
          const isSelected =
            selectedContainerId === item.id ||
            (!selectedContainerId && selectedVessel.id === item.vesselId);

          const cardToneCls = isAlert
            ? 'border-rose-500/65 bg-[var(--mrd-crimson-soft)]'
            : isSelected
              ? 'border-emerald-500/65 bg-[var(--mrd-emerald-soft)]'
              : 'border-[var(--mrd-border)] bg-[var(--mrd-surface)] hover:border-[var(--mrd-border-strong)]';

          return (
            <motion.button
              key={item.id}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.22,
                delay: Math.min(idx * 0.03, 0.18),
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={() => {
                setSelectedContainerId(item.id);
                selectVessel(item.vesselId, 5.2);
              }}
              className={`w-full rounded-2xl border p-3.5 text-left transition ${cardToneCls}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tabular text-[13.5px] font-bold text-[var(--mrd-text)]">
                      {item.id}
                    </span>
                    {item.createdViaCookie && (
                      <span className="rounded-md bg-[#2563EB] px-1.5 py-0.5 text-[9px] font-semibold text-white">
                        Cookie New
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-0.5 truncate text-[11.5px] font-medium ${
                      isAlert ? 'text-[var(--mrd-crimson)]' : 'text-[var(--mrd-text-secondary)]'
                    }`}
                  >
                    {item.vesselName} ·{' '}
                    {isAlert && item.tempCurrentC !== undefined
                      ? `Reefer +${(item.tempCurrentC - (item.tempSetpointC ?? -18)).toFixed(1)}°C`
                      : item.type}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <div className="text-[9px] font-semibold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                    ETA Delivery
                  </div>
                  <div className="font-mono-tabular mt-0.5 text-[10.5px] font-semibold text-[var(--mrd-text)]">
                    {item.etaLabel}
                  </div>
                </div>
              </div>

              {/* Origin -> Destination Terminals */}
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[var(--mrd-border)]/70 bg-[var(--mrd-surface)]/75 px-2.5 py-2 dark:bg-[#0B111E]/65">
                <div className="min-w-0">
                  <div className="text-[9px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                    Origin
                  </div>
                  <div className="truncate text-[11.5px] font-semibold text-[var(--mrd-text)]">
                    {item.originCity}
                  </div>
                  <div className="truncate text-[10px] text-[var(--mrd-text-muted)]">
                    {item.originTerminal}
                  </div>
                </div>
                <div className="min-w-0 border-l border-[var(--mrd-border)] pl-2.5">
                  <div className="text-[9px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                    Destination
                  </div>
                  <div className="truncate text-[11.5px] font-semibold text-[var(--mrd-text)]">
                    {item.destinationCity}
                  </div>
                  <div className="truncate text-[10px] text-[var(--mrd-text-muted)]">
                    {item.destinationTerminal}
                  </div>
                </div>
              </div>

              {/* 5-Step Horizontal Stepper */}
              <div className="mt-3.5">
                <VoyageStepper
                  stage={item.stage}
                  alertMode={isAlert}
                  tone={isSelected ? 'emerald' : 'cobalt'}
                  compact
                />
              </div>
            </motion.button>
          );
        })}

        {trackedShipments.length === 0 && (
          <div className="rounded-2xl border border-dashed border-[var(--mrd-border)] p-6 text-center text-[12px] text-[var(--mrd-text-muted)]">
            No voyages match your filter.
          </div>
        )}
      </div>
    </div>
  );
};
