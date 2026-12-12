import React, { useState } from 'react';
import { FLAVOR_WHEEL_TREE } from '../../../data/flavor-wheel';
import type { FlavorWheelNode } from '../../../domain/schemas';
import { t } from '../../../i18n';
import type { FlavorSelection } from '../hooks/useFlavorSelection';
import type { FlavorWheelMobileView } from '../hooks/useMobileWheelView';
import { softenedFill } from '../utils/label-tone';
import { countDescriptors } from '../utils/wheel-geometry';
import { CompactFlavorWheelSvg } from './CompactFlavorWheelSvg';

interface TileProps {
  readonly node: FlavorWheelNode;
  readonly pressed?: boolean;
  readonly onPick: (id: string) => void;
}

const Tile: React.FC<TileProps> = ({ node, pressed, onPick }) => (
  <button
    type="button"
    className="fw-tile pressable"
    style={{ '--fw-tile-color': softenedFill(node.colorHex) } as React.CSSProperties}
    aria-pressed={pressed}
    data-fw-node={node.id}
    onClick={() => onPick(node.id)}
  >
    <strong>{t(node.labelKey)}</strong>
    <small>{t('wheel.descriptorCount', { count: countDescriptors(node) })}</small>
  </button>
);

/** Two-column mosaic: families, then the selected family's subfamilies with a way back. */
const FlavorTileList: React.FC<{ readonly selection: FlavorSelection }> = ({ selection }) => {
  const { lineage, focusFamily, select, clear } = selection;
  if (!focusFamily) {
    return (
      <div className="fw-tiles" role="group" aria-label={t('wheel.accordionLabel')}>
        {FLAVOR_WHEEL_TREE.map((family) => (
          <Tile key={family.id} node={family} onPick={select} />
        ))}
      </div>
    );
  }
  return (
    <>
      <button type="button" className="fw-chip fw-tiles-back pressable" onClick={clear}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" />
        </svg>
        {t('wheel.compact.families')}
      </button>
      <div className="fw-tiles" role="group" aria-label={t('wheel.compact.subfamiliesOf', { name: t(focusFamily.labelKey) })}>
        {focusFamily.children.map((sub) => (
          <Tile key={sub.id} node={sub} pressed={lineage[1]?.id === sub.id} onPick={select} />
        ))}
      </div>
    </>
  );
};

export interface CompactFlavorExplorerProps {
  readonly selection: FlavorSelection;
  readonly view: FlavorWheelMobileView;
  readonly onViewChange: (view: FlavorWheelMobileView) => void;
  readonly reducedMotion: boolean;
  readonly showTip: boolean;
  readonly onDismissTip: () => void;
}

/** C-21 narrow-screen exploration: Rueda/Lista switch, the chosen view and the active subfamily's descriptors. */
export const CompactFlavorExplorer: React.FC<CompactFlavorExplorerProps> = ({
  selection,
  view,
  onViewChange,
  reducedMotion,
  showTip,
  onDismissTip,
}) => {
  const { selectedNode, lineage, focusFamily, select } = selection;
  // Animate only zooms the user started on this screen, never the first paint of a deep link.
  const [interacted, setInteracted] = useState(false);
  const activeSub = lineage[1];

  return (
    <div className="fw-cw" onPointerDown={() => setInteracted(true)}>
      <div className="fw-seg-switch" role="group" aria-label={t('wheel.compact.viewLabel')}>
        {(['wheel', 'list'] as const).map((option) => (
          <button key={option} type="button" className="pressable" aria-pressed={view === option} onClick={() => onViewChange(option)}>
            {t(`wheel.compact.views.${option}`)}
          </button>
        ))}
      </div>

      {view === 'wheel' ? <CompactFlavorWheelSvg selection={selection} animate={interacted && !reducedMotion} /> : <FlavorTileList selection={selection} />}

      {!selectedNode ? (
        showTip ? (
          <p className="fw-cw-tip">
            <span>{t('wheel.compact.tip')}</span>
            <button type="button" className="fw-dismiss" onClick={onDismissTip}>
              {t('wheel.guide.dismiss')}
            </button>
          </p>
        ) : null
      ) : (
        <p className="fw-cw-path">
          <strong>{focusFamily ? t(focusFamily.labelKey) : null}</strong>
          {activeSub ? ` › ${t(activeSub.labelKey)}` : ` › ${t('wheel.compact.pickSubfamily')}`}
        </p>
      )}

      {activeSub ? (
        <div className="fw-chips" role="group" aria-label={t('wheel.compact.descriptorsOf', { name: t(activeSub.labelKey) })}>
          {activeSub.children.map((leaf) => (
            <button
              key={leaf.id}
              type="button"
              className="fw-chip pressable"
              aria-pressed={selectedNode?.id === leaf.id}
              data-fw-node={leaf.id}
              onClick={() => select(leaf.id)}
            >
              <span className="fw-dot" style={{ background: softenedFill(leaf.colorHex) }} aria-hidden="true" />
              {t(leaf.labelKey)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};
