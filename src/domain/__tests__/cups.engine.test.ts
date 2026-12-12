import { describe, it, expect } from 'vitest';
import {
  CUP_SIZES_ML,
  GROUNDS_RETENTION_ML_PER_GRAM,
  InvalidCupEstimateInputError,
  estimateCups,
} from '../brewing/scaling.engine';

describe('estimateCups (C-17 orientative cup count)', () => {
  it('exposes the three cup sizes and the grounds retention constant', () => {
    expect(CUP_SIZES_ML).toEqual({ small: 150, medium: 240, large: 350 });
    expect(GROUNDS_RETENTION_ML_PER_GRAM).toBe(2);
  });

  it('medium cup: (240 - 30) / 240 = 0.875 rounds to 1', () => {
    expect(estimateCups({ totalWaterMl: 240, coffeeGrams: 15, cupSizeMl: 240 })).toBe(1);
  });

  it('small cup: 210 / 150 = 1.4 rounds to 1.5', () => {
    expect(estimateCups({ totalWaterMl: 240, coffeeGrams: 15, cupSizeMl: 150 })).toBe(1.5);
  });

  it('large brew: (450 - 60) / 240 = 1.625 rounds to 1.5', () => {
    expect(estimateCups({ totalWaterMl: 450, coffeeGrams: 30, cupSizeMl: 240 })).toBe(1.5);
  });

  it('never goes below half a cup', () => {
    expect(estimateCups({ totalWaterMl: 40, coffeeGrams: 15, cupSizeMl: 350 })).toBe(0.5);
    expect(estimateCups({ totalWaterMl: 20, coffeeGrams: 15, cupSizeMl: 240 })).toBe(0.5);
  });

  it('throws a typed error for non-finite inputs or a non-positive cup size', () => {
    expect(() => estimateCups({ totalWaterMl: Number.NaN, coffeeGrams: 15, cupSizeMl: 240 })).toThrow(
      InvalidCupEstimateInputError
    );
    expect(() => estimateCups({ totalWaterMl: 240, coffeeGrams: Number.POSITIVE_INFINITY, cupSizeMl: 240 })).toThrow(
      InvalidCupEstimateInputError
    );
    expect(() => estimateCups({ totalWaterMl: 240, coffeeGrams: 15, cupSizeMl: 0 })).toThrow(
      InvalidCupEstimateInputError
    );
  });
});
