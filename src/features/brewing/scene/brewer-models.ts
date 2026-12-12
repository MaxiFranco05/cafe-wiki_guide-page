import type { SvgStageDirective } from '../../../domain/schemas/brewing.schema';
import type { Ring } from './projection';

/**
 * C-19 brewer models (pure data). Units are scene units in a 200×200 viewBox before zoom.
 * See `design.md` → "Guía para nuevas cafeteras y recetas" before adding or editing a model.
 */

export type VesselType = SvgStageDirective['vesselType'];
/** Points on the vertical profile plane (x, z): handles, rods, spouts. */
export type PlanePoints = readonly (readonly [number, number])[];
export type Range = readonly [z0: number, z1: number];

/** Highest water layer above the coffee bed inside a pour-over filter, in scene units. */
export const MAX_FILTER_WATER = 16;

interface ModelBase {
  readonly vesselType: VesselType;
  /** Height that lands on the viewBox centre; keeps the brewer framed at every angle. */
  readonly zMid: number;
  /** Zoom in side view (whole brewer plus the stream fits) and in top view (rim fills the scene). */
  readonly kSide: number;
  readonly kTop: number;
  /** Height where the pour stream / kettle spout starts. */
  readonly streamTop: number;
  /** Every ring list of the model, for invariants and framing. */
  readonly allRings: readonly (readonly Ring[])[];
  /** Every plane polyline of the model (handles), for framing. */
  readonly planes: readonly PlanePoints[];
}

export interface PourOverModel extends ModelBase {
  readonly kind: 'pour-over';
  /** Chemex: dripper and server are one glass body. */
  readonly single: boolean;
  readonly dripper: {
    readonly rings: readonly Ring[];
    readonly bedBottom: number;
    readonly bedHeight: number;
    /** Where drips leave the filter. */
    readonly outletZ: number;
    readonly plate: Ring | null;
    readonly handle: PlanePoints | null;
    readonly ribs: number;
    readonly band: Range | null;
    readonly tie: PlanePoints | null;
  };
  readonly server: {
    readonly rings: readonly Ring[];
    readonly chamber: Range;
    readonly handle: PlanePoints | null;
  };
}

export interface FrenchPressModel extends ModelBase {
  readonly kind: 'french-press';
  readonly body: readonly Ring[];
  readonly chamber: Range;
  readonly handle: PlanePoints;
  readonly lid: readonly Ring[];
  readonly knob: readonly Ring[];
  readonly mesh: { readonly top: number; readonly bottom: number; readonly radius: number };
  readonly rodTop: number;
  readonly puckHeight: number;
}

export interface AeroPressModel extends ModelBase {
  readonly kind: 'aeropress';
  readonly cup: { readonly rings: readonly Ring[]; readonly chamber: Range; readonly handle: PlanePoints };
  readonly cap: readonly Ring[];
  readonly chamberRings: readonly Ring[];
  readonly chamber: Range;
  readonly flange: { readonly z: number; readonly r: number };
  readonly plunger: {
    readonly radius: number;
    readonly length: number;
    readonly sealTop: number;
    readonly sealBottom: number;
    /** Extra height the plunger starts above its seal while it is being inserted. */
    readonly insertOffset: number;
    readonly flangeR: number;
  };
  readonly puckHeight: number;
  /** Standing on the plunger (inverted method). Rotating it 180° around `pivotZ` lands on the upright chamber. */
  readonly inverted: {
    readonly zMid: number;
    readonly kSide: number;
    readonly kTop: number;
    readonly streamTop: number;
    readonly chamberRings: readonly Ring[];
    readonly chamber: Range;
    readonly liquid: Range;
    readonly plungerRings: readonly Ring[];
    readonly flangeZ: number;
    readonly seal: Range;
    readonly capZ: number;
    readonly capDrop: number;
    readonly pivotZ: number;
  };
}

export interface EspressoModel extends ModelBase {
  readonly kind: 'espresso';
  readonly cup: { readonly rings: readonly Ring[]; readonly chamber: Range; readonly handle: PlanePoints };
  readonly basket: readonly Ring[];
  readonly groupHead: readonly Ring[];
  readonly portafilterHandle: PlanePoints;
  readonly spouts: { readonly x: number; readonly top: number; readonly bottom: number };
}

export type BrewerModel = PourOverModel | FrenchPressModel | AeroPressModel | EspressoModel;

