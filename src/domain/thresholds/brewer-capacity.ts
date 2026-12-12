import { BED_ML_PER_G, type BrewMethod, type BrewerSize, type RangeThreshold } from '../schemas';
import { evaluateRangeThresholds } from './threshold.validator';

/** Floors to one decimal so an implied maximum never exceeds the real capacity. */
function floorToOneDecimal(value: number): number {
  return Math.floor(value * 10) / 10;
}

/**
 * Builds the thresholds of a brewer size on top of the method thresholds (C-20 D-02):
 * keeps message keys and grind tips, replaces minimums and maximums.
 * Immersion sizes add `maxTotalVolumeMl` and fill the separate maximums with the implied
 * ones, which the validator does not check when the total volume is present.
 */
export function resolveSizeThresholds(base: RangeThreshold, size: BrewerSize): RangeThreshold {
  const {
    minWaterMl: _minWater,
    maxWaterMl: _maxWater,
    maxTotalVolumeMl: _maxTotal,
    ...shared
  } = base;

  if (size.kind === 'separate') {
    return {
      ...shared,
      minCoffeeGrams: size.minCoffeeGrams,
      maxCoffeeGrams: size.maxCoffeeGrams,
      minWaterMl: size.minWaterMl,
      maxWaterMl: size.maxWaterMl,
    };
  }

  if (size.kind === 'coffee') {
    return {
      ...shared,
      minCoffeeGrams: size.minCoffeeGrams,
      maxCoffeeGrams: size.maxCoffeeGrams,
    };
  }

  return {
    ...shared,
    minCoffeeGrams: size.minCoffeeGrams,
    maxCoffeeGrams: floorToOneDecimal((size.totalVolumeMl - size.minWaterMl) / BED_ML_PER_G),
    minWaterMl: size.minWaterMl,
    maxWaterMl: floorToOneDecimal(size.totalVolumeMl - size.minCoffeeGrams * BED_ML_PER_G),
    maxTotalVolumeMl: size.totalVolumeMl,
  };
}

/** The method with the thresholds of the chosen size; the scaling engine stays unchanged. */
export function withBrewerSize(method: BrewMethod, size: BrewerSize): BrewMethod {
  return { ...method, thresholds: resolveSizeThresholds(method.thresholds, size) };
}

export type SuggestedRange =
  | {
      readonly fits: true;
      /** Inclusive integer grams that evaluate `"ok"` at the active ratio. */
      readonly coffee: readonly [number, number];
      /** Inclusive integer ml that evaluate `"ok"`; `null` for espresso (coffee only). */
      readonly water: readonly [number, number] | null;
    }
  | {
      readonly fits: false;
      /** What makes the ratio impossible in this size (C-20 D-04 "No entra"). */
      readonly reason: 'volume' | 'water_min' | 'coffee_min';
      readonly params: Readonly<Record<string, number>>;
    };

/** True when the scaled amounts evaluate `"ok"` (a near-limit notice is still in range). */
function isOk(thresholds: RangeThreshold, coffeeGrams: number, waterMl: number | undefined): boolean {
  return evaluateRangeThresholds(thresholds, coffeeGrams, waterMl).status === 'ok';
}

