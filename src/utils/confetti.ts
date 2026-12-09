import confetti from 'canvas-confetti';

/**
 * Safely triggers celebratory confetti without ever throwing in headless or restricted canvas environments.
 */
export const fireConfetti = (options?: confetti.Options): void => {
  try {
    if (typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    if (typeof canvas.getContext !== 'function') return;
    confetti(options);
  } catch {
    // Visual effect only — never interrupt payments or check-ins
  }
};
