import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Anchor,
  Box,
  Building2,
  Cookie,
  Diamond,
  LayoutGrid,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Snowflake,
  Sun,
} from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';
import { runCircularThemeTransition } from '../../lib/themeTransition';
import { MeridianLogoMark } from '../icons/MaritimeAssets';
import { Magnet } from '../fx/Magnet';
import { HybridWorkspace } from './HybridWorkspace';
import { SplitTrackingWorkspace } from './SplitTrackingWorkspace';
import { BentoWorkspace } from './BentoWorkspace';
import { ShipDeckSlotGrid } from '../ops/ShipDeckSlotGrid';
import { ContainersView } from '../views/ContainersView';
import { CustomersView } from '../views/CustomersView';
import { PortsView } from '../views/PortsView';
import { ReeferView } from '../views/ReeferView';
import { Toaster } from 'sonner';
import { CommandPalette } from '../overlays/CommandPalette';
import { BookContainerModal } from '../overlays/BookContainerModal';
import { ContainerDetailDrawer } from '../overlays/ContainerDetailDrawer';
import { CookieStorageInspector } from '../ops/CookieStorageInspector';
import type { BentoWidgetId, LayoutMode, NavSection } from '../../types/maritime';

const BENTO_WIDGET_LABELS: Array<{ id: BentoWidgetId; label: string; dot: string }> = [
  { id: 'shipments_customers', label: 'Shipments & Customers', dot: 'bg-[#2563EB]' },
  { id: 'avg_transit', label: 'Avg Transit Curve', dot: 'bg-[#2563EB]' },
  { id: 'top_cargo', label: 'Top Cargo Hatched Bars', dot: 'bg-[#2563EB]' },
  { id: 'top_shippers', label: 'Top Shippers List', dot: 'bg-[#2563EB]' },
  { id: 'port_heatmap', label: 'Port Busy Heatmap', dot: 'bg-[#2563EB]' },
  { id: 'cookie_inspector', label: 'Cookie State Inspector', dot: 'bg-emerald-500' },
];

