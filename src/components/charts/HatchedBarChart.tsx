import React, { useId } from 'react';
import { GripVertical } from 'lucide-react';
import { TOP_CARGO_CLASSES } from '../../data/seedData';
import { useOperations } from '../../context/OperationsContext';

interface HatchedBarChartProps {
  draggableHandle?: boolean;
}

export const HatchedBarChart: React.FC<HatchedBarChartProps> = ({ draggableHandle = false }) => {
  const uid = useId().replace(/:/g, '');
  const { mutations, prefs } = useOperations();
  const isDark = prefs.theme === 'dark';

  const counts = TOP_CARGO_CLASSES.map((item) => {
    const extra = mutations.bookings.filter((b) => b.type === item.id).length;
    return { ...item, count: item.count + extra };
  });

  const maxCount = Math.max(...counts.map((c) => c.count));
  const totalToday = counts.reduce((sum, c) => sum + c.count, 0);

  const getFillConfig = (tone: 'navy' | 'cobalt' | 'slate') => {
    if (tone === 'navy') {
      return {
        bg: isDark ? '#334155' : '#1E2532',
        stripe: isDark ? 'rgba(248,250,252,0.2)' : 'rgba(255,255,255,0.14)',
        text: '#FFFFFF',
      };
    }
    if (tone === 'cobalt') {
      return {
        bg: isDark ? '#4B8BFF' : '#2563EB',
        stripe: 'rgba(255,255,255,0.22)',
        text: '#FFFFFF',
      };
    }
    return {
      bg: isDark ? '#D97706' : '#E2E8F0',
      stripe: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.08)',
      text: isDark ? '#FFFFFF' : '#0F172A',
    };
  };

  return (
    <div className="mrd-card flex h-full flex-col p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
          Top 3 Cargo Classes
        </span>
        {draggableHandle && (
          <GripVertical className="h-4 w-4 cursor-grab text-[var(--mrd-text-muted)]" />
        )}
      </div>

      <div className="mt-1 flex items-baseline justify-between text-[11.5px]">
        <span className="text-[var(--mrd-text-muted)]">Active Load Today :</span>
        <span className="font-mono-tabular font-semibold text-[var(--mrd-emerald)]">
          {totalToday.toLocaleString('en-US')} TEU ↑
        </span>
      </div>

      <div className="mt-4 flex flex-1 items-end gap-3 pt-2">
        {counts.map((item) => {
          const pct = Math.max(26, Math.round((item.count / maxCount) * 100));
          const patternId = `hatch-${uid}-${item.id}`;
          const style = getFillConfig(item.tone);
          return (
            <div key={item.id} className="flex h-full flex-1 flex-col items-center justify-end">
              <div className="relative flex h-[156px] w-full items-end">
                <div
                  className="relative w-full overflow-hidden rounded-xl transition-all duration-300"
                  style={{ height: `${pct}%` }}
                >
                  <svg className="h-full w-full" preserveAspectRatio="none">
                    <defs>
                      <pattern
                        id={patternId}
                        width="10"
                        height="10"
                        patternTransform="rotate(45 0 0)"
                        patternUnits="userSpaceOnUse"
                      >
                        <rect width="10" height="10" fill={style.bg} />
                        <line
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="10"
                          stroke={style.stripe}
                          strokeWidth="3.5"
                        />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill={`url(#${patternId})`} />
                  </svg>
                  <span
                    className="font-mono-tabular absolute bottom-2 left-2.5 text-[15px] font-bold"
                    style={{ color: style.text }}
                  >
                    {item.count}
                  </span>
                </div>
              </div>
              <span className="mt-2 truncate text-[11px] font-medium text-[var(--mrd-text-secondary)]">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
