import React, { useState } from 'react';
import { Cookie, RotateCcw, X } from 'lucide-react';
import { useOperations } from '../../context/OperationsContext';
import type { CookieKey } from '../../types/maritime';

interface CookieStorageInspectorProps {
  mode?: 'card' | 'modal';
}

const BAR_COLORS: Record<string, string> = {
  emerald: 'bg-emerald-500',
  cobalt: 'bg-[#2563EB] dark:bg-[#4B7BF5]',
  amber: 'bg-amber-500',
  crimson: 'bg-rose-500',
};

export const CookieStorageInspector: React.FC<CookieStorageInspectorProps> = ({
  mode = 'card',
}) => {
  const { cookieStats, resetDemoState, cookieInspectorOpen, setCookieInspectorOpen } =
    useOperations();
  const [expandedKey, setExpandedKey] = useState<CookieKey | null>(null);

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Cookie className="h-4 w-4 text-[var(--mrd-accent)]" />
            <h3 className="text-[13.5px] font-bold text-[var(--mrd-text)]">
              Cookie Storage Inspector (No DB)
            </h3>
          </div>
          <p className="font-mono-tabular mt-0.5 text-[11px] text-[var(--mrd-text-muted)]">
            {cookieStats.totalBytes.toLocaleString('en-US')} B across {cookieStats.items.length}{' '}
            cookies · 4,096 B/cookie cap
          </p>
        </div>
        {mode === 'modal' && (
          <button
            type="button"
            onClick={() => setCookieInspectorOpen(false)}
            className="rounded-lg p-1 text-[var(--mrd-text-muted)] hover:bg-[var(--mrd-surface-subtle)] hover:text-[var(--mrd-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-3.5 space-y-2.5">
        {cookieStats.items.map((item) => {
          const isOpen = expandedKey === item.key;
          return (
            <div key={item.key}>
              <button
                type="button"
                onClick={() => setExpandedKey(isOpen ? null : item.key)}
                className="flex w-full items-center justify-between text-left text-[11.5px]"
              >
                <span className="truncate font-medium text-[var(--mrd-text)]">
                  <code className="font-mono-tabular font-semibold">{item.label}</code>{' '}
                  <span className="text-[var(--mrd-text-muted)]">({item.subtitle})</span>
                </span>
                <span className="font-mono-tabular ml-2 shrink-0 font-semibold text-[var(--mrd-text-secondary)]">
                  {item.bytes} B
                </span>
              </button>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${BAR_COLORS[item.tone]}`}
                  style={{ width: `${Math.max(item.bytes > 0 ? 6 : 0, item.percent)}%` }}
                />
              </div>
              {isOpen && (
                <pre className="font-mono-tabular mt-1.5 max-h-24 overflow-auto rounded-lg border border-[var(--mrd-border)] bg-[var(--mrd-surface-subtle)] p-2 text-[10px] break-all whitespace-pre-wrap text-[var(--mrd-text-secondary)]">
                  {item.rawPreview}
                </pre>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={resetDemoState}
        className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--mrd-crimson-border)] bg-[var(--mrd-crimson-soft)] px-3 py-2 text-[12px] font-semibold text-[var(--mrd-crimson)] transition hover:brightness-95"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Reset All Demo Cookies</span>
      </button>
    </div>
  );

  if (mode === 'card') {
    return <div className="mrd-card h-full p-4">{content}</div>;
  }

  if (!cookieInspectorOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={() => setCookieInspectorOpen(false)}
    >
      <div
        className="mrd-card w-full max-w-lg p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {content}
      </div>
    </div>
  );
};
