import React from 'react';
import { GRIND_PHOTOS, GRIND_REFERENCE, getGrindReference } from '../../../data/grind';
import type { BrewMethod } from '../../../domain/schemas';
import type { GrindTipResult } from '../../../domain/thresholds';
import { t } from '../../../i18n';

export interface GrindRecommendationBadgeProps {
  readonly methodId: BrewMethod['id'];
  readonly grindTip: GrindTipResult;
}

const ADJUSTMENT_TONE_CLASS: Readonly<Record<GrindTipResult['adjustment'], string>> = {
  finer: 'text-gold',
  standard: 'text-status-optimal',
  coarser: 'text-accent',
};

/** Center crop of the 3167 px Commons originals exported at 600x400 (C-17 D-05). */
const GRIND_PHOTO_SIZE = { width: 600, height: 400 } as const;

/**
 * Grind guidance (RN-BR-04) with a sharp close-up of the method's grind level on the right half,
 * fading into the card like the home hero, plus the orientative micron range and credits (C-17 D-05).
 */
export const GrindRecommendationBadge: React.FC<GrindRecommendationBadgeProps> = ({ methodId, grindTip }) => {
  const adjustmentLabel = t(`brew.grind.labels.${grindTip.adjustment}`);
  const tipText = t(`brew.grindTips.${grindTip.adjustment}`);
  const reference = getGrindReference(methodId);
  const photo = GRIND_PHOTOS[reference.photoLevel];
  const levelText = t(`brew.grind.levels.${reference.photoLevel}`);

  return (
    <div className="relative isolate grid gap-2 lg:border-t lg:border-border-subtle lg:pt-4">
      {/* Reference photo: right half, fading left into the card brown (decorative) */}
      <div
        aria-hidden="true"
        className="brew-grind-visual absolute -top-5 -right-5 bottom-6 w-[52%] -z-10 overflow-hidden rounded-tr-[18px] lg:top-px lg:-right-6 lg:rounded-none"
      >
        <img
          src={photo.src}
          alt=""
          width={GRIND_PHOTO_SIZE.width}
          height={GRIND_PHOTO_SIZE.height}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--bg-surface)_0%,color-mix(in_srgb,var(--bg-surface)_55%,transparent)_22%,transparent_50%),linear-gradient(to_top,var(--bg-surface)_0%,transparent_18%)]" />
      </div>

      <div className="flex items-start gap-3 min-h-[76px]">
        <div className="w-8 h-8 rounded-[9px] bg-elevated border border-border-subtle flex items-center justify-center text-gold shrink-0 mt-0.5">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="2.2" />
            <path d="M12 4v2.5M12 17.5V20M4 12h2.5M17.5 12H20" />
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <div className="max-w-[62%] text-xs font-semibold text-text-primary leading-snug">
              <span className="text-text-secondary mr-1">{t('brew.grind.prefix')}</span>
              <span>{t(grindTip.baseGrindKey)}</span>
            </div>
            <span
              className={`font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap px-1.5 py-0.5 rounded-md bg-canvas/80 ${ADJUSTMENT_TONE_CLASS[grindTip.adjustment]}`}
            >
              {adjustmentLabel}
            </span>
          </div>
          <p className="m-0 max-w-[62%] text-xs text-text-secondary leading-snug">{tipText}</p>
          <span className="sr-only">{t('brew.grind.levelSr', { level: levelText })}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[11px] text-text-muted">
        <span className="whitespace-nowrap">
          {t('brew.grind.particleRange')}{' '}
          <b className="font-mono font-semibold text-text-secondary">
            {t('brew.grind.microns', { min: reference.minMicrons, max: reference.maxMicrons })}
          </b>
        </span>
        <span className="ml-auto whitespace-nowrap text-[10.5px]">
          <a
            href={GRIND_REFERENCE.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-text-secondary"
          >
            {t('brew.grind.source')}
          </a>
          {' · '}
          <a
            href={photo.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-text-secondary"
          >
            {t('brew.grind.photoCredit', { author: photo.author, license: photo.license })}
          </a>
        </span>
      </div>
    </div>
  );
};
