import type { SvgStageDirective } from '../../../domain/schemas/brewing.schema';
import { MAX_FILTER_WATER } from './brewer-models';
import type { GrainMode } from './grains';
import { clamp01, easeInOutCubic, type SceneCamera } from './projection';

/**
 * C-19: everything the scene draws is derived here from the phase directive, its progress and
 * its neighbours (design.md D-01, D-09). Recipes carry no extra visual data.
 */

/** Share of a pour phase that actually pours; the rest is waiting, agitating or draining. */
export const POUR_WINDOW = 0.6;
/** A phase that pours and agitates pours first and agitates from this point (same as the window). */
export const POUR_THEN_STIR_SPLIT = POUR_WINDOW;
/** Share of a `flipping` phase used to turn the inverted AeroPress over the cup. */
export const FLIP_PORTION = 0.3;
/** Share of the first plunger phase used to insert the AeroPress plunger. */
export const PLUNGER_INSERT_PORTION = 0.2;
/** Cap with filter goes on between these shares of the last inverted phase. */
export const CAP_WINDOW = [0.6, 0.75] as const;
/** Idle previews show each phase at this progress: mid-pour, half-drained, half-settled. */
export const IDLE_PREVIEW_PROGRESS = 0.5;

const BLOOM_FILTER_PEAK = 5;
const BLOOM_FILTER_END = 3;
const BETWEEN_POURS_FILTER_END = 3;
const LAST_POUR_FILTER_END = 15;

type Directive = SvgStageDirective;
export type Orientation = NonNullable<Directive['vesselOrientation']>;
export type ImmersionMix = 'slurry' | 'crust' | 'press' | 'brew';

export interface ScenePhase {
  readonly svgDirective: Directive;
  /** C-22 D-02: phase bounds, so a gesture timeline in seconds becomes progress. */
  readonly startTimeSeconds?: number;
  readonly endTimeSeconds?: number;
}

export interface SceneStateInput {
  readonly directive: Directive;
  readonly progress: number;
  /** All phases of the recipe; enables sequence-aware details (filter drain, plunger insert, cap). */
  readonly phases?: readonly ScenePhase[];
  readonly phaseIndex?: number;
}

export interface SceneState {
  readonly vesselType: Directive['vesselType'];
  readonly camera: SceneCamera;
  readonly orientation: Orientation;
  /** Phase progress, clamped. */
  readonly progress: number;
  /** Liquid fill L(p) of the directive. */
  readonly level: number;
  /** Stream actually pouring now (inside the pour window). */
  readonly pour: Directive['pourStream'];
  /** Progress inside the pour window (drives the spiral path). */
  readonly pourProgress: number;
  /** Agitator actually moving now (after the pour, when the phase also pours). */
  readonly agitator: Directive['agitator'];
  readonly turbulence: Directive['coffeeBedTurbulence'];
  readonly bloom: boolean;
  /** Pour-over: water above the coffee bed inside the filter, in scene units. */
  readonly filterLevel: number;
  readonly drip: boolean;
  readonly mix: ImmersionMix;
  readonly grainMode: GrainMode;
  readonly sink: number;
  readonly plunger: Directive['plungerState'];
  readonly plungerProgress: number;
  /** 0 → plunger floating above the chamber, 1 → seated. */
  readonly plungerInsert: number;
  /** AeroPress cup / espresso-free receiving cup fill. */
  readonly cup: number;
  /** Inverted AeroPress cap: null when not shown, 0 → 1 while it goes on. */
  readonly capProgress: number | null;
  /** 0 → 1 while turning the inverted AeroPress; 1 otherwise. */
  readonly flipProgress: number;
}

const POUR_OVER = new Set<Directive['vesselType']>(['cone_v60', 'hourglass_chemex', 'wedge_melitta']);

function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}

function hasPour(directive: Directive): boolean {
  return directive.pourStream !== 'none';
}

function pourWindowFor(directive: Directive): number {
  if (directive.vesselType === 'portafilter_espresso') return 1;
  if (POUR_OVER.has(directive.vesselType)) return POUR_WINDOW;
  return directive.agitator !== 'none' ? POUR_WINDOW : 1;
}

/**
 * C-22 D-02: where each gesture ends, as phase progress. With a declared timeline and a known
 * duration the order is pour → agitation → rest; otherwise the previous fixed split applies
 * (pour in the window, agitation from the split to the end).
 */
