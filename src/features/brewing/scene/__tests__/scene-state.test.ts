import { describe, it, expect } from 'vitest';
import type { SvgStageDirective } from '../../../../domain/schemas/brewing.schema';
import { getRecipeById } from '../../../../data/recipes';
import { MAX_FILTER_WATER } from '../brewer-models';
import { POUR_WINDOW, deriveSceneState, resolveSceneCamera } from '../scene-state';

function directive(overrides: Partial<SvgStageDirective>): SvgStageDirective {
  return {
    vesselType: 'cone_v60',
    pourStream: 'none',
    agitator: 'none',
    plungerState: 'none',
    liquidFillStartRatio: 0,
    liquidFillEndRatio: 1,
    coffeeBedTurbulence: 'calm',
    ...overrides,
  };
}

function phasesOf(recipeId: string): readonly { readonly svgDirective: SvgStageDirective }[] {
  const recipe = getRecipeById(recipeId);
  if (!recipe) throw new Error(`missing ${recipeId}`);
  return recipe.phases;
}

describe('resolveSceneCamera: camera by gesture', () => {
  it('shows spirals from the top and fixed pours from the side', () => {
    expect(resolveSceneCamera(directive({ pourStream: 'spiral' }), 0.3)).toBe('top');
    expect(resolveSceneCamera(directive({ pourStream: 'spiral' }), 0.9)).toBe('top');
    expect(resolveSceneCamera(directive({ pourStream: 'steady' }), 0.3)).toBe('side');
    expect(resolveSceneCamera(directive({}), 0.5)).toBe('side');
  });

  it('pours from the side first and moves to the top for the agitator', () => {
    const swirl = directive({ pourStream: 'gentle', agitator: 'vessel_swirl' });
    expect(resolveSceneCamera(swirl, 0.3)).toBe('side');
    expect(resolveSceneCamera(swirl, 0.8)).toBe('top');
    expect(resolveSceneCamera(directive({ agitator: 'spoon_stir' }), 0.1)).toBe('top');
  });

  it('never tilts espresso or a flipping AeroPress', () => {
    expect(resolveSceneCamera(directive({ vesselType: 'portafilter_espresso', pourStream: 'spiral' }), 0.3)).toBe(
      'side',
    );
    expect(
      resolveSceneCamera(
        directive({ vesselType: 'cylinder_aeropress', agitator: 'spoon_stir', vesselOrientation: 'flipping' }),
        0.5,
      ),
    ).toBe('side');
  });
});

describe('deriveSceneState: pour window and agitator split', () => {
  it('shows the stream only inside the pour window while keeping the liquid level L(p)', () => {
    const pour = directive({ pourStream: 'steady', liquidFillStartRatio: 0.2, liquidFillEndRatio: 0.8 });
    const early = deriveSceneState({ directive: pour, progress: 0.3 });
    const late = deriveSceneState({ directive: pour, progress: 0.8 });
    expect(early.pour).toBe('steady');
    expect(late.pour).toBe('none');
    expect(early.level).toBeCloseTo(0.38);
    expect(deriveSceneState({ directive: pour, progress: 0.5 }).level).toBeCloseTo(0.5);
    expect(early.pourProgress).toBeCloseTo(0.3 / POUR_WINDOW);
  });

  it('pours first and stirs after the split', () => {
    const aero = directive({ vesselType: 'cylinder_aeropress', pourStream: 'steady', agitator: 'spoon_stir' });
    expect(deriveSceneState({ directive: aero, progress: 0.3 })).toMatchObject({ pour: 'steady', agitator: 'none' });
    expect(deriveSceneState({ directive: aero, progress: 0.8 })).toMatchObject({
      pour: 'none',
      agitator: 'spoon_stir',
    });
  });

  it('pours for the whole phase in immersion without agitator and in espresso', () => {
    const press = directive({ vesselType: 'beaker_french_press', pourStream: 'steady' });
    expect(deriveSceneState({ directive: press, progress: 0.9 }).pour).toBe('steady');
    const shot = directive({ vesselType: 'portafilter_espresso', pourStream: 'gentle' });
    expect(deriveSceneState({ directive: shot, progress: 0.95 }).pour).toBe('gentle');
  });

  it('clamps progress and survives NaN', () => {
    const pour = directive({ pourStream: 'steady' });
    expect(deriveSceneState({ directive: pour, progress: Number.NaN }).level).toBe(0);
    expect(deriveSceneState({ directive: pour, progress: 4 }).level).toBe(1);
  });
});

