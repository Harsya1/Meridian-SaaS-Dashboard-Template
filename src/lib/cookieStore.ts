import Cookies from 'js-cookie';
import type {
  BentoWidgetId,
  CookieKey,
  CookieNamespaceStats,
  MrdAlertsCookie,
  MrdLayoutCookie,
  MrdMutationsCookie,
  MrdPrefsCookie,
} from '../types/maritime';

export const COOKIE_HARD_CAP_BYTES = 4096;
export const COOKIE_SAFE_CAP_BYTES = 3600;

export const ALL_BENTO_WIDGETS: BentoWidgetId[] = [
  'shipments_customers',
  'avg_transit',
  'top_cargo',
  'top_shippers',
  'port_heatmap',
  'cookie_inspector',
];

export const DEFAULT_PREFS_COOKIE: MrdPrefsCookie = {
  v: 2,
  theme: 'light',
  basemap: 'satellite',
  showSeamarks: true,
  pitch3d: false,
  aisSpeed: 1,
  selectedVesselId: 'vsl-meridian-harmony',
  selectedBay: 24,
  deckViewMode: '2d',
};

export const DEFAULT_LAYOUT_COOKIE: MrdLayoutCookie = {
  v: 2,
  layoutMode: 'hybrid',
  activeNav: 'operations',
  sidebarCollapsed: false,
  bentoPreset: 'customer_revenue',
  bentoOrder: [...ALL_BENTO_WIDGETS],
  hiddenBentoWidgets: [],
  hybridSplitPct: 48,
  splitPanePct: 31,
};

export const DEFAULT_MUTATIONS_COOKIE: MrdMutationsCookie = {
  v: 2,
  bookings: [],
  statusEdits: {},
  slotMoves: {},
  dealLockedVessels: [],
};

export const DEFAULT_ALERTS_COOKIE: MrdAlertsCookie = {
  v: 2,
  resolvedIds: [],
  notes: {},
};

export interface CookieWriteResult {
  ok: boolean;
  bytes: number;
  reason?: string;
}

const COOKIE_OPTIONS: Cookies.CookieAttributes = {
  expires: 30,
  sameSite: 'Lax',
  path: '/',
};

const utf8Encoder = new TextEncoder();

export function getCookieByteLength(key: string, serializedValue: string): number {
  const encoded = `${key}=${encodeURIComponent(serializedValue)}`;
  return utf8Encoder.encode(encoded).length;
}

function readNamespace<T extends { v: number }>(key: CookieKey, fallback: T): T {
  const raw = Cookies.get(key);
  if (!raw) return structuredClone(fallback);
  try {
    const parsed = JSON.parse(raw) as Partial<T> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 2) {
      return structuredClone(fallback);
    }
    return { ...structuredClone(fallback), ...parsed } as T;
  } catch {
    return structuredClone(fallback);
  }
}

function writeNamespace<T extends { v: 2 }>(key: CookieKey, payload: T): CookieWriteResult {
  const serialized = JSON.stringify(payload);
  const bytes = getCookieByteLength(key, serialized);
  if (bytes > COOKIE_SAFE_CAP_BYTES) {
    return {
      ok: false,
      bytes,
      reason: `Cookie "${key}" exceeds ${COOKIE_SAFE_CAP_BYTES} B safe budget cap (${bytes} B).`,
    };
  }
  Cookies.set(key, serialized, COOKIE_OPTIONS);
  return { ok: true, bytes };
}

export function readPrefsCookie(): MrdPrefsCookie {
  return readNamespace('mrd_prefs', DEFAULT_PREFS_COOKIE);
}

export function writePrefsCookie(prefs: MrdPrefsCookie): CookieWriteResult {
  return writeNamespace('mrd_prefs', prefs);
}

