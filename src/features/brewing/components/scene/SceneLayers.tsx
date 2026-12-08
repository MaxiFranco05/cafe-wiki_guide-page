import type { CSSProperties, ReactNode } from 'react';
import { interpRing, outlinePath, profilePath, round1, type Ring } from '../../scene/projection';

/**
 * C-19 layer primitives. Geometry is static per render; the camera moves every layer through
 * CSS transforms that read --cam-sin / --cam-cos (see brew-scene.css and design.md D-03).
 */

/** CSS custom properties for a `style` prop (project convention: cast once, here). */
export function cssVars(vars: Readonly<Record<`--${string}`, string | number>>): CSSProperties {
  return vars as CSSProperties;
}

interface LayerProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly style?: CSSProperties;
}

/** Horizontal plane at height `z`; children use plane coordinates (x across, y depth). */
export function DiscLayer({ z, children, className, style }: LayerProps & { readonly z: number }) {
  return (
    <g className={`scene-disc ${className ?? ''}`} style={{ ...style, ...cssVars({ '--z': round1(z) }) }}>
      {children}
    </g>
  );
}

/** Vertical plane y = 0; children use profile coordinates (x, -z). */
export function ProfileLayer({ children, className, style }: LayerProps) {
  return (
    <g className={`scene-profile ${className ?? ''}`} style={style}>
      {children}
    </g>
  );
}

/** Ellipse of the section at a ring, drawn on its own disc layer. */
export function RingDisc({
  ring,
  className,
}: {
  readonly ring: Ring;
  readonly className: string;
}) {
  return (
    <DiscLayer z={ring[0]}>
      <ellipse cx={0} cy={0} rx={round1(ring[1])} ry={round1(ring[2])} className={className} />
    </DiscLayer>
  );
}

/**
 * Solid volume between two heights: one disc per ring plus the vertical section, with the top
 * disc in a lighter tone. Fills are opaque so the union never looks darker where parts overlap.
 */
export function Volume({
  rings,
  z0,
  z1,
  fill,
  topFill,
}: {
  readonly rings: readonly Ring[];
  readonly z0: number;
  readonly z1: number;
  readonly fill: string;
  readonly topFill?: string;
}) {
  if (!(z1 - z0 > 0.3)) return null;
  const inner = rings.filter((ring) => ring[0] > z0 && ring[0] < z1);
  const bottom = interpRing(rings, z0);
  const top = interpRing(rings, z1);
  return (
    <g>
      <RingDisc ring={[z0, bottom.rx, bottom.ry]} className={fill} />
      {inner.map((ring) => (
        <RingDisc key={ring[0]} ring={ring} className={fill} />
      ))}
      <ProfileLayer>
        <path d={profilePath(rings, z0, z1)} className={fill} />
      </ProfileLayer>
      <RingDisc ring={[z1, top.rx, top.ry]} className={topFill ?? fill} />
    </g>
  );
}

/** Translucent glass (or opaque parts with `opacity = 1`) of a whole ring list. */
export function Shell({
  rings,
  fill = 'mat-glass',
  opacity = 0.08,
}: {
  readonly rings: readonly Ring[];
  readonly fill?: string;
  readonly opacity?: number;
}) {
  const first = rings[0];
  const last = rings[rings.length - 1];
  if (!first || !last) return null;
  return (
    <g opacity={opacity}>
      <Volume rings={rings} z0={first[0]} z1={last[0]} fill={fill} />
    </g>
  );
}

/** Silhouettes (fading toward the top view), base ellipse and rim of a body. */
export function Outline({
  rings,
  rim = true,
  base = true,
  rimClass = 'line line-rim',
}: {
  readonly rings: readonly Ring[];
  readonly rim?: boolean;
  readonly base?: boolean;
  readonly rimClass?: string;
}) {
  const first = rings[0];
  const last = rings[rings.length - 1];
  if (!first || !last) return null;
  return (
    <g>
      <ProfileLayer className="scene-side-fade">
        <path d={outlinePath(rings)} className="line" />
      </ProfileLayer>
      {base ? <RingDisc ring={first} className="line line-soft" /> : null}
      {rim ? <RingDisc ring={last} className={rimClass} /> : null}
    </g>
  );
}

/** Round dot that stays round at any camera angle (zero-length round-capped stroke). */
export function Dot({
  x,
  y,
  size,
  className,
  style,
}: {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly className: string;
  readonly style?: CSSProperties;
}) {
  return (
    <path
      d={`M${round1(x)} ${round1(y)}h0`}
      className={`dot ${className}`}
      strokeWidth={size}
      style={style}
    />
  );
}
