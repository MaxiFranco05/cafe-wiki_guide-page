import React from 'react';
import { Link } from 'react-router';
import type { BrewMethod } from '../../../domain/schemas';
import { deriveMethodCardViewModel } from '../utils/method-card.mapper';
import { COFFEE_PHOTO_SIZE } from '../utils/brew-station.helpers';
import { MethodVesselIcon } from './MethodVesselIcon';

export interface MethodCardProps {
  readonly method: BrewMethod;
}

/**
 * One link, two layouts (C-16 D-06): a compact horizontal row under `sm`
 * (thumbnail beside the data) and the tall full-bleed photo card from `sm` up.
 */
export const MethodCard: React.FC<MethodCardProps> = ({ method }) => {
  const vm = deriveMethodCardViewModel(method);

  return (
    <Link
      to={vm.href}
      className="relative grid grid-cols-[104px_minmax(0,1fr)] gap-3 min-h-[120px] p-2 pr-3 rounded-2xl bg-surface border border-border-subtle text-text-on-photo shadow-sm overflow-hidden pressable group no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:flex sm:flex-col sm:justify-between sm:min-h-[280px] sm:p-5 sm:rounded-[18px] sm:bg-dark-card sm:shadow-card hover-lift"
    >
      {/* Photo: thumbnail on mobile, full-bleed background from sm */}
      <div className="relative rounded-[11px] overflow-hidden sm:absolute sm:inset-0 sm:rounded-none">
        <img
          src={vm.imageSrc}
          alt={vm.title}
          width={COFFEE_PHOTO_SIZE.width}
          height={COFFEE_PHOTO_SIZE.height}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover contrast-[1.1] saturate-[1.2] brightness-[0.8] sm:contrast-[1.12] sm:saturate-[1.22] sm:brightness-[0.74] transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <div className="hidden sm:block absolute inset-0 bg-gradient-to-b from-canvas/25 via-canvas/60 to-canvas/95 pointer-events-none" />
      </div>

      <div className="relative z-10 grid grid-cols-[minmax(0,1fr)] content-center gap-1 min-w-0 sm:contents">
        {/* Top Row: Category Badge & SVG Vessel Silhouette */}
        <div className="relative z-10 flex items-center sm:items-start justify-between gap-2 sm:gap-3 min-w-0">
          <span className="min-w-0 truncate font-mono text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-md border border-gold/40 text-gold sm:bg-canvas/80 sm:backdrop-blur-sm">
            <span className="sm:hidden">{vm.categoryBadgeShort}</span>
            <span className="hidden sm:inline">{vm.categoryBadge}</span>
          </span>

          <span className="w-8 h-8 sm:w-11 sm:h-11 shrink-0 rounded-[9px] sm:rounded-xl bg-elevated sm:bg-canvas/80 border border-border-subtle sm:border-text-primary/20 sm:backdrop-blur-sm flex items-center justify-center transition-colors group-hover:border-gold/55">
            <MethodVesselIcon vesselType={vm.vesselType} />
          </span>
        </div>

        {/* Bottom Row: Title, Author, Summary & Derived Metrics */}
        <div className="relative z-10 grid gap-1 sm:block sm:space-y-2 sm:mt-auto sm:pt-8">
          <div className="sm:flex sm:items-baseline sm:justify-between sm:gap-2">
            <h3 className="text-[1.05rem] sm:text-xl font-bold tracking-tight m-0 text-text-primary group-hover:text-gold transition-colors">
              {vm.title}
            </h3>
            <span className="block truncate font-mono text-[11px] text-text-muted sm:text-text-secondary sm:shrink-0">
              {vm.referenceAuthor}
            </span>
          </div>

          <p className="hidden sm:block text-xs text-text-on-photo/85 m-0 line-clamp-2 leading-relaxed">
            {vm.description}
          </p>

          <div className="flex items-center gap-3 sm:gap-3.5 sm:pt-2.5 sm:mt-2 sm:border-t sm:border-text-on-photo/15 font-mono font-mono-tabular text-xs text-gold">
            <span>{vm.ratioBadge}</span>
            <span>{vm.doseBadge}</span>
            <span>{vm.durationBadge}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};
