import { useEffect } from 'react';
import { dismissBootSplash, waitForFirstScreenImages } from './bootSplash';

/**
 * Rendered next to the route outlet: once the first route has mounted, it keeps the splash
 * until the photos on the first screen have loaded, so they never pop in.
 */
export const BootSplashDismiss: () => null = () => {
  useEffect(() => {
    let cancelled = false;
    const main = document.querySelector('main') ?? document.body;
    void waitForFirstScreenImages(main, window.innerHeight).then(() => {
      if (!cancelled) dismissBootSplash();
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
};
