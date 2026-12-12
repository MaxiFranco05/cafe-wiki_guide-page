import React from 'react';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetSharedStorageAdapter } from '../../../adapters';
import { FlavorWheelView } from '../views/FlavorWheelView';

let navigateRef: ReturnType<typeof useNavigate> | null = null;

const LocationProbe: React.FC = () => {
  const location = useLocation();
  navigateRef = useNavigate();
  return <output data-testid="location">{`${location.pathname}${location.search}`}</output>;
};

function renderView(url = '/flavor-wheel'): ReturnType<typeof render> {
  return render(
    <MemoryRouter initialEntries={['/', url]} initialIndex={1}>
      <Routes>
        <Route path="/" element={<LocationProbe />} />
        <Route
          path="/flavor-wheel"
          element={
            <>
              <FlavorWheelView />
              <LocationProbe />
            </>
          }
        />
        <Route path="/wiki/:section/:slug" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  );
}

/** Emulates a viewport width: every `(max-width: Npx)` query matches when width <= N. */
function mockViewport(width: number): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => {
      const max = /max-width:\s*(\d+)px/.exec(query);
      return {
        matches: max ? width <= Number(max[1]) : false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      };
    }),
  );
}

const wheel = () => screen.getByRole('region', { name: 'Rueda de sabores' });
const familySector = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}, \\d+ descriptores$`) });
const location = () => screen.getByTestId('location').textContent;

beforeEach(() => {
  window.localStorage.clear();
  resetSharedStorageAdapter();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('FlavorWheelView — deep links', () => {
  it('opens a deep-linked descriptor zoomed in its family with the panel', () => {
    renderView('/flavor-wheel?node=fruity.berry.blackberry');
    expect(within(wheel()).getAllByRole('treeitem')).toHaveLength(18);
    expect(within(wheel()).getByRole('treeitem', { name: 'Mora' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('complementary', { name: 'Mora' })).toBeInTheDocument();
  });

  it('ignores an unknown node and shows the full wheel with the guide', () => {
    renderView('/flavor-wheel?node=no-existe');
    expect(within(wheel()).getAllByRole('treeitem')).toHaveLength(88);
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '¿Qué sentís en la taza?' })).toBeInTheDocument();
  });

  it('updates the URL on each selection without growing the history', async () => {
    renderView();
    await userEvent.click(within(wheel()).getByRole('treeitem', { name: 'Cítrico' }));
    await userEvent.click(within(wheel()).getByRole('treeitem', { name: 'Limón' }));
    expect(location()).toBe('/flavor-wheel?node=fruity.citrus.lemon');
    act(() => navigateRef?.(-1));
    expect(location()).toBe('/');
  });

  it('shares the selection between the compact wheel and the desktop wheel', async () => {
    mockViewport(390);
    const narrow = renderView();
    await userEvent.click(familySector('Frutal'));
    await userEvent.click(familySector('Frutos rojos'));
    await userEvent.click(screen.getByRole('button', { name: 'Mora' }));
    expect(location()).toBe('/flavor-wheel?node=fruity.berry.blackberry');
    narrow.unmount();
    mockViewport(1440);
    renderView('/flavor-wheel?node=fruity.berry.blackberry');
    expect(within(wheel()).getByRole('treeitem', { name: 'Mora' })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('FlavorWheelView — return to the wiki entry', () => {
  it('shows "Volver a Kenia" when arriving from a wiki entry', async () => {
    renderView('/flavor-wheel?node=fruity.berry.blackberry&from=origenes%2Fkenya');
    const back = screen.getByRole('link', { name: 'Volver a Kenia' });
    expect(back).toHaveAttribute('href', '/wiki/origenes/kenya');
    await userEvent.click(back);
    expect(location()).toBe('/wiki/origenes/kenya');
  });

  it('keeps the return link and the from parameter across selections and closing', async () => {
    renderView('/flavor-wheel?from=origenes%2Fkenya');
    await userEvent.click(within(wheel()).getByRole('treeitem', { name: 'Cítrico' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar detalle' }));
    expect(screen.getByRole('link', { name: 'Volver a Kenia' })).toBeInTheDocument();
    expect(location()).toBe('/flavor-wheel?from=origenes%2Fkenya');
  });

  it('ignores an invalid origin', () => {
    renderView('/flavor-wheel?from=origenes%2Fno-existe');
    expect(screen.queryByRole('link', { name: /^Volver a/ })).not.toBeInTheDocument();
    expect(within(wheel()).getAllByRole('treeitem')).toHaveLength(88);
  });
});

describe('FlavorWheelView — beginner guide', () => {
  it('shows the full guide without a dismiss button on wide screens', () => {
    mockViewport(1440);
    renderView();
    expect(screen.getByRole('heading', { name: '¿Qué sentís en la taza?' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ocultar guía' })).not.toBeInTheDocument();
  });

  it('reduces the guide to one line on narrow screens and keeps it hidden once dismissed', async () => {
    mockViewport(390);
    const first = renderView();
    expect(screen.queryByRole('heading', { name: '¿Qué sentís en la taza?' })).not.toBeInTheDocument();
    expect(screen.getByText('Tocá la familia que más se parezca a lo que sentís.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar guía' }));
    expect(screen.queryByText('Tocá la familia que más se parezca a lo que sentís.')).not.toBeInTheDocument();
    first.unmount();
    resetSharedStorageAdapter();
    renderView();
    expect(screen.queryByText('Tocá la familia que más se parezca a lo que sentís.')).not.toBeInTheDocument();
  });

  it('a starting family from the guide selects it', async () => {
    mockViewport(1440);
    renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Tostado' }));
    expect(location()).toBe('/flavor-wheel?node=roasted');
  });
});

describe('FlavorWheelView — compact wheel on narrow screens (C-21)', () => {
  it('opens the two-ring wheel with the 9 named families and Rueda active', () => {
    mockViewport(390);
    renderView();
    expect(screen.getByTestId('compact-wheel')).toBeInTheDocument();
    for (const name of ['Frutal', 'Floral', 'Dulce', 'Tostado', 'Otros']) expect(familySector(name)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rueda' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('zooms into a family, lists the subfamily descriptors and goes back from the center', async () => {
    mockViewport(390);
    renderView();
    await userEvent.click(familySector('Frutal'));
    expect(screen.getByRole('group', { name: 'Subfamilias de Frutal' })).toBeInTheDocument();
    await userEvent.click(familySector('Cítrico'));
    const chips = within(screen.getByRole('group', { name: 'Descriptores de Cítrico' })).getAllByRole('button');
    expect(chips.map((chip) => chip.textContent)).toEqual(['Pomelo', 'Naranja', 'Limón', 'Lima']);
    await userEvent.click(screen.getByRole('button', { name: 'Volver a todas las familias' }));
    expect(location()).toBe('/flavor-wheel');
    expect(familySector('Floral')).toBeInTheDocument();
  });

  it('activates sectors from the keyboard', async () => {
    mockViewport(390);
    renderView();
    familySector('Dulce').focus();
    await userEvent.keyboard('{Enter}');
    expect(location()).toBe('/flavor-wheel?node=sweet');
  });

  it('shows the detail inline and returns focus to the family when it closes', async () => {
    mockViewport(390);
    renderView('/flavor-wheel?node=fruity.citrus.orange');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const panel = screen.getByRole('complementary', { name: 'Naranja' });
    expect(panel).toHaveClass('fw-panel--inline');
    await userEvent.click(within(panel).getByRole('button', { name: 'Cerrar detalle' }));
    expect(location()).toBe('/flavor-wheel');
    expect(document.activeElement).toBe(familySector('Frutal'));
  });

  it('opens as a list below 360 px and walks families, subfamilies and descriptors', async () => {
    mockViewport(320);
    renderView();
    expect(screen.getByRole('button', { name: 'Lista' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByTestId('compact-wheel')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^Frutal/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Frutos rojos/ }));
    expect(within(screen.getByRole('group', { name: 'Descriptores de Frutos rojos' })).getByRole('button', { name: 'Mora' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Familias' }));
    expect(location()).toBe('/flavor-wheel');
  });

  it('remembers the chosen view on this device', async () => {
    mockViewport(390);
    const first = renderView();
    await userEvent.click(screen.getByRole('button', { name: 'Lista' }));
    first.unmount();
    resetSharedStorageAdapter();
    renderView();
    expect(screen.getByRole('button', { name: 'Lista' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('FlavorWheelView — copy', () => {
  it('resolves every key and renders no emoji', () => {
    renderView('/flavor-wheel?node=fruity.berry.blackberry&from=origenes%2Fkenya');
    const text = document.body.textContent ?? '';
    expect(text).not.toMatch(/\b(wheel|flavorWheel|wiki)\.[a-zA-Z_.-]+/);
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
    for (const el of document.querySelectorAll('[aria-label]')) {
      expect(el.getAttribute('aria-label')).not.toMatch(/\b(wheel|flavorWheel)\.[a-zA-Z_.-]+/);
    }
  });
});
