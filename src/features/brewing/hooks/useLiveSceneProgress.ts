import { useEffect, useState } from 'react';
import type { BrewTimerClock } from './useBrewTimer';

/** Scene refresh while brewing: ~8 per second keeps motion continuous without per-frame renders. */
export const SCENE_FRAME_MS = 125;
const MIN_PROGRESS_STEP = 0.002;

export interface LiveSceneSample {
  readonly activePhaseIndex: number;
  readonly phaseProgress: number;
}

export interface UseLiveSceneProgressOptions {
  /** True while the brew runs and motion is allowed. */
  readonly active: boolean;
  /** Live engine reading (no React state involved); null when not running. */
  readonly sample: () => LiveSceneSample | null;
  readonly clock: BrewTimerClock;
  /** Published progress, used when inactive and as the starting value. */
  readonly fallback: number;
  /** Phase the scene is drawing; samples from another phase are ignored until the parent catches up. */
  readonly phaseIndex: number;
}

/**
 * Smooth phase progress for the procedural scene (C-19 follow-up). The timer only publishes
 * progress every second or 1 % of the phase, which made long phases advance in visible steps.
 * This hook samples the monotonic engine on its own throttled rAF loop, so only the component
 * that uses it re-renders, a few times per second.
 */
export function useLiveSceneProgress({ active, sample, clock, fallback, phaseIndex }: UseLiveSceneProgressOptions): number {
  const [live, setLive] = useState<number | null>(null);

  useEffect(() => {
    setLive(null);
    if (!active) return undefined;
    let frameId = 0;
    let last = Number.NEGATIVE_INFINITY;
    let lastProgress = Number.NaN;
    const frame = () => {
      const now = clock.now();
      if (now - last >= SCENE_FRAME_MS) {
        last = now;
        const reading = sample();
        if (reading && reading.activePhaseIndex === phaseIndex) {
          const progress = reading.phaseProgress;
          if (!(Math.abs(progress - lastProgress) < MIN_PROGRESS_STEP)) {
            lastProgress = progress;
            setLive(progress);
          }
        }
      }
      frameId = clock.requestFrame(frame);
    };
    frameId = clock.requestFrame(frame);
    return () => clock.cancelFrame(frameId);
  }, [active, sample, clock, phaseIndex]);

  return active && live !== null ? live : fallback;
}
