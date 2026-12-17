import React from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { useOperations } from '../../context/OperationsContext';
import { SatelliteMaritimeMap } from '../map/SatelliteMaritimeMap';
import { VoyageStepper } from '../ops/VoyageStepper';
import { ShipDeckSlotGrid } from '../ops/ShipDeckSlotGrid';
import { ThroughputCurveChart } from '../charts/ThroughputCurveChart';
import { CustomerActivityCard } from '../ops/CustomerActivityCard';
import { SegmentedArcGauge } from '../charts/SegmentedArcGauge';
import { CountUp } from '../fx/CountUp';
import { DecryptedText } from '../fx/DecryptedText';
import { SpotlightCard } from '../fx/SpotlightCard';

export const HybridWorkspace: React.FC = () => {
  const {
    layout,
    setHybridSplitPct,
    selectedVessel,
    vessels,
    unresolvedAlertCount,
    setLayoutMode,
    setActiveNav,
  } = useOperations();

  const underwayCount = vessels.filter(
    (v) => v.status !== 'at_berth' && v.status !== 'empty_loading',
  ).length;
  const loadingCount = vessels.filter((v) => v.status === 'empty_loading').length;
  const atBerthCount = vessels.length - underwayCount - loadingCount;
  const totalLoadedTeu = vessels.reduce((s, v) => s + v.teuLoaded, 0);
  const totalCapTeu = vessels.reduce((s, v) => s + v.teuCapacity, 0);
  const utilizationPct = ((totalLoadedTeu / totalCapTeu) * 100).toFixed(1);
  const selectedTeuPct = ((selectedVessel.teuLoaded / selectedVessel.teuCapacity) * 100).toFixed(1);

  const statusPill =
    selectedVessel.status === 'reefer_alert'
      ? {
          label: 'Reefer Alert',
          cls: 'border-[var(--mrd-crimson-border)] bg-[var(--mrd-crimson-soft)] text-[var(--mrd-crimson)]',
          dot: 'bg-rose-500',
        }
      : selectedVessel.status === 'delayed'
        ? {
            label: 'Weather Delay',
            cls: 'border-[var(--mrd-amber-border)] bg-[var(--mrd-amber-soft)] text-[var(--mrd-amber)]',
            dot: 'bg-amber-500',
          }
        : selectedVessel.status === 'empty_loading'
          ? {
              label: selectedVessel.autoLoadingProgress
                ? `Auto-Loading ${selectedVessel.autoLoadingProgress.loaded}/${selectedVessel.autoLoadingProgress.target}`
                : 'Auto-Loading',
              cls: 'border-sky-400/60 bg-sky-500/15 text-sky-600 dark:text-sky-300',
              dot: 'bg-sky-500 animate-pulse',
            }
          : selectedVessel.status === 'at_berth'
          ? {
              label: 'At Berth',
              cls: 'border-[var(--mrd-accent-border)] bg-[var(--mrd-accent-soft)] text-[var(--mrd-accent)]',
              dot: 'bg-[#2563EB]',
            }
          : {
              label: 'On Time',
              cls: 'border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] text-[var(--mrd-emerald)]',
              dot: 'bg-emerald-500',
            };

  return (
    <div className="h-full w-full overflow-hidden">
      <Group
        orientation="vertical"
        defaultLayout={{
          'hybrid-top': layout.hybridSplitPct,
          'hybrid-bottom': 100 - layout.hybridSplitPct,
        }}
        onLayoutChanged={(nextLayout, meta) => {
          if (meta.isUserInteraction && typeof nextLayout['hybrid-top'] === 'number') {
            setHybridSplitPct(nextLayout['hybrid-top']);
          }
        }}
        className="h-full w-full"
      >
        {/* TOP HERO BAND: Satellite Map (~67%) + Vessel Quick-Inspector (~33%) */}
        <Panel id="hybrid-top" minSize="32%" maxSize="68%">
          <div className="grid h-full grid-cols-1 border-b border-[var(--mrd-border)] lg:grid-cols-12">
            <div className="relative h-full min-h-[260px] lg:col-span-8">
              <SatelliteMaritimeMap variant="hybrid" />
            </div>

            {/* Right Vessel Quick-Inspector */}
            <div className="flex h-full flex-col justify-between overflow-y-auto border-t border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3.5 py-3 lg:col-span-4 lg:border-t-0 lg:border-l">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-[14.5px] font-bold tracking-tight text-[var(--mrd-text)]">
                      {selectedVessel.name}
                    </h2>
                    <p className="font-mono-tabular mt-0.5 text-[10.5px] text-[var(--mrd-text-muted)]">
                      <DecryptedText text={selectedVessel.imo} /> · {selectedVessel.originPort} →{' '}
                      {selectedVessel.destinationPort} · ETA {selectedVessel.etaLabel.replace(', 2026', '')}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${statusPill.cls}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${statusPill.dot}`} />
                    {statusPill.label}
                  </span>
                </div>

                {/* 5-Step Voyage Stepper */}
                <div className="mt-2.5">
                  <VoyageStepper
                    stage={selectedVessel.currentStage}
                    alertMode={selectedVessel.status === 'reefer_alert'}
                    tone="cobalt"
                    compact
                  />
                </div>

                {/* 4 Telemetry Mini-Cards (single-line labels so 1280x800 never clips Deck Quick View) */}
                <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                  <div className="rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-1.5">
                    <div className="truncate text-[9.5px] font-medium text-[var(--mrd-text-muted)]">
                      Speed SOG
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-[12px] font-bold text-[var(--mrd-text)]">
                      {selectedVessel.sogKnots.toFixed(1)} kn
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-1.5">
                    <div className="truncate text-[9.5px] font-medium text-[var(--mrd-text-muted)]">
                      TEU Load
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-[12px] font-bold text-[var(--mrd-text)]">
                      {selectedTeuPct}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-1.5">
                    <div className="truncate text-[9.5px] font-medium text-[var(--mrd-text-muted)]">
                      CII Grade
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-[12px] font-bold text-[var(--mrd-emerald)]">
                      Grade {selectedVessel.ciiGrade}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-1.5">
                    <div className="truncate text-[9.5px] font-medium text-[var(--mrd-text-muted)]">
                      Reefers OK
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-[12px] font-bold text-[var(--mrd-accent)]">
                      {selectedVessel.reefersOk} / {selectedVessel.reefersTotal}
                    </div>
                  </div>
                </div>
              </div>

              {/* Compact Bay 24 Ship Deck Quick-View */}
              <div className="mt-2">
                <ShipDeckSlotGrid compact />
              </div>
            </div>
          </div>
        </Panel>

        {/* Centered Horizontal Resize Pill Handle */}
        <Separator className="group relative flex h-3 items-center justify-center bg-[var(--mrd-canvas)] transition hover:bg-[var(--mrd-accent-soft)] focus:outline-none">
          <div className="h-1 w-9 rounded-full bg-slate-300 transition group-hover:bg-[var(--mrd-accent)] dark:bg-slate-700" />
        </Separator>

        {/* BOTTOM ANALYTICS DECK: 5 KPI Cards + 3 Analytics Modules */}
        <Panel id="hybrid-bottom" minSize="32%">
          <div className="flex h-full flex-col gap-3.5 overflow-y-auto bg-[var(--mrd-canvas)] p-4 pt-2">
            {/* Row 1: 5-Column KPI Strip with SpotlightCard & CountUp */}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              <SpotlightCard className="mrd-card px-3.5 py-3">
                <div className="text-[11px] font-medium text-[var(--mrd-text-muted)]">
                  Active Fleet
                </div>
                <div className="font-mono-tabular mt-1 text-[21px] font-bold text-[var(--mrd-text)]">
                  <CountUp value={vessels.length} /> / {vessels.length}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[var(--mrd-emerald)]">
                  {underwayCount} Underway · {atBerthCount} Berth
                  {loadingCount > 0 ? ` · ${loadingCount} Loading` : ''}
                </div>
              </SpotlightCard>

              <SpotlightCard
                onClick={() => setActiveNav('customers')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActiveNav('customers');
                }}
                className="mrd-card cursor-pointer border-[1.5px] border-[#2563EB] px-3.5 py-3 text-left transition hover:shadow-md dark:border-[#4B7BF5]"
              >
                <div className="text-[11px] font-semibold text-[var(--mrd-accent)]">
                  Active Customers
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <CountUp
                    value={428}
                    className="text-[21px] font-bold text-[var(--mrd-text)]"
                  />
                  <span className="font-mono-tabular rounded-md border border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--mrd-emerald)]">
                    +6.4%
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[var(--mrd-text-muted)]">
                  142 Enterprise · 186 Forwarders
                </div>
              </SpotlightCard>

              <SpotlightCard className="mrd-card px-3.5 py-3">
                <div className="text-[11px] font-medium text-[var(--mrd-text-muted)]">
                  TEU Slot Utilization
                </div>
                <div className="mt-1 text-[21px] font-bold text-[var(--mrd-text)]">
                  <CountUp value={Number(utilizationPct)} decimals={1} suffix="%" />
                </div>
                <div className="font-mono-tabular mt-0.5 text-[11px] text-[var(--mrd-text-muted)]">
                  <CountUp value={totalLoadedTeu} /> / {totalCapTeu.toLocaleString('en-US')} TEU
                </div>
              </SpotlightCard>

              <SpotlightCard className="mrd-card px-3.5 py-3">
                <div className="text-[11px] font-medium text-[var(--mrd-text-muted)]">
                  Schedule Reliability
                </div>
                <div className="mt-1 text-[21px] font-bold text-[var(--mrd-text)]">
                  <CountUp value={94.2} decimals={1} suffix="%" />
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[var(--mrd-emerald)]">
                  +1.8% vs 30d target
                </div>
              </SpotlightCard>

              <SpotlightCard
                spotlightColor="rgba(244, 63, 94, 0.16)"
                onClick={() => setActiveNav('reefer')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActiveNav('reefer');
                }}
                className="mrd-card col-span-2 cursor-pointer px-3.5 py-3 text-left transition hover:border-[var(--mrd-crimson-border)] md:col-span-1"
              >
                <div className="text-[11px] font-medium text-[var(--mrd-text-muted)]">
                  Reefer Cold-Chain
                </div>
                <div
                  className={`font-mono-tabular mt-1 text-[21px] font-bold ${
                    unresolvedAlertCount > 0
                      ? 'text-[var(--mrd-crimson)]'
                      : 'text-[var(--mrd-emerald)]'
                  }`}
                >
                  {unresolvedAlertCount > 0
                    ? `${unresolvedAlertCount} Alert`
                    : 'All Nominal'}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--mrd-text-muted)]">
                  {unresolvedAlertCount > 0 ? '11 / 12 units nominal' : '12 / 12 units nominal'}
                </div>
              </SpotlightCard>
            </div>

            {/* Row 2: 3-Col Analytics Grid (5 / 4 / 3 cols) */}
            <div className="grid flex-1 grid-cols-1 gap-3.5 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <ThroughputCurveChart onExpand={() => setLayoutMode('bento')} />
              </div>
              <div className="lg:col-span-4">
                <CustomerActivityCard onExpand={() => setActiveNav('customers')} />
              </div>
              <div className="lg:col-span-3">
                <SegmentedArcGauge onExpand={() => setLayoutMode('bento')} />
              </div>
            </div>
          </div>
        </Panel>
      </Group>
    </div>
  );
};
