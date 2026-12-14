import { GRAIN_SEEDS, grainCount, grainHeight, grainPeriodMs, isRestingPeriod } from '../../scene/grains';
import { impactPoint, spiralPoint, type Surface } from '../../scene/layout';
import { interpRing, round1, type Ring } from '../../scene/projection';
import type { SceneState } from '../../scene/scene-state';
import { DiscLayer, Dot, ProfileLayer, cssVars } from './SceneLayers';

/** C-19 moving details: grains, drips, bubbles, pour stream, spoon and vortex. */

const DROP_DELAYS_MS = [0, -173, -346] as const;
const BUBBLES = [
  [0.18, 0],
  [0.34, 2.4],
  [0.5, 4.8],
  [0.26, 7.2],
  [0.42, 9.6],
  [0.58, 12],
  [0.3, 14.4],
  [0.46, 16.8],
] as const;

/** Texture B: coffee grounds suspended in the slurry between two heights. */
export function GrainField({
  rings,
  z0,
  z1,
  fullSpan,
  state,
}: {
  readonly rings: readonly Ring[];
  readonly z0: number;
  readonly z1: number;
  /** Count grains for this span (pressing keeps the full chamber count so grains compress). */
  readonly fullSpan?: number;
  readonly state: SceneState;
}) {
  const span = z1 - z0;
  if (!(span > 1)) return null;
  const middle = interpRing(rings, (z0 + z1) / 2);
  const count = grainCount(fullSpan ?? span, (middle.rx + middle.ry) / 2);
  const pouring = state.pour !== 'none';
  return (
    <g data-primitive="grains" data-grain-mode={state.grainMode} data-grain-count={count}>
      {GRAIN_SEEDS.slice(0, count).map((seed, index) => {
        const height = grainHeight(seed, state.grainMode, state.sink);
        const z = z0 + 0.4 + height * (span - 0.8);
        const { rx, ry } = interpRing(rings, z);
        const radius = seed.u * 0.9 * rx;
        const depth = Math.min(0.6, ((z1 - z) / span) * 0.75);
        const period = grainPeriodMs(seed.u, state.agitator, pouring);
        // C-22 D-08: resting grains share one angle set by useRestingGrains, not a CSS spin each.
        const resting = isRestingPeriod(period);
        return (
          <DiscLayer key={index} z={z} className="scene-grain-layer">
            <g transform={`scale(1 ${round1((ry / rx) * 100) / 100})`}>
              <g
                className={resting ? 'scene-spin-rest' : 'scene-spin'}
                style={resting ? undefined : cssVars({ '--spin': `${period}ms` })}
              >
                <Dot
                  x={radius * Math.cos(seed.angle)}
                  y={radius * Math.sin(seed.angle)}
                  size={seed.size}
                  className={`scene-grain grain-${seed.tone}`}
                  style={cssVars({ '--depth': round1(depth * 100) / 100 })}
                />
              </g>
            </g>
          </DiscLayer>
        );
      })}
    </g>
  );
}

/** Drops falling from an outlet to the surface below, on the profile plane. */
export function Drips({
  fromZ,
  toZ,
  className = 'dot-brew',
  x = 0,
}: {
  readonly fromZ: number;
  readonly toZ: number;
  readonly className?: string;
  readonly x?: number;
}) {
  const distance = fromZ - toZ;
  if (!(distance > 1)) return null;
  return (
    <ProfileLayer>
      <g data-primitive="drips">
        {DROP_DELAYS_MS.map((delay) => (
          <Dot
            key={delay}
            x={x}
            y={-fromZ}
            size={3}
            className={`scene-drop ${className}`}
            style={cssVars({ '--drop-distance': `${round1(distance)}px`, '--drop-delay': `${delay}ms` })}
          />
        ))}
      </g>
    </ProfileLayer>
  );
}

export function Bubbles({ surface }: { readonly surface: Surface }) {
  const { rx, ry } = interpRing(surface.rings, surface.z);
  return (
    <DiscLayer z={surface.z}>
      <g data-primitive="bubbles">
        {BUBBLES.map(([u, angle], index) => (
          <Dot
            key={index}
            x={u * rx * Math.cos(angle)}
            y={u * ry * Math.sin(angle)}
            size={2.6}
            className="scene-bubble dot-gold"
            style={cssVars({ '--bubble-delay': `${-index * 190}ms` })}
          />
        ))}
      </g>
    </DiscLayer>
  );
}

