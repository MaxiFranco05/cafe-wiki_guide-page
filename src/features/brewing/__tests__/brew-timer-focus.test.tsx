import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React, { useState } from 'react';
import { act, render, screen, fireEvent, cleanup } from '@testing-library/react';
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
import { fitUpcomingRows, UPCOMING_ROW_PX } from '../components/UpcomingSteps';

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
const panel = () => screen.getByLabelText(/temporizador|preparación en modo foco/i, { selector: 'aside' });
const focusButton = () => screen.getByRole('button', { name: /^modo foco$/i });
const exitButton = () => screen.getByRole('button', { name: /salir del modo foco/i });
const start = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
  });
};

describe('C-22 D-06: focus mode in the same timer panel', () => {
  let h: ReturnType<typeof harness>;
  beforeEach(() => {
    h = harness();
    window.history.replaceState(null, '', '/brew/v60');
  });
  afterEach(() => {
    cleanup();
    document.documentElement.style.overflow = '';
    vi.restoreAllMocks();
  });

  it.each(['idle', 'running', 'paused'] as const)('enters from %s without touching the clock', async (state) => {
    render(<TimerUnderTest h={h} />);
    if (state !== 'idle') {
      await start();
      h.advance(20_000);
      if (state === 'paused') {
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: /^pausar$/i }));
        });
      }
    }
    const before = countdown();
    fireEvent.click(focusButton());
    const dialog = screen.getByRole('dialog', { name: /preparación en modo foco/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('data-focus', 'true');
    expect(countdown()).toBe(before);
    if (state === 'paused') expect(screen.getByRole('button', { name: /reanudar/i })).toBeInTheDocument();
  });

  it('the X and Escape leave focus mode and return focus to the entry button', async () => {
    render(<TimerUnderTest h={h} />);
    fireEvent.click(focusButton());
    fireEvent.click(exitButton());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(focusButton());

    fireEvent.click(focusButton());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(focusButton());
  });

  it('keeps Tab inside the dialog and locks the page scroll', () => {
    render(<TimerUnderTest h={h} />);
    fireEvent.click(focusButton());
    expect(document.documentElement.style.overflow).toBe('hidden');
    const dialog = screen.getByRole('dialog');
    const focusables = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled])'));
    const last = focusables[focusables.length - 1]!;
    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(focusables[0]);
    focusables[0]!.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
    fireEvent.click(exitButton());
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('adds a history entry on enter and the X consumes it', () => {
    const push = vi.spyOn(window.history, 'pushState');
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    render(<TimerUnderTest h={h} />);
    fireEvent.click(focusButton());
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0]![0]).toMatchObject({ brewFocus: true });
    expect(push.mock.calls[0]![2]).toBe(window.location.href);
    fireEvent.click(exitButton());
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('Back closes focus mode without stopping the brew', async () => {
    render(<TimerUnderTest h={h} />);
    await start();
    h.advance(5_000);
    fireEvent.click(focusButton());
    const path = window.location.pathname;
    act(() => {
      window.history.replaceState(null, '', window.location.href);
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(window.location.pathname).toBe(path);
    const before = countdown();
    h.advance(2_000);
    expect(countdown()).not.toBe(before);
  });

  it('after a reload on the focus entry, a single Back skips it', () => {
    window.history.replaceState({ brewFocus: true }, '', '/brew/v60');
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    render(<TimerUnderTest h={h} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    expect(back).toHaveBeenCalledTimes(1);
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('shows the upcoming steps instead of dots and "Siguiente", and the last step at the end', async () => {
    render(<TimerUnderTest h={h} />);
    fireEvent.click(focusButton());
    const list = screen.getByRole('list', { name: /pasos siguientes/i });
    const rows = list.querySelectorAll('li');
    expect(rows.length).toBe(v60Recipe.phases.length - 1);
    expect(rows[0]!.textContent).toContain('0:45');
    expect(screen.queryByRole('group', { name: /fases/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/^siguiente$/i)).not.toBeInTheDocument();

    const nextArrow = screen.getByRole('button', { name: /siguiente fase/i });
    for (let i = 1; i < v60Recipe.phases.length; i += 1) fireEvent.click(nextArrow);
    expect(screen.getByText(/último paso/i)).toBeInTheDocument();
  });

  it('is not remembered: a new mount starts in the normal view', () => {
    const first = render(<TimerUnderTest h={h} />);
    fireEvent.click(focusButton());
    first.unmount();
    render(<TimerUnderTest h={h} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('C-22 D-06: whole rows only in the upcoming list', () => {
  it('fits only whole 44 px rows, at least one', () => {
    expect(UPCOMING_ROW_PX).toBe(44);
    expect(fitUpcomingRows(240)).toBe(5);
    expect(fitUpcomingRows(219)).toBe(4);
    expect(fitUpcomingRows(10)).toBe(1);
  });
});

describe('C-22: focus mode covers the app header and tab bar', () => {
  it('flags the document while open so <main> is lifted above them', () => {
    const h = harness();
    render(<TimerUnderTest h={h} />);
    fireEvent.click(screen.getByRole('button', { name: /^modo foco$/i }));
    expect(document.documentElement.dataset.brewFocus).toBe('true');
    vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole('button', { name: /salir del modo foco/i }));
    expect(document.documentElement.dataset.brewFocus).toBeUndefined();
    cleanup();
  });
});
