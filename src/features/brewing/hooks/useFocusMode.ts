import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/** Marker of the history entry added on entering focus mode (C-22 D-06, D-09). */
export const FOCUS_HISTORY_KEY = 'brewFocus';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function isFocusEntry(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as Record<string, unknown>)[FOCUS_HISTORY_KEY] === true;
}

export interface FocusMode {
  readonly focused: boolean;
  readonly enter: () => void;
  readonly exit: () => void;
}

/**
 * C-22 focus mode of the timer panel. Not persisted. Entering adds a same-URL history entry so
 * the phone's Back closes the mode instead of leaving the station; the X and Escape consume it.
 * After a reload on that entry, the first Back skips it once (D-09). While open: Escape exits,
 * Tab stays inside the panel and the page does not scroll.
 */
export function useFocusMode(
  panelRef: RefObject<HTMLElement | null>,
  entryRef: RefObject<HTMLElement | null>,
): FocusMode {
  const [focused, setFocused] = useState(false);
  const focusedRef = useRef(false);
  const consumingRef = useRef(false);
  const skipNextPopRef = useRef(false);
  const scrollYRef = useRef(0);

  useEffect(() => {
    if (isFocusEntry(window.history.state)) skipNextPopRef.current = true;
    const onPop = () => {
      if (consumingRef.current) {
        consumingRef.current = false;
        return;
      }
      if (focusedRef.current) {
        focusedRef.current = false;
        setFocused(false);
        return;
      }
      if (skipNextPopRef.current) {
        skipNextPopRef.current = false;
        window.history.back();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const enter = useCallback(() => {
    if (focusedRef.current) return;
    scrollYRef.current = window.scrollY;
    const current = typeof window.history.state === 'object' && window.history.state !== null ? window.history.state : {};
    window.history.pushState({ ...current, [FOCUS_HISTORY_KEY]: true }, '', window.location.href);
    focusedRef.current = true;
    setFocused(true);
  }, []);

  const exit = useCallback(() => {
    if (!focusedRef.current) return;
    focusedRef.current = false;
    consumingRef.current = true;
    setFocused(false);
    window.history.back();
  }, []);

  // Scroll lock, Escape, focus trap and focus return.
  const wasFocusedRef = useRef(false);
  useEffect(() => {
    if (!focused) {
      if (wasFocusedRef.current) {
        wasFocusedRef.current = false;
        entryRef.current?.focus();
        const y = scrollYRef.current;
        if (typeof window.scrollTo === 'function' && window.scrollY !== y) {
          try {
            window.scrollTo(0, y);
          } catch {
            // jsdom: scrollTo is not implemented.
          }
        }
      }
      return undefined;
    }
    wasFocusedRef.current = true;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    // The app <main> is its own stacking context (z-10), below the sticky header and the tab bar:
    // lift it while focus mode is open so the fixed panel covers them.
    root.dataset.brewFocus = 'true';
    entryRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        exit();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.closest('[hidden]'));
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      root.style.overflow = previousOverflow;
      delete root.dataset.brewFocus;
    };
  }, [focused, exit, panelRef, entryRef]);

  return { focused, enter, exit };
}
