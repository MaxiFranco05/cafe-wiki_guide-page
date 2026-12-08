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

  it('uses a regular weight for the numbers instead of bold', () => {
    render(<CupYield totalWaterMl={240} coffeeGrams={15} />);
    const numbers = Array.from(screen.getByTestId('cup-yield').querySelectorAll('b'));
    expect(numbers.length).toBe(3);
    for (const number of numbers) {
      expect(number.className).toContain('font-normal');
      expect(number.className).not.toContain('font-bold');
    }
  });
});
