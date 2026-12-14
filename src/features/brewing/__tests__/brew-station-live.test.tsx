import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { BrewStationView } from '../views/BrewStationView';
import { readLastBrewMethod, resetLastBrewMethodStore } from '../../../shared/hooks/useLastBrewMethod';

interface FakeSentinel {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: () => void;
  removeEventListener: () => void;
}

function installWakeLock() {
  const release = vi.fn(async () => undefined);
  const request = vi.fn(async (): Promise<FakeSentinel> => ({
    released: false,
    release,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
  return { request, release };
}

function renderStation(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <nav aria-label="test-nav">
        <Link to="/wiki">Ir a la wiki</Link>
      </nav>
      <Routes>
        <Route path="/brew/:methodSlug" element={<BrewStationView />} />
        <Route path="/wiki" element={<p>Wiki</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const flush = () => act(async () => undefined);
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

describe('BrewStationView live execution (C-08)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetLastBrewMethodStore();
    vi.useFakeTimers({
      toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout', 'Date'],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'wakeLock');
    vi.restoreAllMocks();
  });

  it('runs the full cycle: start locks the recipe, phases advance with grams and scene, pause, resume and reset unlock', async () => {
    renderStation('/brew/v60');
    const coffeeInput = screen.getByLabelText(/café seco \(g\)/i);
    const scene = () => document.querySelector('aside.brew-timer svg[data-vessel="cone_v60"]');

    fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    await flush();
    expect(screen.getByText(/receta bloqueada/i)).toBeInTheDocument();
    expect(coffeeInput).toBeDisabled();
    expect(screen.getByRole('button', { name: /fuerte/i })).toBeDisabled();
    expect(screen.queryByRole('slider')).toBeNull();

    advance(20_000);
    const bloomLevel = Number(scene()?.getAttribute('data-liquid-level'));
    advance(26_000); // 46 s -> phase 2
    expect(screen.getByText(/fase 2 de 4 · vertido 1/i)).toBeInTheDocument();
    expect(screen.getByTestId('brew-timer-scale-grams').textContent).toContain('156'); // C-14: catalog standard recipe (1:16)
    expect(scene()?.getAttribute('data-pour-stream')).not.toBe('none');
    expect(Number(scene()?.getAttribute('data-liquid-level'))).toBeGreaterThanOrEqual(bloomLevel);
    const liveRow = screen.getByRole('button', { name: /^0:45 Vertido 1/i });
    expect(liveRow.className).toContain('brew-timer-row-live');
    // C-17 D-09: completed phases leave the timeline and live behind "Completados (N)"
    advance(400); // C-22 D-09: the finished row leaves in 360 ms
    expect(screen.queryByRole('button', { name: /^0:00 Bloom/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Completados (1)' }));
    expect(screen.getByRole('button', { name: /^0:00 Bloom/i }).className).toContain('brew-timer-row-done');
    fireEvent.click(screen.getByRole('button', { name: 'Completados (1)' }));

    fireEvent.click(screen.getByRole('button', { name: /pausar/i }));
    await flush();
    const frozen = screen.getByTestId('brew-timer-total').textContent;
    advance(15_000);
    expect(screen.getByTestId('brew-timer-total').textContent).toBe(frozen);
    expect(coffeeInput).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /reanudar/i }));
    await flush();
    advance(2_000);
    expect(screen.getByTestId('brew-timer-total').textContent).not.toBe(frozen);

    fireEvent.click(screen.getByRole('button', { name: /reiniciar a 00:00/i }));
    fireEvent.click(screen.getByRole('button', { name: /tocá de nuevo para reiniciar/i }));
    await flush();
    expect(screen.getByTestId('brew-timer-total').textContent).toBe('00:00');
    expect(coffeeInput).toBeEnabled();
    expect(coffeeInput).toHaveValue(15);
    expect(screen.queryByText(/receta bloqueada/i)).toBeNull();
  });

  it('timeline rows jump the live run instead of only previewing', async () => {
    renderStation('/brew/v60');
    fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    await flush();
    advance(1_000);
    fireEvent.click(screen.getByRole('button', { name: /^2:25 Drawdown/i }));
    advance(200);
    expect(screen.getByTestId('brew-timer-total').textContent).toBe('02:25');
    expect(screen.getByRole('button', { name: /pausar/i })).toBeInTheDocument();
  });

  it('reaches the ready state with a full carafe and unlocks the recipe', async () => {
    renderStation('/brew/v60');
    fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    await flush();
    advance(215_000);
    expect(screen.getByText('Preparación lista')).toBeInTheDocument();
    const scene = document.querySelector('aside.brew-timer svg[data-vessel="cone_v60"]');
    expect(Number(scene?.getAttribute('data-liquid-level'))).toBe(1);
    expect(screen.getByLabelText(/café seco \(g\)/i)).toBeEnabled();
  });

  it('shows "Pantalla activa" while running and releases the wake lock on pause', async () => {
    const wake = installWakeLock();
    renderStation('/brew/v60');
    fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    await flush();
    expect(wake.request).toHaveBeenCalledWith('screen');
    expect(screen.getByText('Pantalla activa')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /pausar/i }));
    await flush();
    expect(wake.release).toHaveBeenCalled();
    expect(screen.queryByText('Pantalla activa')).toBeNull();
  });

  it('releases the wake lock when leaving the station mid-brew', async () => {
    const wake = installWakeLock();
    renderStation('/brew/v60');
    fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    await flush();
    fireEvent.click(screen.getByRole('link', { name: /ir a la wiki/i }));
    await flush();
    expect(screen.getByText('Wiki')).toBeInTheDocument();
    expect(wake.release).toHaveBeenCalled();
  });

  // C-14 header rev 2: the method name in the title opens a menu of the six methods.
  const switchMethod = (from: string, to: RegExp) => {
    fireEvent.click(screen.getByRole('button', { name: from, description: 'Cambiar cafetera' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: to }));
  };

  it('method selector switches freely when idle and remembers the last method', async () => {
    renderStation('/brew/v60');
    switchMethod('Hario V60', /Chemex/);
    await flush();
    expect(screen.getByRole('heading', { name: 'Chemex' })).toBeInTheDocument();
    expect(readLastBrewMethod()).toBe('chemex');
  });

  it('method selector asks before discarding a running brew', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    renderStation('/brew/v60');
    fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    await flush();

    switchMethod('Hario V60', /AeroPress/);
    await flush();
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Hario V60' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pausar/i })).toBeInTheDocument();

    switchMethod('Hario V60', /AeroPress/);
    await flush();
    expect(screen.getByRole('heading', { name: 'AeroPress' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /iniciar extracción/i })).toBeInTheDocument();
  });

  it('persists the mute toggle across visits', async () => {
    const first = renderStation('/brew/v60');
    fireEvent.click(screen.getByRole('button', { name: /silenciar alertas/i }));
    first.unmount();
    renderStation('/brew/v60');
    expect(screen.getByRole('button', { name: /activar sonido/i })).toHaveAttribute('aria-pressed', 'true');
  });

  describe('kitchen mode (C-17 D-07)', () => {
    const stubBelowLg = () =>
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query === '(max-width: 1023px)',
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }));

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('collapses the dose controls into a summary while brewing and restores them on reset', async () => {
      renderStation('/brew/v60');
      expect(screen.queryByRole('status', { name: 'Receta en preparación' })).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
      await flush();
      const summary = screen.getByRole('status', { name: 'Receta en preparación' });
      expect(summary).toHaveTextContent('V60 Estándar');
      expect(summary).toHaveTextContent('15 g · 240 ml · 1:16 · 93 °C');
      expect(document.querySelector('[data-brew-controls]')?.className).toMatch(/hidden lg:block/);

      fireEvent.click(screen.getByRole('button', { name: /reiniciar a 00:00/i }));
      fireEvent.click(screen.getByRole('button', { name: /tocá de nuevo para reiniciar/i }));
      await flush();
      expect(screen.queryByRole('status', { name: 'Receta en preparación' })).toBeNull();
      expect(document.querySelector('[data-brew-controls]')?.className).not.toMatch(/hidden lg:block/);
    });

    it('scrolls to and focuses the scene card only when the brew starts on phones and tablets', async () => {
      stubBelowLg();
      const scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      renderStation('/brew/v60');

      fireEvent.click(screen.getByRole('button', { name: /iniciar extracción/i }));
      await flush();
      const stage = screen.getByRole('group', { name: 'Escena de la preparación en curso' });
      await act(async () => {
        vi.advanceTimersByTime(32);
      });
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' }));
      expect(scrollIntoView.mock.contexts[0]).toBe(stage);
      expect(document.activeElement).toBe(stage);

      fireEvent.click(screen.getByRole('button', { name: /^pausar$/i }));
      fireEvent.click(screen.getByRole('button', { name: /^reanudar$/i }));
      await flush();
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
    });
  });
});

