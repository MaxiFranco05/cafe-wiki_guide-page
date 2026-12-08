import React from 'react';

/** The 9 SCA flavor families, in wheel order, mapped to their design-system color tokens. */
const FAMILY_TOKENS = [
  '--flavor-floral',
  '--flavor-fruity',
  '--flavor-sour-fermented',
  '--flavor-green-vegetative',
  '--flavor-other',
  '--flavor-roasted',
  '--flavor-spices',
  '--flavor-nutty-cocoa',
  '--flavor-sweet',
] as const;

/** `pathLength = 90` gives every family a 10-unit arc; 8.8 drawn + 1.2 gap. */
const SEGMENT = 10;
const DASH = '8.8 81.2';

const Ring: React.FC<{ readonly radius: number }> = ({ radius }) => (
  <>
    {FAMILY_TOKENS.map((token, index) => (
      <circle
        key={token}
        cx="40"
        cy="40"
        r={radius}
        pathLength={90}
        stroke={`var(${token})`}
        strokeDasharray={DASH}
        strokeDashoffset={-SEGMENT * index}
      />
    ))}
  </>
);

/**
 * Lightweight decorative mini SCA wheel for the home discovery card (C-16 D-07).
 * Hand-built from the flavor tokens so the home bundle does not pull the full wheel geometry.
 */
export const FlavorWheelEmblem: React.FC = () => (
  <svg width="96" height="96" viewBox="0 0 80 80" aria-hidden="true" data-flavor-wheel-emblem="true">
    <g fill="none" strokeWidth="9" transform="rotate(-90 40 40)">
      <Ring radius={32} />
    </g>
    <g fill="none" strokeWidth="6" opacity="0.55" transform="rotate(-70 40 40)">
      <Ring radius={21} />
    </g>
    <circle cx="40" cy="40" r="9" fill="var(--accent-gold)" />
  </svg>
);
