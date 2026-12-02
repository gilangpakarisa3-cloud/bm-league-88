export type HapticStyle = 'light' | 'selection' | 'medium' | 'heavy' | 'success' | 'warning';

const HAPTIC_PATTERNS: Record<HapticStyle, number | number[]> = {
  light: 6,
  selection: 8,
  medium: 14,
  heavy: 22,
  success: [10, 30, 12],
  warning: [16, 40, 16],
};

/**
 * Triggers subtle native tactile vibration where supported (Android Chrome / supported WebViews)
 * while safely no-oping on iOS Safari and desktop browsers or when reduced motion is enabled.
 */
export function triggerHaptic(style: HapticStyle = 'selection'): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate(HAPTIC_PATTERNS[style]);
    }
  } catch {
    // Ignore restricted vibration calls gracefully
  }
}
