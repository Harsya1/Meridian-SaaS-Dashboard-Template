import React, { useMemo, useState } from 'react';
import { Building2, Download, Search, TrendingDown, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import { useOperations } from '../../context/OperationsContext';
import { CUSTOMER_TIER_SUMMARY } from '../../data/seedData';
import { buildCustomersCsv, triggerCsvDownload } from '../../lib/exportUtils';
import { CustomerActivityCard } from '../ops/CustomerActivityCard';
import type { CustomerTier } from '../../types/maritime';

const AVATAR_TONES: Record<string, string> = {
  navy: 'bg-[#0F172A] text-white dark:bg-slate-700',
  cobalt: 'bg-[#2563EB] text-white',
  emerald: 'bg-emerald-600 text-white',
  slate: 'bg-slate-600 text-white',
  amber: 'bg-amber-600 text-white',
};

export const CustomersView: React.FC = () => {
  const { customers, activeCustomerFilter, setActiveCustomerFilter } = useOperations();
  const [tierFilter, setTierFilter] = useState<'all' | CustomerTier>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (tierFilter !== 'all' && c.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.sector.toLowerCase().includes(q) ||
        c.primaryPort.toLowerCase().includes(q)
      );
    });
  }, [customers, tierFilter, search]);

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-[var(--mrd-canvas)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-[18px] font-bold tracking-tight text-[var(--mrd-text)]">
            <Building2 className="h-5 w-5 text-[var(--mrd-accent)]" />
            <span>Corporate Customers &amp; Top Shippers</span>
          </h1>
          <p className="mt-0.5 text-[11.5px] text-[var(--mrd-text-muted)]">
            {CUSTOMER_TIER_SUMMARY.totalActive} active shipper accounts · Enterprise liners,
            forwarders &amp; direct exporters
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mrd-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter shipper, sector, port..."
              className="w-56 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] py-1.5 pr-3 pl-8.5 text-[12px] text-[var(--mrd-text)] outline-none focus:border-[var(--mrd-accent)]"
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] p-1">
            {(['all', 'enterprise', 'forwarder', 'exporter'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                  tierFilter === tier
                    ? 'bg-[#2563EB] text-white dark:bg-[#4B7BF5] dark:text-[#0A0F1A]'
                    : 'text-[var(--mrd-text-muted)] hover:text-[var(--mrd-text)]'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              triggerCsvDownload(buildCustomersCsv(filtered), 'meridian-customers-directory.csv');
              toast.success(`Exported ${filtered.length} corporate shippers to CSV`);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3 py-1.5 text-[12px] font-semibold text-[var(--mrd-text-secondary)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-accent)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left Leaderboard Table (8 cols) */}
        <div className="mrd-card overflow-hidden xl:col-span-8">
          <div className="flex items-center justify-between border-b border-[var(--mrd-border)] px-5 py-3.5">
            <h2 className="text-[13.5px] font-bold text-[var(--mrd-text)]">
              Top Shipper Accounts ({filtered.length})
            </h2>
            {activeCustomerFilter && (
              <button
                type="button"
                onClick={() => setActiveCustomerFilter(null)}
                className="text-[11px] font-semibold text-[var(--mrd-accent)] hover:underline"
              >
                Clear highlight
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] text-[10px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                  <th className="px-5 py-2.5">Account</th>
                  <th className="px-4 py-2.5">Tier &amp; Hub</th>
                  <th className="px-4 py-2.5 text-right">Shipments</th>
                  <th className="px-4 py-2.5 text-right">Monthly TEU</th>
                  <th className="px-4 py-2.5 text-right">Freight Rev</th>
                  <th className="px-5 py-2.5 text-right">SLA Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--mrd-border)]">
                {filtered.map((cust) => {
                  const highlighted = activeCustomerFilter === cust.id;
                  return (
                    <tr
                      key={cust.id}
                      onClick={() =>
                        setActiveCustomerFilter(highlighted ? null : cust.id)
                      }
                      className={`cursor-pointer transition ${
                        highlighted
                          ? 'bg-[var(--mrd-accent-soft)]'
                          : 'hover:bg-[var(--mrd-surface-subtle)]'
                      }`}
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                              AVATAR_TONES[cust.avatarTone]
                            }`}
                          >
                            {cust.initials}
                          </span>
                          <div>
                            <div className="font-semibold text-[var(--mrd-text)]">{cust.name}</div>
                            <div className="text-[10.5px] text-[var(--mrd-text-muted)]">
                              {cust.sector}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-0.5 text-[10.5px] font-semibold capitalize text-[var(--mrd-text-secondary)]">
                          {cust.tier}
                        </span>
                        <span className="font-mono-tabular ml-2 text-[11px] text-[var(--mrd-text-muted)]">
                          {cust.primaryPort}
                        </span>
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-right font-bold text-[var(--mrd-text)]">
                        {cust.shipmentsCount}
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-right text-[var(--mrd-text-secondary)]">
                        {cust.monthlyTeu.toLocaleString('en-US')}
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-right font-semibold text-[var(--mrd-text)]">
                        ${cust.revenueUsd.toLocaleString('en-US')}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {cust.trendPct >= 0 ? (
                            <TrendingUp className="h-3.5 w-3.5 text-[var(--mrd-emerald)]" />
                          ) : (
                            <TrendingDown className="h-3.5 w-3.5 text-[var(--mrd-crimson)]" />
                          )}
                          <span
                            className={`font-mono-tabular font-semibold ${
                              cust.trendPct >= 0
                                ? 'text-[var(--mrd-emerald)]'
                                : 'text-[var(--mrd-crimson)]'
                            }`}
                          >
                            {cust.trendPct >= 0 ? `+${cust.trendPct}%` : `${cust.trendPct}%`}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Customer Activity + Booking Heatmap Card (4 cols) */}
        <div className="xl:col-span-4">
          <CustomerActivityCard />
        </div>
      </div>
    </div>
  );
};
