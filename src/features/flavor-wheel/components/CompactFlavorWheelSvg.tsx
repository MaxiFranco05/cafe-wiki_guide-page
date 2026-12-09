import React from 'react';
import { FLAVOR_WHEEL_TREE } from '../../../data/flavor-wheel';
import type { FlavorWheelNode } from '../../../domain/schemas';
import { t } from '../../../i18n';
import type { FlavorSelection } from '../hooks/useFlavorSelection';
import { pickLabelTone, softenedFill } from '../utils/label-tone';
import { WHEEL_VIEWBOX, arcPath, compactLabel, countDescriptors, layoutCompactWheel, type WheelSegment } from '../utils/wheel-geometry';

const GAP = 0.006;

function sectorName(node: FlavorWheelNode): string {
  return `${t(node.labelKey)}, ${t('wheel.descriptorCount', { count: countDescriptors(node) })}`;
}

interface SectorProps {
  readonly segment: WheelSegment;
  readonly zoomed: boolean;
  readonly selected: boolean;
  readonly dimmed: boolean;
}

const Sector: React.FC<SectorProps> = ({ segment, zoomed, selected, dimmed }) => {
  const { node } = segment;
  const label = compactLabel(segment, t(node.labelKey), zoomed);
  const lineHeight = label.fontSize * 1.1;
  const firstLine = -((label.lines.length - 1) * lineHeight) / 2;
  return (
    <g
      className="fw-seg"
      role="button"
      tabIndex={0}
      aria-label={sectorName(node)}
      aria-pressed={selected}
      data-fw-node={node.id}
      data-dimmed={dimmed}
      data-selected={selected}
    >
      <path
        className="fw-seg-fill"
        d={arcPath(segment.innerRadius, segment.outerRadius, segment.startAngle + GAP, segment.endAngle - GAP)}
        style={{ fill: softenedFill(node.colorHex) }}
      />
      <text
        className={`fw-label fw-label--${pickLabelTone(node.colorHex)}`}
        transform={`translate(${label.x} ${label.y}) rotate(${label.rotation})`}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={label.fontSize}
        aria-hidden="true"
      >
        {label.lines.map((line, index) => (
          <tspan key={line} x="0" y={firstLine + index * lineHeight}>
            {line}
          </tspan>
        ))}
      </text>
      <path
        className="fw-seg-ring"
        d={arcPath(segment.innerRadius + 2, segment.outerRadius - 2, segment.startAngle + GAP * 2, segment.endAngle - GAP * 2)}
        aria-hidden="true"
      />
    </g>
  );
};

export interface CompactFlavorWheelSvgProps {
  readonly selection: FlavorSelection;
  /** Animate the zoom (pointer changes without reduced motion). */
  readonly animate: boolean;
}

/**
 * C-21 wheel for narrow screens: families with their names and an unlabelled subfamily ring;
 * selecting inside a family zooms to its subfamilies, and the center goes back.
 */
export const CompactFlavorWheelSvg: React.FC<CompactFlavorWheelSvgProps> = ({ selection, animate }) => {
  const { lineage, focusFamily, select, clear } = selection;
  const segments = layoutCompactWheel(FLAVOR_WHEEL_TREE, focusFamily?.id ?? null);
  const activeSub = lineage[1];
  const zoomed = Boolean(focusFamily);

  const activate = (target: EventTarget): void => {
    const id = (target as Element).closest('[data-fw-node]')?.getAttribute('data-fw-node');
    if (id) select(id);
  };

  const onKeyDown = (event: React.KeyboardEvent<SVGGElement>): void => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    activate(event.target);
  };

  return (
    <div key={focusFamily?.id ?? 'all'} className={animate ? 'fw-wheel-layer fw-cw-layer fw-animate' : 'fw-wheel-layer fw-cw-layer'} data-testid="compact-wheel">
      <svg className="fw-wheel-svg" viewBox={`0 0 ${WHEEL_VIEWBOX} ${WHEEL_VIEWBOX}`}>
        <g
          role="group"
          aria-label={zoomed && focusFamily ? t('wheel.compact.subfamiliesOf', { name: t(focusFamily.labelKey) }) : t('wheel.treeLabel')}
          onClick={(event) => activate(event.target)}
          onKeyDown={onKeyDown}
        >
          {segments.map((segment) =>
            segment.ring === 0 ? (
              <Sector
                key={segment.node.id}
                segment={segment}
                zoomed={zoomed}
                selected={zoomed ? activeSub?.id === segment.node.id : false}
                dimmed={zoomed && Boolean(activeSub) && activeSub?.id !== segment.node.id}
              />
            ) : (
              <path
                key={segment.node.id}
                className="fw-cw-outer"
                d={arcPath(segment.innerRadius, segment.outerRadius, segment.startAngle + GAP, segment.endAngle - GAP)}
                style={{ fill: softenedFill(segment.node.colorHex) }}
                aria-hidden="true"
              />
            ),
          )}
        </g>
      </svg>
      {focusFamily ? (
        <button type="button" className="fw-center fw-cw-center fw-center--button pressable" aria-label={t('wheel.compact.backAria')} onClick={clear}>
          <strong>{t(focusFamily.labelKey)}</strong>
          <span className="fw-center-back">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            {t('wheel.compact.back')}
          </span>
        </button>
      ) : (
        <div className="fw-center fw-cw-center fw-cw-center--idle" aria-hidden="true">
          <span className="fw-center-eyebrow">{t('wheel.center.eyebrow')}</span>
        </div>
      )}
    </div>
  );
};
