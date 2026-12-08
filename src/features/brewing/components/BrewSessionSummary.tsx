import React from 'react';
import { t } from '../../../i18n';
import { formatBrewNumber } from '../utils/brew-station.helpers';

export interface BrewSessionSummaryProps {
  readonly recipeTitle: string;
  readonly coffeeGrams: number;
  readonly totalWater: number;
  readonly unit: string;
  readonly ratio: number;
  readonly temperature: number;
}

/**
 * Kitchen mode one-liner shown instead of the locked dose controls on phones and tablets
 * (C-17 D-07). Hidden from `lg` up, where the controls stay visible beside the sticky timer.
 */
export const BrewSessionSummary: React.FC<BrewSessionSummaryProps> = ({
  recipeTitle,
  coffeeGrams,
  totalWater,
  unit,
  ratio,
  temperature,
}) => (
  <div
    role="status"
    aria-label={t('brew.kitchen.summaryAria')}
    className="order-1 lg:hidden flex flex-wrap items-center gap-x-2.5 gap-y-1 px-3.5 py-3 rounded-[14px] bg-surface border border-border-subtle text-[13px]"
  >
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-text-muted shrink-0">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
    <b className="font-bold text-text-primary">{recipeTitle}</b>
    <span className="font-mono font-mono-tabular text-[12.5px] text-gold">
      {t('brew.kitchen.summary', {
        coffee: formatBrewNumber(coffeeGrams),
        water: formatBrewNumber(totalWater),
        unit,
        ratio: formatBrewNumber(ratio),
        temp: temperature,
      })}
    </span>
  </div>
);
