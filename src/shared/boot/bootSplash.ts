/** C-21: id of the loading splash written inline in `index.html`. */
export const BOOT_SPLASH_ID = 'boot-splash';

/** Fade time; keep in sync with the `#boot-splash` transition in `index.html`. */
const LEAVE_MS = 420;

/** Longest wait for first-screen images, so a slow or broken photo never traps the user on the splash. */
export const FIRST_SCREEN_IMAGES_TIMEOUT_MS = 3000;

/** Images inside `root` that are on the first screen and still loading. */
export function pendingFirstScreenImages(root: ParentNode, viewportHeight: number): HTMLImageElement[] {
  return Array.from(root.querySelectorAll('img')).filter((img) => {
    if (img.complete) return false;
    const { top, bottom } = img.getBoundingClientRect();
    return bottom > 0 && top < viewportHeight;
  });
}

/** Resolves when every first-screen image loaded or failed, or after the timeout. */
export function waitForFirstScreenImages(
  root: ParentNode,
  viewportHeight: number,
  timeoutMs: number = FIRST_SCREEN_IMAGES_TIMEOUT_MS,
): Promise<void> {
  const pending = pendingFirstScreenImages(root, viewportHeight);
  if (pending.length === 0) return Promise.resolve();
  const loaded = Promise.all(
    pending.map(
      (img) =>
        new Promise<void>((resolve) => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
        }),
    ),
  ).then(() => undefined);
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, timeoutMs));
  return Promise.race([loaded, timeout]);
}

/** Fades the boot splash out and removes it from the DOM. */
export function dismissBootSplash(doc: Document = document): void {
  const splash = doc.getElementById(BOOT_SPLASH_ID);
  if (!splash || splash.classList.contains('is-leaving')) return;
  splash.classList.add('is-leaving');
  const remove = (): void => splash.remove();
  splash.addEventListener('transitionend', remove, { once: true });
  // Fallback when no transition runs (reduced motion, background tab).
  (doc.defaultView ?? window).setTimeout(remove, LEAVE_MS + 100);
}
