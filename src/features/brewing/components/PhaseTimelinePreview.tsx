import React, { useEffect, useRef, useState } from 'react';
import { useFlipList } from '../hooks/useFlipList';
import { usePrefersReducedMotion } from './ProceduralBrewScene';
import type { ScaledBrewPhase } from '../../../domain/brewing';
import { t } from '../../../i18n';
import { formatBrewNumber, formatMinutesSeconds } from '../utils/brew-station.helpers';
import { resolvePhaseInstruction, resolvePhaseTitle } from '../utils/recipe-display.helpers';

/**
 * Exit of a finished phase row (C-22 D-09): it slides right and fades while the rows below rise,
 * in one movement. The leaving row is taken out of the flow so the FLIP of the others starts at once.
 */
export const LEAVE_MS = 360;

export interface PhaseTimelinePreviewProps {
  readonly phases: readonly ScaledBrewPhase[];
  readonly totalDurationSeconds: number;
  readonly totalWaterMl: number;
  readonly isEspresso?: boolean;
  readonly selectedPhaseIndex?: number;
  readonly onSelectPhase?: (index: number) => void;
  /** Live run state (C-08): highlights the running phase and dims completed ones. */
  readonly liveState?: { readonly activeIndex: number; readonly completed: boolean } | null;
}

/**
 * Editorial hairline timeline showing fixed M:SS timestamps, partial increments (+X g),
 * cumulative water targets (→ Y g), and clickable phase rows for live SVG preview sync.
 */
export const PhaseTimelinePreview: React.FC<PhaseTimelinePreviewProps> = ({
  phases,
  totalDurationSeconds,
  totalWaterMl,
  isEspresso = false,
  selectedPhaseIndex = 0,
  onSelectPhase,
  liveState = null,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const [showDone, setShowDone] = useState(false);
  // Running or paused: finished phases slide out and wait behind a toggle (C-17 D-09).
  const isBrewing = liveState !== null && !liveState.completed;
  const liveActive = isBrewing ? liveState.activeIndex : -1;

  // Derived during render so a phase that just finished never vanishes before its exit animation.
  const [trackedActive, setTrackedActive] = useState(liveActive);
  const [leaving, setLeaving] = useState<readonly number[]>([]);
  if (trackedActive !== liveActive) {
    setTrackedActive(liveActive);
    if (liveActive > trackedActive && trackedActive >= 0) {
      const finished: number[] = [];
      for (let index = trackedActive; index < liveActive; index += 1) finished.push(index);
      setLeaving(finished);
    } else {
      setLeaving([]);
    }
    if (liveActive < 0) setShowDone(false);
  }

  useEffect(() => {
    if (leaving.length === 0) return undefined;
    const id = window.setTimeout(() => setLeaving([]), LEAVE_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  useFlipList(listRef, !reducedMotion);

  const completedCount = isBrewing ? liveState.activeIndex : 0;

  const summaryText = t(isEspresso ? 'brew.timeline.totalYield' : 'brew.timeline.totalWater', {
    time: formatMinutesSeconds(totalDurationSeconds),
    water: formatBrewNumber(totalWaterMl),
  });

  return (
    <section aria-label={t('brew.timeline.title')} className="pt-1">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-border-subtle">
        <h2 className="m-0 text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
          {t('brew.timeline.title')}
        </h2>
        <span className="font-mono font-mono-tabular text-xs font-semibold text-text-primary">
          {summaryText}
        </span>
      </div>

      {completedCount > 0 && (
        <button
          type="button"
          aria-expanded={showDone}
          onClick={() => setShowDone((open) => !open)}
          className="w-full min-h-[40px] flex items-center justify-between px-2.5 border-b border-border-subtle bg-transparent text-text-muted text-[12.5px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          <span>{t('brew.timeline.completedToggle', { count: completedCount })}</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            className={`transition-transform duration-150 ${showDone ? 'rotate-180' : ''}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}

      <div ref={listRef} className="relative divide-y divide-border-subtle border-b border-border-subtle">
        {phases.map((phase, index) => {
          const isLeaving = leaving.includes(index);
          const isHiddenDone = isBrewing && index < liveState.activeIndex && !showDone && !isLeaving;
          if (isHiddenDone) return null;
          const isActive = liveState ? index === liveState.activeIndex && !liveState.completed : index === selectedPhaseIndex;
          const isDone = liveState !== null && (liveState.completed || index < liveState.activeIndex);
          const liveClass = liveState && isActive ? 'brew-timer-row-live' : isDone ? 'brew-timer-row-done' : '';
          const timeStamp = formatMinutesSeconds(phase.startTimeSeconds);
          const phaseWaterFormatted = formatBrewNumber(phase.phaseWaterGrams);
          const cumulativeFormatted = formatBrewNumber(phase.targetCumulativeGrams);
          const hasWaterPour = phase.waterShare > 0;

          const instruction = resolvePhaseInstruction(phase, {
            waterGrams: phaseWaterFormatted,
            cumulativeWaterGrams: cumulativeFormatted,
          });

          return (
            <button
              key={phase.id}
              data-flip-key={phase.id}
              type="button"
              onClick={() => onSelectPhase?.(index)}
              aria-current={isActive ? 'step' : undefined}
              className={`w-full text-left py-3 px-2.5 -mx-0.5 flex items-start gap-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                isActive && !liveState
                  ? 'border-l-[3px] border-l-gold bg-elevated/60'
                  : 'border-l-[3px] border-l-transparent hover:bg-elevated/35'
              } ${liveClass} ${isLeaving ? 'is-leaving' : ''} brew-timeline-row`}
            >
              <span className="font-mono font-mono-tabular text-xs font-semibold text-gold pt-0.5 w-10 shrink-0">
                {timeStamp}
              </span>

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="text-sm font-semibold text-text-primary leading-snug">
                  {resolvePhaseTitle(phase)}
                </div>
                <p className="m-0 text-xs text-text-secondary leading-relaxed">
                  {instruction}
                </p>
              </div>

              <div className="shrink-0 text-right font-mono font-mono-tabular pl-2">
                <div
                  className={`text-xs font-semibold ${
                    hasWaterPour ? 'text-[var(--svg-water-stream)]' : 'text-text-muted'
                  }`}
                >
                  {hasWaterPour
                    ? t('brew.timeline.pourDelta', { grams: phaseWaterFormatted })
                    : t('brew.timeline.drawdownZero')}
                </div>
                <div className="text-[11px] text-text-secondary mt-0.5">
                  {t('brew.timeline.pourCumulative', { grams: cumulativeFormatted })}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