function roundOneDecimal(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

/**
 * Shrinks integer bounds until both ends evaluate `"ok"` with the station's own rounding
 * (water from coffee rounds to the ml, coffee from water to 0.1 g).
 */
function tighten(lo: number, hi: number, okAt: (value: number) => boolean): readonly [number, number] | null {
  let low = lo;
  let high = hi;
  while (low <= high && !okAt(low)) low += 1;
  while (high >= low && !okAt(high)) high -= 1;
  return low <= high ? [low, high] : null;
}

/**
 * Reachable coffee and water range at the active ratio, rounded inward so every value shown
 * evaluates `"ok"` (C-20 D-03). Cones intersect both capacities; immersion brewers use the
 * shared volume; espresso keeps the basket range.
 */
export function suggestedRange(thresholds: RangeThreshold, ratio: number, isEspresso: boolean): SuggestedRange {
  if (isEspresso || thresholds.minWaterMl === undefined) {
    return {
      fits: true,
      coffee: [Math.ceil(thresholds.minCoffeeGrams), Math.floor(thresholds.maxCoffeeGrams)],
      water: null,
    };
  }

  const minWater = thresholds.minWaterMl;
  const total = thresholds.maxTotalVolumeMl;
  const waterLimitedLow = minWater / ratio > thresholds.minCoffeeGrams;
  const lowRaw = Math.max(thresholds.minCoffeeGrams, minWater / ratio);
  const highRaw =
    total !== undefined
      ? total / (BED_ML_PER_G + ratio)
      : Math.min(thresholds.maxCoffeeGrams, (thresholds.maxWaterMl ?? Number.POSITIVE_INFINITY) / ratio);

  const coffee = tighten(Math.ceil(lowRaw), Math.floor(highRaw), (grams) =>
    isOk(thresholds, grams, Math.round(grams * ratio))
  );
  const water = tighten(Math.ceil(lowRaw * ratio), Math.floor(highRaw * ratio), (ml) =>
    isOk(thresholds, roundOneDecimal(ml / ratio), ml)
  );

  if (coffee && water) return { fits: true, coffee, water };

  if (total !== undefined) {
    return {
      fits: false,
      reason: 'volume',
      params: { occupied: Math.round(lowRaw * (BED_ML_PER_G + ratio)), capacity: total },
    };
  }
  if (waterLimitedLow) {
    return {
      fits: false,
      reason: 'water_min',
      params: { min: minWater, coffee: Math.ceil(lowRaw), max: thresholds.maxCoffeeGrams },
    };
  }
  return {
    fits: false,
    reason: 'coffee_min',
    params: {
      min: thresholds.minCoffeeGrams,
      water: Math.ceil(thresholds.minCoffeeGrams * ratio),
      max: thresholds.maxWaterMl ?? 0,
    },
  };
}

export interface InputCaps {
  readonly coffee: number;
  /** Water in ml, or the espresso yield in g. */
  readonly water: number;
}

/** Margin over the largest size, so the warning shows before the field stops (C-20 D-05). */
const INPUT_CAP_MARGIN = 1.25;
/** Espresso yield cap: four times the largest basket with its margin. */
const ESPRESSO_YIELD_FACTOR = 4;

/**
 * Input caps of a brewer from its largest size, consistent with the active ratio (C-20 D-05).
 */
export function inputCapsFor(sizes: readonly BrewerSize[], ratio: number, isEspresso: boolean): InputCaps {
  const largest = sizes[sizes.length - 1];
  if (!largest) throw new Error('A brewer needs at least one size.');

  if (largest.kind === 'volume') {
    const volume = largest.totalVolumeMl * INPUT_CAP_MARGIN;
    return {
      coffee: Math.floor(volume / (BED_ML_PER_G + ratio)),
      water: Math.floor(volume / (1 + BED_ML_PER_G / ratio)),
    };
  }

  const coffeeWithMargin = largest.maxCoffeeGrams * INPUT_CAP_MARGIN;
  if (largest.kind === 'coffee' || isEspresso) {
    return {
      coffee: Math.ceil(coffeeWithMargin),
      water: Math.floor(coffeeWithMargin * ESPRESSO_YIELD_FACTOR),
    };
  }

  const coffeeCap = Math.ceil(coffeeWithMargin);
  const waterCap = Math.ceil((largest.maxWaterMl * INPUT_CAP_MARGIN) / 10) * 10;
  return {
    coffee: Math.min(coffeeCap, Math.floor(waterCap / ratio)),
    water: Math.min(waterCap, Math.floor(coffeeCap * ratio)),
  };
}
