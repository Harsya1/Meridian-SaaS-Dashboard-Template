import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

interface MagnetProps {
  strength?: number;
  maxOffset?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Restrained React Bits Magnet wrapper (max 4px pull) for primary CTAs.
 */
export const Magnet: React.FC<MagnetProps> = ({
  strength = 0.16,
  maxOffset = 4,
  className = '',
  children,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24 });

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onMouseMove={(e) => {
        if (!ref.current) return;
        const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) return;
        const rect = ref.current.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
        rawX.set(Math.max(-maxOffset, Math.min(maxOffset, dx)));
        rawY.set(Math.max(-maxOffset, Math.min(maxOffset, dy)));
      }}
      onMouseLeave={() => {
        rawX.set(0);
        rawY.set(0);
      }}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
};
