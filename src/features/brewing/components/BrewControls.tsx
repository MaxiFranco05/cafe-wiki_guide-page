import React, { useId } from 'react';
import type { BrewMethod, RecipeProfile } from '../../../domain/schemas';
import type { ScaledRecipeResult } from '../../../domain/brewing';
import type { InputCaps, SuggestedRange } from '../../../domain/thresholds';
import { t } from '../../../i18n';
import { formatBrewNumber } from '../utils/brew-station.helpers';
import { CupYield } from './CupYield';
import { DoseStepper } from './DoseStepper';

export interface BrewControlsProps {
  readonly method: BrewMethod;
  readonly recipe: ScaledRecipeResult;
  readonly coffeeInput: string;
  readonly waterInput: string;
  readonly isCoffeeValid: boolean;
  readonly isWaterValid: boolean;
  readonly onProfileChange: (profileId: RecipeProfile['id']) => void;
  readonly onCoffeeChange: (rawValue: string) => void;
  readonly onWaterChange: (rawValue: string) => void;
  /** Locks every control while a brew is running or paused (C-08). */
  readonly disabled?: boolean;
  /** Intensity ratios of the active recipe (C-14); falls back to the method profile ratios. */
  readonly intensityRatios?: Readonly<Partial<Record<RecipeProfile['id'], number>>>;
  /** C-20 D-03: reachable range of the active size and ratio. */
  readonly range: SuggestedRange;
  /** C-20 D-05: input caps of the brewer at the active ratio. */
  readonly caps: InputCaps;
}

/** The number sits in its own bordered box inside the well, which reads as an editable field (C-17 D-02). */
const FIELD_BOX_CLASS =
  'flex items-baseline gap-1.5 min-h-[48px] px-3 py-1.5 rounded-[11px] bg-canvas border border-border-strong cursor-text transition-colors focus-within:border-border-focus focus-within:ring-2 focus-within:ring-border-focus/40';

