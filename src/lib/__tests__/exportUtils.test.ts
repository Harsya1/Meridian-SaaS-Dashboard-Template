import { describe, it, expect } from 'vitest';
import {
  buildContainersCsv,
  buildCustomersCsv,
  buildReeferTelemetryHistory,
  generateBillOfLadingPdfDoc,
  generateBayStowagePdfDoc,
} from '../exportUtils';
import {
  SEED_CONTAINERS,
  SEED_CUSTOMERS,
  SEED_VESSELS,
  DECK_SLOT_TEMPLATES,
} from '../../data/seedData';
import type { ResolvedDeckSlot } from '../../types/maritime';

describe('exportUtils (CSV, Reefer Telemetry & Bill of Lading PDF)', () => {
  it('generates RFC-4180 escaped CSV for containers manifest including special chars', () => {
    const sample = [
      {
        ...SEED_CONTAINERS[0],
        cargoDescription: 'Frozen "Yellowfin" Tuna, Grade A',
      },
      SEED_CONTAINERS[1],
    ];
    const csv = buildContainersCsv(sample);
    const lines = csv.trim().split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('Container ISO,Vessel,Bay-Slot,Equipment,Status,Customer');
    expect(lines[1]).toContain('"Frozen ""Yellowfin"" Tuna, Grade A"');
    expect(lines[2]).toContain('MRDU-771042-9');
  });

  it('generates RFC-4180 CSV for corporate customers directory', () => {
    const csv = buildCustomersCsv(SEED_CUSTOMERS.slice(0, 3));
    const lines = csv.trim().split('\n');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toContain('Account Name,Tier,Primary Hub,Shipments,Monthly TEU');
    expect(lines[1]).toContain('Pacific AgriTrade Corp.');
  });

  it('produces deterministic 24-hour reefer temperature telemetry showing excursion drift', () => {
    const excursionContainer = SEED_CONTAINERS.find((c) => c.status === 'excursion')!;
    const nominalContainer = SEED_CONTAINERS.find(
      (c) => c.type === '40RF' && c.status === 'loaded',
    )!;

    const excSeries = buildReeferTelemetryHistory(excursionContainer);
    const nomSeries = buildReeferTelemetryHistory(nominalContainer);

    expect(excSeries).toHaveLength(12);
    expect(excSeries[excSeries.length - 1].tempC).toBeCloseTo(excursionContainer.tempCurrentC!, 1);
    expect(
      excSeries.some((p) => p.tempC > (excursionContainer.tempSetpointC ?? -18) + 1.5),
    ).toBe(true);

    expect(nomSeries).toHaveLength(12);
    expect(
      nomSeries.every((p) => Math.abs(p.tempC - (nominalContainer.tempSetpointC ?? -18)) < 0.8),
    ).toBe(true);
  });

  it('builds a valid non-empty Bill of Lading PDF document for any container', () => {
    const container = SEED_CONTAINERS[0];
    const vessel = SEED_VESSELS[0];
    const doc = generateBillOfLadingPdfDoc(container, vessel);
    const output = doc.output('arraybuffer');
    expect(output.byteLength).toBeGreaterThan(1500);
  });

  it('builds a valid Bay Stowage Plan PDF document for a vessel bay', () => {
    const vessel = SEED_VESSELS[0];
    const bay24Templates = DECK_SLOT_TEMPLATES.filter((t) => t.bay === 24);
    const slots: ResolvedDeckSlot[] = bay24Templates.map((tpl) => {
      const found = SEED_CONTAINERS.find(
        (c) => c.vesselId === vessel.id && c.bay === 24 && c.slotCode === tpl.slotCode,
      );
      return found ? { ...tpl, status: 'loaded', container: found } : { ...tpl, status: 'empty' };
    });

    const doc = generateBayStowagePdfDoc(vessel, 24, slots);
    const output = doc.output('arraybuffer');
    expect(output.byteLength).toBeGreaterThan(1500);
  });
});
