import type {
  AeroPressModel,
  EspressoModel,
  FrenchPressModel,
  PlanePoints,
  PourOverModel,
} from '../../scene/brewer-models';
import type { AeroPressLayout, EspressoLayout, FrenchPressLayout, PourOverLayout } from '../../scene/layout';
import { interpRing, planePath, round1, scaleRings, type Ring } from '../../scene/projection';
import type { SceneState } from '../../scene/scene-state';
import { DiscLayer, Outline, ProfileLayer, RingDisc, Shell, Volume } from './SceneLayers';
import { Drips, GrainField } from './SceneEffects';

/** C-19 brewer bodies: glass, paper, grounds, slurry, brewed coffee and mechanical parts. */

function Plane({ points, className = 'line line-handle' }: { readonly points: PlanePoints; readonly className?: string }) {
  return (
    <ProfileLayer>
      <path d={planePath(points)} className={className} />
    </ProfileLayer>
  );
}

function Grounds({ rings, z0, z1 }: { readonly rings: readonly Ring[]; readonly z0: number; readonly z1: number }) {
  return <Volume rings={rings} z0={z0} z1={z1} fill="mat-grounds" topFill="mat-grounds-top" />;
}

function Brew({ rings, z0, z1 }: { readonly rings: readonly Ring[]; readonly z0: number; readonly z1: number }) {
  return <Volume rings={rings} z0={z0} z1={z1} fill="mat-brew" topFill="mat-brew-top" />;
}

function Slurry({
  rings,
  z0,
  z1,
  state,
  fullSpan,
}: {
  readonly rings: readonly Ring[];
  readonly z0: number;
  readonly z1: number;
  readonly state: SceneState;
  readonly fullSpan?: number;
}) {
  if (!(z1 - z0 > 0.3)) return null;
  return (
    <g data-primitive="slurry">
      <Volume rings={rings} z0={z0} z1={z1} fill="mat-slurry" topFill="mat-slurry-top" />
      <GrainField rings={rings} z0={z0} z1={z1} state={state} fullSpan={fullSpan} />
    </g>
  );
}

/** Immersion chamber contents by mix state (slurry, crust, press, brew). */
function ImmersionContents({
  rings,
  z0,
  liquidZ,
  separatorZ,
  puckZ,
  state,
}: {
  readonly rings: readonly Ring[];
  readonly z0: number;
  readonly liquidZ: number;
  /** Mesh or plunger seal: slurry below, brewed coffee above while pressing. */
  readonly separatorZ: number;
  readonly puckZ: number;
  readonly state: SceneState;
}) {
  if (!(liquidZ - z0 > 0.3)) return null;
  if (state.mix === 'press') {
    const slurryTop = Math.max(puckZ, Math.min(separatorZ, liquidZ));
    return (
      <g data-mix="press">
        <Grounds rings={rings} z0={z0} z1={Math.max(puckZ, z0 + 0.5)} />
        <Slurry rings={rings} z0={puckZ} z1={slurryTop} state={state} fullSpan={liquidZ - z0} />
        {liquidZ > slurryTop + 0.3 ? <Brew rings={rings} z0={slurryTop} z1={liquidZ} /> : null}
      </g>
    );
  }
  if (state.mix === 'crust') {
    const crust = Math.max(z0, liquidZ - 7);
    return (
      <g data-mix="crust">
        <Slurry rings={rings} z0={z0} z1={crust} state={state} />
        <Grounds rings={rings} z0={crust} z1={liquidZ} />
      </g>
    );
  }
  if (state.mix === 'brew') return <Brew rings={rings} z0={z0} z1={liquidZ} />;
  return (
    <g data-mix="slurry">
      <Slurry rings={rings} z0={z0} z1={liquidZ} state={state} />
    </g>
  );
}

function PaperFilter({ rings, z0, z1 }: { readonly rings: readonly Ring[]; readonly z0: number; readonly z1: number }) {
  const paper = scaleRings(rings, 0.95, z0, z1);
  return (
    <g data-primitive="paper-filter">
      <Shell rings={paper} opacity={0.1} />
      <Outline rings={paper} base={false} rimClass="line line-soft" />
    </g>
  );
}

function Ribs({ rings, count }: { readonly rings: readonly Ring[]; readonly count: number }) {
  if (count === 0) return null;
  const bottom = rings[0]!;
  const top = rings[rings.length - 1]!;
  const offsets = Array.from({ length: count }, (_, index) => (index + 1) / (count + 1) - 0.5);
  return (
    <ProfileLayer className="scene-side-fade">
      {offsets.map((offset) => (
        <line
          key={offset}
          x1={round1(offset * 2 * top[1] * 0.8)}
          y1={-top[0]}
          x2={round1(offset * 2 * bottom[1] * 0.8)}
          y2={-bottom[0]}
          className="line line-soft"
        />
      ))}
    </ProfileLayer>
  );
}

