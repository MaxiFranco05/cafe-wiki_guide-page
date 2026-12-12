import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BOOT_SPLASH_ID, dismissBootSplash, pendingFirstScreenImages, waitForFirstScreenImages } from '../boot/bootSplash';

const root = resolve(__dirname, '../../..');
const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf-8');
const tokensCss = readFileSync(resolve(root, 'design-system/tokens.css'), 'utf-8');

function token(name: string): string {
  const line = tokensCss.split(/\r?\n/).find((l) => l.trim().startsWith(`${name}:`));
  const hex = line?.match(/#[0-9A-Fa-f]{6}/)?.[0];
  if (!hex) throw new Error(`token ${name} not found`);
  return hex.toUpperCase();
}

/** An image that is still loading, placed at `top` px from the top of the viewport. */
function loadingImage(top: number): HTMLImageElement {
  const img = document.createElement('img');
  Object.defineProperty(img, 'complete', { value: false });
  img.getBoundingClientRect = () => ({ top, bottom: top + 100 }) as DOMRect;
  return img;
}

afterEach(() => {
  document.getElementById(BOOT_SPLASH_ID)?.remove();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('boot splash markup (C-21)', () => {
  it('uses the token colors: --bg-canvas behind a bean in --accent-primary', () => {
    const splashCss = indexHtml.slice(indexHtml.indexOf('#boot-splash'), indexHtml.indexOf('</style>'));
    expect(splashCss).toContain(`background: ${token('--bg-canvas')}`);
    expect(indexHtml).toContain(`fill="${token('--accent-primary')}"`);
  });

  it('is visible from the first paint, shows only the bean and uses no inline script (CSP)', () => {
    const markup = indexHtml.slice(indexHtml.indexOf('<div id="boot-splash"'), indexHtml.indexOf('<div id="root">'));
    expect(markup).not.toMatch(/<small|<p[\s>]|<span/);
    expect(indexHtml).not.toMatch(/animation: boot-splash-in/);
    expect(indexHtml).not.toMatch(/<script>(?!\s*<\/script>)/);
  });
});

describe('boot splash layout', () => {
  it('reserves the scrollbar gutter from the first paint so the bean does not jump', () => {
    const head = indexHtml.slice(0, indexHtml.indexOf('</head>'));
    expect(head).toMatch(/html \{ scrollbar-gutter: stable; \}/);
  });
});

describe('first-screen images', () => {
  it('only waits for loading images on the first screen', () => {
    const container = document.createElement('div');
    const visible = loadingImage(100);
    container.append(visible, loadingImage(2000));
    expect(pendingFirstScreenImages(container, 844)).toEqual([visible]);
  });

  it('resolves when the first-screen images load', async () => {
    const container = document.createElement('div');
    const img = loadingImage(0);
    container.append(img);
    let done = false;
    void waitForFirstScreenImages(container, 844).then(() => {
      done = true;
    });
    await Promise.resolve();
    expect(done).toBe(false);
    img.dispatchEvent(new Event('load'));
    await new Promise((r) => setTimeout(r, 0));
    expect(done).toBe(true);
  });

  it('gives up after the timeout so a slow photo never traps the splash', async () => {
    vi.useFakeTimers();
    const container = document.createElement('div');
    container.append(loadingImage(0));
    const wait = waitForFirstScreenImages(container, 844, 3000);
    vi.advanceTimersByTime(3000);
    await expect(wait).resolves.toBeUndefined();
  });
});

describe('dismissBootSplash', () => {
  it('fades the splash out and removes it', () => {
    vi.useFakeTimers();
    const splash = document.createElement('div');
    splash.id = BOOT_SPLASH_ID;
    document.body.append(splash);
    dismissBootSplash();
    expect(splash).toHaveClass('is-leaving');
    vi.advanceTimersByTime(600);
    expect(document.getElementById(BOOT_SPLASH_ID)).toBeNull();
  });

  it('does nothing without a splash', () => {
    expect(() => dismissBootSplash()).not.toThrow();
  });
});
