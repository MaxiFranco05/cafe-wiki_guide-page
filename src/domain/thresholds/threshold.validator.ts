import { BED_ML_PER_G, type BrewMethod, type RangeThreshold } from '../schemas';

export type ThresholdStatus = 'ok' | 'below_min' | 'above_max' | 'invalid_input';

export type ThresholdBreachReason =
  | 'invalid_input'
  | 'coffee_below_min'
  | 'coffee_above_max'
  | 'water_below_min'
  | 'water_above_max'
  | 'volume_above_max';

export interface ThresholdEvaluationResult {
  readonly status: ThresholdStatus;
  readonly isValidInput: boolean;
  readonly warningKey: string | null;
  /** Interpolation values for `warningKey` (the limit that was crossed). */
  readonly warningParams?: Readonly<Record<string, number>>;
  readonly breachedReasons: readonly ThresholdBreachReason[];
  /**
   * C-20 D-02: "near the limit" notice, only with `status: "ok"` and only when water is evaluated
   * (never for espresso baskets). It never changes `status` or `warningKey`.
   */
  readonly noticeKey: string | null;
  readonly noticeParams?: Readonly<Record<string, number>>;
}

const WATER_BELOW_MIN_KEY = 'brew.warnings.waterBelowMin';
const WATER_ABOVE_MAX_KEY = 'brew.warnings.waterAboveMax';
const VOLUME_ABOVE_MAX_KEY = 'brew.warnings.volumeAboveMax';

/** Share of a capacity maximum from which the near-limit notice shows (C-20 D-02). */
export const NEAR_LIMIT_RATIO = 0.9;
/** Absorbs float error so exactly 90 % (e.g. 32.4 of 36 g) counts as near. */
const SHARE_EPSILON = 1e-9;

/** Space taken by coffee and water together in an immersion brewer, in ml. */
export function occupiedVolumeMl(coffeeGrams: number, waterMl: number): number {
  return coffeeGrams * BED_ML_PER_G + waterMl;
}