export function PourOverBody({
  model,
  layout,
  state,
}: {
  readonly model: PourOverModel;
  readonly layout: PourOverLayout;
  readonly state: SceneState;
}) {
  const { dripper, server } = model;
  const rim = dripper.rings[dripper.rings.length - 1]![0];
  const drips = state.drip ? <Drips fromZ={dripper.outletZ - 1} toZ={layout.serverZ + 1} /> : null;
  const filterContents = (
    <>
      <PaperFilter rings={dripper.rings} z0={dripper.bedBottom - 2} z1={rim - 3} />
      <Grounds rings={dripper.rings} z0={dripper.bedBottom} z1={layout.bedTop} />
      {state.filterLevel > 0.3 ? (
        <Slurry rings={dripper.rings} z0={layout.bedTop} z1={layout.surfaceZ} state={state} />
      ) : null}
    </>
  );

  if (model.single) {
    return (
      <g data-primitive="vessel">
        <Shell rings={dripper.rings} />
        <Brew rings={server.rings} z0={server.chamber[0]} z1={layout.serverZ} />
        {drips}
        {dripper.band ? (
          <Volume rings={dripper.rings} z0={dripper.band[0]} z1={dripper.band[1]} fill="mat-wood" topFill="mat-wood-top" />
        ) : null}
        {filterContents}
        {dripper.tie ? <Plane points={dripper.tie} className="line line-gold" /> : null}
        <Outline rings={dripper.rings} />
      </g>
    );
  }

  return (
    <g data-primitive="vessel">
      {server.handle ? <Plane points={server.handle} /> : null}
      <Shell rings={server.rings} />
      <Brew rings={server.rings} z0={server.chamber[0]} z1={layout.serverZ} />
      {drips}
      <Outline rings={server.rings} />
      {dripper.plate ? (
        <DiscLayer z={dripper.plate[0]}>
          <ellipse cx={0} cy={0} rx={dripper.plate[1]} ry={dripper.plate[2]} className="mat-dark line line-soft" />
        </DiscLayer>
      ) : null}
      {dripper.handle ? <Plane points={dripper.handle} /> : null}
      <Shell rings={dripper.rings} />
      <Ribs rings={dripper.rings} count={dripper.ribs} />
      {filterContents}
      <Outline rings={dripper.rings} />
    </g>
  );
}

export function FrenchPressBody({
  model,
  layout,
  state,
}: {
  readonly model: FrenchPressModel;
  readonly layout: FrenchPressLayout;
  readonly state: SceneState;
}) {
  return (
    <g data-primitive="vessel">
      <Plane points={model.handle} />
      <Shell rings={model.body} />
      <ImmersionContents
        rings={model.body}
        z0={model.chamber[0]}
        liquidZ={layout.liquidZ}
        separatorZ={layout.meshZ}
        puckZ={layout.puckZ}
        state={state}
      />
      {layout.lid ? (
        <g data-primitive="plunger" data-plunger="french-press">
          <DiscLayer z={layout.meshZ}>
            <ellipse cx={0} cy={0} rx={model.mesh.radius} ry={model.mesh.radius} className="line line-gold" strokeDasharray="2 1.6" />
          </DiscLayer>
          <ProfileLayer>
            <line x1={0} y1={round1(-layout.meshZ)} x2={0} y2={-model.rodTop} className="line" />
          </ProfileLayer>
        </g>
      ) : null}
      <Outline rings={model.body} />
      {layout.lid ? (
        <>
          <Shell rings={model.lid} fill="mat-dark" opacity={1} />
          <Outline rings={model.lid} />
          <Shell rings={model.knob} fill="mat-dark" opacity={1} />
          <Outline rings={model.knob} />
        </>
      ) : null}
    </g>
  );
}

export function AeroCup({ model, cupZ, opacity = 1 }: { readonly model: AeroPressModel; readonly cupZ: number; readonly opacity?: number }) {
  return (
    <g opacity={opacity} data-primitive="cup">
      <Plane points={model.cup.handle} />
      <Shell rings={model.cup.rings} />
      <Brew rings={model.cup.rings} z0={model.cup.chamber[0]} z1={cupZ} />
      <Outline rings={model.cup.rings} />
    </g>
  );
}

function AeroCap({ z, opacity, paperBelow }: { readonly z: number; readonly opacity: number; readonly paperBelow: boolean }) {
  const rings: readonly Ring[] = [
    [z, 23, 23],
    [z + 5, 23, 23],
  ];
  return (
    <g opacity={opacity} data-primitive="cap">
      <RingDisc ring={[paperBelow ? z + 5 : z, 21, 21]} className="mat-paper" />
      <Volume rings={rings} z0={z} z1={z + 5} fill="mat-dark" />
      <Outline rings={rings} rimClass="line" />
    </g>
  );
}

