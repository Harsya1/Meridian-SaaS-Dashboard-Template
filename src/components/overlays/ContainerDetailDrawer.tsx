import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Box,
  Download,
  ExternalLink,
  ShieldCheck,
  Snowflake,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useOperations } from '../../context/OperationsContext';
import { EquipmentTypeAsset } from '../icons/MaritimeAssets';
import { VoyageStepper } from '../ops/VoyageStepper';
import {
  buildReeferTelemetryHistory,
  downloadBillOfLadingPdf,
} from '../../lib/exportUtils';
import type { ContainerStatus } from '../../types/maritime';

export const ContainerDetailDrawer: React.FC = () => {
  const {
    inspectedContainerId,
    closeContainerDrawer,
    containers,
    vessels,
    prefs,
    updateContainerStatus,
    resolveReeferAlert,
    setSelectedBay,
    setSelectedDeckSlotCode,
    setActiveNav,
    selectVessel,
  } = useOperations();

  const container = useMemo(
    () => containers.find((c) => c.id === inspectedContainerId) ?? null,
    [containers, inspectedContainerId],
  );

  const vessel = useMemo(
    () =>
      container
        ? vessels.find((v) => v.id === container.vesselId) ?? vessels[0]
        : vessels[0],
    [container, vessels],
  );

  const telemetry = useMemo(
    () => (container && container.type === '40RF' ? buildReeferTelemetryHistory(container) : []),
    [container],
  );

  const isDark = prefs.theme === 'dark';

  const qrPayload = useMemo(() => {
    if (!container) return '';
    return JSON.stringify({
      carrier: 'MERIDIAN',
      bl: container.bookingRef,
      iso: container.id,
      vessel: vessel.imo,
      slot: `B${container.bay}-${container.slotCode}`,
      route: `${container.originPort}-${container.destinationPort}`,
      status: container.status,
    });
  }, [container, vessel.imo]);

  return (
    <AnimatePresence>
      {container && (
        <motion.div
          key="container-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
          onClick={closeContainerDrawer}
        >
          <motion.aside
            key="container-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            data-testid="container-detail-drawer"
            className="flex h-full w-full max-w-[490px] flex-col border-l border-[var(--mrd-border)] bg-[var(--mrd-surface)] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[var(--mrd-border)] px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <EquipmentTypeAsset type={container.type} size={24} />
                  <span className="font-mono-tabular rounded-md bg-[#0F172A] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#4B7BF5] dark:text-[#0A0F1A]">
                    {container.type}
                  </span>
                  <span className="font-mono-tabular text-[11px] font-semibold text-[var(--mrd-text-muted)]">
                    B/L {container.bookingRef} · Bay {container.bay}-{container.slotCode}
                  </span>
                </div>
                <h2 className="font-mono-tabular mt-1.5 text-[18px] font-bold text-[var(--mrd-text)]">
                  {container.id}
                </h2>
                <p className="text-[12px] text-[var(--mrd-text-secondary)]">
                  {container.customerName} · {container.cargoDescription}
                </p>
              </div>
              <button
                type="button"
                onClick={closeContainerDrawer}
                aria-label="Close container detail drawer"
                className="rounded-lg p-1.5 text-[var(--mrd-text-muted)] transition hover:bg-[var(--mrd-surface-subtle)] hover:text-[var(--mrd-text)]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Primary Actions Bar */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="download-bl-pdf"
                  onClick={() => {
                    downloadBillOfLadingPdf(container, vessel);
                    toast.success(`Downloaded Official B/L PDF (${container.id})`);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D63ED] px-3 py-2 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] dark:bg-[#4B7BF5] dark:text-[#0A0F1A]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download B/L PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    selectVessel(container.vesselId);
                    setSelectedBay(container.bay);
                    setSelectedDeckSlotCode(container.slotCode);
                    closeContainerDrawer();
                    setActiveNav('deck');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-3 py-2 text-[12px] font-semibold text-[var(--mrd-text)] transition hover:border-[var(--mrd-accent)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Inspect Bay {container.bay}-{container.slotCode}</span>
                </button>
              </div>

              {/* 5-Step Voyage Stepper */}
              <div className="rounded-2xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] p-4">
                <div className="mb-3 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--mrd-text)]">{vessel.name}</span>
                  <span className="font-mono-tabular text-[var(--mrd-text-muted)]">
                    ETA {container.etaLabel}
                  </span>
                </div>
                <VoyageStepper
                  stage={container.stage}
                  alertMode={container.status === 'excursion'}
                  tone={container.status === 'delivered' ? 'emerald' : 'cobalt'}
                />
                <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-[var(--mrd-border)] pt-3 text-[11.5px]">
                  <div>
                    <div className="text-[9.5px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                      Origin Terminal
                    </div>
                    <div className="font-semibold text-[var(--mrd-text)]">
                      {container.originPort} · {container.originCity}
                    </div>
                    <div className="text-[10.5px] text-[var(--mrd-text-muted)]">
                      {container.originTerminal}
                    </div>
                  </div>
                  <div className="border-l border-[var(--mrd-border)] pl-3">
                    <div className="text-[9.5px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                      Destination Terminal
                    </div>
                    <div className="font-semibold text-[var(--mrd-text)]">
                      {container.destinationPort} · {container.destinationCity}
                    </div>
                    <div className="text-[10.5px] text-[var(--mrd-text-muted)]">
                      {container.destinationTerminal}
                    </div>
                  </div>
                </div>
              </div>

              {/* 24-Hour Reefer Telemetry Sparkline OR Dry/DG Spec Card */}
              {container.type === '40RF' ? (
                <div className="rounded-2xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Snowflake className="h-4 w-4 text-sky-500" />
                      <span className="text-[12px] font-bold text-[var(--mrd-text)]">
                        24h Cold-Chain Telemetry Log
                      </span>
                    </div>
                    <span
                      className={`font-mono-tabular rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                        container.status === 'excursion'
                          ? 'bg-[var(--mrd-crimson-soft)] text-[var(--mrd-crimson)]'
                          : 'bg-[var(--mrd-emerald-soft)] text-[var(--mrd-emerald)]'
                      }`}
                    >
                      {(container.tempCurrentC ?? container.tempSetpointC ?? -18).toFixed(1)}°C / Set{' '}
                      {(container.tempSetpointC ?? -18).toFixed(1)}°C
                    </span>
                  </div>

                  <div className="mt-3 h-[145px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={telemetry} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="reeferTempGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop
                              offset="5%"
                              stopColor={container.status === 'excursion' ? '#F43F5E' : '#0EA5E9'}
                              stopOpacity={0.32}
                            />
                            <stop
                              offset="95%"
                              stopColor={container.status === 'excursion' ? '#F43F5E' : '#0EA5E9'}
                              stopOpacity={0.02}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke={isDark ? '#1E293B' : '#E2E8F0'}
                        />
                        <XAxis
                          dataKey="timeLabel"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 9.5, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v: number) => `${v}°`}
                          tick={{ fontSize: 9.5, fill: '#64748B', fontFamily: 'JetBrains Mono' }}
                          domain={['dataMin - 1.5', 'dataMax + 1.5']}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const pt = payload[0].payload as (typeof telemetry)[number];
                            return (
                              <div className="rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-[11px] text-white shadow-lg">
                                <div className="font-mono-tabular font-bold">{pt.timeLabel}</div>
                                <div className="font-mono-tabular text-sky-300">
                                  Temp: {pt.tempC.toFixed(1)}°C (Set {pt.setpointC.toFixed(1)}°C)
                                </div>
                                <div className="font-mono-tabular text-slate-300">
                                  Humidity: {pt.humidityPct}% RH
                                </div>
                              </div>
                            );
                          }}
                        />
                        <ReferenceLine
                          y={container.tempSetpointC ?? -18}
                          stroke="#10B981"
                          strokeDasharray="4 4"
                          strokeWidth={1.5}
                        />
                        <Area
                          type="monotone"
                          dataKey="tempC"
                          baseValue="dataMin"
                          stroke={container.status === 'excursion' ? '#F43F5E' : '#0EA5E9'}
                          strokeWidth={2.2}
                          fill="url(#reeferTempGrad)"
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  {container.status === 'excursion' && (
                    <button
                      type="button"
                      onClick={() =>
                        resolveReeferAlert(
                          'alert-reefer-c01',
                          'Resolved via Container Telemetry Drawer',
                        )
                      }
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-rose-700"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Acknowledge &amp; Resolve Excursion (Cookie)</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--mrd-accent-soft)] text-[var(--mrd-accent)]">
                    <Box className="h-5 w-5" />
                  </span>
                  <div className="text-[12px]">
                    <div className="font-semibold text-[var(--mrd-text)]">
                      Verified Gross Mass: {container.weightMt.toFixed(1)} MT
                    </div>
                    <div className="text-[11px] text-[var(--mrd-text-muted)]">
                      {container.imdgClass
                        ? `Hazardous Cargo Class: ${container.imdgClass} · Segregated Stowage`
                        : 'Ambient ISO Dry Container · High-Security Bolt Seal Intact'}
                    </div>
                  </div>
                </div>
              )}

              {/* Inline Cookie Status Editor */}
              <div className="rounded-2xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] p-4">
                <label className="block text-[11px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                  Operational Status (Persists to mrd_mutations Cookie)
                </label>
                <select
                  aria-label="Update container status"
                  value={container.status}
                  onChange={(e) =>
                    updateContainerStatus(container.id, e.target.value as ContainerStatus)
                  }
                  className="mt-2 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3 py-2 text-[12.5px] font-semibold text-[var(--mrd-text)] outline-none focus:border-[var(--mrd-accent)]"
                >
                  <option value="loaded">Loaded OK</option>
                  <option value="reserved">Reserved</option>
                  <option value="in_transit">In Transit</option>
                  <option value="pending_customs">Pending Customs</option>
                  <option value="excursion">Excursion Alert</option>
                  <option value="delivered">Delivered</option>
                </select>
              </div>

              {/* Electronic B/L Terminal Gate-In QR Verification */}
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[12px] font-bold text-[var(--mrd-text)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--mrd-emerald)]" />
                    <span>Terminal Gate-In e-B/L Pass</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--mrd-text-muted)]">
                    Scan QR code at {container.destinationTerminal} customs gate for verified ISO
                    6346 release.
                  </p>
                  <div className="font-mono-tabular mt-2 text-[10.5px] font-semibold text-[var(--mrd-text-secondary)]">
                    {container.id} · {container.bookingRef}
                  </div>
                </div>
                <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
                  <QRCodeSVG value={qrPayload} size={86} level="M" fgColor="#0F172A" />
                </div>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
