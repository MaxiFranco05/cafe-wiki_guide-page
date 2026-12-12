import { useCallback, useSyncExternalStore } from 'react';

export const NARROW_QUERY = '(max-width: 767px)';
/** Below Tailwind `sm` (640px): compact mobile layouts (C-16). */
export const PHONE_QUERY = '(max-width: 639px)';
/** Below Tailwind `lg` (1024px): phones and tablets, where the timer is not sticky (C-17). */
export const BELOW_LG_QUERY = '(max-width: 1023px)';
/** Very small phones (under 360 px): the flavor wheel opens as a list there (C-21). */
export const TINY_QUERY = '(max-width: 359px)';
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function hasMatchMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

/** Reactive `matchMedia`; false where the API is missing (SSR, older test environments). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!hasMatchMedia()) return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  const getSnapshot = useCallback(() => (hasMatchMedia() ? window.matchMedia(query).matches : false), [query]);
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
