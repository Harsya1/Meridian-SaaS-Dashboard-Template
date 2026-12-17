import React, { useEffect, useState } from 'react';

const GLYPHS = '0123456789ABCDEF°NSEW';

interface DecryptedTextProps {
  text: string;
  className?: string;
  durationMs?: number;
}

/**
 * Short, crisp AIS telemetry decode effect (~220ms) when vessel IMO/coordinates change.
 * Respects prefers-reduced-motion automatically.
 */
export const DecryptedText: React.FC<DecryptedTextProps> = ({
  text,
  className = '',
  durationMs = 220,
}) => {
  const [rendered, setRendered] = useState(text);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setRendered(text);
      return;
    }

    const totalFrames = Math.max(4, Math.round(durationMs / 32));
    let frame = 0;

    const timer = window.setInterval(() => {
      frame++;
      const revealCount = Math.floor((frame / totalFrames) * text.length);
      if (frame >= totalFrames) {
        setRendered(text);
        window.clearInterval(timer);
        return;
      }

      const scrambled = text
        .split('')
        .map((ch, idx) => {
          if (idx < revealCount || ch === ' ' || ch === '·' || ch === '→') return ch;
          return GLYPHS[(idx * 7 + frame * 5) % GLYPHS.length];
        })
        .join('');
      setRendered(scrambled);
    }, 32);

    return () => window.clearInterval(timer);
  }, [text, durationMs]);

  return <span className={`font-mono-tabular ${className}`}>{rendered}</span>;
};
