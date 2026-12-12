import React, { useEffect, useRef } from 'react';

export const STEPPER_HOLD_DELAY_MS = 400;
export const STEPPER_REPEAT_MS = 90;
const MIN_VALUE = 1;

export interface StepperButtonProps {
  readonly direction: -1 | 1;
  readonly label: string;
  readonly disabled: boolean;
  readonly onStep: (direction: -1 | 1) => void;
}

const MinusIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M5 12h14" />
  </svg>
);
const PlusIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M5 12h14M12 5v14" />
  </svg>
);

/**
 * 44 px −/+ button: one step on press, repeat after a short hold (C-17 D-02).
 * Keyboard (Enter/Space) applies exactly one step and never repeats.
 */
export const StepperButton: React.FC<StepperButtonProps> = ({ direction, label, disabled, onStep }) => {
  const holdRef = useRef<number | null>(null);
  const repeatRef = useRef<number | null>(null);

  const stop = () => {
    if (holdRef.current !== null) window.clearTimeout(holdRef.current);
    if (repeatRef.current !== null) window.clearInterval(repeatRef.current);
    holdRef.current = null;
    repeatRef.current = null;
  };

  useEffect(() => stop, []);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={(event) => {
        if (disabled) return;
        event.preventDefault();
        onStep(direction);
        holdRef.current = window.setTimeout(() => {
          repeatRef.current = window.setInterval(() => onStep(direction), STEPPER_REPEAT_MS);
        }, STEPPER_HOLD_DELAY_MS);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!disabled) onStep(direction);
        }
      }}
      onContextMenu={(event) => event.preventDefault()}
      className="w-11 h-11 shrink-0 rounded-xl border border-border-strong bg-surface text-text-primary grid place-items-center cursor-pointer select-none [-webkit-touch-callout:none] [touch-action:manipulation] pressable disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
    >
      {direction === 1 ? PlusIcon : MinusIcon}
    </button>
  );
};

export interface DoseStepperProps {
  /** Current numeric value (parsed input, or a fallback when the field is invalid). */
  readonly value: number;
  /** Grams for coffee (1) or ml for water (10). */
  readonly step: number;
  /** Input cap of the active brewer and ratio (C-20 D-05); + is disabled at it. */
  readonly max: number;
  readonly minusLabel: string;
  readonly plusLabel: string;
  readonly disabled: boolean;
  readonly onChange: (rawValue: string) => void;
  readonly children: React.ReactNode;
}

function nextValue(current: number, step: number, direction: -1 | 1, max: number): number {
  const snapped = Math.round(current / step) * step;
  return Math.min(max, Math.max(MIN_VALUE, snapped + direction * step));
}

/**
 * Wraps a dose field with −/+ buttons. Keeps its own running value so a held button keeps
 * counting even before the parent re-renders with the new value.
 */
export const DoseStepper: React.FC<DoseStepperProps> = ({
  value,
  step,
  max,
  minusLabel,
  plusLabel,
  disabled,
  onChange,
  children,
}) => {
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const handleStep = (direction: -1 | 1) => {
    const next = nextValue(valueRef.current, step, direction, max);
    if (next === valueRef.current) return;
    valueRef.current = next;
    onChange(String(next));
  };

  return (
    <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
      <StepperButton direction={-1} label={minusLabel} disabled={disabled || value <= MIN_VALUE} onStep={handleStep} />
      {children}
      <StepperButton direction={1} label={plusLabel} disabled={disabled || value >= max} onStep={handleStep} />
    </div>
  );
};
