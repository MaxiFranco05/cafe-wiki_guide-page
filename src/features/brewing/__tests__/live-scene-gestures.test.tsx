import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { getRecipeById } from '../../../data/recipes';
import type { BrewTimerClock } from '../hooks/useBrewTimer';
import { LiveBrewScene } from '../components/LiveBrewScene';
import { ProceduralBrewScene } from '../components/ProceduralBrewScene';
import { idlePreviewProgress } from '../scene/scene-state';

afterEach(cleanup);

function fakeClock() {
  let time = 0;
  let nextId = 1;
  const callbacks = new Map<number, (t: number) => void>();
  const clock: BrewTimerClock = {
    now: () => time,
    requestFrame: (callback) => {
      const id = nextId++;
      callbacks.set(id, callback);
      return id;
    },
    cancelFrame: (id) => {
      callbacks.delete(id);
    },
  };
  const advanceTo = (ms: number) => {
    while (time < ms) {
      time += 16;
      const pending = [...callbacks.entries()];
      callbacks.clear();
      for (const [, callback] of pending) callback(time);
    }
  };
  return { clock, advanceTo };
}

const recipe = getRecipeById('french-press-standard')!;
const breakIndex = recipe.phases.findIndex((p) => p.id === 'break_settle');
const breakPhase = recipe.phases[breakIndex]!;

function svgOf(container: HTMLElement) {
  const svg = container.querySelector('svg[data-vessel]');
  if (!svg) throw new Error('scene svg missing');
  return svg;
}

describe('C-22 D-02: the live scene follows the gesture timeline', () => {
  it('French press standard: spoon at 5 s, rest from the side at 30 s', () => {
    const fake = fakeClock();
    const duration = (breakPhase.endTimeSeconds - breakPhase.startTimeSeconds) * 1000;
    const sample = () => ({ activePhaseIndex: breakIndex, phaseProgress: fake.clock.now() / duration });
    const { container } = render(
      <LiveBrewScene
        directive={breakPhase.svgDirective}
        phases={recipe.phases}
        phaseIndex={breakIndex}
        progress={0}
        live
        sample={sample}
        clock={fake.clock}
        reducedMotion
      />,
    );
    act(() => fake.advanceTo(5_000));
    expect(svgOf(container).getAttribute('data-agitator-active')).toBe('spoon_stir');
    expect(svgOf(container).getAttribute('data-camera')).toBe('top');
    act(() => fake.advanceTo(30_000));
    expect(svgOf(container).getAttribute('data-agitator-active')).toBe('none');
    expect(svgOf(container).getAttribute('data-camera')).toBe('side');
  });
});

describe('C-22 D-05: idle preview shows the main gesture', () => {
  it('previews breaking the crust with the spoon instead of an instant of the rest', () => {
    const { container } = render(
      <ProceduralBrewScene
        directive={breakPhase.svgDirective}
        phases={recipe.phases}
        phaseIndex={breakIndex}
        progress={idlePreviewProgress(breakPhase)}
        reducedMotion
      />,
    );
    expect(svgOf(container).getAttribute('data-agitator-active')).toBe('spoon_stir');
  });
});