function roundOneDecimal(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

function warning(
  status: 'below_min' | 'above_max',
  warningKey: string,
  warningParams: Readonly<Record<string, number>>,
  breachedReasons: readonly ThresholdBreachReason[]
): ThresholdEvaluationResult {
  return { status, isValidInput: true, warningKey, warningParams, breachedReasons, noticeKey: null };
}

/**
 * Near-limit notice for an in-range brew: total volume in immersion brewers, otherwise the
 * coffee or water maximum that is closest. Coffee-only evaluations (espresso) never get one.
 */
function resolveNotice(
  thresholds: RangeThreshold,
  coffeeGrams: number,
  waterMl: number | undefined
): Pick<ThresholdEvaluationResult, 'noticeKey' | 'noticeParams'> {
  if (waterMl === undefined) return { noticeKey: null };

  const total = thresholds.maxTotalVolumeMl;
  if (total !== undefined) {
    const occupied = occupiedVolumeMl(coffeeGrams, waterMl);
    return occupied / total >= NEAR_LIMIT_RATIO - SHARE_EPSILON
      ? { noticeKey: 'brew.notices.nearVolume', noticeParams: { occupied: Math.round(occupied), capacity: total } }
      : { noticeKey: null };
  }

  const maxWater = thresholds.maxWaterMl;
  const coffeeShare = coffeeGrams / thresholds.maxCoffeeGrams;
  const waterShare = maxWater === undefined ? 0 : waterMl / maxWater;
  if (Math.max(coffeeShare, waterShare) < NEAR_LIMIT_RATIO - SHARE_EPSILON) return { noticeKey: null };
  if (coffeeShare >= waterShare || maxWater === undefined) {
    return {
      noticeKey: 'brew.notices.nearCoffee',
      noticeParams: { coffee: roundOneDecimal(coffeeGrams), max: thresholds.maxCoffeeGrams },
    };
  }
  return { noticeKey: 'brew.notices.nearWater', noticeParams: { water: Math.round(waterMl), max: maxWater } };
}

export type GrindTipAdjustment = 'finer' | 'standard' | 'coarser';

export interface GrindTipResult {
  readonly adjustment: GrindTipAdjustment;
  readonly tipKey: string;
  readonly baseGrindKey: string;
}

/**
 * Evaluates dry coffee weight and optional water volume against physical thresholds
 * (RN-RG-01..03) without blocking calculations. Order (C-20 D-02): coffee below minimum,
 * water below minimum, total volume (immersion) or coffee and water maximums, then the
 * near-limit notice. The first breach decides the message key and its parameters.
 */
export function evaluateRangeThresholds(
  thresholds: RangeThreshold,
  coffeeGrams: number,
  waterMl?: number
): ThresholdEvaluationResult {
  const isCoffeeValid = Number.isFinite(coffeeGrams) && coffeeGrams > 0;
  const isWaterValid = waterMl === undefined || (Number.isFinite(waterMl) && waterMl > 0);

  if (!isCoffeeValid || !isWaterValid) {
    return {
      status: 'invalid_input',
      isValidInput: false,
      warningKey: 'brew.warnings.invalidInput',
      breachedReasons: ['invalid_input'],
      noticeKey: null,
    };
  }

  const belowReasons: ThresholdBreachReason[] = [];
  if (coffeeGrams < thresholds.minCoffeeGrams) {
    belowReasons.push('coffee_below_min');
  }
  if (waterMl !== undefined && thresholds.minWaterMl !== undefined && waterMl < thresholds.minWaterMl) {
    belowReasons.push('water_below_min');
  }

  if (belowReasons.length > 0) {
    // The method message talks about the coffee dose: only use it when the dose is the problem.
    const minWater = thresholds.minWaterMl;
    return belowReasons.includes('coffee_below_min') || minWater === undefined
      ? warning('below_min', thresholds.warningMessageKeys.belowMinKey, { min: thresholds.minCoffeeGrams }, belowReasons)
      : warning('below_min', WATER_BELOW_MIN_KEY, { min: minWater }, belowReasons);
  }

  const total = thresholds.maxTotalVolumeMl;
  if (total !== undefined && waterMl !== undefined) {
    const occupied = occupiedVolumeMl(coffeeGrams, waterMl);
    if (occupied > total) {
      return warning('above_max', VOLUME_ABOVE_MAX_KEY, { occupied: Math.round(occupied), capacity: total }, [
        'volume_above_max',
      ]);
    }
  } else {
    const aboveReasons: ThresholdBreachReason[] = [];
    if (coffeeGrams > thresholds.maxCoffeeGrams) {
      aboveReasons.push('coffee_above_max');
    }
    if (waterMl !== undefined && thresholds.maxWaterMl !== undefined && waterMl > thresholds.maxWaterMl) {
      aboveReasons.push('water_above_max');
    }

    if (aboveReasons.length > 0) {
      const maxWater = thresholds.maxWaterMl;
      return aboveReasons.includes('coffee_above_max') || maxWater === undefined
        ? warning('above_max', thresholds.warningMessageKeys.aboveMaxKey, { max: thresholds.maxCoffeeGrams }, aboveReasons)
        : warning('above_max', WATER_ABOVE_MAX_KEY, { max: maxWater }, aboveReasons);
    }
  }

  return {
    status: 'ok',
    isValidInput: true,
    warningKey: null,
    breachedReasons: [],
    ...resolveNotice(thresholds, coffeeGrams, waterMl),
  };
}

/**
 * Resolves a localized grind adjustment recommendation according to hydraulic bed depth (RN-BR-04).
 */
export function resolveGrindTip(
  method: Pick<BrewMethod, 'baseGrindKey' | 'thresholds'>,
  coffeeGrams: number
): GrindTipResult {
  if (
    Number.isFinite(coffeeGrams) &&
    coffeeGrams > 0 &&
    coffeeGrams < method.thresholds.smallDoseGrindTipThresholdGrams
  ) {
    return {
      adjustment: 'finer',
      tipKey: 'brew.grindTips.finer',
      baseGrindKey: method.baseGrindKey,
    };
  }

  if (
    Number.isFinite(coffeeGrams) &&
    coffeeGrams > method.thresholds.largeDoseGrindTipThresholdGrams
  ) {
    return {
      adjustment: 'coarser',
      tipKey: 'brew.grindTips.coarser',
      baseGrindKey: method.baseGrindKey,
    };
  }

  return {
    adjustment: 'standard',
    tipKey: method.baseGrindKey,
    baseGrindKey: method.baseGrindKey,
  };
}
