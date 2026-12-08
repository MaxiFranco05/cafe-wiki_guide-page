import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getRecipeById } from '../../../data/recipes';
import type { SvgStageDirective } from '../../../domain/schemas/brewing.schema';
import { BrewPreviewVesselSvg } from '../components/BrewPreviewVesselSvg';
import { ProceduralBrewScene } from '../components/ProceduralBrewScene';
import { CAMERA_TILT_MS } from '../components/scene/useCameraTilt';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const ALL_VESSEL_TYPES: readonly SvgStageDirective['vesselType'][] = [
  'cone_v60',
  'hourglass_chemex',
  'wedge_melitta',
  'cylinder_aeropress',
  'beaker_french_press',
  'portafilter_espresso',
];

function directive(overrides: Partial<SvgStageDirective>): SvgStageDirective {
  return {
    vesselType: 'cone_v60',
    pourStream: 'none',
    agitator: 'none',
    plungerState: 'none',
    liquidFillStartRatio: 0,
    liquidFillEndRatio: 1,
    coffeeBedTurbulence: 'calm',
    ...overrides,
  };
}

function recipePhases(recipeId: string) {
  const recipe = getRecipeById(recipeId);
  if (!recipe) throw new Error(`missing recipe ${recipeId}`);
  return recipe.phases;
}

function sceneSvg(container: HTMLElement): SVGSVGElement {
  const svg = container.querySelector('svg[data-vessel]');
  if (!svg) throw new Error('scene svg missing');
  return svg as SVGSVGElement;
}

