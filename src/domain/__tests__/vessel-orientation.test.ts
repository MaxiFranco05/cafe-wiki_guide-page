import { describe, it, expect } from 'vitest';
import { SvgStageDirectiveSchema, type SvgStageDirective } from '../schemas';
import { RECIPES_CATALOG, getRecipeById } from '../../data/recipes';

const base: SvgStageDirective = {
  vesselType: 'cylinder_aeropress',
  pourStream: 'none',
  agitator: 'none',
  plungerState: 'none',
  liquidFillStartRatio: 0,
  liquidFillEndRatio: 1,
  coffeeBedTurbulence: 'calm',
};

describe('Optional Vessel Orientation in SVG Stage Directive (C-19)', () => {
  it('accepts directives without vesselOrientation and leaves it undefined', () => {
    const parsed = SvgStageDirectiveSchema.safeParse(base);
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.vesselOrientation).toBeUndefined();
  });

  it('accepts upright, inverted and flipping', () => {
    for (const vesselOrientation of ['upright', 'inverted', 'flipping'] as const) {
      expect(SvgStageDirectiveSchema.safeParse({ ...base, vesselOrientation }).success).toBe(true);
    }
  });

  it('rejects unknown orientation values with an issue on vesselOrientation', () => {
    const parsed = SvgStageDirectiveSchema.safeParse({ ...base, vesselOrientation: 'sideways' });
    expect(parsed.success).toBe(false);
    expect(parsed.success ? [] : parsed.error.issues.map((issue) => issue.path.join('.'))).toContain(
      'vesselOrientation',
    );
  });

  it('marks the inverted AeroPress phases and no other catalog recipe', () => {
    const inverted = getRecipeById('aeropress-inverted');
    expect(inverted).toBeDefined();
    const byPhase = Object.fromEntries(
      (inverted?.phases ?? []).map((phase) => [phase.id, phase.svgDirective.vesselOrientation]),
    );
    expect(byPhase).toEqual({ bloom_stir: 'inverted', fill_steep: 'inverted', flip_plunge: 'flipping' });

    const others = RECIPES_CATALOG.filter((recipe) => recipe.id !== 'aeropress-inverted');
    for (const recipe of others) {
      for (const phase of recipe.phases) {
        expect(phase.svgDirective.vesselOrientation).toBeUndefined();
      }
    }
  });
});
