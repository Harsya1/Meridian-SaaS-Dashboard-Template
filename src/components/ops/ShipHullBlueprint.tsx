import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { AlertTriangle, Compass } from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';

const BAYS = [18, 20, 24, 26];

interface ShipHullBlueprintProps {
  isDraggingContainer?: boolean;
  isDealLocked?: boolean;
}

const HullBayDropChip: React.FC<{
  bay: number;
  occupied: number;
  total: number;
  isSelected: boolean;
  isDraggingContainer: boolean;
  isDealLocked: boolean;
  onSelect: () => void;
}> = ({ bay, occupied, total, isSelected, isDraggingContainer, isDealLocked, onSelect }) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `hull-bay:${bay}`,
    disabled: isDealLocked,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      data-testid={`hull-drop-bay-${bay}`}
      onClick={onSelect}
      className={`font-mono-tabular flex items-center justify-between rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
        isOver
          ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-md ring-2 ring-[#2563EB]/40'
          : isDraggingContainer && !isDealLocked
            ? 'border-dashed border-[#2563EB]/80 bg-[var(--mrd-accent-soft)] text-[var(--mrd-accent)]'
            : isSelected
              ? 'border-[var(--mrd-accent)] bg-[var(--mrd-accent-soft)] text-[var(--mrd-accent)]'
              : 'border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] text-[var(--mrd-text-secondary)] hover:border-[var(--mrd-border-strong)]'
      }`}
    >
      <span>{isOver ? `Drop → Bay ${bay}` : `Bay ${bay}`}</span>
      <span className="text-[10px] opacity-80">
        {occupied}/{total}
      </span>
    </button>
  );
};

