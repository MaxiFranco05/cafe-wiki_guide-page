import { useLayoutEffect, useRef, type RefObject } from 'react';

const FLIP_DURATION_MS = 200;
const FLIP_EASING = 'cubic-bezier(0.23, 1, 0.32, 1)';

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
      const top = item.getBoundingClientRect().top;
      next.set(key, top);
      const before = positions.current.get(key);
      const delta = before === undefined ? 0 : before - top;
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
