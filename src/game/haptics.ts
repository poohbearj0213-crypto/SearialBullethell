/**
 * Unified Haptic Feedback Engine utilizing the Web Vibration API
 * for touch devices and mobile browsers.
 */

export type HapticPreset =
  | 'polarity'
  | 'graze'
  | 'touch'
  | 'hit'
  | 'laser'
  | 'homing'
  | 'absorb'
  | 'powerup'
  | 'boss_kill'
  | 'ui';

export function triggerHaptic(preset: HapticPreset | number | number[]): void {
  if (typeof window === 'undefined' || !('vibrate' in navigator)) return;

  try {
    if (typeof preset === 'number' || Array.isArray(preset)) {
      navigator.vibrate(preset);
      return;
    }

    switch (preset) {
      case 'polarity':
        // Crisp, distinct single pulse for polarity switching
        navigator.vibrate([18]);
        break;
      case 'graze':
        // Ultra-fast subtle haptic tick for close-call bullet grazing
        navigator.vibrate(10);
        break;
      case 'touch':
        // Minimal subtle feedback for touch control inputs / canvas drag
        navigator.vibrate(8);
        break;
      case 'hit':
        // Intense multi-phase rumble for player impact / hull damage
        navigator.vibrate([100, 40, 80]);
        break;
      case 'laser':
        // High-frequency energy discharge pulse
        navigator.vibrate([40, 20, 60]);
        break;
      case 'homing':
        // Staccato triple pulse for homing missile volley
        navigator.vibrate([15, 20, 15, 20, 15]);
        break;
      case 'absorb':
        // Gentle absorption pulse for matching polarity bullets
        navigator.vibrate(12);
        break;
      case 'powerup':
        // Ascending dual pulse for powerup / upgrade collection
        navigator.vibrate([20, 30, 25]);
        break;
      case 'boss_kill':
        // Heavy multi-burst celebration pulse for boss destruction
        navigator.vibrate([120, 50, 150, 50, 200]);
        break;
      case 'ui':
        // Clean tactile click for UI navigation buttons
        navigator.vibrate(12);
        break;
    }
  } catch {
    // Ignore browser context / permission errors safely
  }
}