describe('deriveSceneState: filter water follows the phase sequence', () => {
  const v60 = phasesOf('v60-standard');
  const at = (phaseIndex: number, progress: number) =>
    deriveSceneState({ directive: v60[phaseIndex]!.svgDirective, progress, phases: v60, phaseIndex });

  it('drains between consecutive pours', () => {
    expect(at(1, 0.55).filterLevel).toBeGreaterThan(MAX_FILTER_WATER * 0.7);
    expect(at(1, 1).filterLevel).toBeLessThan(4);
  });

  it('starts the drawdown full and ends it empty while the server fills', () => {
    const last = v60.length - 1;
    const start = at(last, 0);
    const end = at(last, 1);
    expect(start.filterLevel).toBeGreaterThan(MAX_FILTER_WATER * 0.8);
    expect(end.filterLevel).toBe(0);
    expect(end.level).toBeGreaterThan(start.level);
    expect(start.drip).toBe(true);
  });

  it('keeps the water while stirring or swirling after the last pour, so the drawdown starts full', () => {
    for (const recipeId of ['chemex-hoffmann', 'v60-scott-rao']) {
      const phases = phasesOf(recipeId);
      const drawdown = phases.length - 1;
      for (let index = 1; index < drawdown; index += 1) {
        const directiveAt = phases[index]!.svgDirective;
        if (directiveAt.pourStream !== 'none') continue;
        const end = deriveSceneState({ directive: directiveAt, progress: 1, phases, phaseIndex: index });
        expect(end.filterLevel, `${recipeId} ${index}`).toBeGreaterThan(MAX_FILTER_WATER * 0.6);
      }
      const start = deriveSceneState({ directive: phases[drawdown]!.svgDirective, progress: 0, phases, phaseIndex: drawdown });
      const end = deriveSceneState({ directive: phases[drawdown]!.svgDirective, progress: 1, phases, phaseIndex: drawdown });
      expect(start.filterLevel, recipeId).toBeGreaterThan(MAX_FILTER_WATER * 0.6);
      expect(end.filterLevel, recipeId).toBe(0);
    }
  });

  it('keeps a shallow layer during the bloom', () => {
    expect(at(0, 0.5).filterLevel).toBeLessThan(6);
    expect(at(0, 0.5).bloom).toBe(true);
  });
});

describe('deriveSceneState: immersion, plunger, cap and flip', () => {
  it('lets grounds sink while resting and compresses them while pressing', () => {
    const aero = phasesOf('aeropress-standard');
    const rest = deriveSceneState({ directive: aero[1]!.svgDirective, progress: 0.5, phases: aero, phaseIndex: 1 });
    expect(rest).toMatchObject({ mix: 'slurry', grainMode: 'sink' });
    expect(rest.sink).toBeCloseTo(0.5);
    expect(rest.plungerInsert).toBeCloseTo(1);
    const inserting = deriveSceneState({
      directive: aero[1]!.svgDirective,
      progress: 0.05,
      phases: aero,
      phaseIndex: 1,
    });
    expect(inserting.plungerInsert).toBeCloseTo(0.25);
    const press = deriveSceneState({ directive: aero[2]!.svgDirective, progress: 0.5, phases: aero, phaseIndex: 2 });
    expect(press).toMatchObject({ mix: 'press', grainMode: 'press', drip: true });
    expect(press.cup).toBeCloseTo(0.5);
  });

  it('shows the French press crust while steeping', () => {
    const press = phasesOf('french-press-standard');
    const steep = deriveSceneState({ directive: press[1]!.svgDirective, progress: 0.5, phases: press, phaseIndex: 1 });
    expect(steep).toMatchObject({ mix: 'crust', grainMode: 'crust' });
  });

  it('places the cap after the last inverted pour and flips before pressing', () => {
    const inverted = phasesOf('aeropress-inverted');
    const fill = (progress: number) =>
      deriveSceneState({ directive: inverted[1]!.svgDirective, progress, phases: inverted, phaseIndex: 1 });
    expect(fill(0.3).capProgress).toBe(0);
    expect(fill(0.9).capProgress).toBe(1);
    expect(fill(0.9).orientation).toBe('inverted');
    const bloom = deriveSceneState({ directive: inverted[0]!.svgDirective, progress: 0.9, phases: inverted, phaseIndex: 0 });
    expect(bloom.capProgress).toBeNull();

    const flip = (progress: number) =>
      deriveSceneState({ directive: inverted[2]!.svgDirective, progress, phases: inverted, phaseIndex: 2 });
    expect(flip(0.15)).toMatchObject({ orientation: 'flipping', camera: 'side' });
    expect(flip(0.15).flipProgress).toBeCloseTo(0.5);
    expect(flip(0.7)).toMatchObject({ orientation: 'upright', plunger: 'pressing', mix: 'press' });
    expect(flip(0.7).cup).toBeGreaterThan(0);
  });

  it('treats directives without orientation as upright', () => {
    expect(deriveSceneState({ directive: directive({}), progress: 0.5 }).orientation).toBe('upright');
  });
});
