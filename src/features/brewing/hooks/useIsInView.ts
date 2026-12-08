import { useEffect, useState, type RefObject } from 'react';

/**
 * Whether an element is (at least 35 %) inside the viewport. `null` until known or where
 * IntersectionObserver is missing, so callers can treat "unknown" as "do not show extras".
 */
export function useIsInView(ref: RefObject<Element | null>, threshold = 0.35): boolean | null {
  const [inView, setInView] = useState<boolean | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, threshold]);

  return inView;
}
