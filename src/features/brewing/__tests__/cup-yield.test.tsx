import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CupYield } from '../components/CupYield';

describe('CupYield legibility (C-19 follow-up)', () => {
  it('draws the same cup shape growing with the size, with the small cup still readable', () => {
    render(<CupYield totalWaterMl={240} coffeeGrams={15} />);
    const icons = Array.from(screen.getByTestId('cup-yield').querySelectorAll('svg'));
    const heights = icons.map((icon) => Number(icon.getAttribute('height')));
    expect(heights).toHaveLength(3);
    expect(heights[0]).toBeGreaterThanOrEqual(12);
    expect(heights[1]).toBeGreaterThan(heights[0]!);
    expect(heights[2]).toBeGreaterThan(heights[1]!);
    const shapes = icons.map((icon) => icon.querySelector('path')?.getAttribute('d'));
    expect(new Set(shapes).size).toBe(1);
  });

  it('uses the sans font at semibold for the amounts, so halves read well (C-20 D-09)', () => {
    render(<CupYield totalWaterMl={240} coffeeGrams={15} />);
    const numbers = Array.from(screen.getByTestId('cup-yield').querySelectorAll('b'));
    expect(numbers.length).toBe(3);
    for (const number of numbers) {
      expect(number.className).toContain('font-sans');
      expect(number.className).toContain('font-semibold');
      expect(number.className).not.toContain('font-mono');
    }
  });

  it('stacks the cup word over its ml in one compact row', () => {
    render(<CupYield totalWaterMl={240} coffeeGrams={15} />);
    const row = screen.getByTestId('cup-yield');
    expect(row.className).toContain('h-[22px]');
    expect(row.className).toContain('whitespace-nowrap');
    expect(row).toHaveTextContent('1½chicas150 ml');
    expect(row).toHaveTextContent('1mediana240 ml');
    expect(row).toHaveTextContent('½grande350 ml');
  });

  it('never shows less than half a cup, as the cup estimate rounds up to ½', () => {
    render(<CupYield totalWaterMl={40} coffeeGrams={10} />);
    expect(screen.getByTestId('cup-yield')).toHaveAccessibleName(
      'Rinde aproximadamente ½ taza chica de 150 ml, ½ taza mediana de 240 ml, ½ taza grande de 350 ml'
    );
  });
});
