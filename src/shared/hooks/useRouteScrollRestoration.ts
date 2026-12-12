import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/**
 * Scroll handling for the declarative router (BrowserRouter has no <ScrollRestoration />):
 * - a new page (push / replace to another pathname) opens at the top;
 * - "back" / "forward" (POP) returns to where that history entry was left;
 * - changing only the query string (wiki filters) or jumping to a #hash keeps the scroll.
 */
export function useRouteScrollRestoration(): void {
  const location = useLocation();
  const navigationType = useNavigationType();
  const positions = useRef(new Map<string, number>());
  const currentKey = useRef(location.key);
  const previousPathname = useRef<string | null>(null);

  useEffect(() => {
    if (!('scrollRestoration' in window.history)) return undefined;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const record = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        positions.current.set(currentKey.current, window.scrollY);
      });
    };
    window.addEventListener('scroll', record, { passive: true });
    return () => {
      window.removeEventListener('scroll', record);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useLayoutEffect(() => {
    const leavingKey = currentKey.current;
    if (leavingKey !== location.key && !positions.current.has(leavingKey)) {
      positions.current.set(leavingKey, window.scrollY);
    }
    currentKey.current = location.key;

    const samePage = previousPathname.current === location.pathname;
    previousPathname.current = location.pathname;
    if (samePage) return undefined;

    if (navigationType === 'POP') {
      const saved = positions.current.get(location.key);
      if (saved === undefined) return undefined;
      // Wait a frame so lazily loaded route content has laid out before restoring.
      const frame = window.requestAnimationFrame(() => window.scrollTo(0, saved));
      return () => window.cancelAnimationFrame(frame);
    }
    if (location.hash) return undefined;
    window.scrollTo(0, 0);
    return undefined;
  }, [location.key, location.pathname, location.hash, navigationType]);
}
