import React, { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import { THROUGHPUT_SERIES } from '../../data/seedData';
import { useOperations } from '../../context/OperationsContext';
import type { CorridorFilter, ThroughputPoint } from '../../types/maritime';

interface ThroughputCurveChartProps {
  onExpand?: () => void;
}

const CORRIDOR_LABELS: Record<CorridorFilter, string> = {
  all: 'All Corridors',
  asia_eu: 'Asia–Europe',
  intra_asia: 'Intra-Asia',
  middle_east: 'Middle East',
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ThroughputPoint }>;
}

const DarkFloatingTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0F172A] px-3 py-2 text-white shadow-xl">
      <div className="text-[11px] font-semibold text-slate-200">{point.fullMonth}</div>
      <div className="mt-1.5 space-y-1 text-[11px]">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            Target
          </span>
          <span className="font-mono-tabular font-semibold text-slate-200">
            ${point.targetRevenueK.toFixed(1)}k
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-100">
            <span className="h-2 w-2 rounded-full bg-[#3B82F6]" />
            Actual
          </span>
          <span className="font-mono-tabular font-semibold text-white">
            ${point.actualRevenueK.toFixed(1)}k
          </span>
        </div>
      </div>
    </div>
  );
};

export const ThroughputCurveChart: React.FC<ThroughputCurveChartProps> = ({ onExpand }) => {
  const { corridorFilter, setCorridorFilter, prefs } = useOperations();
  const [year, setYear] = useState<'2026' | '2025'>('2026');
  const [focusMonth, setFocusMonth] = useState<string>('Apr');

  const data = useMemo(() => {
    const base = THROUGHPUT_SERIES[corridorFilter];
    if (year === '2026') return base;
    return base.map((p) => ({
      ...p,
      fullMonth: p.fullMonth.replace('2026', '2025'),
      actualRevenueK: Number((p.actualRevenueK * 0.93).toFixed(1)),
      targetRevenueK: Number((p.targetRevenueK * 0.95).toFixed(1)),
    }));
  }, [corridorFilter, year]);

  const totalActual = useMemo(
    () => data.reduce((sum, p) => sum + p.actualRevenueK, 0),
    [data],
  );
  const totalTarget = useMemo(
    () => data.reduce((sum, p) => sum + p.targetRevenueK, 0),
    [data],
  );
  const deltaPct = (((totalActual - totalTarget) / totalTarget) * 100).toFixed(1);
  const netMargin = (totalActual * 0.606).toFixed(1);
  const focusPoint = data.find((d) => d.month === focusMonth) ?? data[3];

  const isDark = prefs.theme === 'dark';

  return (
    <div className="mrd-card flex h-full flex-col p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
          Throughput &amp; Revenue
        </span>
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Filter corridor"
            value={corridorFilter}
            onChange={(e) => setCorridorFilter(e.target.value as CorridorFilter)}
            className="rounded-lg border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--mrd-text-secondary)] outline-none focus:border-[var(--mrd-accent)]"
          >
            {(Object.keys(CORRIDOR_LABELS) as CorridorFilter[]).map((key) => (
              <option key={key} value={key}>
                {CORRIDOR_LABELS[key]}
              </option>
            ))}
          </select>
          <select
            aria-label="Select year"
            value={year}
            onChange={(e) => setYear(e.target.value as '2026' | '2025')}
            className="font-mono-tabular rounded-lg border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--mrd-text-secondary)] outline-none focus:border-[var(--mrd-accent)]"
          >
            <option value="2026">2026</option>
            <option value="2025">2025</option>
          </select>
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              title="Open Bento Analytics"
              className="flex h-6 w-6 items-center justify-center rounded-lg border border-[var(--mrd-border)] text-[var(--mrd-text-muted)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-accent)]"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono-tabular text-[22px] font-bold tracking-tight text-[var(--mrd-text)]">
            ${totalActual.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}k
          </span>
          <span className="font-mono-tabular rounded-md border border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--mrd-emerald)]">
            {Number(deltaPct) >= 0 ? `+${deltaPct}%` : `${deltaPct}%`}
          </span>
        </div>

        <div className="font-mono-tabular text-[11px] text-[var(--mrd-text-muted)]">
          Net Margin:{' '}
          <span className="font-semibold text-[var(--mrd-emerald)]">${netMargin}k ↑</span>
        </div>
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--mrd-text-muted)]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2563EB] dark:bg-[#4B7BF5]" />
            Actual Revenue
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            Target
          </span>
        </div>
        {focusPoint && (
          <span className="font-mono-tabular hidden text-[10.5px] text-[var(--mrd-text-secondary)] sm:inline">
            Focus {focusPoint.month}: ${focusPoint.actualRevenueK.toFixed(1)}k vs $
            {focusPoint.targetRevenueK.toFixed(1)}k
          </span>
        )}
      </div>

      <div className="mt-2 min-h-[168px] w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 8, right: 10, left: 4, bottom: 0 }}
            onMouseMove={(state) => {
              if (state && typeof state.activeLabel === 'string') {
                setFocusMonth(state.activeLabel);
              }
            }}
          >
            <defs>
              <linearGradient id="mrdRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={isDark ? '#4B7BF5' : '#2563EB'} stopOpacity={0.22} />
                <stop offset="95%" stopColor={isDark ? '#4B7BF5' : '#2563EB'} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={isDark ? '#1E293B' : '#E2E8F0'}
            />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10.5, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => `$${v}k`}
              tick={{ fontSize: 10, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
              width={52}
            />
            <ReferenceArea
              x1={focusMonth}
              x2={focusMonth}
              fill={isDark ? '#3B82F6' : '#2563EB'}
              fillOpacity={isDark ? 0.14 : 0.08}
              ifOverflow="extendDomain"
            />
            <Tooltip content={<DarkFloatingTooltip />} cursor={false} />
            <Line
              type="monotone"
              dataKey="targetRevenueK"
              stroke={isDark ? '#64748B' : '#94A3B8'}
              strokeWidth={1.8}
              strokeDasharray="4 4"
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 4, fill: '#94A3B8', stroke: '#0F172A', strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="actualRevenueK"
              stroke={isDark ? '#4B7BF5' : '#2563EB'}
              strokeWidth={2.5}
              fill="url(#mrdRevenueGrad)"
              isAnimationActive={false}
              dot={{ r: 3, fill: isDark ? '#4B7BF5' : '#2563EB', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: isDark ? '#4B7BF5' : '#2563EB', stroke: '#FFFFFF', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
