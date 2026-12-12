import { describe, it, expect } from 'vitest';
import { getRecipeById } from '../../../../data/recipes';
import { BREWER_MODELS } from '../brewer-models';
import { frameFor, impactPoint, layoutFor, spiralPoint, surfaceFor } from '../layout';
import { deriveSceneState } from '../scene-state';

function stateFor(recipeId: string, phaseIndex: number, progress: number) {
  const recipe = getRecipeById(recipeId);
  if (!recipe) throw new Error(recipeId);
  return deriveSceneState({ directive: recipe.phases[phaseIndex]!.svgDirective, progress, phases: recipe.phases, phaseIndex });
}

describe('layout: heights of moving parts', () => {
  it('raises the server and the filter water in a V60 pour', () => {
    const state = stateFor('v60-standard', 1, 0.5);
    const layout = layoutFor(BREWER_MODELS.cone_v60, state);
    if (layout.kind !== 'pour-over') throw new Error('kind');
    expect(layout.surfaceZ).toBeGreaterThan(layout.bedTop);
    expect(layout.serverZ).toBeGreaterThan(2);
  });

  it('lowers the French press mesh while pressing and keeps it above the puck', () => {
    const early = layoutFor(BREWER_MODELS.beaker_french_press, stateFor('french-press-standard', 3, 0.1));
    const late = layoutFor(BREWER_MODELS.beaker_french_press, stateFor('french-press-standard', 3, 0.9));
    if (early.kind !== 'french-press' || late.kind !== 'french-press') throw new Error('kind');
    expect(late.meshZ).toBeLessThan(early.meshZ);
    expect(late.meshZ).toBeGreaterThan(late.puckZ);
    expect(late.lid).toBe(true);
  });

  it('floats the AeroPress plunger above the chamber while inserting and seats it after', () => {
    const inserting = layoutFor(BREWER_MODELS.cylinder_aeropress, stateFor('aeropress-standard', 1, 0.02));
    const seated = layoutFor(BREWER_MODELS.cylinder_aeropress, stateFor('aeropress-standard', 1, 0.5));
    if (inserting.kind !== 'aeropress' || seated.kind !== 'aeropress') throw new Error('kind');
    expect(inserting.sealZ).toBeGreaterThan(seated.sealZ);
    expect(seated.liquidZ).toBeLessThanOrEqual(seated.sealZ);
  });

  it('uses the inverted frame and lowers the cap onto the open end before the flip', () => {
    const state = stateFor('aeropress-inverted', 1, 0.7);
    const model = BREWER_MODELS.cylinder_aeropress;
    if (model.kind !== 'aeropress') throw new Error('kind');
    expect(frameFor(model, state).streamTop).toBe(model.inverted.streamTop);
    const layout = layoutFor(model, state);
    if (layout.kind !== 'aeropress') throw new Error('kind');
    expect(layout.inverted).toBe(true);
    expect(layout.capZ).toBeGreaterThan(model.inverted.capZ);
    const placed = layoutFor(model, stateFor('aeropress-inverted', 1, 0.95));
    if (placed.kind !== 'aeropress') throw new Error('kind');
    expect(placed.capZ).toBe(model.inverted.capZ);
  });
});

describe('layout: spiral pour', () => {
  it('goes from the centre to the edge and back over the pour window', () => {
    expect(spiralPoint(0).u).toBeCloseTo(0.12);
    expect(spiralPoint(0.5).u).toBeCloseTo(1);
    expect(spiralPoint(1).u).toBeCloseTo(0.12);
  });

  it('lands inside the surface for spirals and at the centre otherwise', () => {
    const spiral = stateFor('v60-standard', 0, 0.25);
    const model = BREWER_MODELS.cone_v60;
    const surface = surfaceFor(model, layoutFor(model, spiral), spiral);
    const point = impactPoint(spiral, surface);
    expect(Math.hypot(point.x, point.y)).toBeGreaterThan(0);
    expect(Math.hypot(point.x, point.y)).toBeLessThan(60);
    const steady = stateFor('v60-standard', 1, 0.2);
    expect(impactPoint(steady, surfaceFor(model, layoutFor(model, steady), steady))).toEqual({ x: 0, y: 0 });
  });
});
