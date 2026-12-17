import React from 'react';
import { Anchor, ArrowUpRight, Clock, Gauge } from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';

export const PortsView: React.FC = () => {
  const { ports, vessels, focusPort, setActiveNav, setLayoutMode } = useOperations();

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-[var(--mrd-canvas)] p-5">
      <div>
        <h1 className="flex items-center gap-2 text-[18px] font-bold tracking-tight text-[var(--mrd-text)]">
          <Anchor className="h-5 w-5 text-[var(--mrd-accent)]" />
          <span>Global Ports &amp; Terminal Berth Schedule</span>
        </h1>
        <p className="mt-0.5 text-[11.5px] text-[var(--mrd-text-muted)]">
          9 maritime hubs across Asia–Europe, Intra-Asia &amp; Middle East corridors · Click any
          terminal to fly the Satellite Map
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ports.map((port) => {
          const callingVessels = vessels.filter(
            (v) => v.originPort === port.code || v.destinationPort === port.code,
          );
          const congestionCls =
            port.congestionLevel === 'high'
              ? 'border-[var(--mrd-crimson-border)] bg-[var(--mrd-crimson-soft)] text-[var(--mrd-crimson)]'
              : port.congestionLevel === 'moderate'
                ? 'border-[var(--mrd-amber-border)] bg-[var(--mrd-amber-soft)] text-[var(--mrd-amber)]'
                : 'border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] text-[var(--mrd-emerald)]';

          return (
            <div key={port.code} className="mrd-card flex flex-col justify-between p-4.5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular rounded-lg bg-[#0F172A] px-2 py-0.5 text-[11px] font-bold text-white dark:bg-[#4B7BF5] dark:text-[#0A0F1A]">
                        {port.code}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--mrd-text-muted)]">
                        {port.region}
                      </span>
                    </div>
                    <h2 className="mt-2 text-[15px] font-bold text-[var(--mrd-text)]">
                      {port.name}
                    </h2>
                    <p className="text-[11.5px] text-[var(--mrd-text-secondary)]">
                      {port.terminal} · {port.country}
                    </p>
                  </div>

                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold capitalize ${congestionCls}`}
                  >
                    {port.congestionLevel}
                  </span>
                </div>

                {/* Berth Utilization Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--mrd-text-muted)]">Berth Utilization</span>
                    <span className="font-mono-tabular font-bold text-[var(--mrd-text)]">
                      {port.berthUtilization}%
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        port.berthUtilization >= 90
                          ? 'bg-rose-500'
                          : port.berthUtilization >= 84
                            ? 'bg-amber-500'
                            : 'bg-[#2563EB] dark:bg-[#4B7BF5]'
                      }`}
                      style={{ width: `${port.berthUtilization}%` }}
                    />
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] p-2">
                    <Gauge className="mx-auto h-3.5 w-3.5 text-[var(--mrd-accent)]" />
                    <div className="font-mono-tabular mt-1 text-[12px] font-bold text-[var(--mrd-text)]">
                      {port.cranesActive}/{port.cranesTotal}
                    </div>
                    <div className="text-[9.5px] text-[var(--mrd-text-muted)]">STS Cranes</div>
                  </div>
                  <div className="rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] p-2">
                    <Anchor className="mx-auto h-3.5 w-3.5 text-emerald-500" />
                    <div className="font-mono-tabular mt-1 text-[12px] font-bold text-[var(--mrd-text)]">
                      {port.vesselsAtBerth}
                    </div>
                    <div className="text-[9.5px] text-[var(--mrd-text-muted)]">At Berth</div>
                  </div>
                  <div className="rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] p-2">
                    <Clock className="mx-auto h-3.5 w-3.5 text-amber-500" />
                    <div className="font-mono-tabular mt-1 text-[12px] font-bold text-[var(--mrd-text)]">
                      {port.avgDwellHours}h
                    </div>
                    <div className="text-[9.5px] text-[var(--mrd-text-muted)]">Avg Dwell</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--mrd-border)] pt-3">
                <span className="font-mono-tabular text-[11px] text-[var(--mrd-text-muted)]">
                  {callingVessels.length} MERIDIAN calls
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('operations');
                    setLayoutMode('split');
                    window.setTimeout(() => focusPort(port.code), 80);
                  }}
                  className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--mrd-accent)] hover:underline"
                >
                  <span>Fly Satellite Map</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