export const AppShell: React.FC = () => {
  const {
    prefs,
    layout,
    vessels,
    selectedVessel,
    containers,
    unresolvedAlertCount,
    cookieStats,
    toggleTheme,
    cycleAisSpeed,
    selectVessel,
    setLayoutMode,
    setActiveNav,
    toggleSidebar,
    toggleBentoWidget,
    setCommandPaletteOpen,
    setCookieInspectorOpen,
    setBookModalOpen,
  } = useOperations();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isCollapsed = layout.sidebarCollapsed;
  const pinnedVessels = vessels.filter((v) => v.pinned);
  const totalKb = (cookieStats.totalBytes / 1024).toFixed(2);
  const totalPct = Math.min(100, Math.round((cookieStats.totalBytes / 4096) * 100));

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    badgeTone?: 'cobalt' | 'neutral' | 'crimson';
  }> = [
    {
      id: 'operations',
      label: 'Operations',
      icon: <Diamond className="h-4 w-4" />,
      badge: vessels.length,
      badgeTone: 'cobalt',
    },
    {
      id: 'containers',
      label: 'Containers & B/L',
      icon: <Box className="h-4 w-4" />,
      badge: containers.length,
      badgeTone: 'neutral',
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: <Building2 className="h-4 w-4" />,
      badge: 428,
      badgeTone: 'neutral',
    },
    {
      id: 'deck',
      label: 'Ship Deck Grid',
      icon: <LayoutGrid className="h-4 w-4" />,
    },
    {
      id: 'ports',
      label: 'Ports & Schedule',
      icon: <Anchor className="h-4 w-4" />,
      badge: 9,
      badgeTone: 'neutral',
    },
    {
      id: 'reefer',
      label: 'Cold-Chain Reefer',
      icon: <Snowflake className="h-4 w-4 text-sky-500" />,
      badge: unresolvedAlertCount > 0 ? unresolvedAlertCount : undefined,
      badgeTone: 'crimson',
    },
  ];

  const pageTitle =
    layout.activeNav === 'operations'
      ? layout.layoutMode === 'split'
        ? 'MERIDIAN / Live Tracking'
        : layout.layoutMode === 'bento'
          ? 'Analytics & Customers'
          : 'Operations'
      : layout.activeNav === 'containers'
        ? 'Containers & B/L'
        : layout.activeNav === 'customers'
          ? 'Corporate Customers'
          : layout.activeNav === 'deck'
            ? 'Ship Deck Grid'
            : layout.activeNav === 'ports'
              ? 'Ports & Schedule'
              : 'Cold-Chain Reefer';

  const activeBentoCount = BENTO_WIDGET_LABELS.length - layout.hiddenBentoWidgets.length;

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col justify-between bg-[var(--mrd-sidebar)]">
      <div>
        {/* Brand Header */}
        <div
          className={`flex h-[58px] items-center border-b border-[var(--mrd-border)] ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setActiveNav('operations');
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 focus:outline-none"
          >
            <MeridianLogoMark theme={prefs.theme} size={32} className="rounded-lg shadow-xs" />
            {!collapsed && (
              <div className="text-left leading-tight">
                <div className="text-[13.5px] font-bold tracking-wider text-[var(--mrd-text)]">
                  MERIDIAN
                </div>
                <div className="text-[10px] font-medium text-[var(--mrd-text-muted)]">
                  Fleet &amp; Container Ops
                </div>
              </div>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              title="Collapse sidebar to icon rail"
              className="hidden rounded-lg p-1 text-[var(--mrd-text-muted)] transition hover:bg-[var(--mrd-surface)] hover:text-[var(--mrd-text)] lg:flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className={`space-y-1 p-2.5 ${collapsed ? 'flex flex-col items-center' : ''}`}>
          {navItems.map((item) => {
            const active = layout.activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? item.label : undefined}
                onClick={() => {
                  setActiveNav(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`relative flex items-center rounded-xl transition ${
                  collapsed
                    ? 'h-10 w-10 justify-center'
                    : 'w-full justify-between px-3 py-2 text-[12.5px] font-medium'
                } ${
                  active
                    ? 'bg-[var(--mrd-surface)] font-semibold text-[var(--mrd-text)] shadow-xs ring-1 ring-[var(--mrd-border)] dark:bg-[#152238] dark:ring-[#24324A]'
                    : 'text-[var(--mrd-text-secondary)] hover:bg-[var(--mrd-surface)]/70 hover:text-[var(--mrd-text)]'
                }`}
              >
                {active && !collapsed && (
                  <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-[#2563EB] dark:bg-[#4B7BF5]" />
                )}
                <span className="flex items-center gap-2.5">
                  <span className={active ? 'text-[var(--mrd-accent)]' : ''}>{item.icon}</span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>

                {!collapsed && item.badge !== undefined && (
                  <span
                    className={`font-mono-tabular rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      item.badgeTone === 'crimson'
                        ? 'bg-rose-600 text-white'
                        : item.badgeTone === 'cobalt' && active
                          ? 'bg-[#2563EB] text-white dark:bg-[#4B7BF5] dark:text-[#0A0F1A]'
                          : 'bg-[var(--mrd-canvas)] text-[var(--mrd-text-muted)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}

                {collapsed && item.badgeTone === 'crimson' && item.badge !== undefined && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[var(--mrd-sidebar)]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Contextual Secondary Panel (Pinned Vessels OR Bento Widgets Toggle) */}
        {!collapsed && (
          <div className="mt-2 border-t border-[var(--mrd-border)] px-3 pt-3">
            {layout.activeNav === 'operations' && layout.layoutMode === 'bento' ? (
              <div>
                <div className="mb-2 text-[10.5px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                  Bento Widgets ({activeBentoCount} Active)
                </div>
                <div className="space-y-1.5">
                  {BENTO_WIDGET_LABELS.map((w) => {
                    const enabled = !layout.hiddenBentoWidgets.includes(w.id);
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => toggleBentoWidget(w.id)}
                        className={`flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11.5px] font-medium transition ${
                          enabled
                            ? 'border-[var(--mrd-border)] bg-[var(--mrd-surface)] text-[var(--mrd-text)]'
                            : 'border-transparent bg-transparent text-[var(--mrd-text-muted)] line-through opacity-60 hover:opacity-90'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            enabled ? w.dot : 'bg-slate-400'
                          }`}
                        />
                        <span className="truncate">{w.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-2 text-[10.5px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase">
                  Pinned Vessels
                </div>
                <div className="space-y-2">
                  {pinnedVessels.map((v) => {
                    const isSelected = v.id === selectedVessel.id;
                    const dotColor =
                      v.status === 'reefer_alert'
                        ? 'bg-rose-500'
                        : v.status === 'delayed'
                          ? 'bg-amber-500'
                          : v.status === 'empty_loading'
                            ? 'bg-sky-500 animate-pulse'
                            : 'bg-emerald-500';
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          selectVessel(v.id);
                          setActiveNav('operations');
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full rounded-xl border bg-[var(--mrd-surface)] p-2.5 text-left transition ${
                          isSelected
                            ? 'border-[1.5px] border-[#2563EB] shadow-xs dark:border-[#4B7BF5]'
                            : 'border-[var(--mrd-border)] hover:border-[var(--mrd-border-strong)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
                          <span className="truncate text-[11.5px] font-semibold text-[var(--mrd-text)]">
                            {v.name}
                          </span>
                        </div>
                        <div className="font-mono-tabular mt-1 truncate text-[10px] text-[var(--mrd-text-muted)]">
                          {v.originPort} → {v.destinationPort} ·{' '}
                          {v.status === 'reefer_alert' ? (
                            <span className="font-bold text-[var(--mrd-crimson)]">Reefer!</span>
                          ) : v.status === 'empty_loading' && v.autoLoadingProgress ? (
                            <span className="font-bold text-sky-600 dark:text-sky-400">
                              Auto-Load {v.autoLoadingProgress.loaded}/{v.autoLoadingProgress.target}
                            </span>
                          ) : (
                            <span>{v.sogKnots.toFixed(1)}kn</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Cookie Status Card / Expand Rail Toggle */}
      <div className="border-t border-[var(--mrd-border)] p-2.5">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setCookieInspectorOpen(true)}
              title={`Cookie Store: ${totalKb} KB / 4 KB`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] text-[var(--mrd-accent)] hover:border-[var(--mrd-accent)]"
            >
              <Cookie className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              title="Expand sidebar"
              className="hidden h-9 w-9 items-center justify-center rounded-xl text-[var(--mrd-text-muted)] hover:bg-[var(--mrd-surface)] hover:text-[var(--mrd-text)] lg:flex"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCookieInspectorOpen(true)}
            className="w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] p-3 text-left transition hover:border-[var(--mrd-accent)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--mrd-text)]">
                Local Cookie Store
              </span>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
            <div className="font-mono-tabular mt-0.5 text-[10px] text-[var(--mrd-text-muted)]">
              4 cookies · {totalKb} / 4 KB
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-300 dark:bg-[#4B7BF5]"
                style={{ width: `${Math.max(8, totalPct)}%` }}
              />
            </div>
          </button>
        )}
      </div>
    </div>
  );

  const renderMainContent = () => {
    if (layout.activeNav === 'containers') return <ContainersView />;
    if (layout.activeNav === 'customers') return <CustomersView />;
    if (layout.activeNav === 'deck') return <ShipDeckSlotGrid />;
    if (layout.activeNav === 'ports') return <PortsView />;
    if (layout.activeNav === 'reefer') return <ReeferView />;

    if (layout.layoutMode === 'split') return <SplitTrackingWorkspace />;
    if (layout.layoutMode === 'bento') return <BentoWorkspace />;
    return <HybridWorkspace />;
  };

  const layoutModes: Array<{ id: LayoutMode; label: string }> = [
    { id: 'hybrid', label: 'Hybrid' },
    { id: 'split', label: 'Split' },
    { id: 'bento', label: 'Bento' },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--mrd-canvas)] text-[var(--mrd-text)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[var(--mrd-border)] transition-all duration-200 lg:block ${
          isCollapsed ? 'w-[58px]' : 'w-[220px]'
        }`}
      >
        {renderSidebarContent(isCollapsed)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="h-full w-[240px] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {renderSidebarContent(false)}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Global Topbar (58px) */}
        <header className="flex h-[58px] shrink-0 items-center justify-between gap-2 border-b border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--mrd-border)] text-[var(--mrd-text-secondary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <h1 className="hidden truncate text-[14.5px] font-bold tracking-tight text-[var(--mrd-text)] sm:block sm:text-[16px]">
              {pageTitle}
            </h1>

            {/* Segmented Layout Switcher (Hybrid | Split | Bento) */}
            <div className="flex items-center rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-canvas)] p-0.5">
              {layoutModes.map((m) => {
                const active = layout.activeNav === 'operations' && layout.layoutMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`layout-mode-${m.id}`}
                    onClick={() => setLayoutMode(m.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition ${
                      active
                        ? 'bg-[var(--mrd-surface)] text-[var(--mrd-text)] shadow-xs dark:bg-[#1E293B]'
                        : 'text-[var(--mrd-text-muted)] hover:text-[var(--mrd-text)]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Search Trigger */}
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="hidden w-72 items-center justify-between rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-3 py-1.5 text-[12px] text-[var(--mrd-text-muted)] transition hover:border-[var(--mrd-accent)] xl:flex"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Search vessels, ISO ID, customers...</span>
            </span>
            <kbd className="font-mono-tabular rounded border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-1.5 py-0.5 text-[10px] font-semibold">
              Ctrl+K
            </kbd>
          </button>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* AIS Speed Pill */}
            <button
              type="button"
              onClick={cycleAisSpeed}
              title="Click to cycle AIS live simulation speed (1x / 2x / 4x / Paused)"
              className="font-mono-tabular hidden items-center gap-1.5 rounded-full border border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--mrd-emerald)] transition hover:brightness-95 sm:inline-flex"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  prefs.aisSpeed > 0 ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              <span>{prefs.aisSpeed > 0 ? `AIS LIVE ${prefs.aisSpeed}x` : 'AIS PAUSED'}</span>
            </button>

            {/* Cookie Storage Pill */}
            <button
              type="button"
              onClick={() => setCookieInspectorOpen(true)}
              title="Inspect live browser cookies"
              className="font-mono-tabular hidden items-center gap-1.5 rounded-full border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--mrd-text-secondary)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-text)] md:inline-flex"
            >
              <Cookie className="h-3 w-3 text-[var(--mrd-accent)]" />
              <span>{totalKb} KB/4K</span>
            </button>

            {/* Theme Toggle with Native Circular Sonar View Transition + Sun/Moon Spring */}
            <button
              type="button"
              onClick={(e) => runCircularThemeTransition(e.currentTarget, toggleTheme)}
              aria-label="Toggle Light and Bridge Dark theme"
              data-testid="theme-toggle"
              className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] text-[var(--mrd-text-secondary)] transition hover:border-[var(--mrd-accent)]"
            >
              <motion.span
                key={prefs.theme}
                initial={{ rotate: prefs.theme === 'dark' ? -60 : 60, scale: 0.85 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                className="flex items-center justify-center"
              >
                {prefs.theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-600" />
                )}
              </motion.span>
            </button>

            {/* Primary CTA with subtle Magnet pull */}
            <Magnet>
              <button
                type="button"
                onClick={() => setBookModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D63ED] px-3 py-1.5 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] dark:bg-[#4B7BF5] dark:text-[#0A0F1A] dark:hover:bg-[#6090FF]"
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">Book Container</span>
              </button>
            </Magnet>
          </div>
        </header>

        {/* Active Workspace / Sub-View */}
        <main className="relative min-h-0 flex-1 overflow-hidden">{renderMainContent()}</main>
      </div>

      {/* Global Overlays */}
      <CommandPalette />
      <BookContainerModal />
      <ContainerDetailDrawer />
      <CookieStorageInspector mode="modal" />

      {/* Sonner Stacked Maritime Operations Notifications */}
      <Toaster
        theme={prefs.theme}
        position="bottom-right"
        richColors
        closeButton
        toastOptions={{
          className: 'font-sans text-[12px]',
        }}
      />
    </div>
  );
};
