import { useEffect, useRef, type RefObject } from 'react';
import { easeInOutCubic } from '../../scene/projection';

export const CAMERA_TILT_MS = 900;

function writeCamera(element: HTMLElement, angle: number): void {
  element.style.setProperty('--cam-sin', Math.sin(angle).toFixed(4));
  element.style.setProperty('--cam-cos', Math.cos(angle).toFixed(4));
}

/**
 * Tilts the scene camera toward `targetAngle` without re-rendering React: a bounded
 * requestAnimationFrame loop writes --cam-sin / --cam-cos and data-tilting on the wrapper.
 * With reduced motion the angle switches immediately. Interrupting a tilt continues from the
 * current angle.
 */
export function useCameraTilt(
  wrapperRef: RefObject<HTMLElement | null>,
  targetAngle: number,
  reducedMotion: boolean,
): void {
  const angleRef = useRef<number | null>(null);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    const element = wrapperRef.current;
    if (!element) return undefined;

    const stop = () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };

    const from = angleRef.current;
    if (from === null || reducedMotion || Math.abs(from - targetAngle) < 1e-4) {
      stop();
      angleRef.current = targetAngle;
      writeCamera(element, targetAngle);
      element.dataset.tilting = 'false';
      return stop;
    }

    stop();
    const start = performance.now();
    element.dataset.tilting = 'true';
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / CAMERA_TILT_MS);
      const angle = from + (targetAngle - from) * easeInOutCubic(k);
      angleRef.current = angle;
      writeCamera(element, angle);
      if (k < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        frameRef.current = null;
        element.dataset.tilting = 'false';
      }
    };
    frameRef.current = requestAnimationFrame(step);
    return stop;
  }, [wrapperRef, targetAngle, reducedMotion]);
}
