import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';
import { SEED_PORTS } from '../../data/seedData';
import type { ContainerType } from '../../types/maritime';

export const BookContainerModal: React.FC = () => {
  const {
    bookModalOpen,
    setBookModalOpen,
    vessels,
    customers,
    selectedVessel,
    getDeckSlots,
    bookContainerInSlot,
    setActiveNav,
    setSelectedBay,
    setSelectedDeckSlotCode,
  } = useOperations();

  const [vesselId, setVesselId] = useState(selectedVessel.id);
  const [bay, setBay] = useState(24);
  const [slotCode, setSlotCode] = useState('C12');
  const [isoId, setIsoId] = useState('MRDU-192044-0');
  const [customerId, setCustomerId] = useState('cust-nusantara');
  const [type, setType] = useState<ContainerType>('40RF');
  const [originPort, setOriginPort] = useState('IDJKT');
  const [destinationPort, setDestinationPort] = useState('NLRTM');
  const [weightMt, setWeightMt] = useState('22.4');
  const [tempSetpointC, setTempSetpointC] = useState('12.0');
  const [cargoDescription, setCargoDescription] = useState('Specialty Arabica Green Beans');

  if (!bookModalOpen) return null;

  const openSlots = getDeckSlots(vesselId, bay).filter((s) => s.status === 'empty');
  const chosenSlot = openSlots.find((s) => s.slotCode === slotCode) ?? openSlots[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetSlot = chosenSlot?.slotCode ?? slotCode;
    const targetTier = chosenSlot?.tier ?? 86;
    const res = bookContainerInSlot({
      id: isoId,
      shortCode: `CNT-${targetSlot}`,
      vesselId,
      bay,
      tier: targetTier,
      slotCode: targetSlot,
      customerId,
      type,
      cargoDescription,
      bookingRef: `BL-${Math.floor(1000 + Math.random() * 8999)}`,
      originPort,
      destinationPort,
      weightMt: Number(weightMt) || 22.0,
      tempSetpointC: type === '40RF' ? Number(tempSetpointC) : undefined,
      humidityPct: type === '40RF' ? 65 : undefined,
    });
    if (res.ok) {
      setSelectedBay(bay);
      setSelectedDeckSlotCode(targetSlot);
      setBookModalOpen(false);
      setActiveNav('deck');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={() => setBookModalOpen(false)}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="mrd-card w-full max-w-md p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-[var(--mrd-text)]">
              Book &amp; Load Container Slot
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[var(--mrd-text-muted)]">
              Persists immediately to <code className="font-mono-tabular">mrd_mutations</code>{' '}
              browser cookie
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBookModalOpen(false)}
            className="rounded-lg p-1 text-[var(--mrd-text-muted)] hover:bg-[var(--mrd-surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-[12px]">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                Vessel
              </label>
              <select
                value={vesselId}
                onChange={(e) => setVesselId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-2 text-[12px] text-[var(--mrd-text)]"
              >
                {vessels.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                  Bay
                </label>
                <select
                  value={bay}
                  onChange={(e) => setBay(Number(e.target.value))}
                  className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-2 text-[12px] text-[var(--mrd-text)]"
                >
                  {[18, 20, 24, 26].map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                  Open Slot
                </label>
                <select
                  value={chosenSlot?.slotCode ?? slotCode}
                  onChange={(e) => setSlotCode(e.target.value)}
                  className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-2 text-[12px] text-[var(--mrd-text)]"
                >
                  {openSlots.length > 0 ? (
                    openSlots.map((s) => (
                      <option key={s.slotCode} value={s.slotCode}>
                        {s.slotCode}
                      </option>
                    ))
                  ) : (
                    <option value="C12">C12</option>
                  )}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                Container ISO ID
              </label>
              <input
                type="text"
                required
                value={isoId}
                onChange={(e) => setIsoId(e.target.value)}
                className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-3 py-2 text-[12px] font-semibold text-[var(--mrd-text)]"
              />
            </div>
            <div>
              <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                Equipment Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ContainerType)}
                className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-2 text-[12px] text-[var(--mrd-text)]"
              >
                <option value="40RF">40RF Reefer</option>
                <option value="40HC">40HC High-Cube Dry</option>
                <option value="20DG">20DG Hazmat IMDG</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
              Corporate Shipper Account
            </label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-2 text-[12px] text-[var(--mrd-text)]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.primaryPort})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                Origin
              </label>
              <select
                value={originPort}
                onChange={(e) => setOriginPort(e.target.value)}
                className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-2 text-[12px] text-[var(--mrd-text)]"
              >
                {SEED_PORTS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                Destination
              </label>
              <select
                value={destinationPort}
                onChange={(e) => setDestinationPort(e.target.value)}
                className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2 py-2 text-[12px] text-[var(--mrd-text)]"
              >
                {SEED_PORTS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
                {type === '40RF' ? 'Setpoint °C' : 'Weight MT'}
              </label>
              <input
                type="number"
                step="0.1"
                value={type === '40RF' ? tempSetpointC : weightMt}
                onChange={(e) =>
                  type === '40RF' ? setTempSetpointC(e.target.value) : setWeightMt(e.target.value)
                }
                className="font-mono-tabular mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-2.5 py-2 text-[12px] text-[var(--mrd-text)]"
              />
            </div>
          </div>

          <div>
            <label className="text-[10.5px] font-semibold text-[var(--mrd-text-muted)]">
              Cargo Description
            </label>
            <input
              type="text"
              value={cargoDescription}
              onChange={(e) => setCargoDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-3 py-2 text-[12px] text-[var(--mrd-text)]"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setBookModalOpen(false)}
            className="rounded-xl border border-[var(--mrd-border)] px-3.5 py-2 text-[12px] font-semibold text-[var(--mrd-text-secondary)] hover:bg-[var(--mrd-surface-subtle)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#1D63ED] px-4 py-2 text-[12px] font-semibold text-white shadow-sm hover:bg-[#1D4ED8] dark:bg-[#4B7BF5] dark:text-[#0A0F1A]"
          >
            Confirm &amp; Save Cookie
          </button>
        </div>
      </form>
    </div>
  );
};
