export type ThemeMode = 'light' | 'dark';
export type LayoutMode = 'hybrid' | 'split' | 'bento';
export type NavSection = 'operations' | 'containers' | 'customers' | 'deck' | 'ports' | 'reefer';
export type BasemapStyle = 'satellite' | 'light' | 'dark';
export type ShipmentStage = 'booked' | 'loaded' | 'transit' | 'berth' | 'delivered';
export type VesselStatus =
  | 'on_time'
  | 'delayed'
  | 'reefer_alert'
  | 'at_berth'
  | 'empty_loading';
export type ContainerType = '40HC' | '40RF' | '20DG' | '20GP';
export type ContainerStatus =
  | 'loaded'
  | 'reserved'
  | 'excursion'
  | 'pending_customs'
  | 'in_transit'
  | 'delivered';
export type DeckSlotStatus = 'loaded' | 'reserved' | 'excursion' | 'pending_customs' | 'empty';
export type DeckViewMode = '2d' | '3d' | 'bay';
export type AisSpeedMultiplier = 0 | 1 | 2 | 4;
export type BentoPreset = 'customer_revenue' | 'all_operations' | 'cold_chain';
export type BentoWidgetId =
  | 'shipments_customers'
  | 'avg_transit'
  | 'top_cargo'
  | 'top_shippers'
  | 'port_heatmap'
  | 'cookie_inspector';
export type CorridorFilter = 'all' | 'asia_eu' | 'intra_asia' | 'middle_east';
export type CustomerTier = 'enterprise' | 'forwarder' | 'exporter';

export interface Port {
  code: string;
  name: string;
  city: string;
  terminal: string;
  country: string;
  countryCode: string;
  coords: [number, number]; // [lng, lat]
  region: 'Asia–Europe' | 'Intra-Asia' | 'Middle East';
  berthUtilization: number;
  congestionLevel: 'low' | 'moderate' | 'high';
  cranesActive: number;
  cranesTotal: number;
  vesselsAtBerth: number;
  avgDwellHours: number;
}

export interface VesselApproachEvent {
  title: string;
  timestamp: string;
  tone: 'emerald' | 'cobalt' | 'muted';
}

export interface Vessel {
  id: string;
  name: string;
  imo: string;
  flag: string;
  status: VesselStatus;
  originPort: string;
  destinationPort: string;
  etaLabel: string;
  etaRemainingHours: number;
  sogKnots: number;
  headingDeg: number;
  teuCapacity: number;
  teuLoaded: number;
  ciiGrade: 'A' | 'B' | 'C';
  reefersOk: number;
  reefersTotal: number;
  currentStage: ShipmentStage;
  hasReeferAlert: boolean;
  waypoints: [number, number][]; // [lng, lat][]
  progress: number; // 0..1 along waypoints
  pinned?: boolean;
  corridor: 'asia_eu' | 'intra_asia' | 'middle_east';
  approachLabel: string;
  approachEvents: VesselApproachEvent[];
}

export interface ContainerRecord {
  id: string; // e.g. MRDU-849201-7
  shortCode: string; // e.g. CNT-C09
  vesselId: string;
  vesselName: string;
  bay: number;
  tier: 86 | 84;
  slotCode: string; // e.g. C09
  type: ContainerType;
  status: ContainerStatus;
  customerId: string;
  customerName: string;
  cargoDescription: string;
  bookingRef: string; // e.g. N°964208 or BL-9104
  originPort: string;
  originCity: string;
  originTerminal: string;
  destinationPort: string;
  destinationCity: string;
  destinationTerminal: string;
  etaLabel: string;
  weightMt: number;
  progressPct: number;
  stage: ShipmentStage;
  tempSetpointC?: number;
  tempCurrentC?: number;
  humidityPct?: number;
  imdgClass?: string;
  createdViaCookie?: boolean;
}

export interface DeckSlotTemplate {
  bay: number;
  tier: 86 | 84;
  slotCode: string; // e.g. C07, C12
  reeferPlugReady: boolean;
}

export interface ResolvedDeckSlot extends DeckSlotTemplate {
  status: DeckSlotStatus;
  container?: ContainerRecord;
}

export interface CustomerAccount {
  id: string;
  initials: string;
  avatarTone: 'navy' | 'cobalt' | 'emerald' | 'slate' | 'amber';
  name: string;
  sector: string;
  primaryPort: string;
  tier: CustomerTier;
  shipmentsCount: number;
  monthlyTeu: number;
  revenueUsd: number;
  reliabilityPct: number;
  trendPct: number;
  activeAlerts: number;
}

export interface ThroughputPoint {
  month: string;
  fullMonth: string;
  actualRevenueK: number;
  targetRevenueK: number;
  actualTeu: number;
  targetTeu: number;
}

export interface TransitTimePoint {
  month: string;
  fullMonth: string;
  days: number;
  shipments: number;
}

export interface BookingHeatmapCell {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  colIndex: number; // 0..7
  bandIndex: 0 | 1 | 2;
  bandLabel: '09.00-12.00' | '12.00-15.00' | '15.00-18.00';
  bookings: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export interface PortBusyCell {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  hour: string;
  intensity: 0 | 1 | 2 | 3 | 4;
  dispatches: number;
}

export interface ReeferAlert {
  id: string;
  containerId: string;
  shortCode: string;
  vesselId: string;
  vesselName: string;
  baySlot: string;
  customerName: string;
  cargo: string;
  setpointC: number;
  currentC: number;
  driftC: number;
  severity: 'critical' | 'warning';
  detectedAt: string;
  route: string;
}

export type CookieKey = 'mrd_prefs' | 'mrd_layout' | 'mrd_mutations' | 'mrd_alerts';

export interface MrdPrefsCookie {
  v: 2;
  theme: ThemeMode;
  basemap: BasemapStyle;
  showSeamarks: boolean;
  pitch3d: boolean;
  aisSpeed: AisSpeedMultiplier;
  selectedVesselId: string;
  selectedBay: number;
  deckViewMode: DeckViewMode;
}

export interface MrdLayoutCookie {
  v: 2;
  layoutMode: LayoutMode;
  activeNav: NavSection;
  sidebarCollapsed: boolean;
  bentoPreset: BentoPreset;
  bentoOrder: BentoWidgetId[];
  hiddenBentoWidgets: BentoWidgetId[];
  hybridSplitPct: number;
  splitPanePct: number;
}

export interface CookieDeckBooking {
  id: string;
  shortCode: string;
  vesselId: string;
  bay: number;
  tier: 86 | 84;
  slotCode: string;
  customerId: string;
  customerName: string;
  type: ContainerType;
  cargoDescription: string;
  bookingRef: string;
  originPort: string;
  destinationPort: string;
  weightMt: number;
  tempSetpointC?: number;
  humidityPct?: number;
}

export interface SlotCoordinate {
  bay: number;
  tier: 86 | 84;
  slotCode: string;
}

export interface MrdMutationsCookie {
  v: 2;
  bookings: CookieDeckBooking[];
  statusEdits: Record<string, ContainerStatus>;
  slotMoves: Record<string, SlotCoordinate>;
  dealLockedVessels: string[];
}

export interface MrdAlertsCookie {
  v: 2;
  resolvedIds: string[];
  notes: Record<string, string>;
}

export interface CookieNamespaceStats {
  key: CookieKey;
  label: string;
  subtitle: string;
  bytes: number;
  safeCapBytes: number;
  hardCapBytes: number;
  percent: number;
  tone: 'emerald' | 'cobalt' | 'amber' | 'crimson';
  rawPreview: string;
}
