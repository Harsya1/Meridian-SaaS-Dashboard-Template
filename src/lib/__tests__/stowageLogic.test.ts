import { describe, it, expect } from 'vitest';
import {
  applySlotMovesToContainers,
  computeCrossBayMove,
  computeSlotMoveOrSwap,
  generateAutoLoadBatchForEmptyVessel,
} from '../stowageLogic';
import { DECK_SLOT_TEMPLATES, SEED_CONTAINERS, SEED_VESSELS } from '../../data/seedData';

describe('stowageLogic (Drag-and-Drop Swap, Cross-Bay Move, Deal Lock & Empty Vessel Auto-Load)', () => {
  const vesselId = 'vsl-meridian-harmony';

  it('moves a container to an open empty slot within the same bay', () => {
    const result = computeSlotMoveOrSwap({
      containers: SEED_CONTAINERS,
      templates: DECK_SLOT_TEMPLATES,
      vesselId,
      sourceContainerId: 'MRDU-927410-3', // Bay 24-C07
      targetBay: 24,
      targetSlotCode: 'C12', // Open slot
      existingMoves: {},
      isDealLocked: false,
    });

    expect(result.ok).toBe(true);
    expect(result.action).toBe('moved');
    expect(result.nextSlotMoves?.['MRDU-927410-3']).toEqual({
      bay: 24,
      tier: 86,
      slotCode: 'C12',
    });

    const updated = applySlotMovesToContainers(SEED_CONTAINERS, result.nextSlotMoves!);
    const moved = updated.find((c) => c.id === 'MRDU-927410-3')!;
    expect(moved.slotCode).toBe('C12');
    expect(moved.shortCode).toBe('CNT-C12');
  });

  it('swaps two occupied containers when dropped onto another container slot', () => {
    const result = computeSlotMoveOrSwap({
      containers: SEED_CONTAINERS,
      templates: DECK_SLOT_TEMPLATES,
      vesselId,
      sourceContainerId: 'MRDU-927410-3', // Bay 24-C07
      targetBay: 24,
      targetSlotCode: 'C09', // Occupied by MRDU-849201-7
      existingMoves: {},
      isDealLocked: false,
    });

    expect(result.ok).toBe(true);
    expect(result.action).toBe('swapped');
    expect(result.swappedWithId).toBe('MRDU-849201-7');
    expect(result.nextSlotMoves?.['MRDU-927410-3']?.slotCode).toBe('C09');
    expect(result.nextSlotMoves?.['MRDU-849201-7']?.slotCode).toBe('C07');
  });

  it('moves a container across bays into the first available open cell of the destination bay', () => {
    const result = computeCrossBayMove({
      containers: SEED_CONTAINERS,
      templates: DECK_SLOT_TEMPLATES,
      vesselId,
      sourceContainerId: 'MRDU-927410-3', // Bay 24-C07
      targetBay: 20, // Bay 20 has open slots starting at B04
      existingMoves: {},
      isDealLocked: false,
    });

    expect(result.ok).toBe(true);
    expect(result.targetSlot?.bay).toBe(20);
    expect(result.targetSlot?.slotCode).toBe('B04');
    expect(result.nextSlotMoves?.['MRDU-927410-3']).toEqual({
      bay: 20,
      tier: 86,
      slotCode: 'B04',
    });
  });

  it('blocks slot moves and cross-bay transfers once Client Deal is approved and locked', () => {
    const slotAttempt = computeSlotMoveOrSwap({
      containers: SEED_CONTAINERS,
      templates: DECK_SLOT_TEMPLATES,
      vesselId,
      sourceContainerId: 'MRDU-927410-3',
      targetBay: 24,
      targetSlotCode: 'C12',
      existingMoves: {},
      isDealLocked: true,
    });
    expect(slotAttempt.ok).toBe(false);
    expect(slotAttempt.reason).toMatch(/deal|locked/i);

    const bayAttempt = computeCrossBayMove({
      containers: SEED_CONTAINERS,
      templates: DECK_SLOT_TEMPLATES,
      vesselId,
      sourceContainerId: 'MRDU-927410-3',
      targetBay: 20,
      existingMoves: {},
      isDealLocked: true,
    });
    expect(bayAttempt.ok).toBe(false);
    expect(bayAttempt.reason).toMatch(/deal|locked/i);
  });

  it('generates berth auto-load container batch when a vessel is empty', () => {
    const emptyVessel = {
      ...SEED_VESSELS[0],
      id: 'vsl-empty-test',
      name: 'MV Banda Pioneer',
      teuLoaded: 0,
      status: 'empty_loading' as const,
      originPort: 'IDJKT',
      destinationPort: 'SGSIN',
    };

    const batch = generateAutoLoadBatchForEmptyVessel(emptyVessel, DECK_SLOT_TEMPLATES, 24, 6);
    expect(batch).toHaveLength(6);
    expect(batch.every((c) => c.vesselId === 'vsl-empty-test' && c.bay === 24)).toBe(true);
    expect(new Set(batch.map((c) => c.slotCode)).size).toBe(6);
  });
});
