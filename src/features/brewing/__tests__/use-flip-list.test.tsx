import { describe, it, expect, vi, afterEach } from 'vitest';
import React, { useRef } from 'react';
import { render } from '@testing-library/react';
import { useFlipList } from '../hooks/useFlipList';

function List({ items, enabled }: { readonly items: readonly string[]; readonly enabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useFlipList(ref, enabled);
  return (
    <div ref={ref}>
      {items.map((item) => (
        <div key={item} data-flip-key={item}>
          {item}
        </div>
      ))}
    </div>
  );
}

describe('useFlipList (C-17 D-09)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  });

  const tops: Record<string, number> = {};
  const animate = vi.fn();

  const install = () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const top = tops[this.dataset.flipKey ?? ''] ?? 0;
      return { top, bottom: top + 40, left: 0, right: 0, width: 0, height: 40, x: 0, y: top, toJSON: () => ({}) };
    });
    Object.defineProperty(HTMLElement.prototype, 'animate', { configurable: true, value: animate });
  };

  it('animates the remaining rows from their old position with transform only', () => {
    install();
    animate.mockClear();
    Object.assign(tops, { a: 0, b: 40, c: 80 });
    const { rerender } = render(<List items={['a', 'b', 'c']} enabled />);
    Object.assign(tops, { b: 0, c: 40 });
    rerender(<List items={['b', 'c']} enabled />);
    expect(animate).toHaveBeenCalledTimes(2);
    expect(animate).toHaveBeenCalledWith(
      [{ transform: 'translateY(40px)' }, { transform: 'translateY(0)' }],
      // C-22 D-09: the rows rise in the same 360 ms movement as the focus list.
      expect.objectContaining({ duration: 360, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' })
    );
  });

  it('does nothing with reduced motion', () => {
    install();
    animate.mockClear();
    Object.assign(tops, { a: 0, b: 40 });
    const { rerender } = render(<List items={['a', 'b']} enabled={false} />);
    Object.assign(tops, { b: 0 });
    rerender(<List items={['b']} enabled={false} />);
    expect(animate).not.toHaveBeenCalled();
  });
});

void React;
