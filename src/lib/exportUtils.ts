import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  ContainerRecord,
  CustomerAccount,
  ResolvedDeckSlot,
  Vessel,
} from '../types/maritime';

export interface ReeferTelemetryPoint {
  timeLabel: string;
  tempC: number;
  setpointC: number;
  humidityPct: number;
}

function escapeCsvCell(value: string | number | boolean | undefined | null): string {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildContainersCsv(containers: ContainerRecord[]): string {
  const header = [
    'Container ISO',
    'Vessel',
    'Bay-Slot',
    'Equipment',
    'Status',
    'Customer',
    'Cargo Description',
    'Origin',
    'Destination',
    'Weight (MT)',
    'Setpoint (°C)',
    'Current Temp (°C)',
    'B/L Ref',
    'ETA',
  ];

  const rows = containers.map((c) => [
    c.id,
    c.vesselName,
    `Bay ${c.bay}-${c.slotCode}`,
    c.type,
    c.status,
    c.customerName,
    c.cargoDescription,
    `${c.originPort} (${c.originTerminal})`,
    `${c.destinationPort} (${c.destinationTerminal})`,
    c.weightMt.toFixed(1),
    c.tempSetpointC !== undefined ? c.tempSetpointC.toFixed(1) : '',
    c.tempCurrentC !== undefined ? c.tempCurrentC.toFixed(1) : '',
    c.bookingRef,
    c.etaLabel,
  ]);

  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function buildCustomersCsv(customers: CustomerAccount[]): string {
  const header = [
    'Account Name',
    'Tier',
    'Primary Hub',
    'Shipments',
    'Monthly TEU',
    'Freight Revenue (USD)',
    'Reliability (%)',
    'Trend (%)',
    'Sector',
  ];

  const rows = customers.map((c) => [
    c.name,
    c.tier,
    c.primaryPort,
    c.shipmentsCount,
    c.monthlyTeu,
    c.revenueUsd,
    c.reliabilityPct.toFixed(1),
    c.trendPct.toFixed(1),
    c.sector,
  ]);

  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function triggerCsvDownload(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildReeferTelemetryHistory(
  container: ContainerRecord,
): ReeferTelemetryPoint[] {
  const setpoint = container.tempSetpointC ?? -18.0;
  const current = container.tempCurrentC ?? setpoint;
  const baseHumidity = container.humidityPct ?? 66;
  const isExcursion = container.status === 'excursion' || Math.abs(current - setpoint) > 1.0;

  const labels = [
    '-22h',
    '-20h',
    '-18h',
    '-16h',
    '-14h',
    '-12h',
    '-10h',
    '-8h',
    '-6h',
    '-4h',
    '-2h',
    'Now',
  ];

  // Deterministic pseudo-noise keyed on ISO ID so series is stable across renders
  const seed = container.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  return labels.map((timeLabel, idx) => {
    const wave = Math.sin((idx + seed * 0.13) * 0.9) * 0.14;
    let tempC = setpoint + wave;

    if (isExcursion) {
      // Smooth ramp up over the last 5 telemetry intervals into the live excursion reading
      if (idx >= 7) {
        const ramp = (idx - 6) / 5;
        tempC = setpoint + (current - setpoint) * ramp + (idx === 11 ? 0 : wave * 0.5);
      }
    }
    if (idx === 11) {
      tempC = current;
    }

    const humidityPct = Math.round(
      baseHumidity + Math.cos((idx + seed * 0.07) * 0.7) * 2.5 + (isExcursion && idx >= 8 ? 4 : 0),
    );

    return {
      timeLabel,
      tempC: Number(tempC.toFixed(1)),
      setpointC: Number(setpoint.toFixed(1)),
      humidityPct,
    };
  });
}

export function generateBillOfLadingPdfDoc(
  container: ContainerRecord,
  vessel: Vessel,
): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner (Hydrographic Navy)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 86, 'F');
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 82, pageWidth, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('MERIDIAN', 40, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text('MARITIME CONTAINER SHIPPING & FLEET OPERATIONS', 40, 54);
  doc.text('ELECTRONIC SEA WAYBILL / BILL OF LADING', 40, 68);

  doc.setTextColor(255, 255, 255);
  doc.setFont('courier', 'bold');
  doc.setFontSize(13);
  doc.text(`B/L ${container.bookingRef}`, pageWidth - 40, 38, { align: 'right' });
  doc.setFont('courier', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(147, 197, 253);
  doc.text(`ISO: ${container.id}`, pageWidth - 40, 56, { align: 'right' });
  doc.text(`BAY ${container.bay}-${container.slotCode} · TIER ${container.tier}`, pageWidth - 40, 70, {
    align: 'right',
  });

  // Shipper & Vessel Summary Box
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('SHIPPER / CORPORATE ACCOUNT', 40, 114);
  doc.text('CARRIER VESSEL & VOYAGE', 310, 114);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(container.customerName, 40, 130);
  doc.text(vessel.name, 310, 130);

  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Account ID: ${container.customerId.toUpperCase()}`, 40, 146);
  doc.text(`${vessel.imo} · Flag ${vessel.flag} · CII Grade ${vessel.ciiGrade}`, 310, 146);
  doc.text(`Origin: ${container.originCity} (${container.originTerminal})`, 40, 162);
  doc.text(`Destination: ${container.destinationCity} (${container.destinationTerminal})`, 310, 162);

  // Manifest Specification Table
  autoTable(doc, {
    startY: 184,
    margin: { left: 40, right: 40 },
    head: [['Field', 'Declared Maritime Specification']],
    body: [
      ['Container ISO 6346 ID', `${container.id} (${container.shortCode})`],
      ['Equipment & Stowage', `${container.type} · Bay ${container.bay}, Slot ${container.slotCode}, Tier ${container.tier}`],
      ['Cargo Description', container.cargoDescription],
      ['Verified Gross Mass (VGM)', `${container.weightMt.toFixed(1)} Metric Tons`],
      ['Voyage Corridor & ETA', `${container.originPort} -> ${container.destinationPort} · ETA ${container.etaLabel}`],
      ['Current Operational Status', container.status.replace('_', ' ').toUpperCase()],
      [
        'Cold-Chain / IMDG Telemetry',
        container.tempSetpointC !== undefined
          ? `Reefer Setpoint ${container.tempSetpointC.toFixed(1)} °C · Live ${(container.tempCurrentC ?? container.tempSetpointC).toFixed(1)} °C · ${container.humidityPct ?? 65}% RH`
          : container.imdgClass
            ? `Dangerous Goods Declaration: ${container.imdgClass}`
            : 'Ambient General Cargo (Dry Sealed)',
      ],
    ],
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 9.5 },
    bodyStyles: { fontSize: 9.5, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 185 } },
  });

  // Verification Footer
  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 420;
  doc.setDrawColor(203, 213, 225);
  doc.line(40, finalY + 26, pageWidth - 40, finalY + 26);

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Issued electronically by MERIDIAN Fleet & Container Ops SaaS · Zero-DB Cookie Synced Manifest.',
    40,
    finalY + 44,
  );
  doc.text(
    `Generated UTC: ${new Date().toISOString().replace('T', ' ').slice(0, 19)} UTC`,
    pageWidth - 40,
    finalY + 44,
    { align: 'right' },
  );

  return doc;
}

export function downloadBillOfLadingPdf(container: ContainerRecord, vessel: Vessel): void {
  const doc = generateBillOfLadingPdfDoc(container, vessel);
  doc.save(`MERIDIAN-BL-${container.id}.pdf`);
}

export function generateBayStowagePdfDoc(
  vessel: Vessel,
  bay: number,
  slots: ResolvedDeckSlot[],
): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(`MERIDIAN · ${vessel.name} — Bay ${bay} Stowage Plan`, 36, 32);

  doc.setFont('courier', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `${vessel.imo} · Corridor ${vessel.originPort} -> ${vessel.destinationPort} · TEU ${vessel.teuLoaded.toLocaleString('en-US')}/${vessel.teuCapacity.toLocaleString('en-US')}`,
    36,
    50,
  );

  const rows = slots.map((s) => [
    `Bay ${s.bay}-${s.slotCode}`,
    `Tier ${s.tier} (${s.tier === 86 ? 'Port' : 'Stbd'})`,
    s.container ? s.container.id : 'OPEN CELL',
    s.container ? s.container.type : s.reeferPlugReady ? '440V Ready' : 'Dry Cell',
    s.container ? s.container.customerName : '—',
    s.container ? s.container.cargoDescription : 'Available for Booking',
    s.container ? `${s.container.weightMt.toFixed(1)} MT` : '0.0 MT',
    s.container && s.container.tempCurrentC !== undefined
      ? `${s.container.tempCurrentC.toFixed(1)} °C`
      : '—',
    s.status.toUpperCase(),
  ]);

  autoTable(doc, {
    startY: 86,
    margin: { left: 36, right: 36 },
    head: [['Slot', 'Deck Tier', 'Container ISO', 'Type', 'Customer', 'Cargo', 'Weight', 'Temp', 'State']],
    body: rows,
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [15, 23, 42] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  return doc;
}

export function downloadBayStowagePdf(
  vessel: Vessel,
  bay: number,
  slots: ResolvedDeckSlot[],
): void {
  const doc = generateBayStowagePdfDoc(vessel, bay, slots);
  doc.save(`MERIDIAN-${vessel.name.replace(/\s+/g, '-')}-Bay-${bay}.pdf`);
}
