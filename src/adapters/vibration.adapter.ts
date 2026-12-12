import type { BrewTimerEvent } from '../domain/timer';

export type VibrationEvent = Extract<BrewTimerEvent, 'phase_transition' | 'brew_completed'>;

/** Short buzz for a new phase, a distinct double buzz when the brew is done (C-17 D-11). */
export const VIBRATION_PATTERNS: Readonly<Record<VibrationEvent, readonly number[]>> = {
  phase_transition: [40],
  brew_completed: [80, 60, 80],
};

export interface VibrationNavigatorLike {
  vibrate?(pattern: number[]): boolean;
}

export interface VibrationAdapterDeps {
  readonly navigator?: VibrationNavigatorLike;
  readonly initialMuted?: boolean;
}

export interface VibrationAdapter {
  isSupported(): boolean;
  setMuted(muted: boolean): void;
  pulse(event: VibrationEvent): void;
}

function getDefaultNavigator(): VibrationNavigatorLike | undefined {
  return typeof navigator !== 'undefined' ? navigator : undefined;
}

/**
 * Encapsulates `navigator.vibrate` (Android browsers; Safari on iOS has no support).
 * Respects the shared alerts mute and never throws where the API is missing or blocked.
 */
export function createVibrationAdapter(deps?: VibrationAdapterDeps): VibrationAdapter {
  const nav = deps && 'navigator' in deps ? deps.navigator : getDefaultNavigator();
  let muted = deps?.initialMuted ?? false;

  const isSupported = (): boolean => typeof nav?.vibrate === 'function';

  return {
    isSupported,
    setMuted(next) {
      muted = next;
    },
    pulse(event) {
      if (muted || !nav || typeof nav.vibrate !== 'function') return;
      try {
        nav.vibrate([...VIBRATION_PATTERNS[event]]);
      } catch {
        // Some browsers throw when vibration is blocked by policy; the visual and audio cues remain.
      }
    },
  };
}
