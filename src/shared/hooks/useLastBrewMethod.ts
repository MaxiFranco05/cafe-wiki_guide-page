import { useSyncExternalStore } from 'react';
import {
  BrewMethodSlugSchema,
  getSharedStorageAdapter,
  type BrewMethodSlug,
  type StorageAdapter,
} from '../../adapters';

export const DEFAULT_BREW_METHOD_SLUG: BrewMethodSlug = 'v60';

let injectedAdapter: StorageAdapter | null = null;
/** Validated stored slug; `undefined` = not read yet, `null` = no valid history. */
let stored: BrewMethodSlug | null | undefined;
const listeners = new Set<() => void>();

/** Uses the app-wide shared adapter so writes never clobber other preference consumers. */
function getAdapter(): StorageAdapter {
  return injectedAdapter ?? getSharedStorageAdapter();
}

/** Returns the last brew method the user visited (validated), or `null` when there is no valid history. */
export function readStoredLastBrewMethod(): BrewMethodSlug | null {
  if (stored === undefined) {
    const parsed = BrewMethodSlugSchema.safeParse(getAdapter().getPreferences().lastSelectedMethodSlug);
    stored = parsed.success ? parsed.data : null;
  }
  return stored;
}

/** Returns the last brew method the user visited (validated), or `v60`. */
export function readLastBrewMethod(): BrewMethodSlug {
  return readStoredLastBrewMethod() ?? DEFAULT_BREW_METHOD_SLUG;
}

/** Persists a visited brew method slug; unknown slugs are ignored. */
export function rememberBrewMethod(slug: string): void {
  const parsed = BrewMethodSlugSchema.safeParse(slug);
  if (!parsed.success || parsed.data === readStoredLastBrewMethod()) {
    return;
  }
  stored = parsed.data;
  getAdapter().updatePreferences({ lastSelectedMethodSlug: parsed.data });
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Reactive last-method slug shared by navigation and the brew station. */
export function useLastBrewMethod(): BrewMethodSlug {
  return useSyncExternalStore(subscribe, readLastBrewMethod, () => DEFAULT_BREW_METHOD_SLUG);
}

/** Reactive last-method slug that stays `null` until the user has visited a station (C-16 D-03). */
export function useStoredLastBrewMethod(): BrewMethodSlug | null {
  return useSyncExternalStore(subscribe, readStoredLastBrewMethod, () => null);
}

/** Clears the in-memory cache (tests) and optionally injects a storage adapter. */
export function resetLastBrewMethodStore(storageAdapter?: StorageAdapter): void {
  injectedAdapter = storageAdapter ?? null;
  stored = undefined;
}
