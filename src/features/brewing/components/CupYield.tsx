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
const CUP_HEIGHT: Readonly<Record<CupSizeId, number>> = { small: 13, medium: 15, large: 18 };

function safeEstimate(totalWaterMl: number, coffeeGrams: number, cupSizeMl: number): number | null {
  try {
    return estimateCups({ totalWaterMl, coffeeGrams, cupSizeMl });
  } catch {
    return null;
  }
}

/** Singular only for one cup or less ("1 chica", "½ chica"); plural otherwise. */
function pluralForm(value: number): 'one' | 'other' {
  return value > 1 ? 'other' : 'one';
}

/**
 * Compact one-line cup yield below the wells (C-20 D-09): per cup size, its icon, the amount and,
 * stacked, the cup word over its ml. The row is decorative; the group carries the spoken sentence.
 */
export const CupYield: React.FC<CupYieldProps> = ({ totalWaterMl, coffeeGrams }) => {
  const values = CUP_ORDER.map((size) => safeEstimate(totalWaterMl, coffeeGrams, CUP_SIZES_ML[size]));
  if (values.some((value) => value === null)) return null;

  const spoken = CUP_ORDER.map((size, index) => {
    const value = values[index] ?? 0;
    return t(`brew.cups.${size}.${pluralForm(value)}`, { n: formatHalves(value), ml: CUP_SIZES_ML[size] });
  });

  return (
    <p
      role="group"
      aria-label={t('brew.cups.aria', { small: spoken[0] ?? '', medium: spoken[1] ?? '', large: spoken[2] ?? '' })}
      className="m-0 flex h-[22px] items-center gap-2.5 min-[401px]:gap-3.5 whitespace-nowrap px-0.5"
      data-testid="cup-yield"
    >
      <span className="hidden min-[401px]:inline text-[11px] text-text-muted" aria-hidden="true">
        {t('brew.cups.lead')}
      </span>
      {CUP_ORDER.map((size, index) => {
        const value = values[index] ?? 0;
        return (
          <span key={size} className="inline-flex items-center gap-[5px]" aria-hidden="true">
            <svg
              height={CUP_HEIGHT[size]}
              viewBox={CUP_VIEWBOX}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              className="text-text-secondary shrink-0"
              style={{ width: 'auto' }}
            >
              <path d={CUP_BODY} />
              <path d={CUP_HANDLE} />
            </svg>
            <b className="font-sans font-semibold text-[14px] leading-none tabular-nums text-text-primary">
              {formatHalves(value)}
            </b>
            <span className="grid text-[10.5px] leading-[1.1] text-text-secondary">
              {t(`brew.cups.word.${size}.${pluralForm(value)}`)}
              <small className="font-mono text-[9.5px] leading-[1.15] text-text-muted">
                {t('brew.cups.ml', { ml: CUP_SIZES_ML[size] })}
              </small>
            </span>
          </span>
        );
      })}
    </p>
  );
};
