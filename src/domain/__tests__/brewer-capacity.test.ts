import { describe, expect, it } from 'vitest';
import type { BrewMethod } from '../schemas';
import {
  BED_ML_PER_G,
  NEAR_LIMIT_RATIO,
  evaluateRangeThresholds,
  inputCapsFor,
  resolveSizeThresholds,
  suggestedRange,
  withBrewerSize,
} from '../thresholds';
import { calculateScaledRecipe } from '../brewing';
import { getBrewerSizes, getDefaultBrewerSize, resolveBrewerSize } from '../../data/methods/brewer-sizes';
import { METHODS_CATALOG, getMethodBySlug } from '../../data/methods';
import { RECIPES_CATALOG } from '../../data/recipes';
import { t } from '../../i18n';

function method(id: BrewMethod['id']): BrewMethod {
  const found = getMethodBySlug(id);
  if (!found) throw new Error(id);
  return found;
}

function sized(id: BrewMethod['id'], sizeId: string) {
  return resolveSizeThresholds(method(id).thresholds, resolveBrewerSize(id, sizeId));
}

describe('Evaluation against the chosen size (C-20 D-02)', () => {
  it('lets a 1:5 recipe fit in the 350 ml press', () => {
    const result = evaluateRangeThresholds(sized('french-press', '350'), 30, 150);
    expect(result.status).toBe('ok');
    expect(result.noticeKey).toBeNull();
  });

  it('warns about the total volume in the 500 ml press', () => {
    const result = evaluateRangeThresholds(sized('french-press', '500'), 30, 500);
    expect(result.status).toBe('above_max');
    expect(result.warningKey).toBe('brew.warnings.volumeAboveMax');
    expect(result.warningParams).toEqual({ occupied: 533, capacity: 500 });
    expect(result.breachedReasons).toEqual(['volume_above_max']);
  });

  it('checks minimums before the volume', () => {
    const lowCoffee = evaluateRangeThresholds(sized('french-press', '350'), 9, 150);
    expect(lowCoffee.status).toBe('below_min');
    expect(lowCoffee.warningKey).toBe('methods.frenchPress.warnings.belowMin');
    expect(lowCoffee.warningParams).toEqual({ min: 10 });
    const lowWater = evaluateRangeThresholds(sized('french-press', '350'), 20, 140);
    expect(lowWater.warningKey).toBe('brew.warnings.waterBelowMin');
    expect(lowWater.warningParams).toEqual({ min: 150 });
  });

  it('warns about too much coffee in a small cone, with its limit', () => {
    const result = evaluateRangeThresholds(sized('v60', '01'), 21, 336);
    expect(result.status).toBe('above_max');
    expect(result.warningKey).toBe('methods.v60.warnings.aboveMax');
    expect(result.warningParams).toEqual({ max: 20 });
  });

  it('keeps the default V60 as it was', () => {
    const result = evaluateRangeThresholds(sized('v60', '02'), 15, 240);
    expect(result).toEqual({
      status: 'ok',
      isValidInput: true,
      warningKey: null,
      breachedReasons: [],
      noticeKey: null,
    });
  });
});

describe('Near-limit notice (C-20 D-02)', () => {
  it('flags an almost full 350 ml press without changing the status', () => {
    const result = evaluateRangeThresholds(sized('french-press', '350'), 18, 300);
    expect(result.status).toBe('ok');
    expect(result.warningKey).toBeNull();
    expect(result.noticeKey).toBe('brew.notices.nearVolume');
    expect(result.noticeParams).toEqual({ occupied: 320, capacity: 350 });
  });

  it('flags the closest maximum of a cone', () => {
    const coffee = evaluateRangeThresholds(sized('v60', '02'), 33, 528);
    expect(coffee.noticeKey).toBe('brew.notices.nearCoffee');
    expect(coffee.noticeParams).toEqual({ coffee: 33, max: 36 });
    const water = evaluateRangeThresholds(sized('v60', '02'), 28, 560);
    expect(water.noticeKey).toBe('brew.notices.nearWater');
    expect(water.noticeParams).toEqual({ water: 560, max: 600 });
  });

  it('starts at 90 % of the maximum', () => {
    expect(NEAR_LIMIT_RATIO).toBe(0.9);
    expect(evaluateRangeThresholds(sized('v60', '02'), 32.3, 400).noticeKey).toBeNull();
    expect(evaluateRangeThresholds(sized('v60', '02'), 32.4, 400).noticeKey).toBe('brew.notices.nearCoffee');
  });

  it('never flags espresso baskets', () => {
    const result = evaluateRangeThresholds(sized('espresso', 'double'), 21);
    expect(result.status).toBe('ok');
    expect(result.noticeKey).toBeNull();
  });
});