export function readLayoutCookie(): MrdLayoutCookie {
  const parsed = readNamespace('mrd_layout', DEFAULT_LAYOUT_COOKIE);
  // Guarantee bentoOrder has valid unique widget IDs
  const validSet = new Set<BentoWidgetId>(ALL_BENTO_WIDGETS);
  const deduped = Array.from(new Set(parsed.bentoOrder.filter((id) => validSet.has(id))));
  for (const id of ALL_BENTO_WIDGETS) {
    if (!deduped.includes(id)) deduped.push(id);
  }
  return {
    ...parsed,
    bentoOrder: deduped,
  };
}

export function writeLayoutCookie(layout: MrdLayoutCookie): CookieWriteResult {
  return writeNamespace('mrd_layout', layout);
}

export function readMutationsCookie(): MrdMutationsCookie {
  const parsed = readNamespace('mrd_mutations', DEFAULT_MUTATIONS_COOKIE);
  return {
    v: 2,
    bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    statusEdits: parsed.statusEdits && typeof parsed.statusEdits === 'object' ? parsed.statusEdits : {},
    slotMoves: parsed.slotMoves && typeof parsed.slotMoves === 'object' ? parsed.slotMoves : {},
    dealLockedVessels: Array.isArray(parsed.dealLockedVessels) ? parsed.dealLockedVessels : [],
  };
}

export function writeMutationsCookie(mutations: MrdMutationsCookie): CookieWriteResult {
  return writeNamespace('mrd_mutations', mutations);
}

export function readAlertsCookie(): MrdAlertsCookie {
  const parsed = readNamespace('mrd_alerts', DEFAULT_ALERTS_COOKIE);
  return {
    v: 2,
    resolvedIds: Array.isArray(parsed.resolvedIds) ? parsed.resolvedIds : [],
    notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
  };
}

export function writeAlertsCookie(alerts: MrdAlertsCookie): CookieWriteResult {
  return writeNamespace('mrd_alerts', alerts);
}

export function resetAllDemoCookies(): void {
  const keys: CookieKey[] = ['mrd_prefs', 'mrd_layout', 'mrd_mutations', 'mrd_alerts'];
  for (const key of keys) {
    Cookies.remove(key, { path: '/' });
  }
}

const NAMESPACE_META: Array<{
  key: CookieKey;
  label: string;
  subtitle: string;
  tone: CookieNamespaceStats['tone'];
}> = [
  { key: 'mrd_prefs', label: 'mrd_prefs', subtitle: 'theme, sat map', tone: 'emerald' },
  { key: 'mrd_layout', label: 'mrd_layout', subtitle: 'bento & split', tone: 'cobalt' },
  { key: 'mrd_mutations', label: 'mrd_mutations', subtitle: 'deck + B/L', tone: 'cobalt' },
  { key: 'mrd_alerts', label: 'mrd_alerts', subtitle: 'resolved log', tone: 'amber' },
];

export function getCookieInspectorStats(): {
  items: CookieNamespaceStats[];
  totalBytes: number;
  maxTotalBytes: number;
  activeCount: number;
} {
  const items: CookieNamespaceStats[] = NAMESPACE_META.map((meta) => {
    const raw = Cookies.get(meta.key) ?? '';
    const bytes = raw ? getCookieByteLength(meta.key, raw) : 0;
    const percent = Math.min(100, Math.round((bytes / COOKIE_HARD_CAP_BYTES) * 100));
    const effectiveTone: CookieNamespaceStats['tone'] =
      bytes > COOKIE_SAFE_CAP_BYTES * 0.85 ? 'crimson' : meta.tone;
    return {
      key: meta.key,
      label: meta.label,
      subtitle: meta.subtitle,
      bytes,
      safeCapBytes: COOKIE_SAFE_CAP_BYTES,
      hardCapBytes: COOKIE_HARD_CAP_BYTES,
      percent,
      tone: effectiveTone,
      rawPreview: raw || '(default — not yet persisted)',
    };
  });

  const totalBytes = items.reduce((sum, item) => sum + item.bytes, 0);
  const activeCount = items.filter((item) => item.bytes > 0).length;

  return {
    items,
    totalBytes,
    maxTotalBytes: COOKIE_HARD_CAP_BYTES,
    activeCount,
  };
}
