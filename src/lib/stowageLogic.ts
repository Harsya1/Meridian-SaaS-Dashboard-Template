import { PORT_BY_CODE, SEED_CUSTOMERS } from '../data/seedData';
import type {
  ContainerRecord,
  ContainerType,
  DeckSlotTemplate,
  SlotCoordinate,
  Vessel,
} from '../types/maritime';

export interface SlotMoveResult {
  ok: boolean;
  action?: 'moved' | 'swapped';
  swappedWithId?: string;
  targetSlot?: SlotCoordinate;
  nextSlotMoves?: Record<string, SlotCoordinate>;
  reason?: string;
}

export function applySlotMovesToContainers(
  containers: ContainerRecord[],
  slotMoves: Record<string, SlotCoordinate>,
): ContainerRecord[] {
  return containers.map((c) => {
    const moved = slotMoves[c.id];
    if (!moved) return c;
    return {
      ...c,
      bay: moved.bay,
      tier: moved.tier,
      slotCode: moved.slotCode,
      shortCode: `CNT-${moved.slotCode}`,
    };
  });
}

export function computeSlotMoveOrSwap(params: {
  containers: ContainerRecord[];
  templates: DeckSlotTemplate[];
  vesselId: string;
  sourceContainerId: string;
  targetBay: number;
  targetSlotCode: string;
  existingMoves: Record<string, SlotCoordinate>;
  isDealLocked: boolean;
}): SlotMoveResult {
  const {
    containers,
    templates,
    vesselId,
    sourceContainerId,
    targetBay,
    targetSlotCode,
    existingMoves,
    isDealLocked,
  } = params;

  if (isDealLocked) {
    return {
      ok: false,
      reason: 'Stowage plan is locked after Client Deal approval. Reopen negotiation to edit.',
    };
  }

  const resolved = applySlotMovesToContainers(containers, existingMoves);
  const source = resolved.find((c) => c.id === sourceContainerId && c.vesselId === vesselId);
  if (!source) {
    return { ok: false, reason: 'Source container not found on this vessel.' };
  }

  const targetTemplate = templates.find(
    (t) => t.bay === targetBay && t.slotCode === targetSlotCode,
  );
  if (!targetTemplate) {
    return { ok: false, reason: `Target cell Bay ${targetBay}-${targetSlotCode} does not exist.` };
  }

  if (source.bay === targetBay && source.slotCode === targetSlotCode) {
    return { ok: false, reason: 'Container is already in this slot.' };
  }

  const occupant = resolved.find(
    (c) =>
      c.vesselId === vesselId &&
      c.bay === targetBay &&
      c.slotCode === targetSlotCode &&
      c.id !== source.id,
  );

  const targetCoord: SlotCoordinate = {
    bay: targetTemplate.bay,
    tier: targetTemplate.tier,
    slotCode: targetTemplate.slotCode,
  };

  const nextSlotMoves: Record<string, SlotCoordinate> = {
    ...existingMoves,
    [source.id]: targetCoord,
  };

  if (occupant) {
    nextSlotMoves[occupant.id] = {
      bay: source.bay,
      tier: source.tier,
      slotCode: source.slotCode,
    };
    return {
      ok: true,
      action: 'swapped',
      swappedWithId: occupant.id,
      targetSlot: targetCoord,
      nextSlotMoves,
    };
  }

  return {
    ok: true,
    action: 'moved',
    targetSlot: targetCoord,
    nextSlotMoves,
  };
}

