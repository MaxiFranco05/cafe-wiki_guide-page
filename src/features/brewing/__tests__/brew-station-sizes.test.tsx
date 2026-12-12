import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { BrewStationView } from '../views/BrewStationView';
import { PREFERENCES_STORAGE_KEY, resetSharedStorageAdapter } from '../../../adapters';

function renderStation(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/brew/:methodSlug" element={<BrewStationView />} />
      </Routes>
    </MemoryRouter>
  );
}

const sizeButton = () => screen.getByRole('button', { name: /^Tamaño de la cafetera:/ });

beforeEach(() => {
  window.localStorage.clear();
  resetSharedStorageAdapter();
});

describe('Brewer size selector in the station (C-20 D-07)', () => {
  it('shows the default size in the recipe pill and lists the commercial sizes', async () => {
    const user = userEvent.setup();
    renderStation('/brew/v60');
    expect(sizeButton()).toHaveAccessibleName('Tamaño de la cafetera: 02 · 1–4 tazas, 600 ml');
    expect(sizeButton()).toHaveTextContent('M600 ml');

    await user.click(sizeButton());
    const list = screen.getByRole('listbox', { name: 'Tamaño de Hario V60' });
    const options = within(list).getAllByRole('option');
    expect(options).toHaveLength(3);
    expect(options[1]).toHaveAttribute('aria-selected', 'true');
    expect(options[1]).toHaveTextContent('02 · 1–4 tazas');
    expect(options[1]).toHaveTextContent('10–36 g de café');
    expect(options[1]).toHaveTextContent('hasta 600 ml');
    expect(options[1]).toHaveTextContent('Más común');
    expect(options[1]).toHaveFocus();
    expect(screen.getByText('Queda guardado para la próxima vez.')).toBeInTheDocument();
  });

  it('switches the french press to 500 ml: range ends at 469 ml, the dose stays, the choice is remembered', async () => {
    const user = userEvent.setup();
    // Ultimate French Press (Hoffmann), normal intensity 1:16.67.
    const { unmount } = renderStation('/brew/french-press?recipe=french-press-hoffmann');
    const coffee = screen.getByLabelText(/café seco \(g\)/i);
    const doseBefore = (coffee as HTMLInputElement).value;

    await user.click(sizeButton());
    await user.click(screen.getByRole('option', { name: /4 tazas/ }));

    expect(sizeButton()).toHaveTextContent('M500 ml');
    expect(screen.getByText('Rango sugerido: 201–469 ml')).toBeInTheDocument();
    expect((screen.getByLabelText(/café seco \(g\)/i) as HTMLInputElement).value).toBe(doseBefore);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(sizeButton()).toHaveFocus();

    const stored = JSON.parse(window.localStorage.getItem(PREFERENCES_STORAGE_KEY) ?? '{}');
    expect(stored.methodConfigs['french-press'].brewerSizeId).toBe('500');

    unmount();
    resetSharedStorageAdapter();
    renderStation('/brew/french-press');
    expect(sizeButton()).toHaveTextContent('M500 ml');
  });

  it('moves with the keyboard and closes with Escape', async () => {
    const user = userEvent.setup();
    renderStation('/brew/v60');
    await user.click(sizeButton());
    await user.keyboard('{ArrowDown}');
    expect(screen.getAllByRole('option')[2]).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(sizeButton()).toHaveFocus();

    await user.click(sizeButton());
    await user.keyboard('{ArrowUp}{Enter}');
    expect(sizeButton()).toHaveTextContent('S320 ml');
  });

  it('offers the three espresso baskets', async () => {
    const user = userEvent.setup();
    renderStation('/brew/espresso');
    await user.click(sizeButton());
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      expect.stringContaining('Canasta simple'),
      expect.stringContaining('Canasta doble'),
      expect.stringContaining('Canasta triple'),
    ]);
  });

  it('is disabled with a visible note while the timer runs', async () => {
    const user = userEvent.setup();
    renderStation('/brew/v60');
    await user.click(screen.getByRole('button', { name: /iniciar extracción/i }));
    expect(sizeButton()).toBeDisabled();
    expect(sizeButton()).toHaveAccessibleDescription('Detené el temporizador para cambiar el tamaño.');
  });
});

describe('Range messages and caps in the station (C-20 D-04, D-05)', () => {
  it('shows one explicit warning for an over-full 350 ml press and the notice when almost full', async () => {
    const user = userEvent.setup();
    renderStation('/brew/french-press?recipe=french-press-hoffmann');
    await user.click(sizeButton());
    await user.click(screen.getByRole('option', { name: /3 tazas/ }));

    const coffee = screen.getByLabelText(/café seco \(g\)/i);
    fireEvent.change(coffee, { target: { value: '20' } });
    expect(screen.getAllByRole('status', { name: /Advertencia de rango físico|Cerca del límite|No entra/ })).toHaveLength(1);
    expect(screen.getByRole('status', { name: 'Advertencia de rango físico' })).toHaveTextContent(
      'Ocupa ~355 ml y entran 350. Bajá la dosis o elegí un tamaño mayor.'
    );

    fireEvent.change(coffee, { target: { value: '18' } });
    expect(screen.queryByRole('status', { name: 'Advertencia de rango físico' })).toBeNull();
    expect(screen.getByRole('status', { name: 'Cerca del límite' })).toHaveTextContent(
      'Ocupa ~320 ml de 350. Dejá lugar para revolver.'
    );
  });

  it('snaps typed water to the V60 cap and disables plus', () => {
    renderStation('/brew/v60');
    const water = screen.getByLabelText(/agua total \(ml\)/i);
    fireEvent.change(water, { target: { value: '5000' } });
    expect(water).toHaveValue(1200);
    expect(screen.getByLabelText(/café seco \(g\)/i)).toHaveValue(75);
    expect(screen.getByRole('button', { name: 'Sumar 10 ml de agua' })).toBeDisabled();
  });

  it('ends the AeroPress Hoffmann coffee range near 15 g instead of 30 g', () => {
    renderStation('/brew/aeropress?recipe=aeropress-hoffmann-ultimate');
    expect(screen.getByText('Rango sugerido: 11–15 g')).toBeInTheDocument();
  });

  it('shows the cup yield row below the wells', () => {
    renderStation('/brew/v60');
    expect(screen.getByTestId('cup-yield')).toHaveAccessibleName(/^Rinde aproximadamente .* de 150 ml/);
  });
});
