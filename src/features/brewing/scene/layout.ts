import type { AeroPressModel, BrewerModel, PourOverModel } from './brewer-models';
import { clamp01, interpRing, type Ring } from './projection';
import type { SceneState } from './scene-state';

/**
 * C-19: heights of every moving part for a scene state, so components only draw.
 * All values are model heights (z) in scene units.
 */

export interface Frame {
  readonly zMid: number;
  readonly kSide: number;
  readonly kTop: number;
  readonly streamTop: number;
}

export interface Surface {
  readonly rings: readonly Ring[];
  readonly z: number;
}

export interface PourOverLayout {
  readonly kind: 'pour-over';
  readonly serverZ: number;
  readonly bedTop: number;
  readonly surfaceZ: number;
}

export interface FrenchPressLayout {
  readonly kind: 'french-press';
  readonly liquidZ: number;
  readonly meshZ: number;
  readonly puckZ: number;
  readonly lid: boolean;
}

export interface AeroPressLayout {
  readonly kind: 'aeropress';
  readonly inverted: boolean;
  readonly liquidZ: number;
  readonly sealZ: number;
  readonly puckZ: number;
  readonly cupZ: number;
  readonly capZ: number | null;
}

export interface EspressoLayout {
  readonly kind: 'espresso';
  readonly cupZ: number;
}

export type SceneLayout = PourOverLayout | FrenchPressLayout | AeroPressLayout | EspressoLayout;

export function isInverted(state: SceneState): boolean {
  return state.orientation === 'inverted' || state.orientation === 'flipping';
}

export function frameFor(model: BrewerModel, state: SceneState): Frame {
  if (model.kind === 'aeropress' && isInverted(state)) {
    const { zMid, kSide, kTop, streamTop } = model.inverted;
    return { zMid, kSide, kTop, streamTop };
  }
  return { zMid: model.zMid, kSide: model.kSide, kTop: model.kTop, streamTop: model.streamTop };
}

function pourOverLayout(model: PourOverModel, state: SceneState): PourOverLayout {
  const [c0, c1] = model.server.chamber;
  const bedTop = model.dripper.bedBottom + model.dripper.bedHeight;
  return {
    kind: 'pour-over',
    serverZ: c0 + (c1 - c0) * clamp01(state.level),
    bedTop,
    surfaceZ: bedTop + Math.max(0, state.filterLevel),
  };
}

function aeropressLayout(model: AeroPressModel, state: SceneState): AeroPressLayout {
  const cupZ = model.cup.chamber[0] + (model.cup.chamber[1] - model.cup.chamber[0]) * clamp01(state.cup);
  if (isInverted(state)) {
    const [l0, l1] = model.inverted.liquid;
    const cap = state.capProgress;
    return {
      kind: 'aeropress',
      inverted: true,
      liquidZ: l0 + (l1 - l0) * clamp01(state.level),
      sealZ: model.inverted.seal[1],
      puckZ: l0,
      cupZ,
      capZ: cap === null ? null : model.inverted.capZ + (1 - clamp01(cap)) * model.inverted.capDrop,
    };
  }
  const { plunger } = model;
  const [c0, c1] = model.chamber;
  let sealZ = plunger.sealTop + (1 - clamp01(state.plungerInsert)) * plunger.insertOffset;
  if (state.plunger === 'pressing') {
    sealZ = plunger.sealTop - clamp01(state.plungerProgress) * (plunger.sealTop - plunger.sealBottom);
  } else if (state.plunger === 'down') {
    sealZ = plunger.sealBottom;
  }
  const rawLiquid = c0 + (c1 - c0) * clamp01(state.level);
  const liquidZ = state.plunger === 'none' ? rawLiquid : Math.min(rawLiquid, sealZ);
  const puckZ = state.mix === 'press' ? c0 + model.puckHeight * clamp01(state.plungerProgress) : c0;
  return { kind: 'aeropress', inverted: false, liquidZ, sealZ, puckZ, cupZ, capZ: null };
}

export function layoutFor(model: BrewerModel, state: SceneState): SceneLayout {
  switch (model.kind) {
    case 'pour-over':
      return pourOverLayout(model, state);
    case 'french-press': {
      const [c0, c1] = model.chamber;
      const liquidZ = c0 + (c1 - c0) * clamp01(state.level);
      let meshZ = model.mesh.top;
      if (state.plunger === 'pressing') {
        meshZ = model.mesh.top - clamp01(state.plungerProgress) * (model.mesh.top - model.mesh.bottom);
      } else if (state.plunger === 'down') {
        meshZ = model.mesh.bottom;
      }
      const puckZ = state.mix === 'press' ? c0 + model.puckHeight * clamp01(state.plungerProgress) : c0;
      return { kind: 'french-press', liquidZ, meshZ, puckZ, lid: state.plunger !== 'none' };
    }
    case 'aeropress':
      return aeropressLayout(model, state);
    case 'espresso': {
      const [c0, c1] = model.cup.chamber;
      return { kind: 'espresso', cupZ: c0 + (c1 - c0) * clamp01(state.level) };
    }
  }
}

/** Liquid surface where pours land, spoons stir and bubbles float. */
export function surfaceFor(model: BrewerModel, layout: SceneLayout, state: SceneState): Surface {
  switch (model.kind) {
    case 'pour-over':
      return { rings: model.dripper.rings, z: layout.kind === 'pour-over' ? layout.surfaceZ : 0 };
    case 'french-press':
      return { rings: model.body, z: layout.kind === 'french-press' ? layout.liquidZ : 0 };
    case 'aeropress':
      return isInverted(state)
        ? { rings: model.inverted.chamberRings, z: layout.kind === 'aeropress' ? layout.liquidZ : 0 }
        : { rings: model.chamberRings, z: layout.kind === 'aeropress' ? layout.liquidZ : 0 };
    case 'espresso':
      return { rings: model.cup.rings, z: layout.kind === 'espresso' ? layout.cupZ : 0 };
  }
}

/** Spiral pour: 5 turns per phase, centre → edge in the first half and back to the centre. */
export function spiralPoint(progress: number): { readonly u: number; readonly angle: number } {
  const q = clamp01(progress);
  const radial = q < 0.5 ? q / 0.5 : 1 - (q - 0.5) / 0.5;
  return { u: 0.12 + 0.88 * radial, angle: q * 10 * Math.PI };
}

/** Pour impact on the surface plane for the active stream. */
export function impactPoint(state: SceneState, surface: Surface): { readonly x: number; readonly y: number } {
  if (state.pour !== 'spiral') return { x: 0, y: 0 };
  const { rx, ry } = interpRing(surface.rings, surface.z);
  const { u, angle } = spiralPoint(state.pourProgress);
  return { x: u * 0.7 * rx * Math.cos(angle), y: u * 0.7 * ry * Math.sin(angle) };
}
