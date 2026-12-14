import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { BrewTimerClock } from '../../hooks/useBrewTimer';
import { restingGrainAngle } from '../../scene/grains';

/** `idle`: own counter from mount; `live`: total brew time; `frozen`: keep the last angle. */
export type RestingGrainsMode = 'idle' | 'live' | 'frozen';

/**
 * C-22 D-08: rotates every resting grain (`.scene-spin-rest`) with one shared angle that jumps
 * REST_JUMPS_PER_SECOND times per second. Writes the transform directly on the grain groups, so
 * neither the scene nor the timer re-renders (RN-UX-04); DOM writes happen only when the
 * quantised angle changes.
 */
export function useRestingGrains(
  rootRef: RefObject<HTMLElement | null>,
  mode: RestingGrainsMode,
  clock: BrewTimerClock,
  elapsedMs?: () => number,
): void {
  const angleRef = useRef<number | null>(null);
  const elapsedRef = useRef(elapsedMs);
  elapsedRef.current = elapsedMs;

  const apply = () => {
    const root = rootRef.current;
    if (!root || angleRef.current === null) return;
    const value = `rotate(${angleRef.current}deg)`;
    root.querySelectorAll<SVGGElement>('.scene-spin-rest').forEach((group) => {
      if (group.style.transform !== value) group.style.transform = value;
    });
  };
  const applyRef = useRef(apply);
  applyRef.current = apply;

  // Grains mounted by a re-render (more slurry, next phase) take the current angle at once.
  useLayoutEffect(() => {
    applyRef.current();
  });

  useEffect(() => {
    if (mode === 'frozen') return undefined;
    const start = clock.now();
    let frame = 0;
    const tick = () => {
      const live = mode === 'live' ? elapsedRef.current : undefined;
      const angle = restingGrainAngle(live ? live() : clock.now() - start);
      if (angle !== angleRef.current) {
        angleRef.current = angle;
        applyRef.current();
      }
      frame = clock.requestFrame(tick);
    };
    tick();
    return () => clock.cancelFrame(frame);
  }, [mode, clock]);
}
