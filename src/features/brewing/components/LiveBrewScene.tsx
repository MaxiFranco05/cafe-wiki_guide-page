import { useCallback } from 'react';
import { useLiveSceneProgress, type LiveSceneSample } from '../hooks/useLiveSceneProgress';
import type { BrewTimerClock } from '../hooks/useBrewTimer';
import { ProceduralBrewScene, type ProceduralBrewSceneProps } from './ProceduralBrewScene';

export interface LiveBrewSceneProps extends Omit<ProceduralBrewSceneProps, 'progress' | 'clock' | 'restingElapsedMs'> {
  /** Published phase progress (idle preview, paused, completed or reduced motion). */
  readonly progress: number;
  readonly live: boolean;
  readonly sample: () => LiveSceneSample | null;
  readonly clock: BrewTimerClock;
}

/**
 * Brew scene fed with smooth progress while the timer runs (C-19 follow-up). Keeping the
 * frequent state here means only the scene re-renders, never the whole timer.
 */
export function LiveBrewScene({ progress, live, sample, clock, phaseIndex = 0, ...sceneProps }: LiveBrewSceneProps) {
  const smooth = useLiveSceneProgress({ active: live, sample, clock, fallback: progress, phaseIndex });
  const phases = sceneProps.phases;
  // C-22 D-08: resting grains turn with the total brew time, read from the live sample.
  const restingElapsedMs = useCallback(() => {
    const current = sample();
    const phase = phases?.[current?.activePhaseIndex ?? phaseIndex];
    if (!current || !phase || phase.startTimeSeconds === undefined || phase.endTimeSeconds === undefined) return 0;
    const seconds = phase.startTimeSeconds + current.phaseProgress * (phase.endTimeSeconds - phase.startTimeSeconds);
    return seconds * 1000;
  }, [sample, phases, phaseIndex]);
  return (
    <ProceduralBrewScene
      {...sceneProps}
      phaseIndex={phaseIndex}
      progress={smooth}
      clock={clock}
      restingElapsedMs={live ? restingElapsedMs : undefined}
    />
  );
}