export interface GestureWindows {
  readonly timed: boolean;
  /** Progress where the pour stops (0 when the phase does not pour). */
  readonly pourEnd: number;
  /** Progress where the agitation stops; the rest of the phase is rest. */
  readonly agitateEnd: number;
}

function phaseDuration(phase: ScenePhase | undefined): number {
  if (!phase || phase.startTimeSeconds === undefined || phase.endTimeSeconds === undefined) return 0;
  return phase.endTimeSeconds - phase.startTimeSeconds;
}

export function resolveGestureWindows(directive: Directive, phase?: ScenePhase): GestureWindows {
  const gestures = directive.gestures;
  const duration = phaseDuration(phase);
  if (gestures && duration > 0) {
    const pourEnd = hasPour(directive)
      ? gestures.pourSeconds !== undefined
        ? clamp01(gestures.pourSeconds / duration)
        : pourWindowFor(directive)
      : 0;
    const agitateEnd =
      directive.agitator !== 'none' ? clamp01(pourEnd + (gestures.agitateSeconds ?? 0) / duration) : pourEnd;
    return { timed: true, pourEnd, agitateEnd };
  }
  const pourEnd = hasPour(directive) ? pourWindowFor(directive) : 0;
  return { timed: false, pourEnd, agitateEnd: directive.agitator !== 'none' ? 1 : pourEnd };
}

/** C-22 D-05: idle previews show the middle of the main gesture (pour, else agitation). */
export function idlePreviewProgress(phase: ScenePhase): number {
  const windows = resolveGestureWindows(phase.svgDirective, phase);
  if (!windows.timed) return IDLE_PREVIEW_PROGRESS;
  if (windows.pourEnd > 0) return windows.pourEnd / 2;
  if (windows.agitateEnd > 0) return windows.agitateEnd / 2;
  return IDLE_PREVIEW_PROGRESS;
}

/** Camera by gesture: top for spirals and while an agitator is active, side otherwise. */
export function resolveSceneCamera(directive: Directive, progress: number, windows?: GestureWindows): SceneCamera {
  if (directive.vesselType === 'portafilter_espresso') return 'side';
  if (directive.vesselOrientation === 'flipping') return 'side';
  if (windows?.timed) {
    const p = clamp01(progress);
    if (directive.pourStream === 'spiral' && p < windows.pourEnd) return 'top';
    if (directive.agitator !== 'none' && p >= windows.pourEnd && p < windows.agitateEnd) return 'top';
    return 'side';
  }
  if (directive.pourStream === 'spiral') return 'top';
  if (directive.agitator === 'none') return 'side';
  if (!hasPour(directive)) return 'top';
  return clamp01(progress) >= POUR_THEN_STIR_SPLIT ? 'top' : 'side';
}

/** Water lost while stirring or swirling a full filter (it keeps draining slowly). */
const AGITATION_FILTER_DROP = 2;

function filterEnd(phases: readonly ScenePhase[] | undefined, index: number, directive: Directive): number {
  if (!hasPour(directive)) {
    // Stirring or swirling (Rao spin, Hoffmann's stir) keeps the water above the bed;
    // only a phase without any gesture (drawdown, wait) drains it.
    if (directive.agitator === 'none') return 0;
    const previous = index > 0 ? phases?.[index - 1]?.svgDirective : undefined;
    const start = previous ? filterEnd(phases, index - 1, previous) : LAST_POUR_FILTER_END;
    return Math.max(0, start - AGITATION_FILTER_DROP);
  }
  if (directive.coffeeBedTurbulence === 'bubbling_bloom') return BLOOM_FILTER_END;
  const next = phases?.[index + 1]?.svgDirective;
  return next && hasPour(next) ? BETWEEN_POURS_FILTER_END : LAST_POUR_FILTER_END;
}

function filterLevelFor(input: SceneStateInput, progress: number, window: number, restStart: number): number {
  const { directive, phases } = input;
  const index = input.phaseIndex ?? 0;
  const previous = index > 0 ? phases?.[index - 1]?.svgDirective : undefined;
  const start = previous ? filterEnd(phases, index - 1, previous) : hasPour(directive) ? 0 : LAST_POUR_FILTER_END;
  const end = filterEnd(phases, index, directive);
  if (!hasPour(directive)) return lerp(start, end, easeInOutCubic(progress));
  const peak = directive.coffeeBedTurbulence === 'bubbling_bloom' ? BLOOM_FILTER_PEAK : MAX_FILTER_WATER;
  if (progress < window) return lerp(start, peak, easeInOutCubic(progress / window));
  if (progress < restStart || restStart >= 1) return peak;
  return lerp(peak, end, easeInOutCubic((progress - restStart) / (1 - restStart)));
}

