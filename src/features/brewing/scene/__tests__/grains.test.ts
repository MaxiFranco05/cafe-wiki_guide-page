import { describe, it, expect } from 'vitest';
import { GRAIN_SEEDS, grainCount, grainHeight, grainPeriodMs } from '../grains';

function pearson(xs: readonly number[], ys: readonly number[]): number {
  const n = xs.length;
  const mx = xs.reduce((sum, value) => sum + value, 0) / n;
  const my = ys.reduce((sum, value) => sum + value, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let index = 0; index < n; index += 1) {
    num += (xs[index]! - mx) * (ys[index]! - my);
    dx += (xs[index]! - mx) ** 2;
    dy += (ys[index]! - my) ** 2;
  }
  return num / Math.sqrt(dx * dy);
}

const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

describe('grains: seeded coffee particles (texture B)', () => {
  it('provides stable seeds inside the unit volume, mostly dark brown', () => {
    expect(GRAIN_SEEDS.length).toBe(180);
    for (const seed of GRAIN_SEEDS) {
      expect(seed.u).toBeGreaterThanOrEqual(0);
      expect(seed.u).toBeLessThanOrEqual(1);
      expect(seed.height).toBeGreaterThanOrEqual(0);
      expect(seed.height).toBeLessThan(1);
    }
    const dark = GRAIN_SEEDS.filter((seed) => seed.tone === 'dark').length;
    expect(dark / GRAIN_SEEDS.length).toBeGreaterThan(0.6);
  });

  it('does not correlate angle with height (no helix or dotted line)', () => {
    const n = 60;
    const seeds = GRAIN_SEEDS.slice(0, n);
    expect(Math.abs(pearson(seeds.map((seed) => seed.angle), seeds.map((seed) => seed.height)))).toBeLessThan(0.3);
    expect(Math.abs(pearson(seeds.map((_, index) => index), seeds.map((seed) => seed.height)))).toBeLessThan(0.3);
  });

  it('scales the count with the slurry volume within bounds', () => {
    expect(grainCount(10, 15)).toBeGreaterThanOrEqual(10);
    expect(grainCount(90, 32)).toBeGreaterThan(grainCount(20, 32));
    expect(grainCount(1000, 100)).toBe(180);
  });

  it('lets grains fall to the bottom while resting', () => {
    const early = mean(GRAIN_SEEDS.map((seed) => grainHeight(seed, 'sink', 0.1)));
    const late = mean(GRAIN_SEEDS.map((seed) => grainHeight(seed, 'sink', 0.95)));
    expect(late).toBeLessThan(early);
    expect(late).toBeLessThan(0.15);
  });

  it('spreads grains while mixing and loads them toward the top under a crust', () => {
    const mix = mean(GRAIN_SEEDS.map((seed) => grainHeight(seed, 'mix', 0)));
    const crust = mean(GRAIN_SEEDS.map((seed) => grainHeight(seed, 'crust', 0)));
    expect(mix).toBeGreaterThan(0.35);
    expect(mix).toBeLessThan(0.65);
    expect(crust).toBeGreaterThan(0.6);
  });

  it('spins faster near the center with the spoon and evenly with the swirl', () => {
    expect(grainPeriodMs(0.1, 'spoon_stir', false)).toBeLessThan(grainPeriodMs(0.9, 'spoon_stir', false));
    expect(grainPeriodMs(0.1, 'vessel_swirl', false)).toBe(grainPeriodMs(0.9, 'vessel_swirl', false));
    expect(grainPeriodMs(0.5, 'none', true)).toBeLessThan(grainPeriodMs(0.5, 'none', false));
  });
});
