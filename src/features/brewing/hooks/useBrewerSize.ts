import { useCallback, useRef, useState } from 'react';
import { getSharedStorageAdapter, type StorageAdapter } from '../../../adapters';
import type { BrewMethod, BrewerSize, RecipeProfile } from '../../../domain/schemas';
import { getBrewerSizes, resolveBrewerSize } from '../../../data/methods/brewer-sizes';

/** Dose and intensity saved next to the size when the method has no stored config yet. */
export interface BrewerSizeSessionConfig {
  readonly coffeeGrams: number;
  readonly profileId: RecipeProfile['id'];
}

export interface UseBrewerSizeOptions {
  readonly createStorage?: () => StorageAdapter;
  readonly session: () => BrewerSizeSessionConfig;
}

export interface BrewerSizeState {
  readonly size: BrewerSize;
  readonly sizes: readonly BrewerSize[];
  select(sizeId: string): void;
}

/**
 * Size of the brewer chosen for this method, remembered per method in the local preferences
 * (C-20 D-06). An unknown or missing stored id falls back to the default size.
 */
export function useBrewerSize(method: BrewMethod, options: UseBrewerSizeOptions): BrewerSizeState {
  const [storage] = useState<StorageAdapter>(() => (options.createStorage ?? getSharedStorageAdapter)());
  const sessionRef = useRef(options.session);
  sessionRef.current = options.session;

  const [size, setSize] = useState<BrewerSize>(() =>
    resolveBrewerSize(method.id, storage.getPreferences().methodConfigs[method.id]?.brewerSizeId)
  );

  const select = useCallback(
    (sizeId: string) => {
      const next = resolveBrewerSize(method.id, sizeId);
      setSize(next);
      const existing = storage.getPreferences().methodConfigs[method.id];
      const session = sessionRef.current();
      storage.setMethodConfig(method.id, {
        ...existing,
        coffeeGrams: existing?.coffeeGrams ?? session.coffeeGrams,
        profileId: existing?.profileId ?? session.profileId,
        brewerSizeId: next.id,
      });
    },
    [storage, method.id]
  );

  return { size, sizes: getBrewerSizes(method.id), select };
}
