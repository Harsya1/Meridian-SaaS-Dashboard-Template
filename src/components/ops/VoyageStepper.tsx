import React from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import type { ShipmentStage } from '../../types/maritime';

interface VoyageStepperProps {
  stage: ShipmentStage;
  alertMode?: boolean;
  tone?: 'cobalt' | 'emerald' | 'crimson';
  compact?: boolean;
}

const STAGES: Array<{ id: ShipmentStage; label: string }> = [
  { id: 'booked', label: 'BOOKED' },
  { id: 'loaded', label: 'LOADED' },
  { id: 'transit', label: 'TRANSIT' },
  { id: 'berth', label: 'BERTH' },
  { id: 'delivered', label: 'DELIVRD' },
];

export const VoyageStepper: React.FC<VoyageStepperProps> = ({
  stage,
  alertMode = false,
  tone = 'cobalt',
  compact = false,
}) => {
  const activeIndex = STAGES.findIndex((s) => s.id === stage);

  const resolvedTone = alertMode ? 'crimson' : tone;
  const activeBg =
    resolvedTone === 'emerald'
      ? 'bg-emerald-500 text-white'
      : resolvedTone === 'crimson'
        ? 'bg-rose-500 text-white'
        : 'bg-[#2563EB] dark:bg-[#4B7BF5] text-white';

  const activeRing =
    resolvedTone === 'emerald'
      ? 'border-emerald-500 bg-emerald-500/15 ring-4 ring-emerald-500/20 text-emerald-500'
      : resolvedTone === 'crimson'
        ? 'border-rose-500 bg-rose-500/15 ring-4 ring-rose-500/20 text-rose-500'
        : 'border-[#2563EB] dark:border-[#4B7BF5] bg-[#2563EB]/15 ring-4 ring-[#2563EB]/15 text-[#2563EB] dark:text-[#60A5FA]';

  const connectorDone =
    resolvedTone === 'emerald'
      ? 'bg-emerald-500'
      : resolvedTone === 'crimson'
        ? 'bg-rose-500'
        : 'bg-[#2563EB] dark:bg-[#4B7BF5]';

  const activeText =
    resolvedTone === 'emerald'
      ? 'text-emerald-600 dark:text-emerald-400 font-bold'
      : resolvedTone === 'crimson'
        ? 'text-rose-600 dark:text-rose-400 font-bold'
        : 'text-[#2563EB] dark:text-[#60A5FA] font-bold';

  return (
    <div className="w-full">
      <div className="flex items-center">
        {STAGES.map((step, idx) => {
          const isCompleted = idx < activeIndex || (stage === 'delivered' && idx === activeIndex);
          const isCurrent = idx === activeIndex && stage !== 'delivered';
          const isAlertNode = alertMode && isCurrent;
          const label = isAlertNode ? 'ALERT' : step.label;

          return (
            <React.Fragment key={step.id}>
              <div className="flex flex-col items-center">
                <div
                  className={`flex items-center justify-center rounded-full transition-all ${
                    compact ? 'h-4 w-4' : 'h-5 w-5'
                  } ${
                    isCompleted
                      ? activeBg
                      : isCurrent
                        ? `border-2 ${activeRing}`
                        : 'border-2 border-slate-300 bg-transparent dark:border-slate-700'
                  }`}
                >
                  {isCompleted ? (
                    <Check className={compact ? 'h-2.5 w-2.5 stroke-[3]' : 'h-3 w-3 stroke-[3]'} />
                  ) : isAlertNode ? (
                    <AlertTriangle className="h-2.5 w-2.5" />
                  ) : isCurrent ? (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        resolvedTone === 'emerald'
                          ? 'bg-emerald-500'
                          : resolvedTone === 'crimson'
                            ? 'bg-rose-500'
                            : 'bg-[#2563EB] dark:bg-[#60A5FA]'
                      }`}
                    />
                  ) : null}
                </div>
                <span
                  className={`font-mono-tabular mt-1.5 tracking-wider uppercase ${
                    compact ? 'text-[8.5px]' : 'text-[9.5px]'
                  } ${
                    isCurrent || isAlertNode
                      ? activeText
                      : isCompleted
                        ? 'font-semibold text-[var(--mrd-text-secondary)]'
                        : 'text-[var(--mrd-text-muted)]'
                  }`}
                >
                  {label}
                </span>
              </div>

              {idx < STAGES.length - 1 && (
                <div
                  className={`mx-1 -mt-4 h-[2px] flex-1 rounded-full ${
                    idx < activeIndex ? connectorDone : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
