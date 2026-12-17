import React from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw, Snowflake, Thermometer } from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';
import { StarBorder } from '../fx/StarBorder';

export const ReeferView: React.FC = () => {
  const {
    containers,
    reeferAlerts,
    resolveReeferAlert,
    reopenReeferAlert,
    setActiveNav,
    setSelectedBay,
    setSelectedDeckSlotCode,
    openContainerDrawer,
  } = useOperations();

  const reeferUnits = containers.filter((c) => c.type === '40RF');

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-[var(--mrd-canvas)] p-5">
      <div>
        <h1 className="flex items-center gap-2 text-[18px] font-bold tracking-tight text-[var(--mrd-text)]">
          <Snowflake className="h-5 w-5 text-sky-500" />
          <span>Cold-Chain Reefer Telemetry &amp; Alerts</span>
        </h1>
        <p className="mt-0.5 text-[11.5px] text-[var(--mrd-text-muted)]">
          Live IoT container temperature monitoring · Alert acknowledgments persist in{' '}
          <code className="font-mono-tabular">mrd_alerts</code> cookie
        </p>
      </div>

      {/* Excursion Alerts Panel with StarBorder Crimson Orbit on active alerts */}
      <div className="space-y-3">
        {reeferAlerts.map((alert) => (
          <StarBorder key={alert.id} tone="crimson" active={!alert.resolved}>
            <div
              className={`mrd-card flex flex-wrap items-center justify-between gap-4 border-[1.5px] p-4.5 ${
                alert.resolved
                  ? 'border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)]'
                  : 'border-transparent bg-[var(--mrd-crimson-soft)]'
              }`}
            >
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  alert.resolved
                    ? 'bg-emerald-500/20 text-[var(--mrd-emerald)]'
                    : 'bg-rose-500/20 text-[var(--mrd-crimson)]'
                }`}
              >
                {alert.resolved ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <AlertTriangle className="h-5 w-5" />
                )}
              </span>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular text-[14px] font-bold text-[var(--mrd-text)]">
                    {alert.containerId} ({alert.shortCode})
                  </span>
                  <span className="font-mono-tabular rounded-md bg-[var(--mrd-surface)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--mrd-text-secondary)]">
                    {alert.vesselName} · {alert.baySlot}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      alert.resolved
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {alert.resolved ? 'Resolved (Cookie)' : `+${alert.driftC.toFixed(1)}°C Excursion`}
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[var(--mrd-text-secondary)]">
                  <strong>{alert.customerName}</strong> — {alert.cargo} · {alert.route} · Setpoint{' '}
                  <span className="font-mono-tabular font-semibold">{alert.setpointC.toFixed(1)}°C</span>{' '}
                  vs Reading{' '}
                  <span className="font-mono-tabular font-bold">
                    {(alert.resolved ? alert.setpointC : alert.currentC).toFixed(1)}°C
                  </span>
                </p>
                {alert.note && (
                  <p className="mt-1 text-[11px] font-medium text-[var(--mrd-emerald)]">
                    Note: {alert.note}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openContainerDrawer(alert.containerId)}
                className="rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3 py-2 text-[11.5px] font-semibold text-[var(--mrd-text)] hover:border-[var(--mrd-accent)]"
              >
                24h Telemetry &amp; B/L
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedBay(24);
                  setSelectedDeckSlotCode('C01');
                  setActiveNav('deck');
                }}
                className="rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3 py-2 text-[11.5px] font-semibold text-[var(--mrd-text)] hover:border-[var(--mrd-accent)]"
              >
                Inspect Bay 24-C01
              </button>

              {alert.resolved ? (
                <button
                  type="button"
                  onClick={() => reopenReeferAlert(alert.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--mrd-amber-border)] bg-[var(--mrd-surface)] px-3 py-2 text-[11.5px] font-semibold text-[var(--mrd-amber)] hover:brightness-95"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reopen Alert</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    resolveReeferAlert(
                      alert.id,
                      'Remote compressor defrost cleared; unit returning to -18.0°C setpoint.',
                    )
                  }
                  className="rounded-xl bg-rose-600 px-3.5 py-2 text-[11.5px] font-semibold text-white shadow-sm hover:bg-rose-700"
                >
                  Acknowledge &amp; Resolve
                </button>
              )}
            </div>
          </div>
          </StarBorder>
        ))}
      </div>

      {/* All Fleet 40RF Reefer Units Table */}
      <div className="mrd-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--mrd-border)] px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-[13.5px] font-bold text-[var(--mrd-text)]">
            <Thermometer className="h-4 w-4 text-sky-500" />
            <span>Active 40RF Reefer Units ({reeferUnits.length})</span>
          </h2>
          <span className="font-mono-tabular text-[11px] text-[var(--mrd-text-muted)]">
            Telemetry poll · 15s satellite telemetry link
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-[12px]">
            <thead>
              <tr className="border-b border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] text-[10px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                <th className="px-5 py-2.5">Container ISO</th>
                <th className="px-4 py-2.5">Vessel &amp; Bay</th>
                <th className="px-4 py-2.5">Shipper &amp; Cargo</th>
                <th className="px-4 py-2.5 text-right">Setpoint</th>
                <th className="px-4 py-2.5 text-right">Live Temp</th>
                <th className="px-4 py-2.5 text-right">Humidity</th>
                <th className="px-5 py-2.5 text-right">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--mrd-border)]">
              {reeferUnits.map((unit) => {
                const isExc = unit.status === 'excursion';
                return (
                  <tr
                    key={unit.id}
                    className={
                      isExc
                        ? 'bg-[#FEF2F2] dark:bg-[#24131D]'
                        : 'hover:bg-[var(--mrd-surface-subtle)]'
                    }
                  >
                    <td className="font-mono-tabular px-5 py-3 font-bold text-[var(--mrd-text)]">
                      <button
                        type="button"
                        onClick={() => openContainerDrawer(unit.id)}
                        className="underline-offset-2 hover:text-[var(--mrd-accent)] hover:underline"
                      >
                        {unit.id}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--mrd-text)]">{unit.vesselName}</div>
                      <div className="font-mono-tabular text-[10.5px] text-[var(--mrd-text-muted)]">
                        Bay {unit.bay}-{unit.slotCode}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--mrd-text)]">{unit.customerName}</div>
                      <div className="text-[11px] text-[var(--mrd-text-muted)]">
                        {unit.cargoDescription}
                      </div>
                    </td>
                    <td className="font-mono-tabular px-4 py-3 text-right text-[var(--mrd-text-secondary)]">
                      {(unit.tempSetpointC ?? -18).toFixed(1)}°C
                    </td>
                    <td
                      className={`font-mono-tabular px-4 py-3 text-right font-bold ${
                        isExc ? 'text-[var(--mrd-crimson)]' : 'text-[var(--mrd-emerald)]'
                      }`}
                    >
                      {(unit.tempCurrentC ?? unit.tempSetpointC ?? -18).toFixed(1)}°C
                    </td>
                    <td className="font-mono-tabular px-4 py-3 text-right text-[var(--mrd-text-secondary)]">
                      {unit.humidityPct ?? 65}% RH
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${
                          isExc
                            ? 'border-[var(--mrd-crimson-border)] bg-[var(--mrd-crimson-soft)] text-[var(--mrd-crimson)]'
                            : 'border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] text-[var(--mrd-emerald)]'
                        }`}
                      >
                        {isExc ? 'Excursion' : 'Nominal'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