function immersionMix(directive: Directive): ImmersionMix {
  if (directive.plungerState === 'pressing') return 'press';
  if (directive.coffeeBedTurbulence === 'bubbling_bloom') return 'crust';
  return 'slurry';
}

export function deriveSceneState(input: SceneStateInput): SceneState {
  const { directive, phases } = input;
  const index = input.phaseIndex ?? 0;
  const progress = clamp01(input.progress);
  const windows = resolveGestureWindows(directive, phases?.[index]);
  const window = windows.pourEnd > 0 ? windows.pourEnd : pourWindowFor(directive);
  const pouring = hasPour(directive) && progress < windows.pourEnd;
  const agitating =
    directive.agitator !== 'none' &&
    (windows.timed
      ? progress >= windows.pourEnd && progress < windows.agitateEnd
      : !hasPour(directive) || progress >= POUR_THEN_STIR_SPLIT);
  const isPourOver = POUR_OVER.has(directive.vesselType);
  const level = lerp(directive.liquidFillStartRatio, directive.liquidFillEndRatio, progress);
  const moving = pouring || agitating;
  const restStart = windows.timed ? windows.agitateEnd : POUR_WINDOW;
  const restSink = hasPour(directive) || directive.agitator !== 'none'
    ? restStart >= 1
      ? 0
      : clamp01((progress - restStart) / (1 - restStart))
    : progress;

  let orientation: Orientation = directive.vesselOrientation ?? 'upright';
  let mix: ImmersionMix = isPourOver ? 'brew' : immersionMix(directive);
  let plunger = directive.plungerState;
  let plungerProgress = progress;
  let cup = directive.plungerState === 'pressing' ? progress : 0;
  let drip = directive.plungerState === 'pressing' && progress < 0.98;
  let flipProgress = 1;
  let capProgress: number | null = null;
  let resolvedLevel = level;

  if (orientation === 'flipping') {
    flipProgress = clamp01(progress / FLIP_PORTION);
    if (flipProgress < 1) {
      mix = 'slurry';
      resolvedLevel = 1;
      plunger = 'up';
      cup = 0;
      drip = false;
    } else {
      const press = clamp01((progress - FLIP_PORTION) / (1 - FLIP_PORTION));
      orientation = 'upright';
      mix = 'press';
      plunger = 'pressing';
      plungerProgress = press;
      resolvedLevel = 1 - press;
      cup = press;
      drip = press < 0.98;
    }
  }

  if (orientation === 'inverted') {
    const next = phases?.[index + 1]?.svgDirective;
    capProgress =
      next?.vesselOrientation === 'flipping'
        ? clamp01((progress - CAP_WINDOW[0]) / (CAP_WINDOW[1] - CAP_WINDOW[0]))
        : null;
  }

  let plungerInsert = 1;
  const previous = index > 0 ? phases?.[index - 1]?.svgDirective : undefined;
  if (
    directive.vesselType === 'cylinder_aeropress' &&
    orientation === 'upright' &&
    directive.plungerState === 'up' &&
    previous?.plungerState === 'none'
  ) {
    plungerInsert = clamp01(progress / PLUNGER_INSERT_PORTION);
  }

  let grainMode: GrainMode = 'sink';
  if (mix === 'press') grainMode = 'press';
  else if (moving) grainMode = 'mix';
  else if (mix === 'crust') grainMode = 'crust';

  const filterLevel = isPourOver
    ? filterLevelFor(input, progress, window, windows.timed ? windows.agitateEnd : window)
    : 0;
  if (isPourOver) {
    drip = filterLevel > 0.6 || pouring || (!hasPour(directive) && progress < 0.95);
  }

  return {
    vesselType: directive.vesselType,
    camera: resolveSceneCamera(directive, progress, windows),
    orientation,
    progress,
    level: resolvedLevel,
    pour: pouring ? directive.pourStream : 'none',
    pourProgress: clamp01(progress / window),
    agitator: agitating ? directive.agitator : 'none',
    turbulence: directive.coffeeBedTurbulence,
    bloom: directive.coffeeBedTurbulence === 'bubbling_bloom' && directive.vesselType !== 'beaker_french_press',
    filterLevel,
    drip,
    mix,
    grainMode,
    sink: flipProgress < 1 ? 1 : restSink,
    plunger,
    plungerProgress,
    plungerInsert,
    cup,
    capProgress,
    flipProgress,
  };
}