export function AeroPressBody({
  model,
  layout,
  state,
}: {
  readonly model: AeroPressModel;
  readonly layout: AeroPressLayout;
  readonly state: SceneState;
}) {
  if (layout.inverted) return <AeroPressInvertedBody model={model} layout={layout} state={state} />;
  const { plunger } = model;
  const plungerRings: readonly Ring[] = [
    [layout.sealZ, plunger.radius, plunger.radius],
    [layout.sealZ + plunger.length, plunger.radius, plunger.radius],
  ];
  return (
    <g data-primitive="vessel">
      <AeroCup model={model} cupZ={layout.cupZ} />
      {state.drip ? <Drips fromZ={model.cap[0]![0]} toZ={layout.cupZ + 1} /> : null}
      <AeroCap z={model.cap[0]![0]} opacity={1} paperBelow={false} />
      <Shell rings={model.chamberRings} />
      <ImmersionContents
        rings={model.chamberRings}
        z0={model.chamber[0]}
        liquidZ={layout.liquidZ}
        separatorZ={layout.sealZ}
        puckZ={layout.puckZ}
        state={state}
      />
      <Outline rings={model.chamberRings} rim={false} />
      <RingDisc ring={[model.flange.z, model.flange.r, model.flange.r]} className="line line-rim" />
      {state.plunger !== 'none' ? (
        <g
          data-primitive="plunger"
          data-plunger="aeropress"
          opacity={state.plunger === 'up' ? Math.min(1, state.plungerInsert * 1.4) : 1}
        >
          <Shell rings={plungerRings} fill="mat-dark" opacity={0.7} />
          <Volume
            rings={plungerRings}
            z0={layout.sealZ}
            z1={layout.sealZ + 4}
            fill="mat-dark"
          />
          <Outline rings={plungerRings} rim={false} />
          <RingDisc
            ring={[layout.sealZ + plunger.length, plunger.flangeR, plunger.flangeR]}
            className="mat-dark line"
          />
        </g>
      ) : null}
    </g>
  );
}

function AeroPressInvertedBody({
  model,
  layout,
  state,
}: {
  readonly model: AeroPressModel;
  readonly layout: AeroPressLayout;
  readonly state: SceneState;
}) {
  const inv = model.inverted;
  return (
    <g data-primitive="vessel" data-inverted="true">
      <RingDisc ring={[0, model.plunger.flangeR, model.plunger.flangeR]} className="mat-dark line" />
      <Shell rings={inv.plungerRings} fill="mat-dark" opacity={0.7} />
      <Outline rings={inv.plungerRings} rim={false} />
      <RingDisc ring={[inv.flangeZ, model.flange.r, model.flange.r]} className="line line-rim" />
      <Shell rings={inv.chamberRings} />
      <Volume rings={inv.chamberRings} z0={inv.seal[0]} z1={inv.seal[1]} fill="mat-dark" />
      <ImmersionContents
        rings={inv.chamberRings}
        z0={inv.liquid[0]}
        liquidZ={layout.liquidZ}
        separatorZ={layout.liquidZ}
        puckZ={inv.liquid[0]}
        state={state}
      />
      <Outline rings={inv.chamberRings} />
      {layout.capZ !== null ? (
        <AeroCap
          z={layout.capZ}
          opacity={Math.min(1, (state.capProgress ?? 0) * 1.5)}
          paperBelow
        />
      ) : null}
    </g>
  );
}

export function EspressoBody({
  model,
  layout,
  state,
}: {
  readonly model: EspressoModel;
  readonly layout: EspressoLayout;
  readonly state: SceneState;
}) {
  const { spouts } = model;
  const crema = interpRing(model.cup.rings, layout.cupZ);
  return (
    <g data-primitive="vessel">
      <Plane points={model.cup.handle} />
      <Shell rings={model.cup.rings} />
      <Brew rings={model.cup.rings} z0={model.cup.chamber[0]} z1={layout.cupZ} />
      {state.level > 0.1 ? (
        <RingDisc ring={[layout.cupZ, crema.rx, crema.ry]} className="mat-crema" />
      ) : null}
      <Outline rings={model.cup.rings} />
      {state.pour === 'steady' ? (
        <ProfileLayer>
          <g data-primitive="pour-stream" data-pour-stream="steady">
            {[-spouts.x, spouts.x].map((x) => (
              <line key={x} x1={x} y1={-spouts.bottom} x2={x} y2={round1(-layout.cupZ)} className="line line-crema" strokeWidth={2.2} />
            ))}
          </g>
        </ProfileLayer>
      ) : null}
      {state.pour === 'gentle'
        ? [-spouts.x, spouts.x].map((x) => (
            <Drips key={x} x={x} fromZ={spouts.bottom} toZ={layout.cupZ} className="dot-crema" />
          ))
        : null}
      {[-spouts.x, spouts.x].map((x) => (
        <Plane key={x} points={[[x, spouts.top], [x, spouts.bottom]]} className="line line-gold" />
      ))}
      <Shell rings={model.basket} fill="mat-dark" opacity={1} />
      <Outline rings={model.basket} />
      <Plane points={model.portafilterHandle} className="line line-wood" />
      <Shell rings={model.groupHead} fill="mat-dark" opacity={1} />
      <Outline rings={model.groupHead} />
    </g>
  );
}