describe('Suggested range at the active ratio (C-20 D-03)', () => {
  it('ends the AeroPress Original range near 15 g with the Hoffmann ratio', () => {
    expect(suggestedRange(sized('aeropress', 'original'), 18.18, false)).toEqual({
      fits: true,
      coffee: [11, 15],
      water: [200, 279],
    });
  });

  it('fits a 1:5 recipe in the 350 ml press', () => {
    expect(suggestedRange(sized('french-press', '350'), 5, false)).toEqual({
      fits: true,
      coffee: [30, 57],
      water: [150, 286],
    });
  });

  it('ends the water of the 500 ml press at 469 ml with the 1:16.67 ratio', () => {
    const range = suggestedRange(sized('french-press', '500'), 16.67, false);
    expect(range.fits && range.water).toEqual([201, 469]);
  });

  it('reports why a ratio does not fit', () => {
    expect(suggestedRange(sized('v60', '01'), 5, false)).toEqual({
      fits: false,
      reason: 'water_min',
      params: { min: 120, coffee: 24, max: 20 },
    });
    expect(suggestedRange(sized('v60', '01'), 50, false)).toEqual({
      fits: false,
      reason: 'coffee_min',
      params: { min: 8, water: 400, max: 320 },
    });
    expect(suggestedRange(sized('aeropress', 'go'), 25, false)).toEqual({
      fits: false,
      reason: 'volume',
      params: { occupied: 261, capacity: 237 },
    });
  });

  it('gives a coffee-only range for espresso', () => {
    expect(suggestedRange(sized('espresso', 'double'), 2, true)).toEqual({ fits: true, coffee: [14, 22], water: null });
  });

  it('never suggests a value that warns, for every recipe, profile and size', () => {
    let checked = 0;
    for (const recipe of RECIPES_CATALOG) {
      const base = method(recipe.methodId);
      const isEspresso = base.scalingMode === 'espresso_yield_ratio';
      for (const size of getBrewerSizes(recipe.methodId)) {
        const sizedMethod = withBrewerSize(base, size);
        for (const profile of base.profiles) {
          const scaled = calculateScaledRecipe(sizedMethod, profile.id, { coffeeGrams: base.defaultDoseGrams }, recipe);
          const range = suggestedRange(sizedMethod.thresholds, scaled.ratio, isEspresso);
          if (!range.fits) continue;
          for (let coffee = range.coffee[0]; coffee <= range.coffee[1]; coffee += 1) {
            const byCoffee = calculateScaledRecipe(sizedMethod, profile.id, { coffeeGrams: coffee }, recipe);
            expect(byCoffee.thresholdEvaluation.status, `${recipe.id} ${size.id} ${profile.id} ${coffee} g`).toBe('ok');
            checked += 1;
          }
          if (range.water) {
            for (let water = range.water[0]; water <= range.water[1]; water += 1) {
              const byWater = calculateScaledRecipe(sizedMethod, profile.id, { waterMl: water }, recipe);
              expect(byWater.thresholdEvaluation.status, `${recipe.id} ${size.id} ${profile.id} ${water} ml`).toBe('ok');
              checked += 1;
            }
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });
});

describe('Catalog recipes never warn by default (C-20)', () => {
  it('keeps every recipe, profile and default size free of warnings and notices', () => {
    for (const recipe of RECIPES_CATALOG) {
      const base = method(recipe.methodId);
      const sizedMethod = withBrewerSize(base, getDefaultBrewerSize(recipe.methodId));
      for (const profile of base.profiles) {
        const result = calculateScaledRecipe(sizedMethod, profile.id, undefined, recipe).thresholdEvaluation;
        expect(result.status, `${recipe.id} ${profile.id}`).toBe('ok');
        expect(result.noticeKey, `${recipe.id} ${profile.id}`).toBeNull();
      }
    }
  });

  it('accepts the Alan Adler AeroPress concentrate at its default dose', () => {
    const recipe = RECIPES_CATALOG.find((entry) => entry.id === 'aeropress-alan-adler');
    if (!recipe) throw new Error('aeropress-alan-adler missing');
    const sizedMethod = withBrewerSize(method('aeropress'), getDefaultBrewerSize('aeropress'));
    const result = calculateScaledRecipe(sizedMethod, 'normal', { coffeeGrams: 16 }, recipe);
    expect(result.totalWaterMl).toBe(96);
    expect(result.thresholdEvaluation.status).toBe('ok');
  });
});

describe('Input caps per brewer and ratio (C-20 D-05)', () => {
  it('matches the documented examples', () => {
    expect(inputCapsFor(getBrewerSizes('v60'), 16, false)).toEqual({ coffee: 75, water: 1200 });
    expect(inputCapsFor(getBrewerSizes('french-press'), 16.67, false)).toEqual({ coffee: 105, water: 1758 });
    expect(inputCapsFor(getBrewerSizes('aeropress'), 18.18, false)).toEqual({ coffee: 38, water: 696 });
    expect(inputCapsFor(getBrewerSizes('espresso'), 2, true)).toEqual({ coffee: 32, water: 125 });
  });

  it('keeps coffee and water caps consistent with the ratio', () => {
    for (const base of METHODS_CATALOG) {
      if (base.scalingMode === 'espresso_yield_ratio') continue;
      for (const ratio of [5, 12, 16, 18.18]) {
        const caps = inputCapsFor(getBrewerSizes(base.id), ratio, false);
        expect(Math.round(caps.coffee * ratio), `${base.id} 1:${ratio}`).toBeLessThanOrEqual(caps.water + ratio);
        expect(caps.water / ratio, `${base.id} 1:${ratio}`).toBeLessThan(caps.coffee + 1);
      }
    }
  });
});

describe('Short range messages (C-20 D-04)', () => {
  it('resolves the documented texts', () => {
    expect(t('methods.v60.warnings.belowMin', { min: 10 })).toBe('Mínimo 10 g: la cama queda fina y canaliza.');
    expect(t('brew.warnings.volumeAboveMax', { occupied: 355, capacity: 350 })).toBe(
      'Ocupa ~355 ml y entran 350. Bajá la dosis o elegí un tamaño mayor.'
    );
    expect(t('brew.notices.nearVolume', { occupied: 320, capacity: 350 })).toBe(
      'Ocupa ~320 ml de 350. Dejá lugar para revolver.'
    );
    expect(t('brew.warnings.noFitWaterMin', { ratio: '5', min: 120, coffee: 24, max: 20 })).toBe(
      'Con 1:5, llegar a 120 ml pide 24 g y el máximo es 20 g. Elegí otro tamaño u otra receta.'
    );
    expect(t('brew.warnings.bannerLabel')).toBe('Advertencia de rango físico');
    expect(t('brew.notices.title')).toBe('Cerca del límite');
    expect(t('brew.warnings.noFitTitle')).toBe('No entra');
  });

  it('leaves no placeholder unresolved for any size and case', () => {
    const results = [];
    for (const base of METHODS_CATALOG) {
      for (const size of getBrewerSizes(base.id)) {
        const thresholds = resolveSizeThresholds(base.thresholds, size);
        const water = thresholds.minWaterMl === undefined ? undefined : 1;
        results.push(evaluateRangeThresholds(thresholds, 0.5, water === undefined ? undefined : thresholds.minWaterMl));
        results.push(evaluateRangeThresholds(thresholds, thresholds.minCoffeeGrams, water === undefined ? undefined : 1));
        results.push(evaluateRangeThresholds(thresholds, 500, water === undefined ? undefined : 5000));
        results.push(evaluateRangeThresholds(thresholds, thresholds.minCoffeeGrams, water === undefined ? undefined : 99999));
        if (size.kind === 'volume') {
          const near = size.totalVolumeMl * 0.95 - size.minCoffeeGrams * BED_ML_PER_G;
          results.push(evaluateRangeThresholds(thresholds, size.minCoffeeGrams, near));
        }
        if (size.kind === 'separate') {
          results.push(evaluateRangeThresholds(thresholds, size.maxCoffeeGrams, size.minWaterMl));
          results.push(evaluateRangeThresholds(thresholds, size.minCoffeeGrams, size.maxWaterMl));
        }
      }
    }
    const texts = results.flatMap((result) => [
      result.warningKey ? t(result.warningKey, result.warningParams) : '',
      result.noticeKey ? t(result.noticeKey, result.noticeParams) : '',
    ]);
    expect(texts.filter(Boolean).length).toBeGreaterThan(60);
    for (const text of texts) {
      expect(text).not.toMatch(/[{}]/);
      expect(text).not.toMatch(/^(methods|brew)\./);
    }
    for (const key of ['noFitVolume', 'noFitWaterMin', 'noFitCoffeeMin'] as const) {
      const text = t(`brew.warnings.${key}`, { ratio: '5', min: 1, max: 2, coffee: 3, water: 4, occupied: 5, capacity: 6 });
      expect(text).not.toMatch(/[{}]/);
    }
  });
});
