import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { SvgStageDirective } from '../../../domain/schemas/brewing.schema';
import { t } from '../../../i18n';
import { BREWER_MODELS } from '../scene/brewer-models';
import { frameFor, isInverted, layoutFor, surfaceFor } from '../scene/layout';
import { cameraAngle, easeInOutCubic, round1 } from '../scene/projection';
import { deriveSceneState, type ScenePhase } from '../scene/scene-state';
import { AeroCup, AeroPressBody, EspressoBody, FrenchPressBody, PourOverBody } from './scene/BrewerBodies';
import { Bubbles, PourStreamFx, SpoonFx, SwirlVortexFx } from './scene/SceneEffects';
import { cssVars } from './scene/SceneLayers';
import { useCameraTilt } from './scene/useCameraTilt';
import { useRestingGrains } from './scene/useRestingGrains';
import { browserClock, type BrewTimerClock } from '../hooks/useBrewTimer';
import './scene/brew-scene.css';

export { POUR_THEN_STIR_SPLIT } from '../scene/scene-state';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Subscribes safely to OS prefers-reduced-motion with jsdom/SSR fallback. */
export function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
    setPrefersReduced(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReduced(event.matches);
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => {
        mediaQuery.removeEventListener('change', handleChange);
      };
    }

    return undefined;
  }, []);

  return prefersReduced;
}

export interface ProceduralBrewSceneProps {
  readonly directive: SvgStageDirective;
  readonly progress?: number;
  readonly reducedMotion?: boolean;
  readonly ariaLabel?: string;
  readonly className?: string;
  /** Recipe phases, so the scene can follow the sequence (filter drain, plunger, cap, flip). */
  readonly phases?: readonly ScenePhase[];
  readonly phaseIndex?: number;
  /** Freezes every continuous animation in place (paused or completed brew). */
  readonly paused?: boolean;
  /** Frame scheduler for the resting grains (injectable for tests). */
  readonly clock?: BrewTimerClock;
  /** C-22 D-08: total brew time in ms while brewing; without it resting grains use their own counter. */
  readonly restingElapsedMs?: () => number;
}

/**
 * C-19 procedural brew scene: ring-model brewers projected by a camera that tilts between a
 * side view and a top view depending on the gesture of each phase. Geometry renders once per
 * progress update; the camera, grains, drips and stirring move only through CSS transforms and
 * opacity. See openspec/changes/c-19-brew-scene-camera-tilt/design.md.
 */
export const ProceduralBrewScene = memo(function ProceduralBrewScene({
  directive,
  progress = 1,
  reducedMotion,
  ariaLabel,
  className,
  phases,
  phaseIndex,
  paused = false,
  clock = browserClock,
  restingElapsedMs,
}: ProceduralBrewSceneProps) {
  const osReducedMotion = usePrefersReducedMotion();
  const effectiveReducedMotion = reducedMotion ?? osReducedMotion;
  const state = useMemo(
    () => deriveSceneState({ directive, progress, phases, phaseIndex }),
    [directive, progress, phases, phaseIndex],
  );
  const model = BREWER_MODELS[directive.vesselType];
  const layout = layoutFor(model, state);
  const surface = surfaceFor(model, layout, state);
  const frame = frameFor(model, state);
  const targetAngle = cameraAngle(state.camera);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [initialCamera] = useState(() =>
    cssVars({ '--cam-sin': Math.sin(targetAngle).toFixed(4), '--cam-cos': Math.cos(targetAngle).toFixed(4) }),
  );
  useCameraTilt(wrapperRef, targetAngle, effectiveReducedMotion);
  useRestingGrains(
    wrapperRef,
    paused || effectiveReducedMotion ? 'frozen' : restingElapsedMs ? 'live' : 'idle',
    clock,
    restingElapsedMs,
  );

  const flipping = state.orientation === 'flipping';
  const swirling = state.agitator === 'vessel_swirl';
  const level = round1(Math.min(1, Math.max(0, state.level)) * 100) / 100;

  let body;
  switch (model.kind) {
    case 'pour-over':
      body = layout.kind === 'pour-over' ? <PourOverBody model={model} layout={layout} state={state} /> : null;
      break;
    case 'french-press':
      body = layout.kind === 'french-press' ? <FrenchPressBody model={model} layout={layout} state={state} /> : null;
      break;
    case 'aeropress':
      body = layout.kind === 'aeropress' ? <AeroPressBody model={model} layout={layout} state={state} /> : null;
      break;
    case 'espresso':
      body = layout.kind === 'espresso' ? <EspressoBody model={model} layout={layout} state={state} /> : null;
      break;
  }

  const effects = (
    <>
      {state.bloom ? <Bubbles surface={surface} /> : null}
      {model.kind !== 'espresso' ? (
        <PourStreamFx state={state} surface={surface} streamTop={frame.streamTop} />
      ) : null}
      {state.agitator === 'spoon_stir' ? <SpoonFx surface={surface} /> : null}
      {swirling ? <SwirlVortexFx surface={surface} /> : null}
    </>
  );

  const flipDeg = flipping ? round1(180 * easeInOutCubic(state.flipProgress)) : 0;
  const inverted = model.kind === 'aeropress' && isInverted(state);

  return (
    <div
      ref={wrapperRef}
      className={['brew-scene', 'procedural-svg-wrapper', className ?? ''].filter(Boolean).join(' ')}
      data-reduced-motion={effectiveReducedMotion ? 'true' : 'false'}
      data-paused={paused ? 'true' : 'false'}
      data-tilting="false"
      style={initialCamera}
    >
      <svg
        viewBox="0 0 200 200"
        fill="none"
        role="img"
        aria-label={ariaLabel ?? t('brew.timer.scene.ariaLabel')}
        className="w-full h-full max-w-[180px] max-h-[180px]"
        data-vessel={directive.vesselType}
        data-pour-stream={directive.pourStream}
        data-turbulence={directive.coffeeBedTurbulence}
        data-agitator={directive.agitator}
        data-plunger-state={directive.plungerState}
        data-liquid-level={level.toFixed(2)}
        data-camera={state.camera}
        data-pour-active={state.pour}
        data-agitator-active={state.agitator}
        data-filter-level={state.filterLevel.toFixed(1)}
        data-orientation={state.orientation}
        data-mix={state.mix}
      >
        <g
          className="scene-zoom"
          style={cssVars({ '--k-side': frame.kSide, '--k-top': frame.kTop, '--z-mid': frame.zMid })}
        >
          {flipping && model.kind === 'aeropress' && layout.kind === 'aeropress' ? (
            <>
              <g style={cssVars({ '--z-mid': model.zMid })} data-primitive="flip-cup">
                <AeroCup model={model} cupZ={model.cup.chamber[0]} opacity={easeInOutCubic(state.flipProgress)} />
              </g>
              <g
                className="scene-flip"
                style={cssVars({ '--flip-deg': `${flipDeg}deg`, '--pivot-z': model.inverted.pivotZ })}
              >
                {body}
              </g>
            </>
          ) : (
            <g className={swirling ? 'scene-orbit' : undefined} data-inverted={inverted ? 'true' : 'false'}>
              {body}
              {effects}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
});
