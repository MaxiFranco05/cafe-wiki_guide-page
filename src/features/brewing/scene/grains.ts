import type { SvgStageDirective } from '../../../domain/schemas/brewing.schema';

/**
 * C-19 texture B: coffee grounds suspended in slurry.
 *
 * Each grain has a fixed pseudo-random seed (no flicker between renders). Angle, radius and
 * height come from independent hash streams so grains never line up into a helix or a dotted
 * line. Their height depends on the slurry state; their spin depends on the active gesture.
 */

export type GrainMode = 'mix' | 'sink' | 'crust' | 'press';
export type GrainTone = 'dark' | 'bed' | 'warm';

export interface GrainSeed {
  /** Radial position as a fraction of the section radius (area-uniform). */
  readonly u: number;
  /** Starting angle in radians. */
  readonly angle: number;
  /** Height as a fraction of the slurry column (0 = bottom, 1 = surface). */
  readonly height: number;
  /** Relative fall speed while resting. */
  readonly fallSpeed: number;
  /** Resting height once fallen, so the bottom layer is not a flat line. */
  readonly floor: number;
  readonly tone: GrainTone;
  /** Dot diameter in CSS px (non-scaling stroke). */
  readonly size: number;
}

export const MAX_GRAINS = 180;
export const MIN_GRAINS = 10;
const GRAINS_PER_UNIT_VOLUME = 0.06;

/** Deterministic hash in [0, 1). */
function hash(index: number, stream: number): number {
  const value = Math.sin(index * 12.9898 + stream * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function toneFor(value: number): GrainTone {
  if (value < 0.72) return 'dark';
  if (value < 0.94) return 'bed';
  return 'warm';
}

export const GRAIN_SEEDS: readonly GrainSeed[] = Array.from({ length: MAX_GRAINS }, (_, index) => ({
  u: 0.95 * Math.sqrt(hash(index, 1)),
  angle: hash(index, 2) * Math.PI * 2,
  height: hash(index, 3),
  fallSpeed: 0.55 + 0.9 * hash(index, 4),
  floor: hash(index, 7) * 0.07,
  tone: toneFor(hash(index, 5)),
  size: 1.2 + 0.7 * hash(index, 6),
}));

/** More slurry, more grains: proportional to column height × mean section radius. */
export function grainCount(spanZ: number, meanRadius: number): number {
  const count = Math.round(Math.max(0, spanZ) * Math.max(0, meanRadius) * GRAINS_PER_UNIT_VOLUME);
  return Math.max(MIN_GRAINS, Math.min(MAX_GRAINS, count));
}

/**
 * Relative height of a grain in its slurry column.
 * - `mix`: spread through the whole volume (pouring, stirring, swirling).
 * - `sink`: falls toward the bottom as `sink` goes 0 → 1, each grain at its own speed.
 * - `crust`: biased toward the surface (French press crust, inverted AeroPress steep).
 * - `press`: spread between the puck and the mesh; the caller shrinks the column as it presses.
 */
export function grainHeight(seed: GrainSeed, mode: GrainMode, sink: number): number {
  if (mode === 'sink') {
    const fallen = Math.min(1, Math.max(0, sink) * seed.fallSpeed * 1.7);
    return Math.max(seed.floor, seed.height * (1 - fallen));
  }
  if (mode === 'crust') return Math.pow(seed.height, 0.45);
  return seed.height;
}

/** Spin period of a resting grain: one revolution per minute. */
export const REST_PERIOD_MS = 60000;
/** C-22 D-08: resting grains share one angle that jumps this many times per second. */
export const REST_JUMPS_PER_SECOND = 6;

export function isRestingPeriod(periodMs: number): boolean {
  return periodMs >= REST_PERIOD_MS;
}

/**
 * Angle of every resting grain for a total brew time, quantised to REST_JUMPS_PER_SECOND.
 * Uses the total time (not the phase time) so the turn continues across phases.
 */
export function restingGrainAngle(elapsedMs: number): number {
  const stepsPerTurn = (REST_PERIOD_MS / 1000) * REST_JUMPS_PER_SECOND;
  const step = Math.floor((Math.max(0, elapsedMs) * REST_JUMPS_PER_SECOND) / 1000 + 1e-9);
  return ((step % stepsPerTurn) * 360) / stepsPerTurn;
}

/** Spin period around the vertical axis: a spoon vortex is faster near the centre. */
export function grainPeriodMs(u: number, agitator: SvgStageDirective['agitator'], pouring: boolean): number {
  if (agitator === 'spoon_stir') return Math.round(1400 / (1.35 - Math.min(0.95, u)));
  if (agitator === 'vessel_swirl') return 2600;
  if (pouring) return 9000;
  return REST_PERIOD_MS;
}