export function computeCrossBayMove(params: {
  containers: ContainerRecord[];
  templates: DeckSlotTemplate[];
  vesselId: string;
  sourceContainerId: string;
  targetBay: number;
  existingMoves: Record<string, SlotCoordinate>;
  isDealLocked: boolean;
}): SlotMoveResult {
  const {
    containers,
    templates,
    vesselId,
    sourceContainerId,
    targetBay,
    existingMoves,
    isDealLocked,
  } = params;

  if (isDealLocked) {
    return {
      ok: false,
      reason: 'Stowage plan is locked after Client Deal approval. Reopen negotiation to edit.',
    };
  }

  const resolved = applySlotMovesToContainers(containers, existingMoves);
  const source = resolved.find((c) => c.id === sourceContainerId && c.vesselId === vesselId);
  if (!source) {
    return { ok: false, reason: 'Source container not found on this vessel.' };
  }

  if (source.bay === targetBay) {
    return { ok: false, reason: `Container is already stowed in Bay ${targetBay}.` };
  }

  const bayTemplates = templates.filter((t) => t.bay === targetBay);
  const occupiedCodes = new Set(
    resolved
      .filter((c) => c.vesselId === vesselId && c.bay === targetBay)
      .map((c) => c.slotCode),
  );

  // Prefer reefer plug cell if moving a 40RF reefer container
  const openTemplate =
    (source.type === '40RF'
      ? bayTemplates.find((t) => !occupiedCodes.has(t.slotCode) && t.reeferPlugReady)
      : undefined) ?? bayTemplates.find((t) => !occupiedCodes.has(t.slotCode));

  if (!openTemplate) {
    return {
      ok: false,
      reason: `Bay ${targetBay} has no open slots available. Swap or free a cell first.`,
    };
  }

  return computeSlotMoveOrSwap({
    containers,
    templates,
    vesselId,
    sourceContainerId,
    targetBay,
    targetSlotCode: openTemplate.slotCode,
    existingMoves,
    isDealLocked: false,
  });
}

const AUTO_LOAD_CARGO_POOL: Array<{
  type: ContainerType;
  cargo: string;
  weightMt: number;
  tempSetpointC?: number;
}> = [
  { type: '40RF', cargo: 'Frozen Yellowfin Export', weightMt: 23.4, tempSetpointC: -18.0 },
  { type: '40HC', cargo: 'Sumatra Arabica Green Beans', weightMt: 21.8 },
  { type: '40HC', cargo: 'Industrial Textile & Yarn Rolls', weightMt: 20.5 },
  { type: '40RF', cargo: 'Biologics Cold-Pack Express', weightMt: 18.6, tempSetpointC: 4.0 },
  { type: '20DG', cargo: 'Battery Electrolyte Drums', weightMt: 19.2 },
  { type: '40HC', cargo: 'Precision Automotive Assemblies', weightMt: 24.7 },
  { type: '40RF', cargo: 'Chilled Tropical Produce', weightMt: 20.1, tempSetpointC: 6.0 },
  { type: '40HC', cargo: 'Photovoltaic Glass Modules', weightMt: 25.0 },
];

export function generateAutoLoadBatchForEmptyVessel(
  vessel: Vessel,
  templates: DeckSlotTemplate[],
  bay: number,
  count: number,
): ContainerRecord[] {
  const bayTemplates = templates.filter((t) => t.bay === bay).slice(0, count);
  const origin = PORT_BY_CODE[vessel.originPort];
  const dest = PORT_BY_CODE[vessel.destinationPort];

  return bayTemplates.map((tpl, idx) => {
    const spec = AUTO_LOAD_CARGO_POOL[idx % AUTO_LOAD_CARGO_POOL.length];
    const customer = SEED_CUSTOMERS[idx % SEED_CUSTOMERS.length];
    const suffix = String(4100 + bay * 10 + idx).padStart(6, '0');
    return {
      id: `MRDU-${suffix}-${(idx + 3) % 9}`,
      shortCode: `CNT-${tpl.slotCode}`,
      vesselId: vessel.id,
      vesselName: vessel.name,
      bay: tpl.bay,
      tier: tpl.tier,
      slotCode: tpl.slotCode,
      type: spec.type,
      status: 'loaded',
      customerId: customer.id,
      customerName: customer.name,
      cargoDescription: spec.cargo,
      bookingRef: `AUTO-${bay}${idx + 1}`,
      originPort: vessel.originPort,
      originCity: origin?.city ?? vessel.originPort,
      originTerminal: origin?.terminal ?? vessel.originPort,
      destinationPort: vessel.destinationPort,
      destinationCity: dest?.city ?? vessel.destinationPort,
      destinationTerminal: dest?.terminal ?? vessel.destinationPort,
      etaLabel: vessel.etaLabel,
      weightMt: spec.weightMt,
      progressPct: 12,
      stage: 'loaded',
      tempSetpointC: spec.tempSetpointC,
      tempCurrentC: spec.tempSetpointC,
      humidityPct: spec.tempSetpointC !== undefined ? 65 : undefined,
      imdgClass: spec.type === '20DG' ? 'IMDG Class 3' : undefined,
    };
  });
}