const SERVER = {
  rings: [
    [0, 24, 24],
    [5, 30, 30],
    [38, 30, 30],
    [46, 20, 20],
  ] as const satisfies readonly Ring[],
  chamber: [2, 38] as const,
  handle: [
    [30, 34],
    [40, 34],
    [43, 30],
    [43, 14],
    [39, 10],
    [30, 10],
  ] as const satisfies PlanePoints,
};

const V60_DRIPPER: readonly Ring[] = [
  [50, 13, 13],
  [108, 52, 52],
];
const V60_HANDLE: PlanePoints = [
  [44, 96],
  [56, 96],
  [59, 91],
  [56, 86],
  [36, 84],
];
const MELITTA_DRIPPER: readonly Ring[] = [
  [50, 22, 5],
  [104, 48, 30],
];
const MELITTA_HANDLE: PlanePoints = [
  [42, 94],
  [54, 94],
  [57, 89],
  [54, 84],
  [36, 82],
];
const CHEMEX_BODY: readonly Ring[] = [
  [0, 30, 30],
  [5, 36, 36],
  [40, 12, 12],
  [52, 12, 12],
  [106, 46, 46],
];

const V60: PourOverModel = {
  kind: 'pour-over',
  vesselType: 'cone_v60',
  single: false,
  zMid: 79,
  kSide: 1.2,
  kTop: 1.45,
  streamTop: 154,
  dripper: {
    rings: V60_DRIPPER,
    bedBottom: 52,
    bedHeight: 14,
    outletZ: 50,
    plate: [50, 30, 30],
    handle: V60_HANDLE,
    ribs: 3,
    band: null,
    tie: null,
  },
  server: SERVER,
  allRings: [SERVER.rings, V60_DRIPPER],
  planes: [SERVER.handle, V60_HANDLE],
};

const MELITTA: PourOverModel = {
  kind: 'pour-over',
  vesselType: 'wedge_melitta',
  single: false,
  zMid: 77,
  kSide: 1.2,
  kTop: 1.7,
  streamTop: 150,
  dripper: {
    rings: MELITTA_DRIPPER,
    bedBottom: 52,
    bedHeight: 14,
    outletZ: 50,
    plate: [50, 30, 30],
    handle: MELITTA_HANDLE,
    ribs: 0,
    band: null,
    tie: null,
  },
  server: SERVER,
  allRings: [SERVER.rings, MELITTA_DRIPPER],
  planes: [SERVER.handle, MELITTA_HANDLE],
};

const CHEMEX: PourOverModel = {
  kind: 'pour-over',
  vesselType: 'hourglass_chemex',
  single: true,
  zMid: 78,
  kSide: 1.2,
  kTop: 1.85,
  streamTop: 152,
  dripper: {
    rings: CHEMEX_BODY,
    bedBottom: 54,
    bedHeight: 14,
    outletZ: 44,
    plate: null,
    handle: null,
    ribs: 0,
    band: [40, 52],
    tie: [
      [-9, 46],
      [-14, 30],
    ],
  },
  server: { rings: CHEMEX_BODY, chamber: [1, 36], handle: null },
  allRings: [CHEMEX_BODY],
  planes: [],
};

const FRENCH_BODY: readonly Ring[] = [
  [0, 30, 30],
  [3, 32, 32],
  [98, 32, 32],
];
const FRENCH_HANDLE: PlanePoints = [
  [32, 90],
  [44, 90],
  [48, 84],
  [48, 22],
  [44, 16],
  [32, 16],
];
const FRENCH_LID: readonly Ring[] = [
  [98, 34, 34],
  [104, 30, 30],
];
const FRENCH_KNOB: readonly Ring[] = [
  [128, 6, 6],
  [134, 6, 6],
];

const FRENCH_PRESS: FrenchPressModel = {
  kind: 'french-press',
  vesselType: 'beaker_french_press',
  zMid: 72,
  kSide: 1.25,
  kTop: 1.75,
  streamTop: 142,
  body: FRENCH_BODY,
  chamber: [3, 94],
  handle: FRENCH_HANDLE,
  lid: FRENCH_LID,
  knob: FRENCH_KNOB,
  mesh: { top: 92, bottom: 12, radius: 30.5 },
  rodTop: 134,
  puckHeight: 9,
  allRings: [FRENCH_BODY, FRENCH_LID, FRENCH_KNOB],
  planes: [FRENCH_HANDLE],
};