describe('Ring-model brewers', () => {
  it('renders the 6 vessel types, with a paper filter only in pour-overs', () => {
    for (const vesselType of ALL_VESSEL_TYPES) {
      const { container, unmount } = render(
        <ProceduralBrewScene directive={directive({ vesselType })} progress={0.5} reducedMotion />,
      );
      const svg = sceneSvg(container);
      expect(svg.getAttribute('data-vessel')).toBe(vesselType);
      expect(svg.querySelector('[data-primitive="vessel"]')).not.toBeNull();
      const pourOver = ['cone_v60', 'hourglass_chemex', 'wedge_melitta'].includes(vesselType);
      expect(svg.querySelector('[data-primitive="paper-filter"]') !== null).toBe(pourOver);
      expect(svg.innerHTML).not.toMatch(/NaN/);
      unmount();
    }
  });

  it('keeps simultaneous scenes independent (no shared ids)', () => {
    const { container } = render(
      <>
        <ProceduralBrewScene directive={directive({ vesselType: 'cone_v60' })} reducedMotion />
        <ProceduralBrewScene directive={directive({ vesselType: 'beaker_french_press' })} reducedMotion />
      </>,
    );
    const ids = Array.from(container.querySelectorAll('[id]')).map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('Liquid level L(p)', () => {
  it('interpolates and clamps the fill ratio', () => {
    const fill = directive({ liquidFillStartRatio: 0.2, liquidFillEndRatio: 0.8 });
    const levels = [-1, 0, 0.5, 1, 3].map((progress) => {
      const { container, unmount } = render(<ProceduralBrewScene directive={fill} progress={progress} reducedMotion />);
      const level = sceneSvg(container).getAttribute('data-liquid-level');
      unmount();
      return level;
    });
    expect(levels).toEqual(['0.20', '0.20', '0.50', '0.80', '0.80']);
  });

  it('keeps the espresso crema on top of the shot', () => {
    const { container } = render(
      <ProceduralBrewScene
        directive={directive({ vesselType: 'portafilter_espresso', pourStream: 'steady', liquidFillEndRatio: 1 })}
        progress={0.6}
        reducedMotion
      />,
    );
    expect(container.querySelector('.mat-crema')).not.toBeNull();
  });
});

describe('Pour stream and pour window', () => {
  it('draws no stream when the directive does not pour', () => {
    const { container } = render(<ProceduralBrewScene directive={directive({})} progress={0.3} reducedMotion />);
    expect(sceneSvg(container).getAttribute('data-pour-active')).toBe('none');
    expect(container.querySelector('[data-primitive="pour-stream"]')).toBeNull();
  });

  it('pours only inside the window and keeps the directive attribute', () => {
    const pour = directive({ pourStream: 'steady' });
    const { container, rerender } = render(<ProceduralBrewScene directive={pour} progress={0.3} reducedMotion />);
    expect(sceneSvg(container).getAttribute('data-pour-active')).toBe('steady');
    expect(container.querySelector('.scene-stream')).not.toBeNull();
    rerender(<ProceduralBrewScene directive={pour} progress={0.8} reducedMotion />);
    expect(sceneSvg(container).getAttribute('data-pour-active')).toBe('none');
    expect(sceneSvg(container).getAttribute('data-pour-stream')).toBe('steady');
    expect(container.querySelector('.scene-stream')).toBeNull();
  });

  it('guides the spiral from above and uses two crema streams for espresso', () => {
    const { container: spiral } = render(
      <ProceduralBrewScene directive={directive({ pourStream: 'spiral' })} progress={0.3} reducedMotion />,
    );
    expect(spiral.querySelector('[data-pour-stream="spiral"] .scene-top-only path')).not.toBeNull();

    const { container: shot } = render(
      <ProceduralBrewScene
        directive={directive({ vesselType: 'portafilter_espresso', pourStream: 'steady' })}
        progress={0.5}
        reducedMotion
      />,
    );
    expect(shot.querySelectorAll('[data-pour-stream="steady"] line.line-crema')).toHaveLength(2);
  });
});

describe('Materials, bloom and grains', () => {
  it('shows CO2 bubbles while blooming', () => {
    const { container } = render(
      <ProceduralBrewScene
        directive={directive({ pourStream: 'spiral', coffeeBedTurbulence: 'bubbling_bloom' })}
        progress={0.3}
        reducedMotion
      />,
    );
    expect(container.querySelector('[data-primitive="bubbles"]')).not.toBeNull();
  });

  it('lets suspended grounds sink while resting', () => {
    const aero = recipePhases('aeropress-standard');
    const heights = [0.1, 0.95].map((progress) => {
      const { container, unmount } = render(
        <ProceduralBrewScene directive={aero[1]!.svgDirective} progress={progress} phases={aero} phaseIndex={1} reducedMotion />,
      );
      const grains = container.querySelector('[data-primitive="grains"]');
      expect(grains?.getAttribute('data-grain-mode')).toBe('sink');
      const zs = Array.from(container.querySelectorAll('[data-primitive="grains"] .scene-grain-layer')).map((node) =>
        Number((node as HTMLElement).style.getPropertyValue('--z')),
      );
      unmount();
      return zs.reduce((sum, z) => sum + z, 0) / zs.length;
    });
    expect(heights[1]).toBeLessThan(heights[0]!);
  });

  it('puts more grains in a bigger slurry volume', () => {
    const count = (vesselType: SvgStageDirective['vesselType']) => {
      const { container, unmount } = render(
        <ProceduralBrewScene
          directive={directive({ vesselType, pourStream: 'steady', coffeeBedTurbulence: 'active_slurry' })}
          progress={0.5}
          reducedMotion
        />,
      );
      const value = Number(container.querySelector('[data-primitive="grains"]')?.getAttribute('data-grain-count'));
      unmount();
      return value;
    };
    expect(count('beaker_french_press')).toBeGreaterThan(count('cone_v60'));
  });
});

describe('Agitators and plungers', () => {
  it('stirs from above with a spoon when no pour is active', () => {
    const { container } = render(
      <ProceduralBrewScene
        directive={directive({ vesselType: 'beaker_french_press', agitator: 'spoon_stir' })}
        progress={0.5}
        reducedMotion
      />,
    );
    const svg = sceneSvg(container);
    expect(svg.getAttribute('data-agitator-active')).toBe('spoon_stir');
    expect(svg.getAttribute('data-camera')).toBe('top');
    expect(container.querySelector('[data-primitive="spoon"]')).not.toBeNull();
  });

  it('pours first and stirs after the split', () => {
    const both = directive({ vesselType: 'cylinder_aeropress', pourStream: 'steady', agitator: 'spoon_stir' });
    const { container, rerender } = render(<ProceduralBrewScene directive={both} progress={0.3} reducedMotion />);
    expect(container.querySelector('.scene-stream')).not.toBeNull();
    expect(container.querySelector('[data-primitive="spoon"]')).toBeNull();
    rerender(<ProceduralBrewScene directive={both} progress={0.8} reducedMotion />);
    expect(container.querySelector('.scene-stream')).toBeNull();
    expect(container.querySelector('[data-primitive="spoon"]')).not.toBeNull();
  });

  it('presses with the right plunger, compacting grounds below and brewed coffee above', () => {
    for (const vesselType of ['cylinder_aeropress', 'beaker_french_press'] as const) {
      const { container, unmount } = render(
        <ProceduralBrewScene
          directive={directive({ vesselType, plungerState: 'pressing', liquidFillStartRatio: 1, liquidFillEndRatio: vesselType === 'cylinder_aeropress' ? 0 : 1 })}
          progress={0.5}
          reducedMotion
        />,
      );
      expect(sceneSvg(container).getAttribute('data-plunger-state')).toBe('pressing');
      expect(container.querySelector(`[data-plunger="${vesselType === 'cylinder_aeropress' ? 'aeropress' : 'french-press'}"]`)).not.toBeNull();
      expect(container.querySelector('[data-mix="press"]')).not.toBeNull();
      unmount();
    }
  });
});

describe('Camera by gesture', () => {
  it('views spirals from the top, fixed pours from the side and espresso always from the side', () => {
    const camera = (overrides: Partial<SvgStageDirective>, progress: number) => {
      const { container, unmount } = render(
        <ProceduralBrewScene directive={directive(overrides)} progress={progress} reducedMotion />,
      );
      const value = sceneSvg(container).getAttribute('data-camera');
      unmount();
      return value;
    };
    expect(camera({ pourStream: 'spiral' }, 0.3)).toBe('top');
    expect(camera({ pourStream: 'steady' }, 0.3)).toBe('side');
    expect(camera({ pourStream: 'gentle', agitator: 'vessel_swirl' }, 0.3)).toBe('side');
    expect(camera({ pourStream: 'gentle', agitator: 'vessel_swirl' }, 0.8)).toBe('top');
    expect(camera({ vesselType: 'portafilter_espresso', pourStream: 'steady' }, 0.5)).toBe('side');
  });

  it('tilts continuously with transforms only and switches at once with reduced motion', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    const side = directive({ pourStream: 'steady' });
    const top = directive({ pourStream: 'spiral' });
    const { container, rerender } = render(<ProceduralBrewScene directive={side} progress={0.3} reducedMotion={false} />);
    const wrapper = container.querySelector('.brew-scene') as HTMLElement;
    expect(wrapper.dataset.tilting).toBe('false');

    rerender(<ProceduralBrewScene directive={top} progress={0.3} reducedMotion={false} />);
    expect(wrapper.dataset.tilting).toBe('true');
    const geometry = sceneSvg(container).innerHTML;
    act(() => {
      vi.advanceTimersByTime(CAMERA_TILT_MS / 2);
    });
    const midSin = Number(wrapper.style.getPropertyValue('--cam-sin'));
    expect(midSin).toBeGreaterThan(0.2);
    expect(midSin).toBeLessThan(0.99);
    expect(sceneSvg(container).innerHTML).toBe(geometry);
    act(() => {
      vi.advanceTimersByTime(CAMERA_TILT_MS);
    });
    expect(wrapper.dataset.tilting).toBe('false');
    expect(Number(wrapper.style.getPropertyValue('--cam-sin'))).toBeCloseTo(1, 3);

    rerender(<ProceduralBrewScene directive={side} progress={0.3} reducedMotion />);
    expect(wrapper.dataset.tilting).toBe('false');
    expect(Number(wrapper.style.getPropertyValue('--cam-sin'))).toBeCloseTo(Math.sin((10 * Math.PI) / 180), 3);
  });
});

describe('Filter water follows the recipe sequence', () => {
  it('drains between pours and starts the drawdown full', () => {
    const v60 = recipePhases('v60-standard');
    const filter = (phaseIndex: number, progress: number) => {
      const { container, unmount } = render(
        <ProceduralBrewScene
          directive={v60[phaseIndex]!.svgDirective}
          progress={progress}
          phases={v60}
          phaseIndex={phaseIndex}
          reducedMotion
        />,
      );
      const value = Number(sceneSvg(container).getAttribute('data-filter-level'));
      unmount();
      return value;
    };
    expect(filter(1, 0.55)).toBeGreaterThan(10);
    expect(filter(1, 1)).toBeLessThan(4);
    const last = v60.length - 1;
    expect(filter(last, 0)).toBeGreaterThan(10);
    expect(filter(last, 1)).toBe(0);
  });
});

describe('Inverted AeroPress', () => {
  it('flips over the cup before pressing', () => {
    const inverted = recipePhases('aeropress-inverted');
    const flipIndex = inverted.length - 1;
    const { container, rerender } = render(
      <ProceduralBrewScene
        directive={inverted[flipIndex]!.svgDirective}
        progress={0.15}
        phases={inverted}
        phaseIndex={flipIndex}
        reducedMotion
      />,
    );
    expect(sceneSvg(container).getAttribute('data-orientation')).toBe('flipping');
    expect(container.querySelector('[data-primitive="flip-cup"]')).not.toBeNull();
    expect(container.querySelector('.scene-flip')).not.toBeNull();

    rerender(
      <ProceduralBrewScene
        directive={inverted[flipIndex]!.svgDirective}
        progress={0.7}
        phases={inverted}
        phaseIndex={flipIndex}
        reducedMotion
      />,
    );
    expect(sceneSvg(container).getAttribute('data-orientation')).toBe('upright');
    expect(container.querySelector('[data-plunger="aeropress"]')).not.toBeNull();
  });

  it('places the cap with filter after the last inverted pour', () => {
    const inverted = recipePhases('aeropress-inverted');
    const { container } = render(
      <ProceduralBrewScene directive={inverted[1]!.svgDirective} progress={0.9} phases={inverted} phaseIndex={1} reducedMotion />,
    );
    expect(sceneSvg(container).getAttribute('data-orientation')).toBe('inverted');
    expect(container.querySelector('[data-primitive="cap"]')).not.toBeNull();
  });

  it('draws directives without orientation upright', () => {
    const { container } = render(
      <ProceduralBrewScene directive={directive({ vesselType: 'cylinder_aeropress' })} reducedMotion />,
    );
    expect(sceneSvg(container).getAttribute('data-orientation')).toBe('upright');
  });
});

describe('Reduced motion and preview wrapper', () => {
  it('honors the reducedMotion prop and the OS media query', () => {
    const sample = directive({ pourStream: 'spiral', agitator: 'vessel_swirl', coffeeBedTurbulence: 'bubbling_bloom' });
    const { container: forced } = render(<ProceduralBrewScene directive={sample} reducedMotion />);
    expect(forced.querySelector('[data-reduced-motion="true"]')).not.toBeNull();

    const addEventListener = vi.fn();
    const removeEventListener = vi.fn();
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener,
        removeEventListener,
      })),
    });
    const { container: os, unmount } = render(<ProceduralBrewScene directive={sample} />);
    expect(os.querySelector('[data-reduced-motion="true"]')).not.toBeNull();
    unmount();
    expect(removeEventListener).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('freezes every continuous animation while the brew is paused', () => {
    const stir = directive({ vesselType: 'beaker_french_press', agitator: 'spoon_stir', coffeeBedTurbulence: 'active_slurry' });
    const { container, rerender } = render(<ProceduralBrewScene directive={stir} progress={0.5} reducedMotion={false} />);
    const wrapper = container.querySelector('.brew-scene') as HTMLElement;
    expect(wrapper.dataset.paused).toBe('false');
    rerender(<ProceduralBrewScene directive={stir} progress={0.5} reducedMotion={false} paused />);
    expect(wrapper.dataset.paused).toBe('true');
    expect(container.querySelector('[data-primitive="spoon"]')).not.toBeNull();
  });

  it('delegates BrewPreviewVesselSvg to the scene', () => {
    const { container } = render(<BrewPreviewVesselSvg directive={directive({ vesselType: 'hourglass_chemex' })} reducedMotion />);
    expect(container.querySelector('svg[data-vessel="hourglass_chemex"]')).not.toBeNull();
  });
});
