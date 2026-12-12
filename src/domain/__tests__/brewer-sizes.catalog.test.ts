import { describe, expect, it } from 'vitest';
import { BrewerSizeCatalogSchema, BrewerSizeSchema, type BrewerSize } from '../schemas';
import { BED_ML_PER_G, resolveSizeThresholds, withBrewerSize } from '../thresholds';
import { BREWER_SIZES, getBrewerSizes, getDefaultBrewerSize, resolveBrewerSize } from '../../data/methods/brewer-sizes';
import { METHODS_CATALOG, getMethodBySlug } from '../../data/methods';
import { t } from '../../i18n';

/** Upper capacity used to check that sizes grow within a brewer. */
function topOf(size: BrewerSize): number {
  if (size.kind === 'volume') return size.totalVolumeMl;
  if (size.kind === 'separate') return size.maxWaterMl;
  return size.maxCoffeeGrams;
}

describe('Brewer size catalog (C-20 D-01)', () => {
  it('validates the whole catalog against its schema', () => {
    expect(BrewerSizeCatalogSchema.safeParse(BREWER_SIZES).success).toBe(true);
  });

  it('offers the commercial sizes of every brewer, with one default each', () => {
    const ids = Object.fromEntries(
      METHODS_CATALOG.map((method) => [method.id, getBrewerSizes(method.id).map((size) => size.id)])
    );
    expect(ids).toEqual({
      v60: ['01', '02', '03'],
      chemex: ['3', '6', '8', '10'],
      melitta: ['1x2', '1x4', '1x6'],
      aeropress: ['go', 'original', 'xl'],
      'french-press': ['350', '500', '1000', '1500'],
      espresso: ['single', 'double', 'triple'],
    });
    const defaults = METHODS_CATALOG.map((method) => getDefaultBrewerSize(method.id).id);
    expect(defaults).toEqual(['02', '6', '1x4', 'original', '1000', 'double']);
  });

  it('uses the limit kind of each brewer', () => {
    const kinds = Object.fromEntries(
      METHODS_CATALOG.map((method) => [method.id, [...new Set(getBrewerSizes(method.id).map((size) => size.kind))]])
    );
    expect(kinds).toEqual({
      v60: ['separate'],
      chemex: ['separate'],
      melitta: ['separate'],
      aeropress: ['volume'],
      'french-press': ['volume'],
      espresso: ['coffee'],
    });
  });

  it('describes the 350 ml french press as a shared volume', () => {
    expect(resolveBrewerSize('french-press', '350')).toMatchObject({
      kind: 'volume',
      minCoffeeGrams: 10,
      minWaterMl: 150,
      totalVolumeMl: 350,
    });
  });

  it('grows the top capacity from one size to the next, and minimums fit in the volume', () => {
    for (const method of METHODS_CATALOG) {
      const tops = getBrewerSizes(method.id).map(topOf);
      expect([...tops].sort((a, b) => a - b), method.id).toEqual(tops);
      expect(new Set(tops).size, method.id).toBe(tops.length);
      for (const size of getBrewerSizes(method.id)) {
        if (size.kind === 'volume') {
          expect(size.minCoffeeGrams * BED_ML_PER_G + size.minWaterMl).toBeLessThanOrEqual(size.totalVolumeMl);
        }
      }
    }
  });

  it('rejects inverted ranges, minimums that do not fit and duplicated defaults', () => {
    const base = { id: 'x', tier: 'S', labelKey: 'k' } as const;
    expect(
      BrewerSizeSchema.safeParse({ ...base, kind: 'separate', minCoffeeGrams: 20, maxCoffeeGrams: 10, minWaterMl: 1, maxWaterMl: 2 }).success
    ).toBe(false);
    expect(
      BrewerSizeSchema.safeParse({ ...base, kind: 'volume', minCoffeeGrams: 100, minWaterMl: 200, totalVolumeMl: 300 }).success
    ).toBe(false);
    const doubleDefault = {
      ...BREWER_SIZES,
      v60: BREWER_SIZES.v60.map((size) => ({ ...size, isDefault: true })),
    };
    expect(BrewerSizeCatalogSchema.safeParse(doubleDefault).success).toBe(false);
  });

  it('falls back to the default size for a missing or unknown id', () => {
    expect(resolveBrewerSize('v60', undefined).id).toBe('02');
    expect(resolveBrewerSize('v60', 'nope').id).toBe('02');
    expect(resolveBrewerSize('v60', '03').id).toBe('03');
  });

  it('resolves a label and a short tier for every size', () => {
    for (const method of METHODS_CATALOG) {
      for (const size of getBrewerSizes(method.id)) {
        expect(t(size.labelKey), size.labelKey).not.toBe(size.labelKey);
        if (size.detailKey) expect(t(size.detailKey), size.detailKey).not.toBe(size.detailKey);
        expect(['S', 'M', 'L', 'XL']).toContain(size.tier);
      }
    }
  });
});

describe('Default sizes reproduce the previous thresholds (C-20 D-01)', () => {
  it('keeps cones and espresso exactly as before', () => {
    for (const id of ['v60', 'chemex', 'melitta', 'espresso'] as const) {
      const method = getMethodBySlug(id);
      if (!method) throw new Error(id);
      const resolved = resolveSizeThresholds(method.thresholds, getDefaultBrewerSize(id));
      expect(resolved, id).toEqual(method.thresholds);
    }
  });

  it('keeps the minimums of the immersion brewers and caps them by total volume', () => {
    const press = getMethodBySlug('french-press');
    const aeropress = getMethodBySlug('aeropress');
    if (!press || !aeropress) throw new Error('missing method');
    const pressResolved = resolveSizeThresholds(press.thresholds, getDefaultBrewerSize('french-press'));
    expect(pressResolved).toMatchObject({ minCoffeeGrams: 12, minWaterMl: 180, maxTotalVolumeMl: 1000 });
    const aeroResolved = resolveSizeThresholds(aeropress.thresholds, getDefaultBrewerSize('aeropress'));
    expect(aeroResolved).toMatchObject({ minCoffeeGrams: 11, minWaterMl: 80, maxTotalVolumeMl: 296 });
  });

  it('keeps message keys and grind thresholds of the method', () => {
    const press = getMethodBySlug('french-press');
    if (!press) throw new Error('missing method');
    const resolved = resolveSizeThresholds(press.thresholds, resolveBrewerSize('french-press', '350'));
    expect(resolved.warningMessageKeys).toEqual(press.thresholds.warningMessageKeys);
    expect(resolved.smallDoseGrindTipThresholdGrams).toBe(press.thresholds.smallDoseGrindTipThresholdGrams);
    expect(resolved.largeDoseGrindTipThresholdGrams).toBe(press.thresholds.largeDoseGrindTipThresholdGrams);
  });

  it('builds a method with the thresholds of the chosen size', () => {
    const v60 = getMethodBySlug('v60');
    if (!v60) throw new Error('missing method');
    const sized = withBrewerSize(v60, resolveBrewerSize('v60', '01'));
    expect(sized.thresholds).toMatchObject({ minCoffeeGrams: 8, maxCoffeeGrams: 20, minWaterMl: 120, maxWaterMl: 320 });
    expect(sized.profiles).toBe(v60.profiles);
  });
});