const AP_CUP_RINGS: readonly Ring[] = [
  [0, 20, 20],
  [3, 23, 23],
  [26, 25, 25],
];
const AP_CUP_HANDLE: PlanePoints = [
  [25, 22],
  [34, 22],
  [37, 18],
  [37, 8],
  [33, 5],
  [24, 6],
];
const AP_CAP: readonly Ring[] = [
  [28, 23, 23],
  [33, 23, 23],
];
const AP_CHAMBER: readonly Ring[] = [
  [33, 21, 21],
  [100, 21, 21],
];
const AP_INVERTED_CHAMBER: readonly Ring[] = [
  [50, 21, 21],
  [114, 21, 21],
];
const AP_INVERTED_PLUNGER: readonly Ring[] = [
  [0, 19, 19],
  [56, 19, 19],
];

const AEROPRESS: AeroPressModel = {
  kind: 'aeropress',
  vesselType: 'cylinder_aeropress',
  zMid: 76,
  kSide: 1.25,
  kTop: 1.9,
  streamTop: 144,
  cup: { rings: AP_CUP_RINGS, chamber: [3, 24], handle: AP_CUP_HANDLE },
  cap: AP_CAP,
  chamberRings: AP_CHAMBER,
  chamber: [34, 95],
  flange: { z: 100, r: 26 },
  plunger: { radius: 19, length: 52, sealTop: 98, sealBottom: 42, insertOffset: 26, flangeR: 24 },
  puckHeight: 6,
  inverted: {
    // Same zMid and zoom as upright so the 180° flip lands exactly on the upright chamber.
    zMid: 76,
    kSide: 1.25,
    kTop: 1.9,
    // Leaves room for the kettle spout above the open end at this zoom.
    streamTop: 140,
    chamberRings: AP_INVERTED_CHAMBER,
    chamber: [50, 114],
    liquid: [56, 112],
    plungerRings: AP_INVERTED_PLUNGER,
    flangeZ: 50,
    seal: [52, 56],
    capZ: 114,
    capDrop: 24,
    pivotZ: 74.25,
  },
  allRings: [AP_CUP_RINGS, AP_CAP, AP_CHAMBER, AP_INVERTED_CHAMBER, AP_INVERTED_PLUNGER],
  planes: [AP_CUP_HANDLE],
};

const ESPRESSO_CUP: readonly Ring[] = [
  [0, 16, 16],
  [3, 20, 20],
  [30, 23, 23],
];
const ESPRESSO_CUP_HANDLE: PlanePoints = [
  [23, 24],
  [31, 24],
  [34, 20],
  [34, 10],
  [30, 7],
  [21, 8],
];
const ESPRESSO_BASKET: readonly Ring[] = [
  [54, 15, 15],
  [62, 22, 22],
  [66, 24, 24],
];
const ESPRESSO_GROUP: readonly Ring[] = [
  [66, 30, 30],
  [80, 30, 30],
  [86, 24, 24],
];
const ESPRESSO_HANDLE: PlanePoints = [
  [24, 62],
  [74, 56],
];

const ESPRESSO: EspressoModel = {
  kind: 'espresso',
  vesselType: 'portafilter_espresso',
  zMid: 44,
  // The portafilter handle reaches x = 74: keep it inside the frame.
  kSide: 1.2,
  kTop: 1.2,
  streamTop: 54,
  cup: { rings: ESPRESSO_CUP, chamber: [3, 28], handle: ESPRESSO_CUP_HANDLE },
  basket: ESPRESSO_BASKET,
  groupHead: ESPRESSO_GROUP,
  portafilterHandle: ESPRESSO_HANDLE,
  spouts: { x: 5, top: 54, bottom: 50 },
  allRings: [ESPRESSO_CUP, ESPRESSO_BASKET, ESPRESSO_GROUP],
  planes: [ESPRESSO_CUP_HANDLE, ESPRESSO_HANDLE],
};

export const BREWER_MODELS: Readonly<Record<VesselType, BrewerModel>> = {
  cone_v60: V60,
  hourglass_chemex: CHEMEX,
  wedge_melitta: MELITTA,
  cylinder_aeropress: AEROPRESS,
  beaker_french_press: FRENCH_PRESS,
  portafilter_espresso: ESPRESSO,
};

/** Largest horizontal extent of a model (rings and handles), used to check top-view framing. */
export function maxRadius(model: BrewerModel): number {
  let max = 0;
  for (const rings of model.allRings) {
    for (const ring of rings) max = Math.max(max, ring[1], ring[2]);
  }
  for (const plane of model.planes) {
    for (const [x] of plane) max = Math.max(max, Math.abs(x));
  }
  return max;
}
