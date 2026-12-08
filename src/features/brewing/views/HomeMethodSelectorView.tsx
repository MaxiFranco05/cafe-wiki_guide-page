import React, { useState } from 'react';
import { Link } from 'react-router';
import { METHODS_CATALOG } from '../../../data/methods';
import type { BrewMethod } from '../../../domain/schemas';
import { t } from '../../../i18n';
import { useStoredLastBrewMethod } from '../../../shared/hooks/useLastBrewMethod';
import { REDUCED_MOTION_QUERY, useMediaQuery } from '../../../shared/hooks/useMediaQuery';
import { FlavorWheelEmblem } from '../components/FlavorWheelEmblem';
import { MethodCard } from '../components/MethodCard';
import { COFFEE_PHOTO_SIZE, HOME_HERO_PHOTO } from '../utils/brew-station.helpers';

type CategoryFilter = 'all' | BrewMethod['category'];

const FILTER_OPTIONS: readonly { readonly id: CategoryFilter; readonly labelKey: string }[] = [
  { id: 'all', labelKey: 'home.filters.all' },
  { id: 'pour_over', labelKey: 'home.filters.pour_over' },
  { id: 'immersion', labelKey: 'home.filters.immersion' },
  { id: 'hybrid', labelKey: 'home.filters.hybrid' },
  { id: 'pressure', labelKey: 'home.filters.pressure' },
];

const DISCOVERY_CTA_CLASS =
  'self-start inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-[10px] border border-gold text-gold font-bold pressable transition-colors hover:bg-gold-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold no-underline';

/** Hero call-to-action: the last used station, or Hario V60 without history (C-16 D-03). */
function useHeroCta(): { readonly href: string; readonly label: string } {
  const lastSlug = useStoredLastBrewMethod();
  const lastMethod = lastSlug ? METHODS_CATALOG.find((method) => method.id === lastSlug) : undefined;
  if (!lastMethod) {
    return { href: '/brew/v60', label: t('home.heroCtaBrew') };
  }
  return {
    href: `/brew/${lastMethod.id}`,
    label: t('home.heroCtaContinue', { method: t(lastMethod.nameKey) }),
  };
}

