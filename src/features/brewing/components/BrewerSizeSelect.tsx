import React, { useEffect, useId, useRef, useState } from 'react';
import type { BrewMethod, BrewerSize } from '../../../domain/schemas';
import { brewerSizeTop } from '../../../domain/schemas';
import { t } from '../../../i18n';
import { formatBrewNumber } from '../utils/brew-station.helpers';
import { ChevronDownIcon, LockIcon } from './recipe-icons';
import './RecipeSelector.css';

export interface BrewerSizeSelectProps {
  readonly method: BrewMethod;
  readonly size: BrewerSize;
  readonly sizes: readonly BrewerSize[];
  /** True while the timer is running or paused (C-20 D-07). */
  readonly locked: boolean;
  /** Id of the visible note that explains the locked state. */
  readonly lockedHintId?: string;
  readonly onSelect: (sizeId: string) => void;
}

/** Capacity as shown in the pill and the list: "600 ml", "1,5 L", "22 g" for baskets. */
export function formatSizeCapacity(size: BrewerSize): string {
  const top = brewerSizeTop(size);
  if (size.kind === 'coffee') return t('brew.sizeSelector.grams', { n: formatBrewNumber(top) });
  if (top >= 1000) return t('brew.sizeSelector.liters', { n: formatBrewNumber(top / 1000).replace('.', ',') });
  return t('brew.sizeSelector.ml', { n: formatBrewNumber(top) });
}

function sizeName(size: BrewerSize): string {
  return size.detailKey ? `${t(size.labelKey)} · ${t(size.detailKey)}` : t(size.labelKey);
}

function coffeeSummary(size: BrewerSize): string {
  return size.kind === 'volume'
    ? t('brew.sizeSelector.coffeeFrom', { min: size.minCoffeeGrams })
    : t('brew.sizeSelector.coffeeRange', { min: size.minCoffeeGrams, max: size.maxCoffeeGrams });
}

/**
 * Right zone of the recipe pill (C-20 D-07, variant B): tier and capacity of the active size,
 * opening a listbox with the brewer's commercial sizes. Changing it never moves the dose.
 */
export const BrewerSizeSelect: React.FC<BrewerSizeSelectProps> = ({
  method,
  size,
  sizes,
  locked,
  lockedHintId,
  onSelect,
}) => {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLLIElement | null>>([]);
  const isOpen = open && !locked;
  const selectedIndex = Math.max(0, sizes.findIndex((entry) => entry.id === size.id));
  const brewerName = t(method.nameKey);

  useEffect(() => {
    if (!isOpen) return;
    optionRefs.current[selectedIndex]?.focus();
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !wrapRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, selectedIndex]);

  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) buttonRef.current?.focus();
  };

  const choose = (sizeId: string) => {
    if (sizeId !== size.id) onSelect(sizeId);
    close(true);
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const options = optionRefs.current.filter((option): option is HTMLLIElement => option !== null);
    const index = options.findIndex((option) => option === document.activeElement);
    const focusAt = (next: number) => options[(next + options.length) % options.length]?.focus();
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        focusAt(index + 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        focusAt(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        focusAt(0);
        break;
      case 'End':
        event.preventDefault();
        focusAt(options.length - 1);
        break;
      case 'Enter':
      case ' ': {
        event.preventDefault();
        const focused = sizes[index];
        if (focused) choose(focused.id);
        break;
      }
      case 'Escape':
        event.preventDefault();
        close(true);
        break;
      case 'Tab':
        setOpen(false);
        break;
    }
  };

  return (
    <div className="rs-size" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="rs-size-button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-label={t('brew.sizeSelector.aria', { size: `${sizeName(size)}, ${formatSizeCapacity(size)}` })}
        aria-describedby={locked ? lockedHintId : undefined}
        disabled={locked}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="rs-tier is-on" aria-hidden="true">
          {size.tier}
        </span>
        <span className="rs-size-cap" aria-hidden="true">
          {formatSizeCapacity(size)}
        </span>
        <span className="rs-trigger-chev" aria-hidden="true">
          {locked ? <LockIcon /> : <ChevronDownIcon />}
        </span>
      </button>
      {isOpen ? (
        <div className="rs-size-pop">
          <p className="rs-size-ttl" aria-hidden="true">
            {t('brew.sizeSelector.title', { brewer: brewerName })}
          </p>
          <ul
            id={listId}
            role="listbox"
            aria-label={t('brew.sizeSelector.listLabel', { brewer: brewerName })}
            className="rs-size-list"
            onKeyDown={handleListKeyDown}
          >
            {sizes.map((entry, index) => {
              const selected = entry.id === size.id;
              return (
                <li
                  key={entry.id}
                  ref={(node) => {
                    optionRefs.current[index] = node;
                  }}
                  role="option"
                  aria-selected={selected}
                  tabIndex={-1}
                  className="rs-size-option"
                  onClick={() => choose(entry.id)}
                >
                  <span className={`rs-tier${selected ? ' is-on' : ''}`} aria-hidden="true">
                    {entry.tier}
                  </span>
                  <span className="rs-size-text">
                    <b>
                      {t(entry.labelKey)}
                      {entry.detailKey ? <span className="rs-size-det"> · {t(entry.detailKey)}</span> : null}
                    </b>
                    <small>{coffeeSummary(entry)}</small>
                  </span>
                  <span className="rs-size-upto">
                    {t('brew.sizeSelector.upTo', { capacity: formatSizeCapacity(entry) })}
                    {entry.isDefault ? <span className="rs-size-def">{t('brew.sizeSelector.default')}</span> : null}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="rs-size-foot">{t('brew.sizeSelector.footer')}</p>
        </div>
      ) : null}
    </div>
  );
};
