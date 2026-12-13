import { describe, it, expect } from 'vitest';
import type { GestureTimeline, SvgStageDirective } from '../../../../domain/schemas/brewing.schema';
import { getRecipeById } from '../../../../data/recipes';
import { deriveSceneState, idlePreviewProgress, IDLE_PREVIEW_PROGRESS, type ScenePhase } from '../scene-state';

/** C-22 D-02: the scene places each gesture with the declared seconds of its phase. */

function directive(overrides: Partial<SvgStageDirective>): SvgStageDirective {
  return {
    vesselType: 'beaker_french_press',
    pourStream: 'none',
    agitator: 'none',
    plungerState: 'none',
    liquidFillStartRatio: 1,
    liquidFillEndRatio: 1,
    coffeeBedTurbulence: 'active_slurry',
    ...overrides,
  };
}

function single(svgDirective: SvgStageDirective, seconds: number, gestures?: GestureTimeline): ScenePhase[] {
  return [{ startTimeSeconds: 0, endTimeSeconds: seconds, svgDirective: gestures ? { ...svgDirective, gestures } : svgDirective }];
}

function at(phases: readonly ScenePhase[], second: number, phaseIndex = 0) {
  const phase = phases[phaseIndex]!;
  const duration = (phase.endTimeSeconds ?? 1) - (phase.startTimeSeconds ?? 0);
  return deriveSceneState({ directive: phase.svgDirective, progress: second / duration, phases, phaseIndex });
}

describe('C-22 D-02: gestures follow the phase timeline in seconds', () => {
  const breakSettle = single(directive({ agitator: 'spoon_stir' }), 60, { agitateSeconds: 10 });

  it('breaks the crust for 10 s and then rests with the camera from the side', () => {
    const stirring = at(breakSettle, 5);
    expect(stirring.agitator).toBe('spoon_stir');
    expect(stirring.camera).toBe('top');
    const resting = at(breakSettle, 30);
    expect(resting.agitator).toBe('none');
    expect(resting.camera).toBe('side');
    expect(at(breakSettle, 40).camera).toBe('side');
  });

  it('lets the grounds settle from the end of the agitation', () => {
    expect(at(breakSettle, 5).sink).toBe(0);
    expect(at(breakSettle, 35).sink).toBeCloseTo(0.5, 5);
    expect(at(breakSettle, 60).sink).toBe(1);
    expect(at(breakSettle, 30).grainMode).toBe('sink');
  });

  it('bloom: pours for 10 s, swirls for 5 s and then rests', () => {
    const bloom = single(
      directive({ vesselType: 'cone_v60', pourStream: 'spiral', agitator: 'vessel_swirl', liquidFillStartRatio: 0, liquidFillEndRatio: 0.3, coffeeBedTurbulence: 'bubbling_bloom' }),
      45,
      { pourSeconds: 10, agitateSeconds: 5 },
    );
    const s5 = at(bloom, 5);
    expect([s5.pour, s5.agitator]).toEqual(['spiral', 'none']);
    expect(s5.pourProgress).toBeCloseTo(0.5, 5);
    const s12 = at(bloom, 12);
    expect([s12.pour, s12.agitator, s12.camera]).toEqual(['none', 'vessel_swirl', 'top']);
    const s30 = at(bloom, 30);
    expect([s30.pour, s30.agitator, s30.camera]).toEqual(['none', 'none', 'side']);
  });

  it('declared pour window: stream at 8 s, none at 20 s', () => {
    const pour = single(directive({ vesselType: 'cone_v60', pourStream: 'spiral', liquidFillStartRatio: 0 }), 45, { pourSeconds: 10 });
    expect(at(pour, 8).pour).toBe('spiral');
    expect(at(pour, 20).pour).toBe('none');
  });

  it('short agitation and rest: spoon at 21 s, nothing at 27 s', () => {
    const pourStir = single(directive({ pourStream: 'steady', agitator: 'spoon_stir', liquidFillStartRatio: 0 }), 30, {
      pourSeconds: 20,
      agitateSeconds: 3,
    });
    expect(at(pourStir, 21).agitator).toBe('spoon_stir');
    const s27 = at(pourStir, 27);
    expect([s27.pour, s27.agitator]).toEqual(['none', 'none']);
  });

  it('pour-over filter water peaks with the pour and drains during the rest', () => {
    const recipe = getRecipeById('v60-hoffmann-1cup')!;
    const phases = recipe.phases;
    const atPourEnd = at(phases, 10);
    const swirling = at(phases, 14);
    const late = at(phases, 44);
    expect(swirling.filterLevel).toBeCloseTo(atPourEnd.filterLevel, 1);
    expect(late.filterLevel).toBeLessThan(swirling.filterLevel);
  });

  it('without a timeline keeps the previous 60/40 split', () => {
    const legacy = single(directive({ pourStream: 'steady', agitator: 'spoon_stir', liquidFillStartRatio: 0 }), 30);
    const early = at(legacy, 9);
    const late = at(legacy, 24);
    expect([early.pour, early.agitator]).toEqual(['steady', 'none']);
    expect([late.pour, late.agitator]).toEqual(['none', 'spoon_stir']);
  });

  it('with a timeline but no phase duration falls back to the previous split', () => {
    const d = { ...directive({ agitator: 'spoon_stir' }), gestures: { agitateSeconds: 10 } };
    expect(deriveSceneState({ directive: d, progress: 0.5 }).agitator).toBe('spoon_stir');
  });
});

describe('C-22 D-05: idle preview shows the main gesture', () => {
  it('shows the middle of the pour when the phase pours', () => {
    const bloom = single(directive({ vesselType: 'cone_v60', pourStream: 'spiral', agitator: 'vessel_swirl' }), 45, {
      pourSeconds: 10,
      agitateSeconds: 5,
    });
    expect(idlePreviewProgress(bloom[0]!)).toBeCloseTo(5 / 45, 5);
  });

  it('shows the middle of the agitation when it does not pour', () => {
    const breakSettle = single(directive({ agitator: 'spoon_stir' }), 60, { agitateSeconds: 10 });
    expect(idlePreviewProgress(breakSettle[0]!)).toBeCloseTo(5 / 60, 5);
    expect(at(breakSettle, 60 * idlePreviewProgress(breakSettle[0]!)).agitator).toBe('spoon_stir');
  });

  it('keeps 0.5 without a timeline', () => {
    expect(idlePreviewProgress(single(directive({ pourStream: 'steady' }), 30)[0]!)).toBe(IDLE_PREVIEW_PROGRESS);
  });
});
