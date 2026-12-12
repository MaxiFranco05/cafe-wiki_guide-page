import React from 'react';
import type { SuggestedRange, ThresholdEvaluationResult } from '../../../domain/thresholds';
import { t } from '../../../i18n';
import { formatBrewNumber } from '../utils/brew-station.helpers';

export interface RangeWarningBannerProps {
  readonly evaluation: ThresholdEvaluationResult;
  /** C-20 D-03: suggested range of the active size; when it does not fit, "No entra" wins. */
  readonly range?: SuggestedRange;
  /** Active ratio, shown in the "No entra" text. */
  readonly ratio?: number;
}

const NO_FIT_KEYS: Readonly<Record<'volume' | 'water_min' | 'coffee_min', string>> = {
  volume: 'brew.warnings.noFitVolume',
  water_min: 'brew.warnings.noFitWaterMin',
  coffee_min: 'brew.warnings.noFitCoffeeMin',
};

interface BannerMessage {
  readonly tone: 'warning' | 'notice';
  readonly title: string;
  readonly text: string;
}

/**
 * One range message at a time (C-20 D-04): "No entra" when the ratio cannot fit, then the
 * physical range warning, then the neutral "Cerca del límite" notice. Explicit fixed titles,
 * short text. Invalid input is surfaced inline near the fields, not here.
 */
function resolveMessage(evaluation: ThresholdEvaluationResult, range?: SuggestedRange, ratio?: number): BannerMessage | null {
  if (!evaluation.isValidInput) return null;
  if (range && !range.fits) {
    return {
      tone: 'warning',
      title: t('brew.warnings.noFitTitle'),
      text: t(NO_FIT_KEYS[range.reason], { ...range.params, ratio: formatBrewNumber(ratio ?? 0) }),
    };
  }
  if (evaluation.status !== 'ok' && evaluation.warningKey) {
    return {
      tone: 'warning',
      title: t('brew.warnings.bannerLabel'),
      text: t(evaluation.warningKey, evaluation.warningParams),
    };
  }
  if (evaluation.noticeKey) {
    return {
      tone: 'notice',
      title: t('brew.notices.title'),
      text: t(evaluation.noticeKey, evaluation.noticeParams),
    };
  }
  return null;
}

const WarningIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-status-warning shrink-0 mt-0.5">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const InfoIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="text-gold shrink-0 mt-0.5">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </svg>
);

export const RangeWarningBanner: React.FC<RangeWarningBannerProps> = ({ evaluation, range, ratio }) => {
  const message = resolveMessage(evaluation, range, ratio);
  if (!message) return null;
  const isNotice = message.tone === 'notice';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message.title}
      data-tone={message.tone}
      className={`flex items-start gap-3 rounded-[13px] border px-3.5 py-3 text-xs text-text-primary soft-blur-swap ${
        isNotice
          ? 'border-[var(--border-strong)] bg-[var(--accent-gold-soft)]'
          : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]'
      }`}
    >
      {isNotice ? <InfoIcon /> : <WarningIcon />}
      <div className="space-y-0.5 leading-relaxed">
        <div
          className={`font-semibold uppercase tracking-wider text-[10px] ${isNotice ? 'text-gold' : 'text-status-warning'}`}
        >
          {message.title}
        </div>
        <p className="m-0 text-text-primary leading-snug">{message.text}</p>
      </div>
    </div>
  );
};
