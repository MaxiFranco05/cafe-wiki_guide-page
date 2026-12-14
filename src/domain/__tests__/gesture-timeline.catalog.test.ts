import { describe, it, expect } from 'vitest';
import { CatalogBrewRecipeSchema, type GestureTimeline } from '../schemas';
import { RECIPES_BY_ID, RECIPES_CATALOG } from '../../data/recipes';

/** C-22 D-03: gesture seconds per catalog phase, as the recipe text describes them. */
const D03: ReadonlyArray<readonly [string, string, GestureTimeline]> = [
  ['french-press-standard', 'break_settle', { agitateSeconds: 10 }],
  ['french-press-hoffmann', 'skim_crust', { agitateSeconds: 10 }],
  ['french-press-classic-quick', 'pour_stir', { pourSeconds: 20, agitateSeconds: 3 }],
  ['aeropress-standard', 'infusion', { pourSeconds: 15, agitateSeconds: 5 }],
  ['aeropress-hoffmann-ultimate', 'swirl_settle', { agitateSeconds: 5 }],
  ['aeropress-alan-adler', 'stir', { agitateSeconds: 10 }],
  ['aeropress-inverted', 'bloom_stir', { pourSeconds: 15, agitateSeconds: 10 }],
  ['v60-standard', 'bloom', { pourSeconds: 15, agitateSeconds: 5 }],
  ['v60-standard', 'pour2', { pourSeconds: 25, agitateSeconds: 5 }],
  ['v60-hoffmann-1cup', 'bloom', { pourSeconds: 10, agitateSeconds: 5 }],
  ['v60-hoffmann-1cup', 'pulse5', { pourSeconds: 10, agitateSeconds: 3 }],
  ['v60-scott-rao', 'bloom', { pourSeconds: 15, agitateSeconds: 10 }],
  ['v60-scott-rao', 'rao_spin', { agitateSeconds: 5 }],
  ['chemex-standard', 'bloom', { pourSeconds: 15, agitateSeconds: 5 }],
  ['chemex-hoffmann', 'bloom', { pourSeconds: 15, agitateSeconds: 5 }],
  ['chemex-hoffmann', 'stir', { agitateSeconds: 6 }],
  ['chemex-hoffmann', 'swirl', { agitateSeconds: 5 }],
  ['chemex-four-pulse', 'bloom', { pourSeconds: 15 }],
  ['melitta-standard', 'bloom', { pourSeconds: 15 }],
  ['melitta-controlled-pulses', 'bloom', { pourSeconds: 15 }],
  ['v60-kasuya-4-6', 'pour1', { pourSeconds: 15 }],
];

function phaseOf(recipeId: string, phaseId: string) {
  const phase = RECIPES_BY_ID[recipeId]?.phases.find((p) => p.id === phaseId);
  if (!phase) throw new Error(`Missing ${recipeId} · ${phaseId}`);
  return phase;
}

describe('C-22 D-03: catalog gesture timeline', () => {
  it.each(D03)('%s · %s declares the timeline from its text', (recipeId, phaseId, gestures) => {
    expect(phaseOf(recipeId, phaseId).svgDirective.gestures).toEqual(gestures);
  });

  it('only the D-03 phases declare a timeline', () => {
    const declared = RECIPES_CATALOG.flatMap((r) =>
      r.phases.filter((p) => p.svgDirective.gestures !== undefined).map((p) => `${r.id}.${p.id}`)
    );
    expect(declared.sort()).toEqual(D03.map(([r, p]) => `${r}.${p}`).sort());
  });

  it('every catalog recipe still validates with its timeline', () => {
    for (const recipe of RECIPES_CATALOG) {
      expect(CatalogBrewRecipeSchema.safeParse(recipe).success).toBe(true);
    }
  });

  it('French press standard: 10 s of spoon and 50 s of rest', () => {
    const phase = phaseOf('french-press-standard', 'break_settle');
    expect(phase.endTimeSeconds - phase.startTimeSeconds).toBe(60);
    expect(phase.svgDirective.gestures?.agitateSeconds).toBe(10);
  });

  it('Classic quick immersion: stirs 3 s after a 20 s pour', () => {
    expect(phaseOf('french-press-classic-quick', 'pour_stir').svgDirective.gestures).toEqual({
      pourSeconds: 20,
      agitateSeconds: 3,
    });
  });

  it('Hoffmann V60 bloom: pours in 10 s', () => {
    expect(phaseOf('v60-hoffmann-1cup', 'bloom').svgDirective.gestures?.pourSeconds).toBe(10);
  });
});
