import { useRef, type PointerEvent as ReactPointerEvent } from 'react';

const INTENT_PX = 8;
const DISTANCE_RATIO = 0.25;
const VELOCITY_PX_PER_MS = 0.11;
const EDGE_RESISTANCE = 0.3;
const SETTLE_MS = 200;
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

export interface SwipeCardOptions {
  /** Whether a step in that direction exists (-1 previous, +1 next). */
  readonly canGo: (direction: -1 | 1) => boolean;
  readonly onSwipe: (direction: -1 | 1) => void;
  readonly reducedMotion: boolean;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  dx: number;
  mode: 'pending' | 'horizontal' | 'vertical';
}

/**
 * Horizontal swipe on a card (C-17 D-08). Vertical intent is left to the page scroll
 * (`touch-action: pan-y`), the card follows the finger through `transform` set directly on
 * the element, resists past the edges, and changes step by distance or by a quick flick.
 */
export function useSwipeCard({ canGo, onSwipe, reducedMotion }: SwipeCardOptions) {
  const drag = useRef<DragState | null>(null);

  const settle = (element: HTMLElement, transform: string) => {
    element.style.transition = reducedMotion ? 'none' : `transform ${SETTLE_MS}ms ${EASE_OUT}`;
    element.style.transform = transform;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (drag.current || event.button > 0) return;
    if ((event.target as HTMLElement).closest('button, a')) return;
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: performance.now(),
      dx: 0,
      mode: 'pending',
    };
    event.currentTarget.style.transition = 'none';
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const state = drag.current;
    if (!state || event.pointerId !== state.pointerId) return;
    const moveX = event.clientX - state.startX;
    const moveY = event.clientY - state.startY;
    if (state.mode === 'pending' && Math.hypot(moveX, moveY) > INTENT_PX) {
      state.mode = Math.abs(moveX) > Math.abs(moveY) ? 'horizontal' : 'vertical';
      if (state.mode === 'horizontal') event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    if (state.mode !== 'horizontal') return;
    const direction: -1 | 1 = moveX < 0 ? 1 : -1;
    state.dx = canGo(direction) ? moveX : moveX * EDGE_RESISTANCE;
    if (!reducedMotion) event.currentTarget.style.transform = `translateX(${state.dx}px)`;
  };

  const finish = (event: ReactPointerEvent<HTMLElement>) => {
    const state = drag.current;
    if (!state || event.pointerId !== state.pointerId) return;
    drag.current = null;
    const element = event.currentTarget;
    if (state.mode !== 'horizontal') {
      element.style.transform = '';
      return;
    }
    const direction: -1 | 1 = state.dx < 0 ? 1 : -1;
    const elapsed = Math.max(1, performance.now() - state.startTime);
    const velocity = Math.abs(state.dx) / elapsed;
    const width = element.offsetWidth;
    const farEnough = Math.abs(state.dx) > width * DISTANCE_RATIO || velocity > VELOCITY_PX_PER_MS;
    if (!farEnough || !canGo(direction)) {
      settle(element, '');
      return;
    }
    onSwipe(direction);
    if (reducedMotion || typeof element.animate !== 'function') {
      element.style.transform = '';
      if (typeof element.animate === 'function') {
        element.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 150 });
      }
      return;
    }
    // The new step enters from the opposite side.
    element.style.transition = 'none';
    element.style.transform = '';
    element.animate(
      [
        { transform: `translateX(${direction * 40}%)`, opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: SETTLE_MS, easing: EASE_OUT }
    );
  };

  return { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish };
}
