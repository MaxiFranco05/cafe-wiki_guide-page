import { describe, it, expect, beforeEach, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import { PREFERENCES_STORAGE_KEY } from '../../../adapters';
import { resetLastBrewMethodStore, rememberBrewMethod } from '../../../shared/hooks/useLastBrewMethod';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { HomeMethodSelectorView } from '../views/HomeMethodSelectorView';

describe('HomeMethodSelectorView (C-03 D-03)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetLastBrewMethodStore();
  });

  it('renders all 6 catalog brew methods dynamically with dual discovery links', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <HomeMethodSelectorView />
      </MemoryRouter>
    );

    expect(screen.getByText('Hario V60')).toBeInTheDocument();
    expect(screen.getByText('Chemex')).toBeInTheDocument();
    expect(screen.getByText('Melitta')).toBeInTheDocument();
    expect(screen.getByText('AeroPress')).toBeInTheDocument();
    expect(screen.getByText('Prensa Francesa')).toBeInTheDocument();
    expect(screen.getByText('Espresso')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Explorar Wiki Sensorial/i })).toHaveAttribute(
      'href',
      '/wiki'
    );
    expect(screen.getByRole('link', { name: /Abrir Rueda de Sabores/i })).toHaveAttribute(
      'href',
      '/flavor-wheel'
    );
  });

  it('filters brew methods interactively by category chips and updates aria-pressed', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <HomeMethodSelectorView />
      </MemoryRouter>
    );

    const allChip = screen.getByRole('button', { name: /Todos/i });
    const filterChip = screen.getByRole('button', { name: /Filtro/i });
    const immersionChip = screen.getByRole('button', { name: /Inmersión/i });
    const hybridChip = screen.getByRole('button', { name: /Híbrido/i });
    const pressureChip = screen.getByRole('button', { name: /Presión/i });

    expect(allChip).toHaveAttribute('aria-pressed', 'true');
    expect(filterChip).toHaveAttribute('aria-pressed', 'false');

    // Filter -> 3 pour_over methods (V60, Chemex, Melitta)
    await user.click(filterChip);
    expect(filterChip).toHaveAttribute('aria-pressed', 'true');
    expect(allChip).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Hario V60')).toBeInTheDocument();
    expect(screen.getByText('Chemex')).toBeInTheDocument();
    expect(screen.getByText('Melitta')).toBeInTheDocument();
    expect(screen.queryByText('Espresso')).toBeNull();
    expect(screen.queryByText('AeroPress')).toBeNull();

    // Immersion -> 1 (Prensa Francesa)
    await user.click(immersionChip);
    expect(immersionChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Prensa Francesa')).toBeInTheDocument();
    expect(screen.queryByText('Hario V60')).toBeNull();

    // Hybrid -> 1 (AeroPress)
    await user.click(hybridChip);
    expect(hybridChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('AeroPress')).toBeInTheDocument();
    expect(screen.queryByText('Prensa Francesa')).toBeNull();

    // Pressure -> 1 (Espresso)
    await user.click(pressureChip);
    expect(pressureChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Espresso')).toBeInTheDocument();
    expect(screen.queryByText('AeroPress')).toBeNull();

    // Reset back to All -> 6 methods
    await user.click(allChip);
    expect(allChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Hario V60')).toBeInTheDocument();
    expect(screen.getByText('Espresso')).toBeInTheDocument();
  });

  it('supports keyboard activation (Tab + Enter/Space) on category filter chips', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <HomeMethodSelectorView />
      </MemoryRouter>
    );

    const filterChip = screen.getByRole('button', { name: /Filtro/i });
    const allChip = screen.getByRole('button', { name: /Todos/i });

    filterChip.focus();
    expect(filterChip).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(filterChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Espresso')).toBeNull();

    allChip.focus();
    await user.keyboard(' ');
    expect(allChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Espresso')).toBeInTheDocument();
  });

  it('navigates in 1 tap when clicking a method card', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<HomeMethodSelectorView />} />
          <Route path="/brew/:methodSlug" element={<div>Brew Route Target</div>} />
        </Routes>
      </MemoryRouter>
    );

    const catalogRegion = screen.getByRole('region', { name: /Métodos de Extracción/i });
    const v60Link = within(catalogRegion).getByRole('link', { name: /Hario V60/i });
    await user.click(v60Link);
    expect(screen.getByText('Brew Route Target')).toBeInTheDocument();
  });

  describe('C-16 hero, filters and discovery', () => {
    const renderHome = () =>
      render(
        <MemoryRouter initialEntries={['/']}>
          <HomeMethodSelectorView />
        </MemoryRouter>
      );

    it('opens Hario V60 from the hero when there is no history', () => {
      renderHome();
      const cta = screen.getByRole('link', { name: 'Abrir Hario V60' });
      expect(cta).toHaveAttribute('href', '/brew/v60');
    });

    it('offers to continue with the last used method', () => {
      window.localStorage.setItem(
        PREFERENCES_STORAGE_KEY,
        JSON.stringify({ muted: false, theme: 'dark', lastSelectedMethodSlug: 'aeropress', methodConfigs: {} }),
      );
      resetLastBrewMethodStore();
      renderHome();
      const cta = screen.getByRole('link', { name: 'Continuar con AeroPress' });
      expect(cta).toHaveAttribute('href', '/brew/aeropress');
    });

    it('updates the hero call-to-action when a method is remembered', () => {
      renderHome();
      act(() => rememberBrewMethod('chemex'));
      expect(screen.getByRole('link', { name: 'Continuar con Chemex' })).toHaveAttribute('href', '/brew/chemex');
    });

    it('loads the hero photo eagerly with high priority and a declared size', () => {
      const { container } = renderHome();
      const hero = container.querySelector('img[data-hero-photo="true"]');
      expect(hero).toHaveAttribute('src', '/images/coffee/pro-machine-moody.jpg');
      expect(hero).toHaveAttribute('loading', 'eager');
      expect(hero).toHaveAttribute('fetchpriority', 'high');
      expect(hero).toHaveAttribute('width', '1200');
      expect(hero).toHaveAttribute('height', '670');
      expect(screen.queryByText(/MÉTODOS CALIBRADOS/)).toBeNull();
    });

    it('keeps the filter chips in one scrollable row on mobile and scrolls a focused chip into view', () => {
      const scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      renderHome();
      const group = screen.getByRole('group', { name: /Filtrar métodos/i });
      expect(group.className).toMatch(/flex-nowrap/);
      expect(group.className).toMatch(/overflow-x-auto/);
      act(() => screen.getByRole('button', { name: /Presión/i }).focus());
      expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ inline: 'nearest', block: 'nearest' }));
    });

    it('loads the Wiki discovery photo lazily with a declared size and keeps both discovery links', () => {
      const { container } = renderHome();
      const wikiPhoto = container.querySelector('img[src="/images/coffee/beans-moody.jpg"]');
      expect(wikiPhoto).toHaveAttribute('loading', 'lazy');
      expect(wikiPhoto).toHaveAttribute('width', '1200');
      expect(wikiPhoto).toHaveAttribute('height', '670');
      expect(screen.getByRole('link', { name: /Explorar Wiki Sensorial/i })).toHaveAttribute('href', '/wiki');
      expect(screen.getByRole('link', { name: /Abrir Rueda de Sabores/i })).toHaveAttribute('href', '/flavor-wheel');
      expect(container.querySelector('[data-flavor-wheel-emblem="true"]')).toHaveAttribute('aria-hidden', 'true');
    });
  });
});
