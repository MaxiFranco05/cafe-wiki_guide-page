import { describe, it, expect } from 'vitest';
import { METHODS_CATALOG } from '../../data/methods';
import { GRIND_PHOTOS, GRIND_REFERENCE, getGrindReference } from '../../data/grind';
import { GrindReferenceCatalogSchema } from '../schemas';

describe('grind reference catalog (C-17 D-04/D-05)', () => {
  it('validates against its Zod schema', () => {
    expect(GrindReferenceCatalogSchema.safeParse(GRIND_REFERENCE).success).toBe(true);
  });

  it('has an ordered micron range and a photo level for every method', () => {
    for (const method of METHODS_CATALOG) {
      const ref = getGrindReference(method.id);
      expect(ref.minMicrons).toBeGreaterThanOrEqual(0);
      expect(ref.maxMicrons).toBeLessThanOrEqual(1400);
      expect(ref.minMicrons).toBeLessThan(ref.maxMicrons);
      expect(GRIND_PHOTOS[ref.photoLevel]).toBeDefined();
    }
  });

  it('uses the cited ranges and the agreed photo levels', () => {
    expect(getGrindReference('v60')).toMatchObject({ minMicrons: 400, maxMicrons: 700, photoLevel: 'medium' });
    expect(getGrindReference('espresso')).toMatchObject({ minMicrons: 180, maxMicrons: 380, photoLevel: 'fine' });
    expect(getGrindReference('chemex').photoLevel).toBe('medium-coarse');
    expect(getGrindReference('french-press')).toMatchObject({ minMicrons: 690, maxMicrons: 1300, photoLevel: 'coarse' });
  });

  it('cites the micron source with URL and access date', () => {
    expect(GRIND_REFERENCE.source.url).toBe('https://honestcoffeeguide.com/coffee-grind-size-chart/');
    expect(GRIND_REFERENCE.source.accessedOn).toBe('2026-12-07');
  });

  it('credits every photo (CC BY 4.0, Alorin) with a link to its Commons file', () => {
    for (const photo of Object.values(GRIND_PHOTOS)) {
      expect(photo.src).toMatch(/^\/images\/grind\/(fine|medium|medium-coarse|coarse)\.jpg$/);
      expect(photo.author).toBe('Alorin');
      expect(photo.license).toBe('CC BY 4.0');
      expect(photo.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:.+\.png$/);
    }
  });
});
