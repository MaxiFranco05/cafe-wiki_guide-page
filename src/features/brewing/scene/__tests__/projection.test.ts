import { describe, it, expect } from 'vitest';
import {
  SIDE_ANGLE,
  TOP_ANGLE,
  cameraAngle,
  clamp01,
  easeInOutCubic,
  interpRing,
  outlinePath,
  profilePath,
  projectPoint,
  ringsBetween,
  zoomFactor,
  type Ring,
} from '../projection';

const CONE: readonly Ring[] = [
  [50, 13, 13],
  [108, 52, 52],
];
const WAIST: readonly Ring[] = [
  [0, 30, 30],
  [5, 36, 36],
  [40, 12, 12],
  [52, 12, 12],
  [106, 46, 46],
];

describe('projection: camera angles and helpers', () => {
  it('maps side to a slight 10° tilt and top to 90°', () => {
    expect(cameraAngle('side')).toBeCloseTo(SIDE_ANGLE);
    expect(cameraAngle('top')).toBeCloseTo(TOP_ANGLE);
    expect((SIDE_ANGLE * 180) / Math.PI).toBeCloseTo(10);
  });

  it('clamps progress-like values and treats NaN as 0', () => {
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
    expect(clamp01(Number.NaN)).toBe(0);
    expect(clamp01(0.4)).toBe(0.4);
  });

  it('eases in and out symmetrically', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
    expect(easeInOutCubic(0.25)).toBeLessThan(0.25);
  });
});

describe('projection: ring interpolation and profile geometry', () => {
  it('interpolates radius linearly between rings and saturates outside the range', () => {
    expect(interpRing(CONE, 79)).toEqual({ rx: 32.5, ry: 32.5 });
    expect(interpRing(CONE, 0)).toEqual({ rx: 13, ry: 13 });
    expect(interpRing(CONE, 500)).toEqual({ rx: 52, ry: 52 });
  });

  it('keeps an oval (wedge) section when rx and ry differ', () => {
    const wedge: readonly Ring[] = [
      [50, 22, 5],
      [104, 48, 30],
    ];
    const mid = interpRing(wedge, 77);
    expect(mid.rx).toBeCloseTo(35);
    expect(mid.ry).toBeCloseTo(17.5);
  });

  it('collects interpolated end rings plus every inner ring for a volume', () => {
    const rings = ringsBetween(WAIST, 2, 45);
    expect(rings.map((ring) => ring[0])).toEqual([2, 5, 40, 45]);
    expect(rings[0]![1]).toBeCloseTo(32.4);
  });

  it('builds a closed profile polygon in (x, -z) coordinates following the waist', () => {
    const path = profilePath(WAIST, 2, 45);
    expect(path.startsWith('M')).toBe(true);
    expect(path.endsWith('Z')).toBe(true);
    expect(path).toContain('-36 -5');
    expect(path).toContain('36 -5');
    expect(path).not.toMatch(/NaN/);
  });

  it('returns an empty path for an empty or inverted range', () => {
    expect(profilePath(CONE, 60, 60)).toBe('');
    expect(profilePath(CONE, 70, 60)).toBe('');
  });

  it('draws both silhouettes as open polylines through every ring', () => {
    const path = outlinePath(WAIST);
    expect(path.match(/M/g)).toHaveLength(2);
    expect(path).toContain('-12 -40');
  });
});

describe('projection: orthographic projection and framing', () => {
  it('projects the same point from the side and from the top', () => {
    const side = projectPoint(10, 20, 50, 0, 50);
    expect(side[0]).toBe(110);
    expect(side[1]).toBeCloseTo(100);
    const top = projectPoint(10, 20, 50, TOP_ANGLE, 50);
    expect(top[0]).toBe(110);
    expect(top[1]).toBeCloseTo(120);
  });

  it('zooms in as the camera moves toward the top view', () => {
    expect(zoomFactor(1.2, 1.5, 0)).toBeCloseTo(1.2);
    expect(zoomFactor(1.2, 1.5, 1)).toBeCloseTo(1.5);
    expect(zoomFactor(1.2, 1.5, Math.sin(Math.PI / 4))).toBeCloseTo(1.35);
  });
});
