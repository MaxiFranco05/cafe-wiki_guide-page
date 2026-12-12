import {
  BrewerSizeCatalogSchema,
  type BrewMethod,
  type BrewerSize,
  type BrewerSizeCatalog,
} from '../../domain/schemas';

/**
 * Commercial sizes per brewer (C-20 D-01, approved 2026-12-11). The default reproduces the
 * thresholds the app used before sizes existed (immersion brewers switch to total volume).
 * Sources: Hario, Chemex, Melitta, AeroPress (8/10/20 oz) and Bodum Chambord (125 ml cups).
 */
const label = (methodId: BrewMethod['id'], sizeId: string) => `brew.sizes.${methodId}.${sizeId}.label`;
const detail = (methodId: BrewMethod['id'], sizeId: string) => `brew.sizes.${methodId}.${sizeId}.detail`;

const CATALOG: BrewerSizeCatalog = {
  v60: [
    { id: '01', tier: 'S', kind: 'separate', labelKey: label('v60', '01'), detailKey: detail('v60', '01'), minCoffeeGrams: 8, maxCoffeeGrams: 20, minWaterMl: 120, maxWaterMl: 320 },
    { id: '02', tier: 'M', kind: 'separate', labelKey: label('v60', '02'), detailKey: detail('v60', '02'), minCoffeeGrams: 10, maxCoffeeGrams: 36, minWaterMl: 150, maxWaterMl: 600, isDefault: true },
    { id: '03', tier: 'L', kind: 'separate', labelKey: label('v60', '03'), detailKey: detail('v60', '03'), minCoffeeGrams: 15, maxCoffeeGrams: 60, minWaterMl: 250, maxWaterMl: 1000 },
  ],
  chemex: [
    { id: '3', tier: 'S', kind: 'separate', labelKey: label('chemex', '3'), minCoffeeGrams: 12, maxCoffeeGrams: 28, minWaterMl: 180, maxWaterMl: 450 },
    { id: '6', tier: 'M', kind: 'separate', labelKey: label('chemex', '6'), minCoffeeGrams: 20, maxCoffeeGrams: 55, minWaterMl: 300, maxWaterMl: 900, isDefault: true },
    { id: '8', tier: 'L', kind: 'separate', labelKey: label('chemex', '8'), minCoffeeGrams: 25, maxCoffeeGrams: 72, minWaterMl: 400, maxWaterMl: 1180 },
    { id: '10', tier: 'XL', kind: 'separate', labelKey: label('chemex', '10'), minCoffeeGrams: 30, maxCoffeeGrams: 90, minWaterMl: 500, maxWaterMl: 1470 },
  ],
  melitta: [
    { id: '1x2', tier: 'S', kind: 'separate', labelKey: label('melitta', '1x2'), minCoffeeGrams: 8, maxCoffeeGrams: 20, minWaterMl: 120, maxWaterMl: 350 },
    { id: '1x4', tier: 'M', kind: 'separate', labelKey: label('melitta', '1x4'), minCoffeeGrams: 10, maxCoffeeGrams: 35, minWaterMl: 150, maxWaterMl: 550, isDefault: true },
    { id: '1x6', tier: 'L', kind: 'separate', labelKey: label('melitta', '1x6'), minCoffeeGrams: 15, maxCoffeeGrams: 48, minWaterMl: 250, maxWaterMl: 750 },
  ],
  aeropress: [
    { id: 'go', tier: 'S', kind: 'volume', labelKey: label('aeropress', 'go'), minCoffeeGrams: 10, minWaterMl: 80, totalVolumeMl: 237 },
    { id: 'original', tier: 'M', kind: 'volume', labelKey: label('aeropress', 'original'), minCoffeeGrams: 11, minWaterMl: 80, totalVolumeMl: 296, isDefault: true },
    { id: 'xl', tier: 'L', kind: 'volume', labelKey: label('aeropress', 'xl'), minCoffeeGrams: 20, minWaterMl: 150, totalVolumeMl: 591 },
  ],
  'french-press': [
    { id: '350', tier: 'S', kind: 'volume', labelKey: label('french-press', '350'), minCoffeeGrams: 10, minWaterMl: 150, totalVolumeMl: 350 },
    { id: '500', tier: 'M', kind: 'volume', labelKey: label('french-press', '500'), minCoffeeGrams: 12, minWaterMl: 180, totalVolumeMl: 500 },
    { id: '1000', tier: 'L', kind: 'volume', labelKey: label('french-press', '1000'), minCoffeeGrams: 12, minWaterMl: 180, totalVolumeMl: 1000, isDefault: true },
    { id: '1500', tier: 'XL', kind: 'volume', labelKey: label('french-press', '1500'), minCoffeeGrams: 30, minWaterMl: 500, totalVolumeMl: 1500 },
  ],
  espresso: [
    { id: 'single', tier: 'S', kind: 'coffee', labelKey: label('espresso', 'single'), minCoffeeGrams: 7, maxCoffeeGrams: 11 },
    { id: 'double', tier: 'M', kind: 'coffee', labelKey: label('espresso', 'double'), minCoffeeGrams: 14, maxCoffeeGrams: 22, isDefault: true },
    { id: 'triple', tier: 'L', kind: 'coffee', labelKey: label('espresso', 'triple'), minCoffeeGrams: 19, maxCoffeeGrams: 25 },
  ],
};

/** Validated once at load: a broken catalog fails fast instead of producing wrong warnings. */
export const BREWER_SIZES: BrewerSizeCatalog = BrewerSizeCatalogSchema.parse(CATALOG);

export function getBrewerSizes(methodId: BrewMethod['id']): readonly BrewerSize[] {
  return BREWER_SIZES[methodId];
}

export function getDefaultBrewerSize(methodId: BrewMethod['id']): BrewerSize {
  const sizes = BREWER_SIZES[methodId];
  const fallback = sizes.find((size) => size.isDefault === true) ?? sizes[0];
  if (!fallback) throw new Error(`No brewer sizes for "${methodId}".`);
  return fallback;
}

/** The stored size when it still exists, otherwise the default (C-20 D-06). */
export function resolveBrewerSize(methodId: BrewMethod['id'], sizeId: string | undefined): BrewerSize {
  return BREWER_SIZES[methodId].find((size) => size.id === sizeId) ?? getDefaultBrewerSize(methodId);
}