/** Parses a dose field for the steppers; falls back when the field is empty or invalid. */
function toStepperValue(raw: string, fallback: number): number {
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const TIER_LABEL_KEY_BY_ID: Readonly<Record<'light' | 'normal' | 'strong', string>> = {
  light: 'brew.tiers.light',
  normal: 'brew.tiers.normal',
  strong: 'brew.tiers.strong',
};

export const BrewControls: React.FC<BrewControlsProps> = ({
  method,
  recipe,
  coffeeInput,
  waterInput,
  isCoffeeValid,
  isWaterValid,
  onProfileChange,
  onCoffeeChange,
  onWaterChange,
  disabled = false,
  intensityRatios,
  range,
  caps,
}) => {
  const coffeeInputId = useId();
  const waterInputId = useId();
  const errorId = useId();

  const hasInvalidInput = !isCoffeeValid || !isWaterValid;
  const coffeeValue = toStepperValue(coffeeInput, method.defaultDoseGrams);
  const waterValue = toStepperValue(waterInput, recipe.totalWaterMl);
  const activeRatioText = formatBrewNumber(recipe.ratio);

  return (
    <div className="space-y-4">
      {/* Intensity Segmented Track */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-semibold text-text-secondary uppercase tracking-wider">
            {t('brew.intensityTitle')}
          </span>
          <span className="font-mono font-mono-tabular text-xs font-semibold text-gold">
            {t('brew.ratioBadge', { ratio: activeRatioText })}
          </span>
        </div>

        <div
          role="group"
          aria-label={t('brew.intensityTitle')}
          className="grid grid-cols-3 gap-1 p-1 rounded-[13px] bg-elevated border border-border-subtle"
        >
          {method.profiles.map((profile) => {
            const isSelected = profile.id === recipe.profileId;
            const tierKey =
              profile.id === 'light' || profile.id === 'normal' || profile.id === 'strong'
                ? TIER_LABEL_KEY_BY_ID[profile.id]
                : profile.labelKey;

            return (
              <button
                disabled={disabled}
                key={profile.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onProfileChange(profile.id)}
                className={`min-h-[46px] rounded-[10px] px-2 py-1.5 flex flex-col items-center justify-center text-center pressable cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  isSelected
                    ? 'bg-surface text-text-primary border border-gold/60 shadow-sm'
                    : 'bg-transparent text-text-secondary border border-transparent hover:text-text-primary hover:bg-surface/40'
                }`}
              >
                <span className="text-xs font-semibold leading-tight">{t(tierKey)}</span>
                <span
                  className={`font-mono font-mono-tabular text-[11px] leading-tight mt-0.5 ${
                    isSelected ? 'text-gold' : 'text-text-muted'
                  }`}
                >
                  {t('brew.ratioInline', {
                    ratio: formatBrewNumber(intensityRatios?.[profile.id] ?? profile.ratio),
                  })}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bidirectional Coffee & Water Recessed Wells (C-17: −/+ steppers, editable box, cup yield) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Dry Coffee Input Well */}
        <div
          className={`rounded-[14px] bg-elevated border px-3 py-3 grid gap-2 ${
            isCoffeeValid ? 'border-border-recessed' : 'border-status-danger'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={coffeeInputId} className="text-xs font-medium text-text-secondary cursor-pointer">
              {t('brew.dryCoffeeLabel')}
            </label>
            <span className="font-mono font-mono-tabular text-[11px] font-semibold text-gold whitespace-nowrap">
              {t('brew.tablespoonsEstimate', { tbsp: formatBrewNumber(recipe.tablespoons) })}
            </span>
          </div>

          <DoseStepper
            value={coffeeValue}
            step={1}
            max={caps.coffee}
            minusLabel={t('brew.stepper.coffeeMinus')}
            plusLabel={t('brew.stepper.coffeePlus')}
            disabled={disabled}
            onChange={onCoffeeChange}
          >
            <label htmlFor={coffeeInputId} className={FIELD_BOX_CLASS}>
              <input
                disabled={disabled}
                id={coffeeInputId}
                type="number"
                inputMode="decimal"
                min="1"
                max={caps.coffee}
                step="0.1"
                value={coffeeInput}
                aria-invalid={!isCoffeeValid}
                aria-describedby={!isCoffeeValid ? errorId : undefined}
                onChange={(e) => onCoffeeChange(e.target.value)}
                className="no-spinner w-full min-w-0 bg-transparent border-0 p-0 font-mono font-mono-tabular text-[26px] font-bold leading-none text-text-primary focus:outline-none cursor-text"
              />
              <span className="font-mono text-sm font-medium text-text-muted shrink-0">{t('brew.unitGrams')}</span>
            </label>
          </DoseStepper>

          <div className="flex justify-between gap-2 text-[11px] text-text-muted font-mono font-mono-tabular">
            <span>
              {range.fits
                ? t('brew.suggestedRange', { min: range.coffee[0], max: range.coffee[1], unit: t('brew.unitGrams') })
                : t('brew.suggestedRangeNone')}
            </span>
            <span>{t('brew.stepper.coffeeStepHint')}</span>
          </div>
        </div>

        {/* Water Total Input Well */}
        <div
          className={`rounded-[14px] bg-elevated border px-3 py-3 grid gap-2 ${
            isWaterValid ? 'border-border-recessed' : 'border-status-danger'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={waterInputId} className="text-xs font-medium text-text-secondary cursor-pointer">
              {t('brew.waterTotalLabel')}
            </label>
          </div>

          <DoseStepper
            value={waterValue}
            step={10}
            max={caps.water}
            minusLabel={t('brew.stepper.waterMinus')}
            plusLabel={t('brew.stepper.waterPlus')}
            disabled={disabled}
            onChange={onWaterChange}
          >
            <label htmlFor={waterInputId} className={FIELD_BOX_CLASS}>
              <input
                disabled={disabled}
                id={waterInputId}
                type="number"
                inputMode="decimal"
                min="1"
                max={caps.water}
                step="0.1"
                value={waterInput}
                aria-invalid={!isWaterValid}
                aria-describedby={!isWaterValid ? errorId : undefined}
                onChange={(e) => onWaterChange(e.target.value)}
                className="no-spinner w-full min-w-0 bg-transparent border-0 p-0 font-mono font-mono-tabular text-[26px] font-bold leading-none text-[var(--svg-water-stream)] focus:outline-none cursor-text"
              />
              <span className="font-mono text-sm font-medium text-text-muted shrink-0">{t('brew.unitMl')}</span>
            </label>
          </DoseStepper>

          <div className="flex justify-between gap-2 text-[11px] text-text-muted font-mono font-mono-tabular">
            <span>
              {!range.fits
                ? t('brew.suggestedRangeNone')
                : range.water
                  ? t('brew.suggestedRange', { min: range.water[0], max: range.water[1], unit: t('brew.unitMl') })
                  : t('brew.waterTempBadge', {
                      recommended: recipe.waterTempCelsius.recommended,
                      min: recipe.waterTempCelsius.min,
                      max: recipe.waterTempCelsius.max,
                    })}
            </span>
            <span className="font-semibold text-[var(--svg-water-stream)] whitespace-nowrap">
              {t('brew.recipes.tempSingle', { recommended: recipe.waterTempCelsius.recommended })}
            </span>
          </div>
        </div>
      </div>

      {/* C-20 D-09: compact cup yield row below the wells */}
      <CupYield totalWaterMl={recipe.totalWaterMl} coffeeGrams={recipe.coffeeGrams} />

      {/* Inline invalid positive-number guard */}
      {hasInvalidInput && (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium text-status-danger m-0 px-1"
        >
          {t('brew.warnings.invalidInput')}
        </p>
      )}
    </div>
  );
};
