import { flushSync } from 'react-dom';

type DocumentWithVT = Document & {
  startViewTransition?: (cb: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
    skipTransition?: () => void;
  };
};

/**
 * Circular Sonar Ripple theme switch using the native View Transitions API.
 * Expands smoothly from the clicked theme-toggle button's center (420ms, GPU clip-path).
 * Includes fill:'forwards' + safety timeout so WebGL canvases never stall the compositor.
 */
export function runCircularThemeTransition(
  originEl: HTMLElement | null,
  applyThemeChange: () => void,
): void {
  const doc = document as DocumentWithVT;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const root = document.documentElement;
  const clearSwitchGuard = () => {
    root.classList.remove('mrd-theme-switching');
  };

  if (!doc.startViewTransition || reducedMotion || !originEl) {
    root.classList.add('mrd-theme-switching');
    applyThemeChange();
    window.requestAnimationFrame(clearSwitchGuard);
    return;
  }

  const rect = originEl.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  try {
    // Suppress CSS property transitions during snapshot capture so all tokens & borders snap cleanly at frame 0
    root.classList.add('mrd-theme-switching');

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        applyThemeChange();
      });
    });

    const safetyTimer = window.setTimeout(() => {
      try {
        transition.skipTransition?.();
      } catch {
        // Ignore already-finished transition
      } finally {
        clearSwitchGuard();
      }
    }, 650);

    void transition.finished.finally(() => {
      window.clearTimeout(safetyTimer);
      clearSwitchGuard();
    });

    void transition.ready
      .then(() => {
        root.animate(
          [
            { clipPath: `circle(0px at ${x}px ${y}px)` },
            { clipPath: `circle(${endRadius}px at ${x}px ${y}px)` },
          ],
          {
            duration: 420,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {
        window.clearTimeout(safetyTimer);
        clearSwitchGuard();
      });
  } catch {
    applyThemeChange();
    clearSwitchGuard();
  }
}
