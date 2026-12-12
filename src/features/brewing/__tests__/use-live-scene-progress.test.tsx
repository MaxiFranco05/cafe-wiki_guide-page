import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { BrewTimerClock } from '../hooks/useBrewTimer';
import { SCENE_FRAME_MS, useLiveSceneProgress } from '../hooks/useLiveSceneProgress';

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
  const advance = (ms: number) => {
    for (let step = 0; step < ms; step += 16) {
      time += 16;
      const pending = [...callbacks.entries()];
      callbacks.clear();
      for (const [, callback] of pending) callback(time);
    }
  };
  return { clock, advance, pending: () => callbacks.size };
}

function Probe(props: Parameters<typeof useLiveSceneProgress>[0]) {
  const progress = useLiveSceneProgress(props);
  return <output data-progress={progress.toFixed(4)} />;
}

describe('useLiveSceneProgress (C-19 smooth scene progress)', () => {
  it('follows the live phase progress several times per second, not once per published step', () => {
    const fake = fakeClock();
    // 45 s phase: 1 % = 450 ms, so the published snapshot alone would step every 450 ms.
    const sample = () => ({ activePhaseIndex: 0, phaseProgress: fake.clock.now() / 45_000 });
    const { container } = render(<Probe active sample={sample} clock={fake.clock} fallback={0} phaseIndex={0} />);
    const read = () => Number(container.querySelector('output')?.getAttribute('data-progress'));
    const values: number[] = [];
    for (let frame = 0; frame < 4; frame += 1) {
      act(() => fake.advance(SCENE_FRAME_MS));
      values.push(read());
    }
    expect(new Set(values).size).toBe(4);
    expect(values[3]).toBeLessThan(0.02);
  });

  it('ignores samples from the next phase until the parent switches phases', () => {
    const fake = fakeClock();
    const sample = () => ({ activePhaseIndex: 1, phaseProgress: 0.01 });
    const { container } = render(<Probe active sample={sample} clock={fake.clock} fallback={0.97} phaseIndex={0} />);
    act(() => fake.advance(SCENE_FRAME_MS * 2));
    expect(container.querySelector('output')?.getAttribute('data-progress')).toBe('0.9700');
  });

  it('uses the published progress and stops the loop when inactive', () => {
    const fake = fakeClock();
    const sample = () => ({ activePhaseIndex: 0, phaseProgress: 0.5 });
    const { container } = render(<Probe active={false} sample={sample} clock={fake.clock} fallback={0.42} phaseIndex={0} />);
    act(() => fake.advance(SCENE_FRAME_MS * 3));
    expect(container.querySelector('output')?.getAttribute('data-progress')).toBe('0.4200');
    expect(fake.pending()).toBe(0);
  });
});
