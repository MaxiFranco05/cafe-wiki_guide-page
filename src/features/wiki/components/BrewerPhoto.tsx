import React from 'react';
import { t } from '../../../i18n';

/** Brewer slug -> photo in public/images/coffee (design system Rev 7, credits in design-system/brand.md). */
export const BREWER_PHOTOS: Readonly<Record<string, string>> = {
  v60: 'v60-moody.jpg',
  chemex: 'immersion-moody.jpg',
  melitta: 'melitta-moody.jpg',
  aeropress: 'aeropress-moody.jpg',
  'french-press': 'french-press-moody.jpg',
  'espresso-machine': 'pro-machine-moody.jpg',
  moka: 'moka-moody.jpg',
  siphon: 'siphon-moody.jpg',
  cezve: 'cezve-moody.jpg',
  'electric-drip': 'electric-drip-moody.jpg',
};

/** Photos whose brewer sits low in the frame keep it visible when the wide header crops them (C-18). */
export const BREWER_PHOTO_POSITION: Readonly<Record<string, string>> = {
  moka: 'center bottom',
  'electric-drip': 'center bottom',
};

export const BrewerPhoto: React.FC<{ readonly slug: string; readonly title: string }> = ({ slug, title }) => {
  const file = BREWER_PHOTOS[slug];
  if (!file) return null;
  const objectPosition = BREWER_PHOTO_POSITION[slug];
  return (
    <figure className="w-head-media">
      <img
        src={`/images/coffee/${file}`}
        alt={title}
        loading="lazy"
        decoding="async"
        style={objectPosition ? { objectPosition } : undefined}
      />
      <figcaption>{t(`wiki.ui.photoCaptions.${slug}`)}</figcaption>
    </figure>
  );
};