function spiralGuide(rx: number, ry: number, from: number, to: number, steps: number): string {
  let d = '';
  for (let step = 0; step <= steps; step += 1) {
    const { u, angle } = spiralPoint(from + ((to - from) * step) / steps);
    d += `${step ? 'L' : 'M'}${round1(u * 0.7 * rx * Math.cos(angle))} ${round1(u * 0.7 * ry * Math.sin(angle))}`;
  }
  return d;
}

const STREAM_WIDTH: Record<Exclude<SceneState['pour'], 'none'>, number> = { gentle: 1.8, steady: 3, spiral: 2.4 };

/** Kettle stream with its spout, impact ripple and (for spirals) the guided path from above. */
export function PourStreamFx({
  state,
  surface,
  streamTop,
}: {
  readonly state: SceneState;
  readonly surface: Surface;
  readonly streamTop: number;
}) {
  if (state.pour === 'none') return null;
  const impact = impactPoint(state, surface);
  const { rx, ry } = interpRing(surface.rings, surface.z);
  return (
    <g data-primitive="pour-stream" data-pour-stream={state.pour}>
      {state.pour === 'spiral' ? (
        <DiscLayer z={surface.z} className="scene-top-only">
          <path d={spiralGuide(rx, ry, 0, 1, 140)} className="line line-gold" strokeDasharray="2.5 3" />
          <path
            d={spiralGuide(rx, ry, Math.max(0, state.pourProgress - 0.1), state.pourProgress, 22)}
            className="line line-water"
            strokeWidth={2.4}
          />
        </DiscLayer>
      ) : null}
      <g className="scene-stream" style={cssVars({ '--ix': round1(impact.x), '--iy': round1(impact.y) })}>
        <ProfileLayer>
          <line
            x1={0}
            y1={-streamTop}
            x2={0}
            y2={round1(-surface.z)}
            className="line line-water"
            strokeWidth={STREAM_WIDTH[state.pour]}
            strokeOpacity={0.85}
          />
          <path
            d={`M0 ${-streamTop} Q9 ${-(streamTop + 9)} 30 ${-(streamTop + 13)}`}
            className="line line-handle"
            strokeWidth={3}
          />
        </ProfileLayer>
        <DiscLayer z={surface.z}>
          <ellipse cx={0} cy={0} rx={12} ry={12} className="line line-water scene-ripple" />
          <Dot x={0} y={0} size={5} className="dot-water" />
        </DiscLayer>
      </g>
    </g>
  );
}

function vortexArm(rx: number, ry: number, offset: number): string {
  let d = '';
  for (let step = 0; step <= 24; step += 1) {
    const t = step / 24;
    const angle = offset + t * 2.6;
    const r = 0.12 + 0.62 * t;
    d += `${step ? 'L' : 'M'}${round1(r * rx * Math.cos(angle))} ${round1(r * ry * Math.sin(angle))}`;
  }
  return d;
}

/** Spoon seen from above: bowl on the surface, handle toward the centre, vortex underneath. */
export function SpoonFx({ surface }: { readonly surface: Surface }) {
  const { rx, ry } = interpRing(surface.rings, surface.z);
  const bowl = 0.45 * rx;
  return (
    <DiscLayer z={surface.z} className="scene-top-only">
      <g className="scene-spin" style={cssVars({ '--spin': '1400ms' })} data-primitive="spoon">
        <path d={vortexArm(rx, ry, 0)} className="line line-crema" strokeOpacity={0.5} />
        <path d={vortexArm(rx, ry, Math.PI)} className="line line-crema" strokeOpacity={0.5} />
        <line x1={round1(bowl)} y1={0} x2={round1(0.12 * rx)} y2={0} className="line line-gold" strokeWidth={2.4} />
        <ellipse cx={round1(bowl)} cy={0} rx={3.4} ry={5.5} className="mat-spoon" />
      </g>
    </DiscLayer>
  );
}

export function SwirlVortexFx({ surface }: { readonly surface: Surface }) {
  const { rx, ry } = interpRing(surface.rings, surface.z);
  return (
    <DiscLayer z={surface.z} className="scene-top-only">
      <g className="scene-spin" style={cssVars({ '--spin': '1600ms' })} data-primitive="swirl-vortex">
        <path d={vortexArm(rx, ry, 0)} className="line line-crema" strokeOpacity={0.4} />
      </g>
    </DiscLayer>
  );
}