export const HomeMethodSelectorView: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const heroCta = useHeroCta();
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);

  const filteredMethods =
    activeCategory === 'all'
      ? METHODS_CATALOG
      : METHODS_CATALOG.filter((method) => method.category === activeCategory);

  const countForCategory = (category: CategoryFilter): number =>
    category === 'all'
      ? METHODS_CATALOG.length
      : METHODS_CATALOG.filter((method) => method.category === category).length;

  return (
    <div className="space-y-7 md:space-y-9">
      {/* Hero (C-16 D-04): photo strip on top on mobile, two columns from md */}
      <section
        aria-labelledby="home-hero-title"
        className="relative rounded-[20px] overflow-hidden bg-dark-card border border-border-subtle shadow-card grid grid-cols-[minmax(0,1fr)] md:grid-cols-[1.05fr_1.15fr]"
      >
        <div className="p-5 pt-1 md:p-10 flex flex-col justify-center gap-2.5 md:gap-3.5 md:bg-gradient-to-br md:from-dark-card md:to-surface">
          <h1
            id="home-hero-title"
            className="text-[1.55rem] sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight m-0 text-text-primary"
          >
            {t('home.heroTitle')}
          </h1>
          <p className="m-0 text-sm md:text-base text-text-secondary leading-relaxed max-w-xl">
            {t('home.heroDesc')}
          </p>
          <div className="flex flex-wrap gap-2.5 mt-1 md:mt-2">
            <Link
              to={heroCta.href}
              className="flex-1 md:flex-none inline-flex items-center justify-center min-h-[44px] px-5 md:px-4 py-2.5 rounded-[10px] bg-accent text-text-on-accent font-bold whitespace-nowrap pressable transition-colors shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent no-underline"
            >
              {heroCta.label}
            </Link>
            <a
              href="#descubrir-cafe"
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-[10px] bg-elevated/70 text-text-primary border border-border-subtle font-semibold whitespace-nowrap pressable transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold no-underline"
            >
              <span className="md:hidden">{t('home.heroCtaDiscoverShort')}</span>
              <span className="hidden md:inline">{t('home.heroCtaDiscover')}</span>
            </a>
          </div>
        </div>

        <div className="relative h-[150px] md:h-auto md:min-h-[310px] -order-1 md:order-none overflow-hidden">
          <img
            data-hero-photo="true"
            src={HOME_HERO_PHOTO.imageSrc}
            alt={t('home.heroMediaAlt')}
            width={COFFEE_PHOTO_SIZE.width}
            height={COFFEE_PHOTO_SIZE.height}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover contrast-[1.08] saturate-[1.15] brightness-[0.82]"
          />
          <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-dark-card via-dark-card/40 to-transparent pointer-events-none" />
        </div>
      </section>

      {/* Catalog header + category filter bar (C-16 D-05: one scrollable row under sm) */}
      <section aria-label={t('home.methodsTitle')} className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 md:gap-4 min-w-0">
          <div className="space-y-1">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-text-primary m-0">
              {t('home.methodsTitle')}
            </h2>
            <p className="text-sm text-text-secondary m-0">{t('home.methodsSubtitle')}</p>
          </div>

          <div
            role="group"
            aria-label={t('home.filters.ariaLabel')}
            className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto sm:overflow-visible snap-x snap-proximity -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {FILTER_OPTIONS.map((option) => {
              const isSelected = activeCategory === option.id;
              const count = countForCategory(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveCategory(option.id)}
                  onFocus={(event) =>
                    event.currentTarget.scrollIntoView?.({
                      inline: 'nearest',
                      block: 'nearest',
                      behavior: reducedMotion ? 'auto' : 'smooth',
                    })
                  }
                  className={`shrink-0 snap-start inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-[10px] border text-[13px] font-semibold pressable transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    isSelected
                      ? 'bg-accent-soft border-accent text-text-primary font-bold'
                      : 'bg-surface border-border-subtle text-text-secondary hover:border-border-strong hover:text-text-primary'
                  }`}
                >
                  <span>{t(option.labelKey)}</span>
                  <span
                    className={`font-mono font-mono-tabular text-[11px] px-1.5 py-0.5 rounded-full ${
                      isSelected ? 'bg-accent text-text-on-accent' : 'bg-elevated text-gold'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-[18px]">
          {filteredMethods.map((method) => (
            <MethodCard key={method.id} method={method} />
          ))}
        </div>
      </section>

      {/* Discovery (C-16 D-07): two cards with the same structure, height and CTA weight */}
      <section
        id="descubrir-cafe"
        className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-2 gap-3 md:gap-[18px] items-stretch"
      >
        <article className="grid grid-rows-[104px_1fr] md:grid-rows-none md:grid-cols-[minmax(0,1fr)_172px] rounded-[18px] overflow-hidden bg-surface border border-border-subtle shadow-card">
          <div className="relative overflow-hidden bg-dark-card md:order-2">
            <img
              src="/images/coffee/beans-moody.jpg"
              alt={t('home.wikiBannerAlt')}
              width={COFFEE_PHOTO_SIZE.width}
              height={COFFEE_PHOTO_SIZE.height}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover contrast-[1.1] saturate-[1.2] brightness-[0.7]"
            />
            <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-l from-transparent to-transparent md:to-surface via-transparent pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-surface to-transparent md:hidden pointer-events-none" />
          </div>
          <div className="p-5 md:p-7 flex flex-col gap-2 md:gap-2.5">
            <span className="self-start font-mono text-[11px] px-2.5 py-1 rounded-md bg-gold-soft border border-gold/40 text-gold">
              {t('home.wikiCard.tag')}
            </span>
            <h3 className="m-0 text-xl md:text-2xl font-bold tracking-tight text-text-primary">
              {t('home.wikiCard.title')}
            </h3>
            <p className="m-0 text-sm text-text-secondary leading-relaxed">{t('home.wikiCard.desc')}</p>
            <Link to="/wiki" className={`mt-1.5 ${DISCOVERY_CTA_CLASS}`}>
              {t('home.wikiCard.cta')}
            </Link>
          </div>
        </article>

        <article className="grid grid-rows-[104px_1fr] md:grid-rows-none md:grid-cols-[minmax(0,1fr)_172px] rounded-[18px] overflow-hidden bg-surface border border-border-subtle shadow-card">
          <div className="relative grid place-items-center bg-dark-card md:order-2 bg-[radial-gradient(circle_at_50%_60%,var(--accent-gold-soft),transparent_65%)]">
            <FlavorWheelEmblem />
          </div>
          <div className="p-5 md:p-7 flex flex-col gap-2 md:gap-2.5">
            <span className="self-start font-mono text-[11px] px-2.5 py-1 rounded-md bg-gold-soft border border-gold/40 text-gold">
              {t('home.wheelCard.tag')}
            </span>
            <h3 className="m-0 text-xl md:text-2xl font-bold tracking-tight text-text-primary">
              {t('home.wheelCard.title')}
            </h3>
            <p className="m-0 text-sm text-text-secondary leading-relaxed">{t('home.wheelCard.desc')}</p>
            <Link to="/flavor-wheel" className={`mt-1.5 ${DISCOVERY_CTA_CLASS}`}>
              {t('home.wheelCard.cta')}
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
};
