import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { getRecipeById } from '../../../data/recipes';
import type { BrewTimerClock } from '../hooks/useBrewTimer';
import { ProceduralBrewScene } from '../components/ProceduralBrewScene';
import { LiveBrewScene } from '../components/LiveBrewScene';

afterEach(cleanup);

function fakeClock(start = 0) {
  let time = start;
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
  const advance = (ms: number) => {
    const end = time + ms;
    while (time < end) {
      time += 16;
      const pending = [...callbacks.entries()];
      callbacks.clear();
      for (const [, callback] of pending) callback(time);
    }
  };
  return { clock, advance };
}

const recipe = getRecipeById('french-press-standard')!;
const steepIndex = recipe.phases.findIndex((p) => p.id === 'steep');
const steep = recipe.phases[steepIndex]!;

const restGroups = (c: HTMLElement) => Array.from(c.querySelectorAll<SVGGElement>('.scene-spin-rest'));
const angles = (c: HTMLElement) => new Set(restGroups(c).map((g) => g.style.transform));

describe('C-22 D-08: resting grains without one animation per grain', () => {
  it('rest grains carry no CSS spin and share one angle', () => {
    const fake = fakeClock();
    const { container } = render(
      <ProceduralBrewScene directive={steep.svgDirective} phases={recipe.phases} phaseIndex={steepIndex} progress={0.5} clock={fake.clock} />,
    );
    expect(restGroups(container).length).toBeGreaterThan(50);
    expect(container.querySelectorAll('[data-primitive="grains"] .scene-spin')).toHaveLength(0);
    act(() => fake.advance(1_000));
    expect(angles(container).size).toBe(1);
    expect([...angles(container)][0]).toMatch(/^rotate\(\d/);
  });

  it('idle preview turns from 0° at 6 jumps per second with its own counter', () => {
    const fake = fakeClock(5_000);
    const { container } = render(
      <ProceduralBrewScene directive={steep.svgDirective} phases={recipe.phases} phaseIndex={steepIndex} progress={0.5} clock={fake.clock} />,
    );
    act(() => fake.advance(500));
    const first = [...angles(container)][0];
    expect(first).toBe('rotate(3deg)');
    act(() => fake.advance(500));
    expect([...angles(container)][0]).toBe('rotate(6deg)');
  });

  it('while brewing, the angle follows the total brew time', () => {
    const fake = fakeClock();
    // Steep runs 30–240 s: progress 0.5 → 135 s total → 810° → 90°.
    const sample = () => ({ activePhaseIndex: steepIndex, phaseProgress: 0.5 });
    const { container } = render(
      <LiveBrewScene
        directive={steep.svgDirective}
        phases={recipe.phases}
        phaseIndex={steepIndex}
        progress={0.5}
        live
        sample={sample}
        clock={fake.clock}
      />,
    );
    act(() => fake.advance(200));
    expect([...angles(container)][0]).toBe('rotate(90deg)');
  });

  it('stays still while paused and with reduced motion', () => {
    const fake = fakeClock();
    const paused = render(
      <ProceduralBrewScene directive={steep.svgDirective} phases={recipe.phases} phaseIndex={steepIndex} progress={0.5} clock={fake.clock} paused />,
    );
    const before = [...angles(paused.container)][0] ?? '';
    act(() => fake.advance(2_000));
    expect([...angles(paused.container)][0] ?? '').toBe(before);
    paused.unmount();

    const reduced = render(
      <ProceduralBrewScene directive={steep.svgDirective} phases={recipe.phases} phaseIndex={steepIndex} progress={0.5} clock={fake.clock} reducedMotion />,
    );
    act(() => fake.advance(2_000));
    expect(angles(reduced.container).size).toBeLessThanOrEqual(1);
    expect([...angles(reduced.container)][0] ?? '').toBe('');
  });

  it('grains that move with a gesture keep their CSS spin', () => {
    const breakIndex = recipe.phases.findIndex((p) => p.id === 'break_settle');
    const phase = recipe.phases[breakIndex]!;
    const { container } = render(
      <ProceduralBrewScene directive={phase.svgDirective} phases={recipe.phases} phaseIndex={breakIndex} progress={0.05} />,
    );
    expect(container.querySelectorAll('[data-primitive="grains"] .scene-spin').length).toBeGreaterThan(0);
  });
});
