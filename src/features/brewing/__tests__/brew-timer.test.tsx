import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { useState } from 'react';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { calculateScaledRecipe } from '../../../domain/brewing';
import { getMethodBySlug } from '../../../data/methods';
import {
  createStorageAdapter,
  type StorageLike,
  type WakeLockAdapter,
  type WebAudioAdapter,
} from '../../../adapters';
import type { BrewTimerEvent } from '../../../domain/timer';
import { BrewTimer } from '../components/BrewTimer';
import type { BrewTimerClock } from '../hooks/useBrewTimer';

const v60 = getMethodBySlug('v60')!;
const espresso = getMethodBySlug('espresso')!;
const v60Recipe = calculateScaledRecipe(v60, 'normal', { coffeeGrams: 15 });
const espressoRecipe = calculateScaledRecipe(espresso, 'normale', { coffeeGrams: 18 });

function harness(opts: { wakeSupported?: boolean } = {}) {
  let nowMs = 0;
  const frames = new Map<number, () => void>();
  let nextId = 1;
  const clock: BrewTimerClock = {
    now: () => nowMs,
    requestFrame: (cb) => {
      const id = nextId++;
      frames.set(id, () => cb(nowMs));
      return id;
    },
    cancelFrame: (id) => void frames.delete(id),
  };
  const advance = (ms: number) =>
    act(() => {
      nowMs += ms;
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach((run) => run());
    });

  const played: BrewTimerEvent[] = [];
  const wakeCalls: string[] = [];
  let muted = false;
  const supported = opts.wakeSupported ?? true;
  const wake: WakeLockAdapter = {
    requestWakeLock: vi.fn(async () => {
      wakeCalls.push('request');
      return supported;
    }),
    releaseWakeLock: vi.fn(async () => void wakeCalls.push('release')),
    getStatus: () => ({ isSupported: supported, isActive: false }),
    dispose: vi.fn(),
  };
  const audio: WebAudioAdapter = {
    isSupported: () => true,
    isMuted: () => muted,
    setMuted: (m) => {
      muted = m;
    },
    unlock: vi.fn(async () => true),
    playEvent: (e) => {
      if (!muted) played.push(e);
    },
    dispose: vi.fn(async () => undefined),
  };
  const map = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
  const store = createStorageAdapter({ storage });
  const kitchenFactories = { createWakeLock: () => wake, createAudio: () => audio, createStorage: () => store };
  return { clock, advance, played, wakeCalls, store, kitchenFactories };
}

function TimerUnderTest({
  h,
  espressoMode = false,
  startEnabled = true,
}: {
  readonly h: ReturnType<typeof harness>;
  readonly espressoMode?: boolean;
  readonly startEnabled?: boolean;
}) {
  const [phase, setPhase] = useState(0);
  return (
    <BrewTimer
      recipe={espressoMode ? espressoRecipe : v60Recipe}
      isEspresso={espressoMode}
      isStartEnabled={startEnabled}
      previewPhaseIndex={phase}
      onPreviewPhaseChange={setPhase}
      clock={h.clock}
      kitchenFactories={h.kitchenFactories}
    />
  );
}

const countdown = () => screen.getByTestId('brew-timer-countdown').textContent;
const total = () => screen.getByTestId('brew-timer-total').textContent;

