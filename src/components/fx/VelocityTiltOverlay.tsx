import React, { useEffect } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';

interface VelocityTiltOverlayProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Tactile DragOverlay wrapper for @dnd-kit: tracks real horizontal pointer velocity
 * and tilts the lifted container/widget card smoothly (±4.5 deg) with spring landing physics.
 */
export const VelocityTiltOverlay: React.FC<VelocityTiltOverlayProps> = ({
  children,
  className = '',
}) => {
  const rawVelX = useMotionValue(0);
  const smoothVelX = useSpring(rawVelX, { stiffness: 360, damping: 26 });
  const rotateZ = useTransform(smoothVelX, [-35, 35], [-4.5, 4.5]);

  useEffect(() => {
    let lastX: number | null = null;
    let decayTimer: number | null = null;

    const onPointerMove = (e: PointerEvent) => {
      if (lastX !== null) {
        const dx = e.clientX - lastX;
        rawVelX.set(Math.max(-35, Math.min(35, dx * 1.4)));
      }
      lastX = e.clientX;
      if (decayTimer) window.clearTimeout(decayTimer);
      decayTimer = window.setTimeout(() => rawVelX.set(0), 65);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (decayTimer) window.clearTimeout(decayTimer);
    };
  }, [rawVelX]);

  return (
    <motion.div
      style={{ rotateZ }}
      initial={{ scale: 0.98, opacity: 0.9 }}
      animate={{ scale: 1.04, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 28 }}
      className={`pointer-events-none ${className}`}
    >
      {children}
    </motion.div>
  );
};
