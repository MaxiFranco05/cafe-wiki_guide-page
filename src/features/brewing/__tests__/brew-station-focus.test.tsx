import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { BrewStationView } from '../views/BrewStationView';
import { resetLastBrewMethodStore } from '../../../shared/hooks/useLastBrewMethod';

function renderStation() {
  return render(
    <MemoryRouter initialEntries={['/brew/french-press']}>
      <Routes>
        <Route path="/brew/:methodSlug" element={<BrewStationView />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('C-22 D-09: the station behind focus mode', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetLastBrewMethodStore();
    vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    document.documentElement.style.overflow = '';
  });

  it('makes the rest of the station inert and unpainted while focus mode is open', () => {
    const { container } = renderStation();
    const behind = () => Array.from(container.querySelectorAll<HTMLElement>('[data-behind-focus]'));
    expect(behind().length).toBeGreaterThan(0);
    expect(behind().every((el) => !el.hasAttribute('inert'))).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /^modo foco$/i }));
    expect(behind().every((el) => el.hasAttribute('inert') && el.classList.contains('is-behind-focus'))).toBe(true);
    expect(screen.getByRole('dialog').closest('[inert]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /salir del modo foco/i }));
    expect(behind().every((el) => !el.hasAttribute('inert') && !el.classList.contains('is-behind-focus'))).toBe(true);
  });

  it('shows the recipe name and summary in the focus header', () => {
    renderStation();
    fireEvent.click(screen.getByRole('button', { name: /^modo foco$/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector('.brew-timer-focus-head b')?.textContent).toMatch(/prensa/i);
    expect(dialog.querySelector('.brew-timer-focus-head span')?.textContent).toMatch(/°C/);
  });
});
