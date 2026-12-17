import React, { useState } from 'react';
import {
  Bar,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GripVertical } from 'lucide-react';
import { TRANSIT_TIME_SERIES } from '../../data/seedData';
import { useOperations } from '../../context/OperationsContext';

interface AvgTransitChartProps {
  draggableHandle?: boolean;
}

export const AvgTransitChart: React.FC<AvgTransitChartProps> = ({ draggableHandle = false }) => {
  const { prefs } = useOperations();
  const [selectedMonth, setSelectedMonth] = useState('Sep');
  const isDark = prefs.theme === 'dark';

  const activePoint =
    TRANSIT_TIME_SERIES.find((d) => d.month === selectedMonth) ?? TRANSIT_TIME_SERIES[7];

  return (
    <div className="mrd-card flex h-full flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[13px] font-semibold text-[var(--mrd-text)]">
            Average Port-to-Port Transit Time
          </span>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-mono-tabular text-[22px] font-bold tracking-tight text-[var(--mrd-text)]">
              14.2 Days
            </span>
            <span className="font-mono-tabular rounded-md border border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--mrd-emerald)]">
              -0.8d ↓
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="rounded-lg border border-[var(--mrd-accent-border)] bg-[var(--mrd-accent-soft)] px-2.5 py-1 text-right">
            <div className="text-[10px] font-medium text-[var(--mrd-accent)]">
              {activePoint.fullMonth}
            </div>
            <div className="font-mono-tabular text-[11.5px] font-bold text-[var(--mrd-text)]">
              {activePoint.days.toFixed(1)} days
            </div>
          </div>
          {draggableHandle && (
            <GripVertical className="h-4 w-4 cursor-grab text-[var(--mrd-text-muted)]" />
          )}
        </div>
      </div>

      <div className="mt-2 min-h-[132px] w-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={TRANSIT_TIME_SERIES}
            margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
            onMouseMove={(state) => {
              if (state && typeof state.activeLabel === 'string') {
                setSelectedMonth(state.activeLabel);
              }
            }}
          >
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
            />
            <YAxis
              domain={[12, 16]}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 9.5, fill: '#94A3B8', fontFamily: 'JetBrains Mono' }}
            />
            <Tooltip
              cursor={{ fill: 'transparent' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as (typeof TRANSIT_TIME_SERIES)[number];
                return (
                  <div className="rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-[11px] text-white shadow-lg">
                    <div className="font-semibold">{d.fullMonth}</div>
                    <div className="font-mono-tabular text-sky-300">{d.days.toFixed(1)} days avg</div>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="days"
              barSize={18}
              radius={[6, 6, 4, 4]}
              isAnimationActive={false}
              onClick={(entry) => {
                if (entry?.month) setSelectedMonth(entry.month);
              }}
            >
              {TRANSIT_TIME_SERIES.map((entry) => {
                const active = entry.month === selectedMonth;
                return (
                  <Cell
                    key={entry.month}
                    cursor="pointer"
                    fill={
                      active
                        ? isDark
                          ? '#4B7BF5'
                          : '#0F172A'
                        : isDark
                          ? '#1E293B'
                          : '#E8EEF9'
                    }
                  />
                );
              })}
            </Bar>
            <Line
              type="monotone"
              dataKey="days"
              stroke={isDark ? '#60A5FA' : '#2563EB'}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              activeDot={{ r: 4, fill: '#2563EB', stroke: '#fff', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
