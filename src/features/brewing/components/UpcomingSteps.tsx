import React, { useLayoutEffect, useRef, useState } from 'react';
import type { ScaledBrewPhase } from '../../../domain/brewing';
import { t } from '../../../i18n';
import { formatBrewNumber, formatMinutesSeconds } from '../utils/brew-station.helpers';
import { resolvePhaseTitle } from '../utils/recipe-display.helpers';

/** C-22 D-06: fixed row height of the upcoming list. */
export const UPCOMING_ROW_PX = 44;
/** The list rises (or falls) in one movement; the leaving row fades in the first 60 %. */
export const UPCOMING_MOVE_MS = 360;
const UPCOMING_FADE_MS = 140;
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';

/** Whole rows that fit in the free height, never fewer than one (no scrollbar, no cut rows). */
export function fitUpcomingRows(freeHeight: number): number {
  return Math.max(1, Math.floor(freeHeight / UPCOMING_ROW_PX));
}

export interface UpcomingStepsProps {
  readonly phases: readonly ScaledBrewPhase[];
  readonly activeIndex: number;
  readonly reducedMotion: boolean;
}

const checkIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <polyline points="8 12.5 11 15.5 16 9.5" />
  </svg>
);

/**
 * Steps after the active one, in focus mode. No scrollbar: only whole 44 px rows that fit are
 * shown (ResizeObserver). When the active step changes the list moves by the number of steps
 * advanced, with transform and opacity only; with reduced motion it cross-fades.
 */
export const UpcomingSteps: React.FC<UpcomingStepsProps> = ({ phases, activeIndex, reducedMotion }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [rows, setRows] = useState<number | null>(null);
  // Rows rendered from this step; it lags behind `activeIndex` while a rise is running.
  const [shownIndex, setShownIndex] = useState(activeIndex);
  const pendingRef = useRef<{ from: number; to: number } | null>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const viewport = viewportRef.current;
    if (!section || !viewport || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      const head = section.querySelector('h3')?.getBoundingClientRect().height ?? 0;
      setRows(fitUpcomingRows(section.getBoundingClientRect().height - head - 8));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    measure();
    return () => observer.disconnect();
  }, []);

  if (activeIndex !== shownIndex && pendingRef.current?.to !== activeIndex) {
    pendingRef.current = { from: shownIndex, to: activeIndex };
  }

  useLayoutEffect(() => {
    const pending = pendingRef.current;
    const list = listRef.current;
    if (!pending) return undefined;
    const canAnimate = !!list && typeof list.animate === 'function';
    const delta = pending.to - pending.from;
    if (!canAnimate) {
      pendingRef.current = null;
      setShownIndex(pending.to);
      return undefined;
    }
    if (reducedMotion) {
      pendingRef.current = null;
      setShownIndex(pending.to);
      list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: UPCOMING_FADE_MS, easing: 'linear' });
      return undefined;
    }
    if (delta > 0 && pending.from === shownIndex) {
      // Rows still start at the old step: rise by `delta` rows while the leaving ones fade.
      const rise = list.animate(
        [{ transform: 'translateY(0)' }, { transform: `translateY(${-delta * UPCOMING_ROW_PX}px)` }],
        { duration: UPCOMING_MOVE_MS, easing: EASE_IN_OUT, fill: 'forwards' },
      );
      Array.from(list.children)
        .slice(0, delta)
        .forEach((row) => row.animate([{ opacity: 1 }, { opacity: 0 }], { duration: UPCOMING_MOVE_MS * 0.6, fill: 'forwards' }));
      const done = () => {
        pendingRef.current = null;
        setShownIndex(pending.to);
      };
      rise.addEventListener('finish', done);
      return () => {
        rise.removeEventListener('finish', done);
        list.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      };
    }
    if (delta < 0 && pending.to !== shownIndex) {
      setShownIndex(pending.to);
      return undefined;
    }
    if (delta < 0 && pending.to === shownIndex) {
      // Going back: the returning rows were prepended; the list comes down into place.
      pendingRef.current = null;
      list.animate(
        [{ transform: `translateY(${delta * UPCOMING_ROW_PX}px)` }, { transform: 'translateY(0)' }],
        { duration: UPCOMING_MOVE_MS, easing: EASE_IN_OUT },
      );
    }
    return undefined;
  }, [activeIndex, shownIndex, reducedMotion]);

  // After a rise finishes the rows re-render from the new step: drop the held transform.
  useLayoutEffect(() => {
    if (pendingRef.current) return;
    listRef.current?.getAnimations?.({ subtree: true }).forEach((a) => {
      if (a.playState === 'finished') a.cancel();
    });
  }, [shownIndex]);

  const upcoming = phases.slice(shownIndex + 1);
  const isLast = activeIndex >= phases.length - 1 && shownIndex >= phases.length - 1;
  const title = t('brew.timer.focus.upcomingTitle');

  return (
    <section ref={sectionRef} className="brew-timer-upcoming" aria-label={title}>
      <h3>{title}</h3>
      <div
        ref={viewportRef}
        className="upcoming-viewport"
        hidden={isLast}
        style={rows !== null ? { height: rows * UPCOMING_ROW_PX + 1 } : undefined}
      >
        <ol ref={listRef} aria-label={title}>
          {upcoming.map((phase) => (
            <li key={phase.id}>
              <span>{formatMinutesSeconds(phase.startTimeSeconds)}</span>
              <b>{resolvePhaseTitle(phase)}</b>
              <em>{t('brew.timeline.pourCumulative', { grams: formatBrewNumber(phase.targetCumulativeGrams) })}</em>
            </li>
          ))}
        </ol>
      </div>
      {isLast && (
        <p className="brew-timer-last">
          {checkIcon}
          {t('brew.timer.lastStep')}
        </p>
      )}
    </section>
  );
};
