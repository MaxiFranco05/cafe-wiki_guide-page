/**
 * C-19 scene projection math (pure, no DOM).
 *
 * Brewers are described in model space: `z` is height, `x` is horizontal across the screen and
 * `y` is depth. An orthographic camera tilted by `angle` (0 = pure side, PI/2 = top) projects
 * a point to screen space (200×200 viewBox centred on 100,100):
 *
 *   X = 100 + x
 *   Y = 100 + (zMid − z)·cos(angle) + y·sin(angle)
 *
 * The React scene never evaluates this per frame: it splits geometry into disc layers
 * (horizontal planes) and profile layers (the vertical plane y = 0) that CSS transforms with
 * `--cam-sin` / `--cam-cos`. These helpers build the static paths for those layers.
 */

/** A horizontal section of a brewer: height and half-widths across (rx) and in depth (ry). */
export type Ring = readonly [z: number, rx: number, ry: number];

export type SceneCamera = 'side' | 'top';

/** "Side" keeps a slight 10° tilt so liquid surfaces read as thin ellipses. */
export const SIDE_ANGLE = (10 * Math.PI) / 180;
export const TOP_ANGLE = Math.PI / 2;

export function cameraAngle(camera: SceneCamera): number {
  return camera === 'top' ? TOP_ANGLE : SIDE_ANGLE;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return value === Number.POSITIVE_INFINITY ? 1 : 0;
  }
  return Math.min(1, Math.max(0, value));
}

export function easeInOutCubic(k: number): number {
  const t = clamp01(k);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export interface RingRadius {
  readonly rx: number;
  readonly ry: number;
}

/** Linear interpolation of the section radius at height `z`, saturating outside the rings. */
export function interpRing(rings: readonly Ring[], z: number): RingRadius {
  const first = rings[0];
  const last = rings[rings.length - 1];
  if (!first || !last) return { rx: 0, ry: 0 };
  if (z <= first[0]) return { rx: first[1], ry: first[2] };
  for (let index = 0; index < rings.length - 1; index += 1) {
    const a = rings[index]!;
    const b = rings[index + 1]!;
    if (z <= b[0]) {
      const k = (z - a[0]) / (b[0] - a[0] || 1);
      return { rx: a[1] + (b[1] - a[1]) * k, ry: a[2] + (b[2] - a[2]) * k };
    }
  }
  return { rx: last[1], ry: last[2] };
}

/** Rings bounding a volume from `z0` to `z1`: both interpolated ends plus every ring between. */
export function ringsBetween(rings: readonly Ring[], z0: number, z1: number): Ring[] {
  const start = interpRing(rings, z0);
  const end = interpRing(rings, z1);
  const inner = rings.filter((ring) => ring[0] > z0 && ring[0] < z1);
  return [[z0, start.rx, start.ry], ...inner, [z1, end.rx, end.ry]];
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function point(x: number, z: number): string {
  return `${round1(x)} ${round1(-z)}`;
}

/**
 * Closed vertical cross-section of a volume between two heights, in profile coordinates
 * (x, −z). Unioned with one disc per ring it renders a solid volume at any camera angle.
 */
export function profilePath(rings: readonly Ring[], z0: number, z1: number): string {
  if (!(z1 - z0 > 0.2)) return '';
  const section = ringsBetween(rings, z0, z1);
  const left = [...section].reverse().map((ring) => point(-ring[1], ring[0]));
  const right = section.map((ring) => point(ring[1], ring[0]));
  return `M${left.join(' L')} L${right.join(' L')} Z`;
}

/** Both silhouettes of a body as two open polylines, in profile coordinates. */
export function outlinePath(rings: readonly Ring[]): string {
  const left = rings.map((ring) => point(-ring[1], ring[0])).join(' L');
  const right = rings.map((ring) => point(ring[1], ring[0])).join(' L');
  return `M${left} M${right}`;
}

/** Open polyline on the profile plane from (x, z) points (handles, rods, spouts). */
export function planePath(points: readonly (readonly [number, number])[]): string {
  return `M${points.map(([x, z]) => point(x, z)).join(' L')}`;
}

/** Reference projection, used for pivots and tests. The scene itself relies on CSS transforms. */
export function projectPoint(x: number, y: number, z: number, angle: number, zMid: number): [number, number] {
  return [100 + x, 100 + (zMid - z) * Math.cos(angle) + y * Math.sin(angle)];
}

/** Framing follows the tilt: side view fits the whole brewer, top view zooms in. */
export function zoomFactor(kSide: number, kTop: number, sin: number): number {
  return kSide + (kTop - kSide) * sin * sin;
}

/** Rings of a sub-range scaled inward (paper filter inside the glass). */
export function scaleRings(rings: readonly Ring[], k: number, z0: number, z1: number): Ring[] {
  return ringsBetween(rings, z0, z1).map((ring) => [ring[0], ring[1] * k, ring[2] * k] as const);
}