export const ShipHullBlueprint: React.FC<ShipHullBlueprintProps> = ({
  isDraggingContainer = false,
  isDealLocked = false,
}) => {
  const { prefs, selectedVessel, setSelectedBay, getDeckSlots } = useOperations();

  const bayStats = BAYS.map((bay) => {
    const slots = getDeckSlots(selectedVessel.id, bay);
    const total = slots.length || 12;
    const occupied = slots.filter((s) => s.status !== 'empty').length;
    const hasExcursion = slots.some((s) => s.status === 'excursion');
    const hasCookieNew = slots.some((s) => s.container?.createdViaCookie);
    return {
      bay,
      occupied,
      total,
      pct: Math.round((occupied / total) * 100),
      hasExcursion,
      hasCookieNew,
    };
  });

  const teuPct = ((selectedVessel.teuLoaded / selectedVessel.teuCapacity) * 100).toFixed(1);

  return (
    <div className="mrd-card shrink-0 p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[var(--mrd-accent)]" />
          <span className="text-[11px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
            Vessel Naval Profile · Bow-to-Stern Bay Selector &amp; Drop Zones
          </span>
        </div>
        <div className="font-mono-tabular flex flex-wrap items-center gap-3 text-[11px] text-[var(--mrd-text-secondary)]">
          <span>LOA 366m · Draft 14.2m</span>
          <span className="font-semibold text-[var(--mrd-emerald)]">GM 3.4m · Trim +0.2°</span>
          <span className="font-semibold text-[var(--mrd-text)]">{teuPct}% TEU</span>
        </div>
      </div>

      {/* Interactive SVG Ship Hull Silhouette with Clickable Bays */}
      <div className="relative overflow-x-auto">
        <svg
          viewBox="0 0 920 142"
          className="h-[124px] w-full min-w-[660px]"
          role="img"
          aria-label={`${selectedVessel.name} interactive bay stowage profile`}
        >
          {/* Subtle hydrographic water line */}
          <line
            x1="12"
            y1="118"
            x2="908"
            y2="118"
            stroke="currentColor"
            className="text-sky-500/35"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />

          {/* Main Hull Silhouette (Stern Left -> Bulbous Bow Right) */}
          <path
            d="M 42 84 L 820 84 C 858 84 888 94 900 108 L 882 126 C 874 130 854 132 820 132 L 74 132 C 56 132 46 122 42 104 Z"
            className="fill-slate-900 stroke-slate-600 dark:fill-[#131E33] dark:stroke-[#334B72]"
            strokeWidth="1.5"
          />
          {/* Anti-fouling red draft band along keel */}
          <path
            d="M 54 118 L 892 118 L 882 126 C 874 130 854 132 820 132 L 74 132 C 62 132 56 126 54 118 Z"
            className="fill-rose-700/70 dark:fill-rose-900/75"
          />

          {/* Stern Superstructure / Bridge Tower */}
          <g>
            <rect
              x="76"
              y="32"
              width="74"
              height="52"
              rx="4"
              className="fill-slate-100 stroke-slate-400 dark:fill-[#1D2B44] dark:stroke-[#425B84]"
              strokeWidth="1.2"
            />
            <rect
              x="82"
              y="40"
              width="62"
              height="9"
              rx="2"
              className="fill-[#0B5FFF]/80 dark:fill-[#4B7BF5]"
            />
            <path
              d="M 92 32 L 98 16 L 118 16 L 122 32 Z"
              className="fill-[#0B5FFF] dark:fill-[#4B7BF5]"
            />
            <line
              x1="136"
              y1="32"
              x2="136"
              y2="11"
              stroke="currentColor"
              className="text-slate-400"
              strokeWidth="2"
            />
            <line
              x1="128"
              y1="17"
              x2="144"
              y2="17"
              stroke="currentColor"
              className="text-slate-400"
              strokeWidth="2"
            />
            <text
              x="113"
              y="72"
              textAnchor="middle"
              className="font-mono-tabular fill-slate-500 text-[9px] font-bold dark:fill-slate-300"
            >
              BRIDGE
            </text>
          </g>

          {/* Bow Forecastle Mast */}
          <line
            x1="848"
            y1="84"
            x2="848"
            y2="62"
            stroke="currentColor"
            className="text-slate-400"
            strokeWidth="1.5"
          />

          {/* 4 Interactive Clickable Container Bays (18, 20, 24, 26) */}
          {bayStats.map((stat, idx) => {
            const x = 185 + idx * 155;
            const width = 132;
            const maxH = 54;
            const fillH = stat.occupied === 0 ? 0 : Math.max(12, Math.round((stat.pct / 100) * maxH));
            const isSelected = prefs.selectedBay === stat.bay;

            return (
              <g
                key={stat.bay}
                onClick={() => setSelectedBay(stat.bay)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedBay(stat.bay);
                  }
                }}
              >
                <rect
                  x={x}
                  y={84 - maxH}
                  width={width}
                  height={maxH}
                  rx="6"
                  className={
                    isSelected
                      ? 'fill-[#2563EB]/12 stroke-[#2563EB] dark:fill-[#4B7BF5]/18 dark:stroke-[#60A5FA]'
                      : 'fill-slate-100/80 stroke-slate-300 hover:stroke-slate-400 dark:fill-[#0B111E] dark:stroke-[#24324A]'
                  }
                  strokeWidth={isSelected ? 2 : 1.2}
                />

                {fillH > 0 && (
                  <rect
                    x={x + 4}
                    y={84 - fillH}
                    width={width - 8}
                    height={Math.max(4, fillH - 3)}
                    rx="4"
                    className={
                      stat.hasExcursion
                        ? 'fill-rose-500/75 dark:fill-rose-500/70'
                        : isSelected
                          ? 'fill-[#2563EB]/80 dark:fill-[#4B7BF5]/85'
                          : 'fill-slate-400/55 dark:fill-slate-600/75'
                    }
                  />
                )}

                <text
                  x={x + width / 2}
                  y="104"
                  textAnchor="middle"
                  className={`font-mono-tabular text-[11px] font-bold ${
                    isSelected ? 'fill-[#60A5FA]' : 'fill-slate-200'
                  }`}
                >
                  BAY {stat.bay}
                </text>
                <text
                  x={x + width / 2}
                  y="115"
                  textAnchor="middle"
                  className="font-mono-tabular fill-slate-400 text-[9px]"
                >
                  {stat.occupied}/{stat.total} slots ({stat.pct}%)
                </text>

                {stat.hasExcursion && (
                  <g transform={`translate(${x + width - 16}, ${84 - maxH - 6})`}>
                    <circle r="8" className="fill-rose-600" />
                    <text
                      y="3.5"
                      textAnchor="middle"
                      className="font-mono-tabular fill-white text-[10px] font-bold"
                    >
                      !
                    </text>
                  </g>
                )}
                {stat.hasCookieNew && !stat.hasExcursion && (
                  <g transform={`translate(${x + width - 22}, ${84 - maxH - 7})`}>
                    <rect width="30" height="14" rx="4" className="fill-[#2563EB]" />
                    <text
                      x="15"
                      y="10"
                      textAnchor="middle"
                      className="font-mono-tabular fill-white text-[8px] font-bold"
                    >
                      NEW
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          <text
            x="832"
            y="106"
            textAnchor="end"
            className="font-mono-tabular fill-slate-300 text-[9.5px] font-bold tracking-widest uppercase"
          >
            {selectedVessel.imo}
          </text>
        </svg>
      </div>

      {/* Cross-Bay Droppable Transfer Strip */}
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {bayStats.map((stat) => (
          <HullBayDropChip
            key={stat.bay}
            bay={stat.bay}
            occupied={stat.occupied}
            total={stat.total}
            isSelected={prefs.selectedBay === stat.bay}
            isDraggingContainer={isDraggingContainer}
            isDealLocked={isDealLocked}
            onSelect={() => setSelectedBay(stat.bay)}
          />
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[var(--mrd-text-muted)]">
        <span>
          {isDealLocked
            ? 'Client Deal locked — reopen negotiation to drag containers across slots or bays.'
            : 'Drag any container onto another slot (move/swap) or drop onto Bay 18/20/24/26 above to transfer across bays.'}
        </span>
        {bayStats.some((b) => b.hasExcursion) && (
          <span className="inline-flex items-center gap-1 font-semibold text-[var(--mrd-crimson)]">
            <AlertTriangle className="h-3 w-3" />
            Bay 24 Reefer Excursion Active
          </span>
        )}
      </div>
    </div>
  );
};
