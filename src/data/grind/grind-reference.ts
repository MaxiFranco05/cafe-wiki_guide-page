import type { GrindReferenceCatalog } from '../../domain/schemas';

const COMMONS = 'https://commons.wikimedia.org/wiki/File:';

/**
 * Orientative particle size per method (Honest Coffee Guide, accessed 2026-12-07; the page itself says
 * ranges are where most grounds lie, not hard limits) and the reference photo level shown in the station.
 * Chemex and Melitta use the general pour-over entry because the source has no specific one.
 * Photos: fine, medium and medium-coarse from one series by Alorin on Wikimedia Commons (CC BY 4.0),
 * center-cropped (C-17 D-05). Coarse is by Michael Burrows on Pexels (Pexels License): the Alorin coarse
 * photo had so much pale chaff that it read as yerba mate (C-19 follow-up).
 */
export const GRIND_REFERENCE_DATA: GrindReferenceCatalog = {
  source: {
    name: 'Honest Coffee Guide',
    url: 'https://honestcoffeeguide.com/coffee-grind-size-chart/',
    accessedOn: '2026-12-07',
  },
  methods: {
    v60: { minMicrons: 400, maxMicrons: 700, photoLevel: 'medium' },
    chemex: { minMicrons: 410, maxMicrons: 930, photoLevel: 'medium-coarse' },
    melitta: { minMicrons: 410, maxMicrons: 930, photoLevel: 'medium' },
    aeropress: { minMicrons: 320, maxMicrons: 960, photoLevel: 'medium' },
    'french-press': { minMicrons: 690, maxMicrons: 1300, photoLevel: 'coarse' },
    espresso: { minMicrons: 180, maxMicrons: 380, photoLevel: 'fine' },
  },
  photos: {
    fine: {
      src: '/images/grind/fine.jpg',
      author: 'Alorin',
      license: 'CC BY 4.0',
      sourceUrl: `${COMMONS}Finely_grounded_coffee_beans_in_white_bowl.png`,
    },
    medium: {
      src: '/images/grind/medium.jpg',
      author: 'Alorin',
      license: 'CC BY 4.0',
      sourceUrl: `${COMMONS}Grounded_coffee_beans_in_white_bowl.png`,
    },
    'medium-coarse': {
      src: '/images/grind/medium-coarse.jpg',
      author: 'Alorin',
      license: 'CC BY 4.0',
      sourceUrl: `${COMMONS}Less_coarsely_grounded_coffee_beans_in_white_bowl.png`,
    },
    coarse: {
      src: '/images/grind/coarse.jpg',
      author: 'Michael Burrows',
      license: 'Pexels License',
      sourceUrl: 'https://www.pexels.com/photo/ground-coffee-in-cup-with-paper-filter-7125650/',
    },
  },
};
