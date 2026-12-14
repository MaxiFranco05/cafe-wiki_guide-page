import { describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { v60Method, espressoMethod, frenchPressMethod } from '../../../data/methods';
import { calculateScaledRecipe } from '../../../domain/brewing';
import {
  evaluateRangeThresholds,
  resolveGrindTip,
  resolveSizeThresholds,
  suggestedRange,
} from '../../../domain/thresholds';
import { resolveBrewerSize } from '../../../data/methods/brewer-sizes';
import { RangeWarningBanner } from '../components/RangeWarningBanner';
import { GrindRecommendationBadge } from '../components/GrindRecommendationBadge';
import { PhaseTimelinePreview } from '../components/PhaseTimelinePreview';

describe('Brew Feedback & Phase Timeline Components (Strict TDD)', () => {
  describe('RangeWarningBanner', () => {
    it('renders nothing when threshold status is ok or input is invalid', () => {
      const okEval = evaluateRangeThresholds(v60Method.thresholds, 15, 250);
      const { container, rerender } = render(<RangeWarningBanner evaluation={okEval} />);
      expect(container).toBeEmptyDOMElement();

      const invalidEval = evaluateRangeThresholds(v60Method.thresholds, 0, 0);
      rerender(<RangeWarningBanner evaluation={invalidEval} />);
      expect(container).toBeEmptyDOMElement();
    });

    it('renders accessible non-blocking status banner with SVG icon and localized message on below_min or above_max', () => {
      const belowEval = evaluateRangeThresholds(v60Method.thresholds, 8, 134);
      const { rerender } = render(<RangeWarningBanner evaluation={belowEval} />);

      const banner = screen.getByRole('status');
      expect(banner).toHaveTextContent(/mínimo 10 g: la cama queda fina y canaliza/i);
      expect(banner.querySelector('svg')).not.toBeNull();

      const aboveEval = evaluateRangeThresholds(v60Method.thresholds, 42, 700);
      rerender(<RangeWarningBanner evaluation={aboveEval} />);
      expect(screen.getByRole('status')).toHaveTextContent(/máximo 36 g: no entra en el cono/i);
    });

    it('titles the physical warning explicitly and keeps the text short (C-20 D-04)', () => {
      const press350 = resolveSizeThresholds(frenchPressMethod.thresholds, resolveBrewerSize('french-press', '350'));
      render(<RangeWarningBanner evaluation={evaluateRangeThresholds(press350, 20, 333)} />);
      const banner = screen.getByRole('status', { name: 'Advertencia de rango físico' });
      expect(banner).toHaveTextContent('Ocupa ~355 ml y entran 350. Bajá la dosis o elegí un tamaño mayor.');
      expect(banner).toHaveAttribute('data-tone', 'warning');
    });

    it('shows the neutral near-limit notice when the brew is in range but almost full', () => {
      const press350 = resolveSizeThresholds(frenchPressMethod.thresholds, resolveBrewerSize('french-press', '350'));
      render(<RangeWarningBanner evaluation={evaluateRangeThresholds(press350, 18, 300)} />);
      const banner = screen.getByRole('status', { name: 'Cerca del límite' });
      expect(banner).toHaveTextContent('Ocupa ~320 ml de 350. Dejá lugar para revolver.');
      expect(banner).toHaveAttribute('data-tone', 'notice');
    });

    it('shows only "No entra" when the ratio cannot fit, even if the dose also warns', () => {
      const v60Small = resolveSizeThresholds(v60Method.thresholds, resolveBrewerSize('v60', '01'));
      render(
        <RangeWarningBanner
          evaluation={evaluateRangeThresholds(v60Small, 24, 120)}
          range={suggestedRange(v60Small, 5, false)}
          ratio={5}
        />
      );
      expect(screen.getAllByRole('status')).toHaveLength(1);
      expect(screen.getByRole('status', { name: 'No entra' })).toHaveTextContent(
        'Con 1:5, llegar a 120 ml pide 24 g y el máximo es 20 g. Elegí otro tamaño u otra receta.'
      );
    });
  });

  describe('GrindRecommendationBadge', () => {
    it('displays base grind reference and adjusts tip between finer, standard, and coarser', () => {
      const finerTip = resolveGrindTip(v60Method, 10.5);
      const { rerender } = render(<GrindRecommendationBadge methodId="v60" grindTip={finerTip} />);
      expect(screen.getByText(/media-fina \(sal de mesa\)/i)).toBeInTheDocument();
      expect(screen.getByText(/^más fina$/i)).toBeInTheDocument();

      const standardTip = resolveGrindTip(v60Method, 15);
      rerender(<GrindRecommendationBadge methodId="v60" grindTip={standardTip} />);
      expect(screen.getByText(/^estándar$/i)).toBeInTheDocument();

      const coarserTip = resolveGrindTip(v60Method, 33);
      rerender(<GrindRecommendationBadge methodId="v60" grindTip={coarserTip} />);
      expect(screen.getByText(/^más gruesa$/i)).toBeInTheDocument();
    });
  });

  describe('GrindRecommendationBadge reference photo and microns (C-17 D-05)', () => {
    it.each([
      ['espresso', espressoMethod, 18, '/images/grind/fine.jpg', 'Molienda fina'],
      ['v60', v60Method, 15, '/images/grind/medium.jpg', 'Molienda media'],
      ['french-press', frenchPressMethod, 30, '/images/grind/coarse.jpg', 'Molienda gruesa'],
    ] as const)('shows the %s reference photo level', (methodId, method, dose, src, levelText) => {
      const { container } = render(
        <GrindRecommendationBadge methodId={methodId} grindTip={resolveGrindTip(method, dose)} />
      );
      const img = container.querySelector('img');
      expect(img).toHaveAttribute('src', src);
      expect(img).toHaveAttribute('alt', '');
      expect(img).toHaveAttribute('loading', 'lazy');
      expect(img).toHaveAttribute('width');
      expect(img).toHaveAttribute('height');
      expect(img?.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(screen.getByText(new RegExp(`Referencia visual: ${levelText}`, 'i'))).toBeInTheDocument();
    });

    it('shows the micron range, the source link and the photo credit', () => {
      render(<GrindRecommendationBadge methodId="v60" grindTip={resolveGrindTip(v60Method, 15)} />);
      expect(screen.getByText('400–700 µm')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Fuente' })).toHaveAttribute(
        'href',
        'https://honestcoffeeguide.com/coffee-grind-size-chart/'
      );
      expect(screen.getByRole('link', { name: 'Foto: Alorin, CC BY 4.0' })).toHaveAttribute(
        'href',
        'https://commons.wikimedia.org/wiki/File:Grounded_coffee_beans_in_white_bowl.png'
      );
    });

    it('keeps the photo and range when a small dose asks for a finer grind', () => {
      const { container } = render(
        <GrindRecommendationBadge methodId="v60" grindTip={resolveGrindTip(v60Method, 10.5)} />
      );
      expect(screen.getByText(/^más fina$/i)).toBeInTheDocument();
      expect(container.querySelector('img')).toHaveAttribute('src', '/images/grind/medium.jpg');
      expect(screen.getByText('400–700 µm')).toBeInTheDocument();
    });
  });

  describe('PhaseTimelinePreview', () => {
    it('renders fixed M:SS timestamps, partial + cumulative water weights, and interpolated instructions', async () => {
      const user = userEvent.setup();
      const onSelectPhase = vi.fn();
      const recipe = calculateScaledRecipe(v60Method, 'normal', { coffeeGrams: 22 });

      render(
        <PhaseTimelinePreview
          phases={recipe.phases}
          totalDurationSeconds={recipe.totalDurationSeconds}
          totalWaterMl={recipe.totalWaterMl}
          selectedPhaseIndex={0}
          onSelectPhase={onSelectPhase}
        />
      );

      expect(screen.getByText('0:00')).toBeInTheDocument();
      expect(screen.getByText('0:45')).toBeInTheDocument();
      expect(screen.getByText('2:00')).toBeInTheDocument();
      expect(screen.getByText('2:45')).toBeInTheDocument();

      // V60 22g normal -> 367 ml total
      expect(screen.getByText(/3:30 · 367 g agua/i)).toBeInTheDocument();
      expect(screen.getByText('+73 g')).toBeInTheDocument();
      expect(screen.getByText('→ 73 g')).toBeInTheDocument();
      expect(screen.getByText('+184 g')).toBeInTheDocument();
      expect(screen.getByText('→ 257 g')).toBeInTheDocument();
      expect(screen.getByText('+110 g')).toBeInTheDocument();
      expect(screen.getAllByText('→ 367 g').length).toBeGreaterThanOrEqual(1);

      // Clicking row triggers phase preview callback
      await user.click(screen.getByRole('button', { name: /primer vertido/i }));
      expect(onSelectPhase).toHaveBeenCalledWith(1);
    });

    it('renders zero pour delta safely for drawdown phase and single shot phase for espresso', () => {
      const espressoRecipe = calculateScaledRecipe(espressoMethod, 'normale', { coffeeGrams: 18 });

      render(
        <PhaseTimelinePreview
          phases={espressoRecipe.phases}
          totalDurationSeconds={espressoRecipe.totalDurationSeconds}
          totalWaterMl={espressoRecipe.totalWaterMl}
          isEspresso={true}
          selectedPhaseIndex={0}
        />
      );

      expect(screen.getByText(/extracción bajo 9 bar/i)).toBeInTheDocument();
      expect(screen.getByText('+36 g')).toBeInTheDocument();
      expect(screen.getByText('→ 36 g')).toBeInTheDocument();
    });

    it('renders zero-water immersion phases (french press) and contains zero emoji characters', () => {
      const fpRecipe = calculateScaledRecipe(frenchPressMethod, 'normal', { coffeeGrams: 30 });
      const { container } = render(
        <PhaseTimelinePreview
          phases={fpRecipe.phases}
          totalDurationSeconds={fpRecipe.totalDurationSeconds}
          totalWaterMl={fpRecipe.totalWaterMl}
          selectedPhaseIndex={1}
        />
      );

      expect(screen.getByText(/infusión/i)).toBeInTheDocument();
      expect(screen.getAllByText('0 g').length).toBeGreaterThanOrEqual(2);
      expect(screen.getAllByText('→ 450 g').length).toBeGreaterThanOrEqual(3);
      expect(container.textContent).not.toMatch(/[\p{Extended_Pictographic}]/u);
    });
  });

  describe('completed phases leave the timeline (C-17 D-09)', () => {
    const recipe = calculateScaledRecipe(v60Method, 'normal', { coffeeGrams: 15 });
    const renderTimeline = (liveState: { activeIndex: number; completed: boolean } | null) => (
      <PhaseTimelinePreview
        phases={recipe.phases}
        totalDurationSeconds={recipe.totalDurationSeconds}
        totalWaterMl={recipe.totalWaterMl}
        liveState={liveState}
      />
    );
    const bloomRow = () => screen.queryByRole('button', { name: /^0:00 Bloom/i });

    it('slides finished phases out while brewing and offers a toggle to see them', () => {
      vi.useFakeTimers();
      try {
        const { rerender } = render(renderTimeline({ activeIndex: 0, completed: false }));
        expect(bloomRow()).not.toBeNull();
        expect(screen.queryByRole('button', { name: /Completados/ })).toBeNull();

        rerender(renderTimeline({ activeIndex: 1, completed: false }));
        // leaving animation first, then removed
        // C-22 D-09: the row slides right and fades while the list rises, in one 360 ms movement.
        expect(bloomRow()?.className).toContain('is-leaving');
        act(() => {
          vi.advanceTimersByTime(250);
        });
        expect(bloomRow()?.className).toContain('is-leaving');
        act(() => {
          vi.advanceTimersByTime(150);
        });
        expect(bloomRow()).toBeNull();

        const toggle = screen.getByRole('button', { name: 'Completados (1)' });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        fireEvent.click(toggle);
        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(bloomRow()?.className).toContain('brew-timer-row-done');
        fireEvent.click(toggle);
        expect(bloomRow()).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it('shows every phase while idle or once the brew is complete', () => {
      const { rerender } = render(renderTimeline(null));
      expect(bloomRow()).not.toBeNull();
      rerender(renderTimeline({ activeIndex: 3, completed: true }));
      expect(bloomRow()).not.toBeNull();
      expect(screen.queryByRole('button', { name: /Completados/ })).toBeNull();
    });
  });
});

