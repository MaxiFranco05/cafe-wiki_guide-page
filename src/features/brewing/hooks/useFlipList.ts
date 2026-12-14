import { useLayoutEffect, useRef, type RefObject } from 'react';

/** C-22 D-09: same movement as the focus list (360 ms, --ease-in-out). */
const FLIP_DURATION_MS = 360;
const FLIP_EASING = 'cubic-bezier(0.77, 0, 0.175, 1)';
/** Slide of a leaving row, same as `.brew-timeline-row.is-leaving`. */
const LEAVE_SLIDE_PX = 24;

/**
 * FLIP for a list whose items disappear: remembers where each `[data-flip-key]` child was and,
 * after the DOM changes, animates the ones that moved back into place with `transform` only
 * (no height animation). Skipped with reduced motion or where WAAPI is missing (C-17 D-09).
 */
export function useFlipList(containerRef: RefObject<HTMLElement | null>, enabled: boolean): void {
  const positions = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const items = Array.from(container.querySelectorAll<HTMLElement>('[data-flip-key]'));
    const next = new Map<string, number>();
    for (const item of items) {
      const key = item.dataset.flipKey;
      if (!key) continue;
      // Page coordinates, so scrolling between two renders is not taken as movement.
      const top = item.getBoundingClientRect().top + window.scrollY;
      next.set(key, top);
      const before = positions.current.get(key);
      const delta = before === undefined ? 0 : before - top;
      const isLeaving = item.classList.contains('is-leaving');
      if (enabled && delta !== 0 && isLeaving && typeof item.animate === 'function') {
        // C-22 D-09: the leaving row left the flow; keep it where it was while it slides right and fades.
        item.animate(
          [
            { transform: `translateY(${delta}px)`, opacity: 1 },
            { transform: `translate(${LEAVE_SLIDE_PX}px, ${delta}px)`, opacity: 0 },
          ],
          { duration: FLIP_DURATION_MS, easing: FLIP_EASING, fill: 'forwards' },
        );
        continue;
      }
      if (enabled && delta !== 0 && typeof item.animate === 'function') {
        item.animate([{ transform: `translateY(${delta}px)` }, { transform: 'translateY(0)' }], {
          duration: FLIP_DURATION_MS,
          easing: FLIP_EASING,
        });
      }
    }
    positions.current = next;
  });
}
