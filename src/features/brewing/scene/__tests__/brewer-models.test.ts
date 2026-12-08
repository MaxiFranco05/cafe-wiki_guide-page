import { describe, it, expect } from 'vitest';
import { BREWER_MODELS, MAX_FILTER_WATER, maxRadius } from '../brewer-models';
import type { Ring } from '../projection';

const VESSELS = [
  'cone_v60',
  'hourglass_chemex',
  'wedge_melitta',
  'cylinder_aeropress',
  'beaker_french_press',
  'portafilter_espresso',
] as const;

function expectValidRings(rings: readonly Ring[]): void {
  expect(rings.length).toBeGreaterThanOrEqual(2);
  for (let index = 0; index < rings.length; index += 1) {
    const ring = rings[index]!;
    expect(ring[1]).toBeGreaterThan(0);
    expect(ring[2]).toBeGreaterThan(0);
    if (index > 0) expect(ring[0]).toBeGreaterThan(rings[index - 1]![0]);
  }
}

describe('brewer models (C-19 ring models)', () => {
  it('defines one model per vessel type with framing that fits the 200-unit scene', () => {
    for (const vessel of VESSELS) {
      const model = BREWER_MODELS[vessel];
      expect(model.vesselType).toBe(vessel);
      expect(model.kSide).toBeGreaterThan(0);
      expect(model.kTop).toBeGreaterThanOrEqual(model.kSide);
      expect(model.streamTop * model.kSide).toBeLessThanOrEqual(200);
      expect(maxRadius(model) * model.kTop).toBeLessThanOrEqual(100);
    }
  });

  it('keeps every ring list ordered by height with positive radii', () => {
    for (const vessel of VESSELS) {
      const model = BREWER_MODELS[vessel];
      for (const rings of model.allRings) expectValidRings(rings);
    }
  });

  it('keeps pour-over beds and the fullest filter water below the dripper rim', () => {
    for (const vessel of ['cone_v60', 'hourglass_chemex', 'wedge_melitta'] as const) {
      const model = BREWER_MODELS[vessel];
      if (model.kind !== 'pour-over') throw new Error('expected pour-over');
      const rim = model.dripper.rings[model.dripper.rings.length - 1]![0];
      expect(model.dripper.bedBottom + model.dripper.bedHeight + MAX_FILTER_WATER).toBeLessThan(rim - 3);
      const [z0, z1] = model.server.chamber;
      expect(z0).toBeGreaterThanOrEqual(model.server.rings[0]![0]);
      expect(z1).toBeLessThan(model.dripper.outletZ);
    }
  });

  it('keeps immersion chambers inside their bodies', () => {
    const press = BREWER_MODELS.beaker_french_press;
    const aero = BREWER_MODELS.cylinder_aeropress;
    if (press.kind !== 'french-press' || aero.kind !== 'aeropress') throw new Error('unexpected kind');
    expect(press.chamber[1]).toBeLessThan(press.body[press.body.length - 1]![0]);
    expect(press.mesh.bottom).toBeGreaterThan(press.chamber[0]);
    expect(aero.chamber[0]).toBeGreaterThan(aero.cup.rings[aero.cup.rings.length - 1]![0]);
    expect(aero.plunger.sealBottom).toBeGreaterThan(aero.chamber[0]);
  });

  it('aligns the inverted AeroPress pivot so a 180° turn lands on the upright chamber', () => {
    const aero = BREWER_MODELS.cylinder_aeropress;
    if (aero.kind !== 'aeropress') throw new Error('expected aeropress');
    const invertedCenter = (aero.inverted.chamber[0] + aero.inverted.chamber[1]) / 2;
    const uprightCenter = (aero.chamberRings[0]![0] + aero.chamberRings[aero.chamberRings.length - 1]![0]) / 2;
    expect(2 * aero.inverted.pivotZ - invertedCenter).toBeCloseTo(uprightCenter, 0);
  });
});