describe('BrewTimer (variant B live panel)', () => {
  let h: ReturnType<typeof harness>;

  beforeEach(() => {
    h = harness();
  });

  it('idle: 00:00 total, full phase-1 countdown and Start visible, no dev fill scrubber', () => {
    render(<TimerUnderTest h={h} />);
    expect(total()).toBe('00:00');
    expect(countdown()).toBe('00:45');
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /iniciar extracción/i })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /reiniciar a 00:00/i })).not.toBeInTheDocument();
  });

  it('running: live clock, phase countdown, grams of the active pour and next step', async () => {
    render(<TimerUnderTest h={h} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    });
    h.advance(37_000);
    expect(total()).toBe('00:37');
    expect(countdown()).toBe('00:08');
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pausar/i })).toBeInTheDocument();
    expect(screen.getByText('Pantalla activa')).toBeInTheDocument();

    h.advance(10_000); // into phase 2 (45-120 s)
    expect(screen.getByTestId('brew-timer-step-grams').textContent).toContain('+125');
    expect(screen.getByTestId('brew-timer-scale-grams').textContent).toContain('175');
    expect(screen.getByText(/siguiente/i).parentElement?.textContent).toContain('Segundo vertido');
  });

  it('flashes the instruction card and announces the new phase on transition', async () => {
    render(<TimerUnderTest h={h} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    });
    h.advance(46_000);
    expect(screen.getByTestId('brew-timer-card').className).toContain('is-flash');
    expect(screen.getByText(/fase 2: primer vertido/i)).toBeInTheDocument();
    expect(h.played).toContain('phase_transition');
  });

  it('pause freezes the clock, shows Resume and releases the wake lock', async () => {
    render(<TimerUnderTest h={h} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    });
    h.advance(70_000);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /pausar/i }));
    });
    expect(total()).toBe('01:10');
    h.advance(30_000);
    expect(total()).toBe('01:10');
    expect(screen.getByRole('button', { name: /reanudar/i })).toBeInTheDocument();
    expect(h.wakeCalls).toContain('release');
    expect(screen.queryByText('Pantalla activa')).not.toBeInTheDocument();
    // C-19: the scene freezes its loops (stirring, drips) while paused and resumes with the timer.
    expect(document.querySelector('.brew-scene')?.getAttribute('data-paused')).toBe('true');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /reanudar/i }));
    });
    expect(document.querySelector('.brew-scene')?.getAttribute('data-paused')).toBe('false');
  });

  it('reset returns to 00:00 on phase 1', async () => {
    render(<TimerUnderTest h={h} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    });
    h.advance(90_000);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /reiniciar a 00:00/i }));
    });
    // C-17 D-10: the first tap only asks for confirmation
    expect(total()).toBe('01:30');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /tocá de nuevo para reiniciar/i }));
    });
    expect(total()).toBe('00:00');
    expect(countdown()).toBe('00:45');
    expect(screen.getByRole('button', { name: /iniciar extracción/i })).toBeInTheDocument();
  });

  it('manual jump keeps running and moves to the next phase start', async () => {
    render(<TimerUnderTest h={h} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    });
    h.advance(5_000);
    fireEvent.click(screen.getByRole('button', { name: /siguiente fase/i }));
    h.advance(200);
    expect(total()).toBe('00:45');
    expect(screen.getByRole('button', { name: /pausar/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /fase anterior/i })).toBeEnabled();
  });

  it('completes at the total duration with the ready state and the restart action', async () => {
    render(<TimerUnderTest h={h} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    });
    h.advance(250_000);
    expect(screen.getByText('Preparación lista')).toBeInTheDocument();
    expect(countdown()).toBe('03:30');
    expect(h.played).toContain('brew_completed');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /nueva preparación/i }));
    });
    expect(screen.getByRole('button', { name: /iniciar extracción/i })).toBeInTheDocument();
  });

  it('mute toggles aria-pressed, persists and silences cues', async () => {
    render(<TimerUnderTest h={h} />);
    const mute = screen.getByRole('button', { name: /silenciar alertas/i });
    expect(mute).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(mute);
    expect(screen.getByRole('button', { name: /activar sonido/i })).toHaveAttribute('aria-pressed', 'true');
    expect(h.store.getPreferences().muted).toBe(true);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    });
    h.advance(46_000);
    expect(h.played).toHaveLength(0);
  });

  it('shows a discreet notice when Wake Lock is unsupported and keeps running', async () => {
    const hn = harness({ wakeSupported: false });
    render(<TimerUnderTest h={hn} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    });
    hn.advance(3_000);
    expect(screen.getByText('La pantalla podría apagarse')).toBeInTheDocument();
    expect(total()).toBe('00:03');
  });

  it('espresso shows the cup target and dose instead of pour grams', () => {
    render(<TimerUnderTest h={h} espressoMode />);
    expect(screen.getByText('Objetivo en taza')).toBeInTheDocument();
    expect(screen.getByText('Dosis')).toBeInTheDocument();
    expect(screen.queryByText('Este paso')).not.toBeInTheDocument();
  });

  it('with reduced motion the flash still happens (colour only) and the panel flags it', async () => {
    const original = window.matchMedia;
    const reducedMatchMedia = (query: string): MediaQueryList => ({
      matches: query.includes('reduce'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    });
    window.matchMedia = reducedMatchMedia;
    try {
      render(<TimerUnderTest h={h} />);
      expect(screen.getByRole('complementary', { name: /temporizador/i })).toHaveAttribute('data-reduced-motion', 'true');
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
      });
      h.advance(46_000);
      expect(screen.getByTestId('brew-timer-card').className).toContain('is-flash');
    } finally {
      window.matchMedia = original;
    }
  });

  it('sweeps the progress rings every frame while running and freezes them on pause', async () => {
    render(<TimerUnderTest h={h} />);
    const phaseRing = () => Number(document.querySelector('.brew-timer-ring .is-phase')?.getAttribute('stroke-dashoffset'));
    const totalRing = () => Number(document.querySelector('.brew-timer-ring .is-total')?.getAttribute('stroke-dashoffset'));
    expect(phaseRing()).toBe(100);
    expect(totalRing()).toBe(100);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    });
    h.advance(9_000); // 9 s of a 45 s bloom -> 20 %
    expect(phaseRing()).toBeCloseTo(80, 1);

    // 16 ms is below the 100 ms engine tick: no React publish, but the ring still moves.
    const before = phaseRing();
    const totalBefore = totalRing();
    h.advance(16);
    expect(phaseRing()).toBeLessThan(before);
    expect(totalRing()).toBeLessThan(totalBefore);

    fireEvent.click(screen.getByRole('button', { name: /pausar/i }));
    const frozen = phaseRing();
    h.advance(5_000);
    expect(phaseRing()).toBe(frozen);
  });

  it('idle dots and arrows move the preview phase instead of starting the timer', () => {
    render(<TimerUnderTest h={h} />);
    fireEvent.click(screen.getByRole('button', { name: /siguiente fase/i }));
    expect(countdown()).toBe('01:15');
    expect(screen.getByRole('button', { name: /iniciar extracción/i })).toBeInTheDocument();
  });

  describe('tappable dial and two-tap reset (C-17 D-06 / D-10)', () => {
    const dial = () => screen.getByRole('button', { name: /^Reloj:/ });

    it('starts, pauses and resumes from the dial, with a short hint', async () => {
      render(<TimerUnderTest h={h} />);
      expect(dial()).toHaveAccessibleName('Reloj: tocá para empezar');
      expect(screen.getByText('Tocá para empezar')).toBeInTheDocument();
      await act(async () => {
        fireEvent.click(dial());
      });
      h.advance(10_000);
      expect(total()).toBe('00:10');
      expect(dial()).toHaveAccessibleName('Reloj: tocá para hacer una pausa');
      expect(screen.getByText('Tocá para pausar')).toBeInTheDocument();
      await act(async () => {
        fireEvent.click(dial());
      });
      h.advance(10_000);
      expect(total()).toBe('00:10');
      expect(dial()).toHaveAccessibleName('Reloj: tocá para seguir');
      await act(async () => {
        fireEvent.click(dial());
      });
      h.advance(5_000);
      expect(total()).toBe('00:15');
    });

    it('disables the dial while the dose is invalid', () => {
      render(<TimerUnderTest h={h} startEnabled={false} />);
      expect(dial()).toBeDisabled();
    });

    it('disables the dial once the brew is complete', async () => {
      render(<TimerUnderTest h={h} />);
      await act(async () => {
        fireEvent.click(dial());
      });
      h.advance(250_000);
      expect(screen.getByText('Preparación lista')).toBeInTheDocument();
      expect(dial()).toBeDisabled();
    });

    it('reverts the reset confirmation after 3 seconds without resetting', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        render(<TimerUnderTest h={h} />);
        await act(async () => {
          fireEvent.click(dial());
        });
        h.advance(20_000);
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /reiniciar a 00:00/i }));
        });
        expect(screen.getByRole('button', { name: /tocá de nuevo para reiniciar/i })).toBeInTheDocument();
        act(() => {
          vi.advanceTimersByTime(3_100);
        });
        expect(screen.getByRole('button', { name: /reiniciar a 00:00/i })).toBeInTheDocument();
        expect(total()).toBe('00:20');
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('sticky start bar (C-17 D-07)', () => {
    let observerCallback: ((entries: { isIntersecting: boolean }[]) => void) | null = null;

    beforeEach(() => {
      observerCallback = null;
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(cb: (entries: { isIntersecting: boolean }[]) => void) {
            observerCallback = cb;
          }
          observe() {}
          disconnect() {}
          unobserve() {}
        }
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    const setTimerVisible = (visible: boolean) =>
      act(() => {
        observerCallback?.([{ isIntersecting: visible }]);
      });

    it('appears while idle with a valid dose and the timer off screen, and starts the brew', async () => {
      render(<TimerUnderTest h={h} />);
      setTimerVisible(false);
      const barButton = screen.getByRole('button', { name: /^iniciar 3:30$/i });
      await act(async () => {
        fireEvent.click(barButton);
      });
      h.advance(5_000);
      expect(total()).toBe('00:05');
      expect(screen.queryByRole('button', { name: /^iniciar 3:30$/i })).toBeNull();
    });

    it('hides when the timer comes into view or the dose is invalid', () => {
      const { unmount } = render(<TimerUnderTest h={h} />);
      setTimerVisible(false);
      expect(screen.getByRole('button', { name: /^iniciar 3:30$/i })).toBeInTheDocument();
      setTimerVisible(true);
      expect(screen.queryByRole('button', { name: /^iniciar 3:30$/i })).toBeNull();
      unmount();

      render(<TimerUnderTest h={harness()} startEnabled={false} />);
      setTimerVisible(false);
      expect(screen.queryByRole('button', { name: /^iniciar 3:30$/i })).toBeNull();
    });
  });

  describe('swipe preview of other steps (C-17 D-08)', () => {
    const card = () => screen.getByTestId('brew-timer-card');
    const swipe = (dx: number) => {
      fireEvent.pointerDown(card(), { pointerId: 1, clientX: 300, clientY: 100, button: 0 });
      fireEvent.pointerMove(card(), { pointerId: 1, clientX: 300 + dx / 2, clientY: 102 });
      fireEvent.pointerMove(card(), { pointerId: 1, clientX: 300 + dx, clientY: 103 });
      fireEvent.pointerUp(card(), { pointerId: 1, clientX: 300 + dx, clientY: 103 });
    };
    const startRun = async () => {
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
      });
    };

    it('previews the next step while running without moving the clock', async () => {
      render(<TimerUnderTest h={h} />);
      await startRun();
      h.advance(5_000);
      act(() => swipe(-160));
      expect(screen.getByText('Vista previa · Paso 2')).toBeInTheDocument();
      expect(card()).toHaveTextContent('Primer vertido');
      expect(screen.getByText(/fase 1 de 4/i)).toBeInTheDocument();
      expect(total()).toBe('00:05');
    });

    it('returns to the active step on demand, after 5 s, or when the phase changes', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      try {
        render(<TimerUnderTest h={h} />);
        await startRun();
        act(() => swipe(-160));
        fireEvent.click(screen.getByRole('button', { name: 'Volver al paso actual' }));
        expect(screen.queryByText(/Vista previa/)).toBeNull();

        act(() => swipe(-160));
        act(() => {
          vi.advanceTimersByTime(5_100);
        });
        expect(screen.queryByText(/Vista previa/)).toBeNull();

        act(() => swipe(-160));
        h.advance(46_000);
        expect(screen.queryByText(/Vista previa/)).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it('changes the previewed phase while idle, like the arrows', () => {
      render(<TimerUnderTest h={h} />);
      act(() => swipe(-160));
      expect(screen.getByText(/fase 2 de 4/i)).toBeInTheDocument();
      expect(screen.queryByText(/Vista previa/)).toBeNull();
    });

    it('resists at the edges without changing step', () => {
      render(<TimerUnderTest h={h} />);
      act(() => swipe(160));
      expect(screen.getByText(/fase 1 de 4/i)).toBeInTheDocument();
    });

    it('ignores mostly vertical drags so the page can scroll', () => {
      render(<TimerUnderTest h={h} />);
      fireEvent.pointerDown(card(), { pointerId: 1, clientX: 300, clientY: 100, button: 0 });
      fireEvent.pointerMove(card(), { pointerId: 1, clientX: 305, clientY: 180 });
      fireEvent.pointerUp(card(), { pointerId: 1, clientX: 305, clientY: 180 });
      expect(screen.getByText(/fase 1 de 4/i)).toBeInTheDocument();
    });
  });
});

// Keep React import referenced for JSX transform consistency with the rest of the suite.
void React;
