import React, { useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowUpDown, Box, Download, FileText, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useOperations } from '../../context/OperationsContext';
import { EquipmentTypeAsset } from '../icons/MaritimeAssets';
import {
  buildContainersCsv,
  downloadBillOfLadingPdf,
  triggerCsvDownload,
} from '../../lib/exportUtils';
import type { ContainerRecord, ContainerStatus, ContainerType } from '../../types/maritime';

const columnHelper = createColumnHelper<ContainerRecord>();

export const ContainersView: React.FC = () => {
  const {
    containers,
    vessels,
    updateContainerStatus,
    setBookModalOpen,
    setActiveNav,
    selectVessel,
    setSelectedBay,
    setSelectedDeckSlotCode,
    openContainerDrawer,
  } = useOperations();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ContainerType>('all');
  const [sorting, setSorting] = useState<SortingState>([]);

  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    return containers.filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.shortCode.toLowerCase().includes(q) ||
        c.vesselName.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.cargoDescription.toLowerCase().includes(q) ||
        c.originPort.toLowerCase().includes(q) ||
        c.destinationPort.toLowerCase().includes(q)
      );
    });
  }, [containers, query, typeFilter]);

  const columns = useMemo(
    () => [
      columnHelper.accessor('id', {
        header: 'Container ISO',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openContainerDrawer(row.id)}
                className="font-mono-tabular whitespace-nowrap font-bold text-[var(--mrd-text)] underline-offset-2 hover:text-[var(--mrd-accent)] hover:underline"
              >
                {info.getValue()}
              </button>
              {row.createdViaCookie && (
                <span className="rounded bg-[#2563EB] px-1.5 py-0.5 text-[9px] font-bold text-white">
                  COOKIE
                </span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('vesselName', {
        header: 'Vessel & Slot',
        cell: (info) => {
          const row = info.row.original;
          return (
            <button
              type="button"
              onClick={() => {
                selectVessel(row.vesselId);
                setSelectedBay(row.bay);
                setSelectedDeckSlotCode(row.slotCode);
                setActiveNav('deck');
              }}
              className="text-left hover:text-[var(--mrd-accent)]"
            >
              <div className="font-semibold text-[var(--mrd-text)]">{info.getValue()}</div>
              <div className="font-mono-tabular text-[10.5px] text-[var(--mrd-text-muted)]">
                Bay {row.bay}-{row.slotCode} · {row.bookingRef}
              </div>
            </button>
          );
        },
      }),
      columnHelper.accessor('customerName', {
        header: 'Customer / Shipper',
        cell: (info) => (
          <span className="font-medium text-[var(--mrd-text-secondary)]">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('type', {
        header: 'Equip & Cargo',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div>
              <div className="flex items-center gap-2">
                <EquipmentTypeAsset type={row.type} size={22} />
                <span className="font-mono-tabular rounded-md border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--mrd-text)]">
                  {row.type}
                </span>
                <span className="truncate text-[12px] text-[var(--mrd-text)]">
                  {row.cargoDescription}
                </span>
              </div>
              {row.tempCurrentC !== undefined && (
                <div
                  className={`font-mono-tabular mt-0.5 text-[10.5px] font-semibold ${
                    row.status === 'excursion'
                      ? 'text-[var(--mrd-crimson)]'
                      : 'text-[var(--mrd-emerald)]'
                  }`}
                >
                  {row.tempCurrentC.toFixed(1)}°C / Set {row.tempSetpointC?.toFixed(1)}°C
                </div>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('originPort', {
        header: 'Corridor',
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="font-mono-tabular">
              <div className="font-semibold text-[var(--mrd-text)]">
                {row.originPort} → {row.destinationPort}
              </div>
              <div className="text-[10px] text-[var(--mrd-text-muted)]">{row.etaLabel}</div>
            </div>
          );
        },
      }),
      columnHelper.accessor('weightMt', {
        header: 'Weight',
        cell: (info) => (
          <span className="font-mono-tabular text-[var(--mrd-text-secondary)]">
            {info.getValue().toFixed(1)} MT
          </span>
        ),
      }),
      columnHelper.accessor('status', {
        header: 'Status (Cookie Sync)',
        cell: (info) => {
          const row = info.row.original;
          const val = info.getValue();
          const cls =
            val === 'excursion'
              ? 'border-[var(--mrd-crimson-border)] bg-[var(--mrd-crimson-soft)] text-[var(--mrd-crimson)]'
              : val === 'reserved' || val === 'pending_customs'
                ? 'border-[var(--mrd-amber-border)] bg-[var(--mrd-amber-soft)] text-[var(--mrd-amber)]'
                : val === 'delivered' || val === 'loaded'
                  ? 'border-[var(--mrd-emerald-border)] bg-[var(--mrd-emerald-soft)] text-[var(--mrd-emerald)]'
                  : 'border-[var(--mrd-accent-border)] bg-[var(--mrd-accent-soft)] text-[var(--mrd-accent)]';
          return (
            <div className="flex items-center gap-1.5">
              <select
                aria-label={`Status for ${row.id}`}
                value={val}
                onChange={(e) => updateContainerStatus(row.id, e.target.value as ContainerStatus)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold outline-none ${cls}`}
              >
                <option value="loaded">Loaded OK</option>
                <option value="reserved">Reserved</option>
                <option value="in_transit">In Transit</option>
                <option value="pending_customs">Pending Customs</option>
                <option value="excursion">Excursion Alert</option>
                <option value="delivered">Delivered</option>
              </select>
              <button
                type="button"
                title="Download Official Bill of Lading PDF"
                onClick={() => {
                  const v = vessels.find((item) => item.id === row.vesselId) ?? vessels[0];
                  downloadBillOfLadingPdf(row, v);
                  toast.success(`Downloaded Official B/L PDF (${row.id})`);
                }}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--mrd-border)] bg-[var(--mrd-surface)] text-[var(--mrd-text-muted)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-accent)]"
              >
                <FileText className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        },
      }),
    ],
    [
      vessels,
      selectVessel,
      setSelectedBay,
      setSelectedDeckSlotCode,
      setActiveNav,
      updateContainerStatus,
      openContainerDrawer,
    ],
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-[var(--mrd-canvas)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-[18px] font-bold tracking-tight text-[var(--mrd-text)]">
            <Box className="h-5 w-5 text-[var(--mrd-accent)]" />
            <span>Containers &amp; Bill of Lading Manifest</span>
          </h1>
          <p className="font-mono-tabular mt-0.5 text-[11.5px] text-[var(--mrd-text-muted)]">
            {filteredData.length} of {containers.length} ISO containers · Inline edits sync to
            mrd_mutations cookie
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mrd-text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ISO, vessel, shipper..."
              className="w-56 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] py-1.5 pr-3 pl-8.5 text-[12px] text-[var(--mrd-text)] outline-none focus:border-[var(--mrd-accent)]"
            />
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] p-1">
            {(['all', '40HC', '40RF', '20DG'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`font-mono-tabular rounded-lg px-2.5 py-1 text-[11px] font-semibold uppercase transition ${
                  typeFilter === t
                    ? 'bg-[#2563EB] text-white dark:bg-[#4B7BF5] dark:text-[#0A0F1A]'
                    : 'text-[var(--mrd-text-muted)] hover:text-[var(--mrd-text)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="export-containers-csv"
            onClick={() => {
              triggerCsvDownload(buildContainersCsv(filteredData), 'meridian-containers-manifest.csv');
              toast.success(`Exported ${filteredData.length} containers to CSV`);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--mrd-border)] bg-[var(--mrd-surface)] px-3 py-1.5 text-[12px] font-semibold text-[var(--mrd-text-secondary)] transition hover:border-[var(--mrd-accent)] hover:text-[var(--mrd-accent)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setBookModalOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-[#1D63ED] px-3 py-1.5 text-[12px] font-semibold text-white shadow-sm hover:bg-[#1D4ED8] dark:bg-[#4B7BF5] dark:text-[#0A0F1A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Book Container</span>
          </button>
        </div>
      </div>

      <div className="mrd-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-[12px]">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr
                  key={hg.id}
                  className="border-b border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] text-[10.5px] font-bold tracking-wider text-[var(--mrd-text-muted)] uppercase"
                >
                  {hg.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3">
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:text-[var(--mrd-text)]"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                      </button>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-[var(--mrd-border)]">
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={`transition ${
                    row.original.status === 'excursion'
                      ? 'bg-[#FEF2F2] dark:bg-[#24131D]'
                      : 'hover:bg-[var(--mrd-surface-subtle)]'
                  }`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
