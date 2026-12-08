import React from 'react';
import { CUP_SIZES_ML, estimateCups, type CupSizeId } from '../../../domain/brewing';
import { t } from '../../../i18n';
import { formatHalves } from '../utils/brew-station.helpers';

export interface CupYieldProps {
  readonly totalWaterMl: number;
  readonly coffeeGrams: number;
}

const CUP_ORDER: readonly CupSizeId[] = ['small', 'medium', 'large'];

/**
 * One cup outline, scaled by size so the difference reads as size and not as a different icon.
 * The viewBox is cropped to the cup, so the small cup stays legible (C-17 D-03, adjusted in C-19).
 */
const CUP_BODY = 'M4 3h18v14a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7V3Z';
const CUP_HANDLE = 'M22 6h2.5a3.5 3.5 0 0 1 0 7H22';
const CUP_VIEWBOX = '2.5 1.5 25 24';
const CUP_HEIGHT: Readonly<Record<CupSizeId, number>> = { small: 12, medium: 14, large: 17 };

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
            <b className="text-xs leading-none font-normal tabular-nums">{formatHalves(values[index] ?? 0)}</b>
            <svg
              height={CUP_HEIGHT[size]}
              viewBox={CUP_VIEWBOX}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              style={{ width: 'auto' }}
            >
              <path d={CUP_BODY} />
              <path d={CUP_HANDLE} />
            </svg>
          </span>
        </React.Fragment>
      ))}
    </span>
  );
};
