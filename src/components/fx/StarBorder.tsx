import React from 'react';

interface StarBorderProps {
  tone?: 'crimson' | 'cyan' | 'emerald';
  active?: boolean;
  className?: string;
  children: React.ReactNode;
}

const TONE_GRADIENTS: Record<'crimson' | 'cyan' | 'emerald', string> = {
  crimson:
    'conic-gradient(from 0deg, transparent 0deg, transparent 275deg, rgba(244,63,94,0.85) 330deg, transparent 360deg)',
  cyan:
    'conic-gradient(from 0deg, transparent 0deg, transparent 275deg, rgba(34,211,238,0.85) 330deg, transparent 360deg)',
  emerald:
    'conic-gradient(from 0deg, transparent 0deg, transparent 275deg, rgba(16,185,129,0.8) 330deg, transparent 360deg)',
};

/**
 * Animated orbital border sheen reserved strictly for high-signal alerts
 * (Reefer Excursion & Empty Vessel Auto-Loading).
 */
export const StarBorder: React.FC<StarBorderProps> = ({
  tone = 'cyan',
  active = true,
  className = '',
  children,
}) => {
  if (!active) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl p-[1.5px] ${className}`}>
      <div
        aria-hidden="true"
        className="mrd-star-orbit pointer-events-none absolute -inset-[120%]"
        style={{ background: TONE_GRADIENTS[tone] }}
      />
      <div className="relative z-[1] h-full w-full rounded-[14.5px]">{children}</div>
    </div>
  );
};
