import { useCallback, useState } from 'react';
import { getSharedStorageAdapter, type StorageAdapter } from '../../../adapters';
import { TINY_QUERY, useMediaQuery } from '../../../shared/hooks/useMediaQuery';

export type FlavorWheelMobileView = 'wheel' | 'list';

export interface MobileWheelView {
  readonly view: FlavorWheelMobileView;
  readonly setView: (view: FlavorWheelMobileView) => void;
}

/** Rueda/Lista on narrow screens: the saved choice, else Lista below 360 px and Rueda above. */
export function useMobileWheelView(adapter: StorageAdapter = getSharedStorageAdapter()): MobileWheelView {
  const tiny = useMediaQuery(TINY_QUERY);
  const [saved, setSaved] = useState<FlavorWheelMobileView | undefined>(() => adapter.getPreferences().flavorWheelMobileView);

  const setView = useCallback(
    (next: FlavorWheelMobileView) => {
      setSaved(next);
      adapter.updatePreferences({ flavorWheelMobileView: next });
    },
    [adapter],
  );

  return { view: saved ?? (tiny ? 'list' : 'wheel'), setView };
}
