import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CORRIDOR_PERFORMANCE } from '../../data/seedData';
import { useOperations } from '../../context/OperationsContext';

interface SegmentedArcGaugeProps {
  onExpand?: () => void;
}

const TOTAL_SEGMENTS = 20;

export const SegmentedArcGauge: React.FC<SegmentedArcGaugeProps> = ({ onExpand }) => {
  const { corridorFilter, setCorridorFilter, prefs } = useOperations();
  const isDark = prefs.theme === 'dark';

  const totalTeu = CORRIDOR_PERFORMANCE.reduce((s, c) => s + c.teu, 0);
  const asiaSegs = Math.round((CORRIDOR_PERFORMANCE[0].teu / totalTeu) * 18); // ~10
  const intraSegs = Math.round((CORRIDOR_PERFORMANCE[1].teu / totalTeu) * 18); // ~5
  const meSegs = 3; // ~3, leaving 2 inactive headroom pills

  const getSegmentColor = (idx: number): string => {
    if (idx < asiaSegs) {
      return isDark ? '#4B8BFF' : '#2563EB';
    }
    if (idx < asiaSegs + intraSegs) {
      return isDark ? '#2DD4BF' : '#0D9488';
    }
    if (idx < asiaSegs + intraSegs + meSegs) {
      return isDark ? '#FBBF24' : '#D97706';
    }
    return isDark ? '#2B3B55' : '#E2E8F0';
  };

  return (
    <div className="mrd-card flex h-full flex-col p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
          Corridor Performance
        </span>
        {onExpand && (
          <button
            type="button"
            onClick={onExpand}
            title="Inspect corridors in Bento"
            className="flex h-6 w-6 items-center justify-center rounded-lg border border-[var(--mrd-border)] text-[var(--mrd-text-muted)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-accent)]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* 20-Segment Pure SVG Radial Pill Gauge */}
      <div className="relative mx-auto mt-1 flex w-full max-w-[230px] flex-col items-center">
        <svg viewBox="0 0 220 124" className="h-[116px] w-full overflow-visible">
          {Array.from({ length: TOTAL_SEGMENTS }, (_, idx) => {
            // Angle from -180deg (left) to 0deg (right)
            const angleDeg = -180 + (idx / (TOTAL_SEGMENTS - 1)) * 180;
            const rad = (angleDeg * Math.PI) / 180;
            const cx = 110;
            const cy = 104;
            const radius = 84;
            const x = cx + Math.cos(rad) * radius;
            const y = cy + Math.sin(rad) * radius;
            const rotate = angleDeg + 90;
            return (
              <rect
                key={idx}
                x={x - 3.2}
                y={y - 10}
                width={6.4}
                height={20}
                rx={3.2}
                fill={getSegmentColor(idx)}
                transform={`rotate(${rotate} ${x} ${y})`}
                className="transition-colors duration-300"
              />
            );
          })}
          <text
            x="110"
            y="84"
            textAnchor="middle"
            className="font-mono-tabular fill-[var(--mrd-text)] text-[22px] font-bold"
          >
            {totalTeu.toLocaleString('en-US')}
          </text>
          <text
            x="110"
            y="102"
            textAnchor="middle"
            className="fill-[var(--mrd-text-muted)] text-[10.5px] font-medium"
          >
            Active TEU Load
          </text>
        </svg>
      </div>

      <div className="mt-auto space-y-2 pt-2">
        {CORRIDOR_PERFORMANCE.map((row) => {
          const isActive = corridorFilter === row.id;
          const dotCls =
            row.tone === 'navy'
              ? 'bg-[#2563EB] dark:bg-[#4B8BFF]'
              : row.tone === 'cobalt'
                ? 'bg-[#0D9488] dark:bg-[#2DD4BF]'
                : 'bg-[#D97706] dark:bg-[#FBBF24]';
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => setCorridorFilter(isActive ? 'all' : row.id)}
              className={`flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-left transition ${
                isActive
                  ? 'bg-[var(--mrd-accent-soft)] ring-1 ring-[var(--mrd-accent)]'
                  : 'hover:bg-[var(--mrd-surface-subtle)]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${dotCls}`} />
                  <span className="truncate text-[11.5px] font-medium text-[var(--mrd-text)]">
                    {row.name}
                  </span>
                </div>
                <div className="font-mono-tabular pl-3.5 text-[10px] text-[var(--mrd-text-muted)]">
                  {row.teu.toLocaleString('en-US')} TEU
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono-tabular text-[11.5px] font-semibold text-[var(--mrd-text)]">
                  {row.revenueLabel}
                </div>
                <div
                  className={`font-mono-tabular text-[10px] font-semibold ${
                    row.positive ? 'text-[var(--mrd-emerald)]' : 'text-[var(--mrd-crimson)]'
                  }`}
                >
                  {row.delta}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
