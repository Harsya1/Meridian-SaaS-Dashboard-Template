import React, { useCallback, useRef } from 'react';

interface ClickSparkProps {
  sparkColor?: string;
  sparkCount?: number;
  sparkRadius?: number;
  durationMs?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Restrained React Bits ClickSpark wrapper for high-signal confirmation buttons
 * (Client Deal Approved & Load Container into Slot). Zero overhead when idle.
 */
export const ClickSpark: React.FC<ClickSparkProps> = ({
  sparkColor = '#10B981',
  sparkCount = 8,
  sparkRadius = 22,
  durationMs = 300,
  className = '',
  children,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const fireSpark = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) return;

      const host = hostRef.current;
      const canvas = canvasRef.current;
      if (!host || !canvas) return;

      const rect = host.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const start = performance.now();

      const draw = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs);
        ctx.clearRect(0, 0, rect.width, rect.height);
        if (progress >= 1) return;

        const eased = 1 - Math.pow(1 - progress, 3);
        const dist = eased * sparkRadius;
        const len = (1 - eased) * 7;

        ctx.strokeStyle = sparkColor;
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 1 - progress;

        for (let i = 0; i < sparkCount; i++) {
          const angle = (i / sparkCount) * Math.PI * 2;
          const x1 = cx + Math.cos(angle) * dist;
          const y1 = cy + Math.sin(angle) * dist;
          const x2 = cx + Math.cos(angle) * (dist + len);
          const y2 = cy + Math.sin(angle) * (dist + len);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
        requestAnimationFrame(draw);
      };

      requestAnimationFrame(draw);
    },
    [sparkColor, sparkCount, sparkRadius, durationMs],
  );

  return (
    <div
      ref={hostRef}
      onClickCapture={fireSpark}
      className={`relative inline-flex ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />
      {children}
    </div>
  );
};
