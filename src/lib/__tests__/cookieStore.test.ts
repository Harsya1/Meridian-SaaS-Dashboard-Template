import { describe, it, expect, beforeEach } from 'vitest';
import {
  COOKIE_HARD_CAP_BYTES,
  COOKIE_SAFE_CAP_BYTES,
  DEFAULT_ALERTS_COOKIE,
  DEFAULT_LAYOUT_COOKIE,
  DEFAULT_MUTATIONS_COOKIE,
  DEFAULT_PREFS_COOKIE,
  getCookieByteLength,
  getCookieInspectorStats,
  readAlertsCookie,
  readLayoutCookie,
  readMutationsCookie,
  readPrefsCookie,
  resetAllDemoCookies,
  writeAlertsCookie,
  writeLayoutCookie,
  writeMutationsCookie,
  writePrefsCookie,
} from '../cookieStore';
import type { CookieDeckBooking } from '../../types/maritime';

function clearDocumentCookies() {
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const eq = part.indexOf('=');
    const name = (eq > -1 ? part.slice(0, eq) : part).trim();
    if (name) {
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    }
  }
}

describe('cookieStore (4-namespace versioned persistence)', () => {
  beforeEach(() => {
    clearDocumentCookies();
  });

  it('returns clean V2 defaults when cookies are empty (satellite basemap, light theme, flat 2d deck)', () => {
    expect(readPrefsCookie()).toEqual(DEFAULT_PREFS_COOKIE);
    expect(DEFAULT_PREFS_COOKIE.basemap).toBe('satellite');
    expect(DEFAULT_PREFS_COOKIE.theme).toBe('light');
    expect(DEFAULT_PREFS_COOKIE.deckViewMode).toBe('2d');
    expect(readLayoutCookie()).toEqual(DEFAULT_LAYOUT_COOKIE);
    expect(readMutationsCookie()).toEqual(DEFAULT_MUTATIONS_COOKIE);
    expect(readAlertsCookie()).toEqual(DEFAULT_ALERTS_COOKIE);
  });

  it('persists and restores mrd_prefs including theme, basemap, seamarks, and 3D pitch', () => {
    const next = {
      ...DEFAULT_PREFS_COOKIE,
      theme: 'dark' as const,
      basemap: 'dark' as const,
      showSeamarks: false,
      pitch3d: true,
      aisSpeed: 2 as const,
      selectedBay: 26,
    };
    const res = writePrefsCookie(next);
    expect(res.ok).toBe(true);
    expect(res.bytes).toBeLessThan(COOKIE_SAFE_CAP_BYTES);
    expect(readPrefsCookie()).toEqual(next);
  });

  it('persists and restores mrd_layout including layoutMode, Bento order, and panel ratios', () => {
    const next = {
      ...DEFAULT_LAYOUT_COOKIE,
      layoutMode: 'bento' as const,
      sidebarCollapsed: true,
      bentoOrder: [
        'cookie_inspector',
        'shipments_customers',
        'avg_transit',
        'top_cargo',
        'top_shippers',
        'port_heatmap',
      ] as typeof DEFAULT_LAYOUT_COOKIE.bentoOrder,
      hybridSplitPct: 52,
      splitPanePct: 34,
    };
    const res = writeLayoutCookie(next);
    expect(res.ok).toBe(true);
    expect(readLayoutCookie()).toEqual(next);
  });

  it('persists deck-slot bookings and status edits in mrd_mutations', () => {
    const booking: CookieDeckBooking = {
      id: 'MRDU-192044-0',
      shortCode: 'CNT-C12',
      vesselId: 'vsl-meridian-harmony',
      bay: 24,
      tier: 86,
      slotCode: 'C12',
      customerId: 'cust-nusantara',
      customerName: 'Nusantara Coffee Exports',
      type: '40RF',
      cargoDescription: 'Specialty Arabica Green Beans',
      bookingRef: 'BL-9104',
      originPort: 'IDJKT',
      destinationPort: 'NLRTM',
      weightMt: 22.4,
      tempSetpointC: 12.0,
      humidityPct: 65,
    };

    const res = writeMutationsCookie({
      v: 2,
      bookings: [booking],
      statusEdits: { 'MRDU-771042-9': 'loaded' },
      slotMoves: { 'MRDU-927410-3': { bay: 20, tier: 86, slotCode: 'B04' } },
      dealLockedVessels: ['vsl-meridian-harmony'],
    });
    expect(res.ok).toBe(true);

    const restored = readMutationsCookie();
    expect(restored.bookings).toHaveLength(1);
    expect(restored.bookings[0].slotCode).toBe('C12');
    expect(restored.statusEdits['MRDU-771042-9']).toBe('loaded');
    expect(restored.slotMoves['MRDU-927410-3']).toEqual({ bay: 20, tier: 86, slotCode: 'B04' });
    expect(restored.dealLockedVessels).toEqual(['vsl-meridian-harmony']);
  });

  it('persists resolved alert IDs in mrd_alerts', () => {
    const res = writeAlertsCookie({
      v: 2,
      resolvedIds: ['alert-reefer-c01'],
      notes: { 'alert-reefer-c01': 'Compressor reset confirmed by Chief Engineer' },
    });
    expect(res.ok).toBe(true);
    expect(readAlertsCookie().resolvedIds).toEqual(['alert-reefer-c01']);
  });

  it('enforces the 3,600 B per-cookie byte-budget guard without corrupting previous cookie state', () => {
    const initial = writeMutationsCookie({
      v: 2,
      bookings: [],
      statusEdits: { 'MRDU-849201-7': 'in_transit' },
      slotMoves: {},
      dealLockedVessels: [],
    });
    expect(initial.ok).toBe(true);

    const oversizedBookings: CookieDeckBooking[] = Array.from({ length: 40 }, (_, idx) => ({
      id: `MRDU-999${String(idx).padStart(3, '0')}-1`,
      shortCode: `CNT-X${idx}`,
      vesselId: 'vsl-meridian-harmony',
      bay: 24,
      tier: 86,
      slotCode: `X${idx}`,
      customerId: 'cust-pacific',
      customerName: 'Pacific AgriTrade Corporation International Shipping Division',
      type: '40RF',
      cargoDescription: 'Very long oversized cargo description payload designed to exceed cookie cap',
      bookingRef: `BL-99${idx}`,
      originPort: 'SGSIN',
      destinationPort: 'NLRTM',
      weightMt: 24.5,
      tempSetpointC: -18,
      humidityPct: 70,
    }));

    const rejected = writeMutationsCookie({
      v: 2,
      bookings: oversizedBookings,
      statusEdits: {},
      slotMoves: {},
      dealLockedVessels: [],
    });

    expect(rejected.ok).toBe(false);
    expect(rejected.bytes).toBeGreaterThan(COOKIE_SAFE_CAP_BYTES);
    expect(rejected.reason).toMatch(/budget|limit|cap/i);
    // Previous valid state remains intact
    expect(readMutationsCookie().statusEdits['MRDU-849201-7']).toBe('in_transit');
  });

  it('gracefully falls back to defaults if a cookie contains malformed JSON or wrong schema version', () => {
    document.cookie = 'mrd_prefs=%7Bbroken-json;path=/';
    expect(readPrefsCookie()).toEqual(DEFAULT_PREFS_COOKIE);

    document.cookie = `mrd_layout=${encodeURIComponent(JSON.stringify({ v: 1, layoutMode: 'legacy' }))};path=/`;
    expect(readLayoutCookie()).toEqual(DEFAULT_LAYOUT_COOKIE);
  });

  it('reports live byte stats across all 4 cookies and clears everything on resetAllDemoCookies()', () => {
    writePrefsCookie(DEFAULT_PREFS_COOKIE);
    writeLayoutCookie(DEFAULT_LAYOUT_COOKIE);
    writeMutationsCookie(DEFAULT_MUTATIONS_COOKIE);
    writeAlertsCookie(DEFAULT_ALERTS_COOKIE);

    const stats = getCookieInspectorStats();
    expect(stats.items).toHaveLength(4);
    expect(stats.totalBytes).toBeGreaterThan(0);
    expect(stats.items.every((item) => item.hardCapBytes === COOKIE_HARD_CAP_BYTES)).toBe(true);
    expect(getCookieByteLength('mrd_prefs', JSON.stringify(DEFAULT_PREFS_COOKIE))).toBeGreaterThan(20);

    resetAllDemoCookies();
    const afterReset = getCookieInspectorStats();
    expect(afterReset.totalBytes).toBe(0);
    expect(readPrefsCookie()).toEqual(DEFAULT_PREFS_COOKIE);
  });
});
