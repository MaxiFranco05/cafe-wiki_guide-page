import React from 'react';
import { CUP_SIZES_ML, estimateCups, type CupSizeId } from '../../../domain/brewing';
import { t } from '../../../i18n';
import { formatHalves } from '../utils/brew-station.helpers';

export interface CupYieldProps {
  readonly totalWaterMl: number;
  readonly coffeeGrams: number;
}

const CUP_ORDER: readonly CupSizeId[] = ['small', 'medium', 'large'];

/** Cup outlines grow with the cup size; heights 11 / 13 / 15 px (C-17 D-03). */
const CUP_ICON: Readonly<Record<CupSizeId, { readonly height: number; readonly body: string; readonly handle: string }>> = {
  small: { height: 11, body: 'M8 12h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5v-6Z', handle: 'M20 14h2a2.5 2.5 0 0 1 0 5h-2' },
  medium: { height: 13, body: 'M6 8h15v9a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6V8Z', handle: 'M21 10h2a3 3 0 0 1 0 6h-2' },
  large: { height: 15, body: 'M4 3h18v14a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7V3Z', handle: 'M22 6h2.5a3.5 3.5 0 0 1 0 7H22' },
};

function safeEstimate(totalWaterMl: number, coffeeGrams: number, cupSizeMl: number): number | null {
  try {
    return estimateCups({ totalWaterMl, coffeeGrams, cupSizeMl });
  } catch {
    return null;
  }
}

/**
 * Discreet "1½ · 1 · ½" yield in the three cup sizes, beside the water title (C-17 D-03).
 * The visual row is decorative; the group carries the spoken sentence.
 */
export const CupYield: React.FC<CupYieldProps> = ({ totalWaterMl, coffeeGrams }) => {
  const values = CUP_ORDER.map((size) => safeEstimate(totalWaterMl, coffeeGrams, CUP_SIZES_ML[size]));
  if (values.some((value) => value === null)) return null;

  const spoken = CUP_ORDER.map((size, index) => {
    const value = values[index] ?? 0;
    return t(`brew.cups.${size}.${value > 1 ? 'other' : 'one'}`, { n: formatHalves(value) });
  });

  return (
    <span
      role="group"
      aria-label={t('brew.cups.aria', { small: spoken[0] ?? '', medium: spoken[1] ?? '', large: spoken[2] ?? '' })}
      className="inline-flex items-end gap-1.5 text-text-primary"
      data-testid="cup-yield"
    >
      {CUP_ORDER.map((size, index) => (
        <React.Fragment key={size}>
          {index > 0 && (
            <span className="text-text-muted text-[11px]" aria-hidden="true">
              ·
            </span>
          )}
          <span className="inline-flex items-end gap-0.5" aria-hidden="true">
            <b className="text-xs leading-none font-bold tabular-nums">{formatHalves(values[index] ?? 0)}</b>
            <svg
              height={CUP_ICON[size].height}
              viewBox="0 0 30 26"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinejoin="round"
              style={{ width: 'auto' }}
            >
              <path d={CUP_ICON[size].body} />
              <path d={CUP_ICON[size].handle} />
            </svg>
          </span>
        </React.Fragment>
      ))}
    </span>
  );
};
