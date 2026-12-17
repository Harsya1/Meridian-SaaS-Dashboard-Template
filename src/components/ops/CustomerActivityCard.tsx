import React, { useState } from 'react';
import { AlertCircle, ArrowUp, ArrowUpRight } from 'lucide-react';
import { CUSTOMER_BOOKING_HEATMAP, CUSTOMER_TIER_SUMMARY } from '../../data/seedData';
import { useOperations } from '../../context/OperationsContext';

interface CustomerActivityCardProps {
  onExpand?: () => void;
}

const HEATMAP_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const BANDS: Array<{ index: 0 | 1 | 2; label: string }> = [
  { index: 0, label: '09.00-12.00' },
  { index: 1, label: '12.00-15.00' },
  { index: 2, label: '15.00-18.00' },
];

const INTENSITY_CLASSES: Record<number, string> = {
  0: 'bg-slate-100 dark:bg-slate-800/70',
  1: 'bg-blue-100 dark:bg-blue-950/70',
  2: 'bg-blue-200 dark:bg-blue-900/80',
  3: 'bg-blue-400 dark:bg-blue-600/80',
  4: 'bg-[#1E293B] dark:bg-[#4B7BF5]',
};

export const CustomerActivityCard: React.FC<CustomerActivityCardProps> = ({ onExpand }) => {
  const { activeHeatmapBand, setActiveHeatmapBand, setActiveNav } = useOperations();
  const [timeframe, setTimeframe] = useState<'Weekly' | 'Daily' | 'Monthly'>('Weekly');

  const multiplier = timeframe === 'Daily' ? 0.25 : timeframe === 'Monthly' ? 4 : 1;

  return (
    <div className="mrd-card flex h-full flex-col p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
          Active Customers
        </span>
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Customer activity timeframe"
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value as 'Weekly' | 'Daily' | 'Monthly')}
            className="rounded-lg border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--mrd-text-secondary)] outline-none focus:border-[var(--mrd-accent)]"
          >
            <option value="Daily">Daily</option>
            <option value="Weekly">Weekly</option>
            <option value="Monthly">Monthly</option>
          </select>
          <button
            type="button"
            onClick={() => (onExpand ? onExpand() : setActiveNav('customers'))}
            title="Open Customers Directory"
            className="flex h-6 w-6 items-center justify-center rounded-lg border border-[var(--mrd-border)] text-[var(--mrd-text-muted)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-accent)]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Headline */}
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="font-mono-tabular text-[24px] font-bold tracking-tight text-[var(--mrd-text)]">
          {CUSTOMER_TIER_SUMMARY.totalActive}
        </span>
        <span className="font-mono-tabular rounded-md border border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--mrd-emerald)]">
          +{CUSTOMER_TIER_SUMMARY.growthPct}%
        </span>
        <span className="text-[12px] text-[var(--mrd-text-muted)]">Shippers</span>
      </div>

      {/* 3 Customer Tier Rows */}
      <div className="mt-2.5 space-y-1.5">
        {CUSTOMER_TIER_SUMMARY.tiers.map((tier) => (
          <div
            key={tier.id}
            className="flex items-center justify-between text-[11.5px]"
          >
            <span className="text-[var(--mrd-text-secondary)]">{tier.label} :</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono-tabular font-semibold text-[var(--mrd-text)]">
                {tier.count} accounts
              </span>
              {tier.direction === 'up' ? (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--mrd-emerald-soft)] text-[var(--mrd-emerald)]">
                  <ArrowUp className="h-2.5 w-2.5" />
                </span>
              ) : (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--mrd-crimson-soft)] text-[var(--mrd-crimson)]">
                  <AlertCircle className="h-2.5 w-2.5" />
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Mon–Fri Operational Booking Heatmap Matrix */}
      <div className="mt-auto pt-3">
        <div className="mb-1.5 flex items-center justify-between pl-[74px] text-[10px] font-medium text-[var(--mrd-text-muted)]">
          {HEATMAP_DAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        <div className="space-y-1.5">
          {BANDS.map((band) => {
            const cells = CUSTOMER_BOOKING_HEATMAP.filter((c) => c.bandIndex === band.index);
            const isSelectedBand = activeHeatmapBand === band.label;
            return (
              <div key={band.label} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveHeatmapBand(isSelectedBand ? null : band.label)}
                  className={`font-mono-tabular w-[66px] shrink-0 text-left text-[9.5px] transition ${
                    isSelectedBand
                      ? 'font-bold text-[var(--mrd-accent)]'
                      : 'text-[var(--mrd-text-muted)] hover:text-[var(--mrd-text)]'
                  }`}
                >
                  {band.label}
                </button>
                <div className="relative grid flex-1 grid-cols-8 gap-1">
                  {cells.map((cell) => {
                    // Render special 2-col callout pill for peak 82 bkg (band 0, col 3-4)
                    if (band.index === 0 && cell.colIndex === 3) {
                      const val = Math.max(1, Math.round(82 * multiplier));
                      return (
                        <button
                          key="peak-82"
                          type="button"
                          onClick={() =>
                            setActiveHeatmapBand(
                              activeHeatmapBand === 'peak-82' ? null : 'peak-82',
                            )
                          }
                          title="Peak booking dispatch window — click to filter"
                          className={`font-mono-tabular col-span-2 flex h-5 items-center justify-center rounded-md bg-[#0F172A] text-[9.5px] font-bold text-white shadow-sm transition hover:bg-[#1E293B] dark:bg-[#4B7BF5] dark:text-[#0A0F1A] ${
                            activeHeatmapBand === 'peak-82' ? 'ring-2 ring-[#2563EB] ring-offset-1' : ''
                          }`}
                        >
                          {val} bkg
                        </button>
                      );
                    }
                    if (band.index === 0 && cell.colIndex === 4) return null;

                    // Render special 2-col callout pill for 10 vip (band 2, col 6-7)
                    if (band.index === 2 && cell.colIndex === 6) {
                      const val = Math.max(1, Math.round(10 * multiplier));
                      return (
                        <button
                          key="vip-10"
                          type="button"
                          onClick={() =>
                            setActiveHeatmapBand(activeHeatmapBand === 'vip-10' ? null : 'vip-10')
                          }
                          title="Priority VIP bookings — click to filter"
                          className={`font-mono-tabular col-span-2 flex h-5 items-center justify-center rounded-md border border-[var(--mrd-accent-border)] bg-[var(--mrd-accent-soft)] text-[9.5px] font-bold text-[var(--mrd-accent)] transition hover:brightness-95 ${
                            activeHeatmapBand === 'vip-10' ? 'ring-2 ring-[var(--mrd-accent)]' : ''
                          }`}
                        >
                          {val} vip
                        </button>
                      );
                    }
                    if (band.index === 2 && cell.colIndex === 7) return null;

                    const scaled = Math.max(1, Math.round(cell.bookings * multiplier));
                    return (
                      <div
                        key={cell.colIndex}
                        title={`${cell.day} ${band.label}: ${scaled} bookings`}
                        className={`h-5 rounded-[5px] transition hover:scale-105 ${
                          INTENSITY_CLASSES[cell.intensity]
                        } ${isSelectedBand ? 'ring-1 ring-[var(--mrd-accent)]/60' : ''}`}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
