# Design

## Context

- `ProceduralBrewScene` (`src/features/brewing/components/ProceduralBrewScene.tsx`) arma la escena en un `viewBox` de 160×168 con primitivas dibujadas de costado:
  - `VesselSilhouette`: paths fijos por `vesselType`.
  - `LiquidLevel` y `CoffeeBed`: recortados con las máscaras de `chamber-geometry.ts`.
  - `PourStream`: una curva que se balancea para la espiral.
  - `Agitator` y `Plunger`.
- La escena recibe `directive` y `progress`. El nivel de líquido ya sale de `progress`.
- Una fase que vierte y revuelve (AeroPress `infusion`) muestra primero el vertido y después la cuchara, a partir de `POUR_THEN_STIR_SPLIT = 0.6`.
- En la estación (C-17) la escena mide 140×150 px en mobile y 170×180 px en desktop, junto al dial. La vista cenital tiene que leerse a ese tamaño.
- La escena también se usa al previsualizar fases (flechas, swipe de C-17) y en `BrewPreviewVesselSvg`.
- Restricciones del proyecto:
  - Animaciones solo con `transform` y `opacity` (`RN-UX-04`).
  - Ningún re-render del árbol en cada tick del timer.
  - `prefers-reduced-motion` respetado.
  - Cero hex sueltos: los colores salen de `design-system/tokens.css`, revisión 6.

## Goals / Non-Goals

**Goals:**
- Que un mismo modelo de cafetera se vea de costado, desde arriba o en cualquier ángulo intermedio, para que el cambio de vista sea una rotación continua y no un corte.
- Que las 6 cafeteras compartan un mismo lenguaje visual (trazos, vidrio, líquidos), así ninguna queda desentonada.
- Mantener la regla `RN-UX-04` también durante la inclinación.

**Non-Goals:**
- 3D real con iluminación, sombras o perspectiva cónica. La proyección es ortográfica y alcanza.
- Cámara elegida por el usuario o rotación libre con el dedo.
- Cambiar el motor del temporizador, el cronograma o la tarjeta del paso.
- Datos nuevos de cámara en las recetas (ver D-01).

## Decisions

### D-01 La cámara se deduce de la directiva
`resolveSceneCamera(directive, phaseProgress)` es una función pura en `svg-primitives/scene-camera.ts` y devuelve `'side' | 'top'`:
- `top` si `pourStream === 'spiral'`, `agitator === 'vessel_swirl'` o `agitator === 'spoon_stir'`.
- Excepción: en una fase con vertido fijo o suave y un agitador (AeroPress `infusion`, V60 `pour2`), la cámara queda de costado mientras se vierte, para que se vea el llenado, y pasa arriba desde `POUR_THEN_STIR_SPLIT`.
  - La secuencia "primero verter, después agitar" se extiende de la cuchara al swirl.
  - Una fase con espiral y swirl (bloom de Chemex) queda arriba toda la fase: espiral hasta 0,6 y después swirl.
- `side` en cualquier otro caso, y siempre en `portafilter_espresso`.

*Alternativa descartada*: un campo `camera` en `SvgStageDirective`. Duplica información que la directiva ya tiene, obliga a editar las 19 recetas y suma un control al editor de recetas propias. Las recetas propias, además, heredan la cámara correcta sin hacer nada.

### D-02 Modelo de anillos con proyección ortográfica
Cada cafetera es una lista de piezas, en `src/features/brewing/scene/brewer-models.ts`, con datos puros sin React:
- **Anillos** `(z, rx, ry)`: la sección horizontal a cada altura. Si `rx ≠ ry`, la sección es ovalada. Así se modela la cuña de la Melitta, que termina en ranura, sin casos especiales.
- **Planos verticales**: asas y pico, como puntos `(x, z)` sobre el plano `y = 0`.
- **Bandas**: el collar de madera de la Chemex, como un tramo de anillos con relleno propio.
- **Cámaras**: el rango de alturas donde se acumulan el líquido y la cama (filtro, server, cámara de inmersión, taza).

La proyección para un ángulo de cámara `φ`, donde 0° es costado puro y 90° es cenital:

```
X = cx + x
Y = cy + y·sin φ − z·cos φ
```

La vista de "costado" usa `φ = 10°`, para que las superficies de líquido se lean como elipses finas. La vista cenital usa `φ = 90°`.

*Alternativas descartadas*:
- Three.js o WebGL: suma más de 150 KB al bundle de la PWA para una proyección que SVG resuelve.
- Dos dibujos por cafetera (costado y arriba) con fundido entre ellos: no existen los cuadros intermedios, así que el cambio vuelve a sentirse como un choque.

### D-03 Inclinación solo con transforms (capas)
En una proyección ortográfica, cada elemento del modelo se mueve con una transformación afín. Por eso la escena se arma en dos tipos de capa, y la cámara se mueve sin recalcular ningún `d`:

| Capa | Qué contiene | Coordenadas locales | Transform (CSS) |
|---|---|---|---|
| **Disco** (`.scene-disc`, con `--z`) | Superficies, bordes, bases, malla, gotas de impacto, granos, cuchara, vórtice, espiral guía | Plano horizontal `(x, y)` a altura `z` | `translate(100px, 100px + (zMid − z)·cos φ) scale(1, sin φ)` |
| **Perfil** (`.scene-profile`) | Siluetas, asas, cuerpos de líquido (sección vertical), chorros, pico de pava, gotas que caen, varillas | Plano vertical `(x, −z)` | `translate(100px, 100px + zMid·cos φ) scale(1, cos φ)` |

- Un volumen (líquido, cama, vidrio, banda) es la unión de su perfil y de un disco por anillo, más el disco superior en un tono más claro. Los rellenos son opacos. La transparencia del vidrio va con `opacity` en el grupo, así las uniones no se oscurecen.
- `sin φ` y `cos φ` viven en dos custom properties (`--cam-sin`, `--cam-cos`) del contenedor de la escena. Durante la inclinación, un `requestAnimationFrame` limitado a ~0,9 s las escribe con `element.style.setProperty`, sin re-render de React.
- El encuadre acompaña la inclinación: `.scene-zoom` escala con `kSide + (kTop − kSide)·sin² φ`, con `kSide` y `kTop` por modelo, para que desde arriba la cafetera llene la escena.
- Los trazos usan `vector-effect: non-scaling-stroke`, así no se aplastan con `scale(1, sin φ)`. Los puntos (granos, gotas, impacto) son subtrayectos de largo cero (`M x y h0`) con `stroke-linecap: round` y trazo que no escala: se ven redondos en cualquier ángulo.
- Lo que solo tiene sentido desde arriba (espiral guía, vórtice, cuchara) usa `opacity: calc((var(--cam-sin) − 0.35) · 1.6)`. Las siluetas laterales usan `opacity` en función de `--cam-cos`.
- El nivel de líquido y las posiciones que dependen del progreso de la fase (nivel, altura de granos, émbolo, posición de la espiral) se actualizan cuando cambia `progress`, a la frecuencia del tick y no por cuadro, con `transition: transform 100ms linear` donde hace falta suavizar.

*Alternativa descartada*: recalcular los `d` de los paths en cada cuadro (es lo que hace el mockup para simplificar). Funciona, pero rompe `RN-UX-04` y re-renderiza la escena durante 0,9 s.

### D-04 Transición entre fases
- La cámara se inclina cuando cambia la cámara resuelta (D-01): al cambiar de fase, al cruzar `POUR_THEN_STIR_SPLIT` o al previsualizar otra fase.
  - Duración ~900 ms con `cubic-bezier(0.65, 0, 0.35, 1)`.
  - Si llega otra fase en medio del giro, la inclinación sigue desde el ángulo actual.
- Mientras la cámara se mueve, el chorro baja a `opacity: 0.35` y las ondas de impacto se pausan.
- Con `prefers-reduced-motion` o `reducedMotion`, el ángulo cambia de golpe, sin fundido. Así se mantiene el comportamiento actual de la escena con movimiento reducido.

### D-05 Espiral atada al progreso
- La espiral es un grupo con `rotate(θ(p))` y, dentro, el punto de impacto con `translateX(ρ(p))`:
  - `θ` da 5 vueltas por fase.
  - `ρ` va del centro hacia el borde en la primera mitad de la fase y vuelve al centro en la segunda.
- Entre ticks del timer, una `transition: transform 100ms linear` suaviza el movimiento.
- En la vista cenital se ven el recorrido previsto (punteado `--accent-gold`) y un rastro corto del vertido reciente.
- De costado, el chorro vertical se mantiene. Se puede ver la escena de costado en una fase de espiral al previsualizarla con movimiento reducido.

### D-06 AeroPress invertida (aprobado 2026-12-08)
- La receta `aeropress-inverted` (clásica) ya existe en el catálogo, y sus textos ya dicen "colocá la tapa con filtro". No se crea una receta nueva.
- `SvgStageDirective` suma `vesselOrientation: 'upright' | 'inverted' | 'flipping'`, opcional. Si falta, vale `upright`, así las otras 18 recetas y las propias del usuario no cambian. La receta invertida marca `inverted` en `bloom_stir` y `fill_steep`, y `flipping` en `flip_plunge`.
- **Tapa con filtro**: en una fase `inverted` seguida de una `flipping`, la tapa baja y se coloca después de la ventana de vertido (entre 60 % y 75 % de la fase).
- **Volteo**: es una rotación de 180° en el plano de la pantalla, distinta de la inclinación de cámara (D-03).
  - Durante el primer 30 % de la fase `flipping`, el grupo de la AeroPress invertida rota con `rotate()` alrededor de un pivote elegido para que, a 180°, coincida con la AeroPress derecha (z = 74,25 del modelo). Mientras tanto aparece la taza.
  - Después sigue el prensado normal.
  - Con movimiento reducido, se ve directamente la orientación final.
- Durante el volteo la cámara se mantiene de costado.

### D-07 Agitadores desde arriba
- **Cuchara (`spoon_stir`)**:
  - Vista desde arriba es una cazoleta ovalada más un mango, apoyada sobre la superficie del líquido.
  - El grupo gira alrededor del centro (`rotate`, 1,4 s por vuelta).
  - Debajo, un vórtice de 2 brazos en espiral gira con el mismo período.
  - La cuchara solo se muestra con la cámara arriba (D-01 la pone arriba siempre que hay cuchara). Durante la inclinación aparece con la opacidad ligada a `--cam-sin`.
- **Swirl (`vessel_swirl`)**: el recipiente describe una órbita de ~5 px (`translate` en círculo) y la superficie muestra un brazo de vórtice suave.

### D-08 Un solo lenguaje visual para las 6 cafeteras
- Todas usan el mismo motor y los mismos estilos:
  - Silueta con trazo 1,4 en `--svg-vessel-stroke`.
  - Borde con trazo 1,6.
  - Vidrio en `--svg-vessel-glass`.
  - Cama en `--svg-coffee-bed` y líquido en `--svg-coffee-liquid`.
  - Agua en `--svg-water-stream`.
  - Collar y detalles cálidos en `--accent-primary`, y crema en `--svg-coffee-crema`.
- El espresso (portafiltro y taza) también pasa al motor, aunque nunca se incline, para que no quede como el único dibujo a mano.
- Los dos tonos de superficie (cama y líquido) salen de mezclar el token con `--svg-vessel-stroke` (`color-mix`), sin hex nuevos.

### D-09 Estado visual derivado de la secuencia de fases
`deriveSceneState(recipe, phaseIndex, progress)` es una función pura en `svg-primitives/scene-state.ts` que traduce la directiva y su contexto (fase anterior y siguiente) en el estado que dibuja la escena. No hay datos nuevos en las recetas.
- **Ventana de vertido**: en pour-over, y en inmersión con agitador, el chorro se ve solo en el primer 60 % de la fase (`POUR_WINDOW = POUR_THEN_STIR_SPLIT = 0.6`). El resto es espera, agitado o drenaje. En inmersión sin agitador (prensa francesa `pour`) y en espresso, el chorro dura toda la fase.
- **Agua sobre la cama en el filtro** (altura sobre la cama), con tres puntos por fase (inicio, pico y final):
  - Bloom: sube poco (≈5) y queda en ≈3.
  - Vertido seguido de otro vertido: sube a ≈16 en la ventana y baja a ≈3.
  - Último vertido antes del drenado: sube a ≈16 y queda en ≈15.
  - Drenado: baja de donde quedó hasta 0.
  - El inicio de cada fase es el final de la anterior, así el drenado empieza con el filtro lleno.
- **Goteo**: hay gotas de la salida del filtro (o de la tapa de la AeroPress al prensar) a la superficie de abajo mientras hay agua sobre la cama, mientras se vierte o durante el drenado.
- **Mezcla en inmersión** (`mix`):
  - `slurry`: vertido, revolver y reposo de la AeroPress.
  - `crust`: costra en la infusión de la prensa y en el reposo de la AeroPress invertida.
  - `press`: durante el prensado, debajo de la malla o del émbolo hay slurry y se forma una pastilla de molienda que crece hasta compactarse. Arriba de la malla queda café filtrado.
- **Armado**: en la AeroPress, al pasar de una fase sin émbolo a una con émbolo `up`, el émbolo baja y se coloca en el primer 20 % de la fase. En la invertida, la fase de reposo coloca la tapa con el papel en el primer 25 %.

*Alternativa descartada*: agregar estos estados a `SvgStageDirective` (`filterLevel`, `pourWindow`…). Se pueden deducir de la secuencia, y cargarlos a mano en 20 recetas, más las propias del usuario, abre la puerta a inconsistencias.

### D-10 Materiales: molienda, slurry y café filtrado
- Los tres materiales son lisos y se distinguen por luminosidad: molienda (la más oscura y opaca) < slurry < café filtrado. Todos salen de `color-mix` entre `--svg-coffee-bed`, `--svg-coffee-liquid`, `--bg-canvas` y `--svg-vessel-stroke`, y la superficie de cada uno es un tono más clara.
  - Molienda: `--svg-coffee-bed` oscurecida hacia `--bg-canvas`.
  - Slurry: mezcla de `--svg-coffee-liquid` y `--svg-coffee-bed`.
  - Café filtrado: `--svg-coffee-liquid`.
- Con cuchara o swirl, las vetas del remolino comunican el movimiento en la vista cenital.
- **Textura del slurry (a decidir en la revisión 3 del mockup)**:
  - **A. Liso + vetas**: sin textura adicional.
  - **B. Partículas** (revisión 4): granos chicos de molienda, ~70 % marrón oscuro, ~20 % `--svg-coffee-bed` y ~6 % un tono cálido. Su posición 3D es pseudoaleatoria dentro del slurry, con una semilla fija por grano para que no titilen. La cantidad es proporcional al volumen, hasta 180.
    - Al revolver o con swirl giran con el líquido, con velocidad angular que decrece con el radio en la cuchara y es pareja en el swirl, y oscilan un poco en altura.
    - Al verter derivan lento.
    - En reposo caen al fondo con velocidad propia de cada grano y se apilan en una capa fina.
    - Con costra se concentran arriba.
    - Al prensar se comprimen entre la pastilla y la malla (la cantidad sale del volumen total de la cámara).
    - Desde arriba, los granos más hondos se atenúan detrás del café.
    - En la implementación, cada anillo de granos es un `<g>` con `rotate()` dentro de la capa del disco (D-03), y la caída es `translate` en la capa de perfil.
- *Descartado*:
  - Patrón granulado (`<pattern>`): queda fijo a la pantalla y no acompaña el giro (revisión 2, rechazado por el usuario).
  - Rotar el patrón entero: gira como un disco rígido.
  - `feTurbulence` animado: caro en móviles y rompe `RN-UX-04`.

### D-11 Accesorios: filtro de papel, pico de pava y gotas
- **Filtro de papel**: cono al 95 % del radio del dripper, desde la cama hasta 3 unidades bajo el borde, con relleno `--svg-vessel-stroke` al 10 % y trazo fino.
- **Pico de pava**: trazo curvo en el origen del chorro que se mueve con el punto de impacto. En la espiral, el pico recorre la espiral.
- **Gotas**: 3 gotas por salida, que caen con aceleración (`translate` + `opacity` en la implementación).
- **Espresso**: en preinfusión (`gentle`) se ven gotas en lugar de dos chorros.

## Guía para nuevas cafeteras y recetas

Esta sección es la referencia para animar una cafetera o una receta nueva con el motor de escena de C-19. Resume qué se usa, dónde vive cada cosa y qué reglas respetar.

### Mapa del código

| Archivo | Qué hace | Tipo |
|---|---|---|
| `src/features/brewing/scene/projection.ts` | Ángulos de cámara, `Ring`, interpolación de anillos, secciones de perfil (`profilePath`), siluetas, encuadre | Puro (con tests) |
| `src/features/brewing/scene/brewer-models.ts` | Un modelo por `vesselType`: anillos, cámaras, accesorios y encuadre (`zMid`, `kSide`, `kTop`, `streamTop`) | Datos puros (con tests de invariantes) |
| `src/features/brewing/scene/scene-state.ts` | `deriveSceneState`: cámara por gesto, ventana de vertido, agua del filtro por secuencia, goteo, mezcla, émbolo, tapa y volteo | Puro (con tests) |
| `src/features/brewing/scene/layout.ts` | Alturas de cada parte móvil (jarra, cama, superficie, malla, sello, tapa, pastilla), superficie de impacto y espiral | Puro (con tests) |
| `src/features/brewing/scene/grains.ts` | Granos de la textura B: semillas, cantidad por volumen, altura por estado y período de giro | Puro (con tests) |
| `src/features/brewing/components/scene/SceneLayers.tsx` | Capas `DiscLayer` y `ProfileLayer`, `Volume`, `Shell`, `Outline`, `Dot`, `cssVars` | React |
| `src/features/brewing/components/scene/BrewerBodies.tsx` | Cuerpos por tipo: pour-over, prensa francesa, AeroPress (derecha e invertida), espresso | React |
| `src/features/brewing/components/scene/SceneEffects.tsx` | Granos, gotas, burbujas, chorro con pico y espiral, cuchara, remolino | React |
| `src/features/brewing/components/scene/useCameraTilt.ts` | Tween de ~0,9 s que escribe `--cam-sin` y `--cam-cos` sin re-render | React hook |
| `src/features/brewing/components/scene/brew-scene.css` | Transforms de capas, materiales (tokens), animaciones y movimiento reducido | CSS |
| `src/features/brewing/components/ProceduralBrewScene.tsx` | Arma todo y expone los `data-*` | React |

### Cómo funciona una animación

1. **Estado**: `deriveSceneState({ directive, progress, phases, phaseIndex })` decide qué se ve ahora (chorro activo, agitador activo, cámara, agua del filtro, mezcla, émbolo, tapa, volteo). No hay datos visuales extra en las recetas.
2. **Alturas**: `layoutFor(model, state)` convierte ese estado en alturas `z` del modelo.
3. **Dibujo**: cada pieza es una **capa disco** (plano horizontal a altura `z`) o una **capa perfil** (plano vertical). Un volumen es la unión de su sección vertical y un disco por anillo.
4. **Cámara**: el CSS transforma cada capa con `--cam-sin` y `--cam-cos` (tabla de D-03). Cambiar de cámara mueve dos variables, no la geometría.
5. **Movimiento continuo** (granos, remolino, cuchara, gotas, ondas, burbujas, órbita): `@keyframes` de `transform` y `opacity` en `brew-scene.css`, apagados con `data-reduced-motion="true"` y `prefers-reduced-motion`.
6. **Progreso**: lo que depende del `progress` de la fase (nivel, granos que caen, émbolo, espiral) se recalcula cuando cambia `progress` (tick del timer), con `transition: transform 120ms linear` para suavizar.

### Agregar una cafetera nueva

1. **Schema**: sumá el valor a `vesselType` en `SvgStageDirectiveSchema` (`src/domain/schemas/brewing.schema.ts`).
2. **Modelo** en `brewer-models.ts`:
   - Describí cada pieza como anillos `[z, rx, ry]` de abajo hacia arriba. `rx` es el ancho y `ry` la profundidad; si difieren, la sección es ovalada (como la cuña de la Melitta).
   - Definí las cámaras (rango `z` donde se acumula líquido) y, si es de goteo, `bedBottom`, `bedHeight` y `outletZ`.
   - Asas, pico o varillas son `PlanePoints` sobre el plano vertical.
   - Encuadre: `streamTop · kSide ≤ 200` y `radio máximo · kTop ≤ 100`. Los tests de `brewer-models.test.ts` lo verifican: si falla, bajá `kSide` o `kTop`.
   - Si el modelo encaja en uno de los tipos existentes (`pour-over`, `french-press`, `aeropress`, `espresso`), reusalo. Si no, agregá un `kind` nuevo a la unión `BrewerModel`, su rama en `layoutFor` y `surfaceFor`, y su componente en `BrewerBodies.tsx`.
3. **Cuerpo**: dibujalo con `Shell` (vidrio), `Volume` (contenidos), `Outline` (siluetas y borde), `Plane` (asas) y `RingDisc` (bases, mallas, tapas). Para los contenidos usá los materiales `mat-grounds`, `mat-slurry` + `GrainField` y `mat-brew`.
4. **Tests**: agregá el `vesselType` a las listas de `brewer-models.test.ts` y `procedural-brew-scene.test.tsx`.
5. **Mockup**: es un cambio visual, así que pasa por el gate `system-and-mockups`. El mockup de C-19 (`mockups/scene.html`, `scene-engine.js`) sirve de banco de pruebas: sumá el modelo ahí primero.

### Agregar una receta

- No hace falta tocar la escena: cada fase lleva su `svgDirective` y la escena deduce todo.
- Elegí `pourStream` según el gesto real. `spiral` pone la cámara arriba toda la fase. `steady` y `gentle` la dejan de costado mientras vierten.
- Elegí `agitator` según el gesto. `spoon_stir` y `vessel_swirl` ponen la cámara arriba. Si la fase también vierte, primero vierte (60 % de la fase) y después agita.
- `liquidFillStartRatio` y `liquidFillEndRatio` son el nivel de la jarra (pour-over), de la cámara (inmersión) o de la taza (espresso). En pour-over, que sean contiguos y terminen en 1.
- `coffeeBedTurbulence`: `bubbling_bloom` muestra burbujas (y costra en la prensa francesa), `active_slurry` muestra slurry, `settled` y `calm` dejan que la molienda caiga en reposo.
- `plungerState`: `up` coloca el émbolo (en la AeroPress baja en el primer 20 % si la fase anterior no tenía émbolo), `pressing` lo baja con el progreso y compacta la molienda.
- `vesselOrientation` (opcional): `inverted` en las fases con la AeroPress invertida y `flipping` en la de volteo. La tapa con filtro baja sola en la última fase `inverted` antes del volteo.
- El agua sobre la cama del filtro se calcula sola con la secuencia: un vertido seguido de otro drena casi todo, y el último vertido deja el filtro lleno para el drenado.

### Agregar un gesto nuevo

1. Sumá el valor al enum correspondiente del schema (por ejemplo, un nuevo `agitator`).
2. Decidí su cámara en `resolveSceneCamera`: arriba si el gesto es horizontal, de costado si importa el nivel.
3. Si mueve el líquido, definí cómo gira la molienda en `grainPeriodMs` y cómo se reparte en `grainHeight`.
4. Dibujalo en `SceneEffects.tsx` sobre una capa disco (si vive en la superficie) o perfil (si es vertical). Usá `.scene-top-only` si solo tiene sentido desde arriba.
5. Animalo con `@keyframes` de `transform` y `opacity` en `brew-scene.css` y agregalo a los selectores de movimiento reducido.

### Reglas que no se rompen

- Solo `transform` y `opacity` animan. La cámara nunca re-renderiza React: la mueve `useCameraTilt`.
- Colores solo desde tokens (`--svg-*`, `--accent-*`, `--bg-*`) en `brew-scene.css`, nunca hex en componentes.
- Trazos con `vector-effect: non-scaling-stroke` (ya aplicado a todo `.brew-scene svg *`). Los puntos son subtrayectos de largo cero con borde redondeado (`Dot`), para que no se aplasten con la cámara.
- La textura de un material no puede ser un patrón fijo a la pantalla: si tiene que moverse con el líquido, va en el espacio del modelo (como los granos).
- `prefers-reduced-motion` y `reducedMotion`: sin animaciones continuas y cambio de cámara inmediato.
- Constantes que se pueden ajustar sin tocar specs: `POUR_WINDOW`, `FLIP_PORTION`, `PLUNGER_INSERT_PORTION`, `CAP_WINDOW` e `IDLE_PREVIEW_PROGRESS` (en `scene-state.ts`), `MAX_FILTER_WATER` (en `brewer-models.ts`), `MAX_GRAINS` y la densidad de granos (en `grains.ts`) y `CAMERA_TILT_MS` (en `useCameraTilt.ts`).

### Ajustes posteriores (2026-12-08, pedidos por el usuario)
- **Análisis de recetas contra animaciones (2026-12-08)**: la escena solo usa la directiva y las fases vecinas, con un reparto fijo de 60 % / 40 %. Ignora el `type` del paso, los gramos y la duración. Los arreglos mínimos de esa revisión:
  - Pasos de solo revolver o girar después del último vertido (Chemex de Hoffmann, Rao) conservan el agua del filtro (bajan 2 unidades), así el drenado empieza lleno. Antes cualquier paso sin vertido drenaba hasta 0.
  - El creador de recetas anima la preinfusión de espresso como primeras gotas (`gentle`).
  - Fuera de la escena: si solo el agua está fuera de rango, el aviso nombra el límite de agua. Antes mostraba el texto de la dosis ("Dosis superior a 30 g" con 15 g en la AeroPress de Hoffmann).
  - La línea de tiempo de gestos por paso queda para otro change.
- **Avance a saltos y desenfoque**: el timer publica el progreso como mucho una vez por segundo o cada 1 % de la fase. En fases largas (infusión de 3:30 en la prensa), eso eran saltos de ~2 s, y cada salto disparaba una transición de `transform` de 120 ms que Chrome dibuja como imagen, borrosa un instante.
  - `useLiveSceneProgress` muestrea el motor monotónico (`timer.sample()`) en su propio loop de `requestAnimationFrame`, limitado a 125 ms y con pasos mínimos de 0,002.
  - Solo re-renderiza `LiveBrewScene`, nunca el árbol del timer (`RN-UX-04`). Ignora lecturas de la fase siguiente hasta que el padre cambia de fase.
  - Se quitaron las transiciones de `transform` de `.scene-grain-layer` y `.scene-stream`.
  - Con movimiento reducido, en pausa y en reposo usa el progreso publicado.
- **Pausa**: al pausar o terminar, `ProceduralBrewScene` recibe `paused` y el contenedor expone `data-paused="true"`. El CSS pone `animation-play-state: paused` en todas las animaciones continuas: quedan quietas donde están y siguen desde ahí al reanudar. No se usa `animation: none`, que las devolvería al inicio. La reposición previa en reposo sigue animada.
- **Tazas del rendimiento (C-17 D-03)**: las tres tazas usan la misma silueta con el `viewBox` recortado y alturas de 12, 14 y 17 px. Antes, la chica era un dibujo más chico dentro del mismo cuadro y se veía diminuta. Las cifras pasan de `font-bold` a peso normal.
- **Foto de molienda gruesa**: la de Alorin tiene mucha cascarilla clara y se lee como yerba. Retocarla (recorte o limpieza) no alcanzó.
  - El usuario aprobó reemplazarla por [la foto de Michael Burrows en Pexels](https://www.pexels.com/photo/ground-coffee-in-cup-with-paper-filter-7125650/) (Pexels License).
  - Descarga de 1200×1800, recorte 900×600 de la zona nítida y salida a 600×400 (92 KB, con el ajuste de tono) en `public/images/grind/coarse.jpg` y `design-system/assets/photos/grind-coarse.jpg`. El crédito de la tarjeta pasa a "Foto: Michael Burrows, Pexels License".
  - Es un asset compartido, así que el design system sube a la revisión 8 (`README.md`, `brand.md`, `.active-orchestrator-state.json`).
  - Mockups afectados: el de la estación de C-17 (archivado) cargaba las fotos de Alorin desde Wikimedia, así que no cambia. Ningún mockup de C-19 usa la foto.
  - La foto original era mucho más oscura que las otras tres. El usuario descartó usar la de Alorin con menos zoom: el recorte ya cubre casi todo el café del tazón y la cascarilla se sigue viendo. Se comparó en la tarjeta con dos ajustes de tono (`mockups/verify/c19-fix-grind-coarse-tone-options.png`) y el usuario eligió el más cálido: sombras levantadas (gamma 0,62) y ganancia R 1,35 / G 1,02 / B 0,55, hacia el marrón de la serie de Alorin. La licencia de Pexels permite modificarla.

## Risks / Trade-offs

- **La vista de costado se ve más geométrica que el dibujo aprobado.** → La galería de consistencia del mockup compara las 6 de costado. Las proporciones se calibran contra las siluetas actuales antes de aprobar.
- **La vista cenital a 140 px puede leerse como "un círculo marrón".** → El recorrido punteado, el rastro y la cuchara usan trazos de al menos 1,6 px a ese tamaño. El mockup muestra la escena a tamaño real dentro de la estación.
- **Una receta con muchas fases de espiral o swirl alternadas puede marear** (V60 de Hoffmann: bloom con espiral y pulsos fijos). → Si dos cambios de cámara quedan a menos de 8 s, se mantiene la cámara de la fase anterior. Es una regla dentro de `resolveSceneCamera` y no cambia los datos.
- **Las capas con transforms (D-03) son más difíciles de leer que un path calculado.** → La matemática de proyección vive en funciones puras con tests (`projectRing`, `profileTransform`). Cada capa documenta qué transform recibe.
- **`color-mix` en navegadores viejos.** → Ya hay soporte amplio en los navegadores objetivo de la PWA. Si falta, el tono cae al token base.

## Migration Plan

- Las primitivas nuevas reemplazan a las actuales detrás de la misma API de `ProceduralBrewScene` (`directive`, `progress`, `reducedMotion`). `BrewTimer` y `BrewPreviewVesselSvg` no cambian.
- Los atributos `data-*` de la escena se mantienen: `data-vessel`, `data-pour-stream`, `data-agitator`, `data-plunger-state`, `data-liquid-level`, `data-turbulence`. Se agrega `data-camera`.
- Rollback: revertir el change. No hay datos persistidos que migrar: `vesselOrientation` es opcional, así que una receta propia exportada con la versión nueva sigue importando en la anterior (Zod descarta la clave desconocida).

## Open Questions

- **Inclinar antes del cambio de fase**: arrancar ~0,8 s antes del final, para que la vista esté lista cuando empieza el paso, o al cambiar de fase (lo que muestra el mockup). Se puede ajustar después sin tocar specs ni tareas.
- **Ventana de vertido fija o calculada**: 60 % fijo (mockup) o calculada con el agua de la fase y un caudal de referencia (~5 ml/s). Es un ajuste de una constante dentro de D-09.

## UI Mockups

- **Design system revision**: 6 (`design-system/README.md`, `Approval: approved`; `visual_design.mode: system-and-mockups`).
- **Decision**: yes (2026-12-08)
- **Mockups**: `openspec/changes/c-19-brew-scene-camera-tilt/mockups/scene.html`, interactivo, + `mockups/README.md`.
  - Bocetos previos en el chat (2026-12-08): comparación de vistas lateral, cenital y 3/4; transición "inclinar cámara" vs. "corte directo" (el usuario eligió inclinar); modelo de anillos para V60, Chemex y Melitta.
  - Decisiones del usuario en esa exploración:
    - Espiral y gestos horizontales desde arriba.
    - Vertido fijo de costado, para ver el llenado.
    - Transición inclinando la cámara.
- **Revisión 2 (2026-12-08, pedida por el usuario)**:
  - Entre vertidos el filtro drena y se vuelve a llenar.
  - El drenado empieza con el filtro lleno y baja mientras se llena la jarra.
  - La AeroPress invertida muestra la tapa con el filtro colocándose antes del volteo.
  - El prensado de la prensa francesa empuja la molienda suspendida hacia el fondo.
  - La molienda pasa a ser opaca y granulada, distinta del líquido.
  - Además, por auditoría: filtro de papel, goteo al server, pico de pava, colocación del émbolo de la AeroPress, pastilla de molienda al prensar y gotas en la preinfusión del espresso (D-09 a D-11).
- **Revisión 3 (2026-12-08, pedida por el usuario)**:
  - Se quita el patrón granulado, porque quedaba estático al girar el líquido.
  - Los materiales pasan a ser lisos.
  - Se agrega la sección "Textura: A vs B en cada cafetera" y un selector de textura en la estación, para elegir entre A (liso + vetas) y B (partículas que se mueven con el líquido).
  - Capturas: `c19-ab-{phase,top,side}-desktop-1440x900.png` y `c19-ab-phase-mobile-390x844.png`.
- **Revisión 4 (2026-12-08, pedida por el usuario)**: en B, las partículas eran pocas, grandes y formaban una hélice en reposo, porque altura y ángulo crecían en secuencia. Pasan a granos chicos, en posiciones al azar, mayormente marrón oscuro, distribuidos según el estado: esparcidos al mezclar, cayendo al fondo en reposo, cargados arriba con costra y comprimidos al prensar. Capturas: `c19-b-*-mobile-390x844.png`, `c19-b-particles-sheet.png` y `c19-ab-*` re-renderizadas.
- **Approval**: approved (2026-12-08, by user — revisión 4: cámara por gesto con inclinación, materiales lisos, textura B de partículas y AeroPress invertida con tapa y volteo)
- **Preview**: rendered (2026-12-08, revisión 2, `mockups/previews/`: 15 capturas a 390×844 y 2 a 1440×900, con Chromium de Playwright; sin errores de consola ni scroll horizontal)
- **Visual verify**: passed (2026-12-08). App real en `localhost:5176` (dev server propio; 5173 lo usaba otra sesión). Capturas en `mockups/verify/`, 0 errores de consola y 0 requests fallidos.
  - 390×844 y 1440×900: V60 en bloom desde arriba con la espiral guiada, primer vertido de costado con pico de pava, filtro y goteo, y drenado.
  - Escenas: AeroPress en reposo (émbolo colocado, molienda cayendo) y prensado (pastilla y taza llenándose); AeroPress invertida en el llenado (invertida, vertiendo) y en el volteo ya prensando; prensa francesa con costra, rompiendo la costra (cuchara desde arriba) y prensando; Chemex en bloom desde arriba; Melitta vertiendo; espresso con dos chorros y crema.
  - En vivo (V60, temporizador corriendo): al pasar del bloom al primer vertido, `data-tilting` fue `true` mientras `--cam-sin` bajaba de 1 a 0,17 con valores intermedios, y volvió a `false`.
  - Ajustes durante la verificación: encuadre del espresso (`kSide` y `kTop` 1,2) y de la AeroPress invertida (`streamTop` 140), para que el mango del portafiltro y el pico de la pava no se corten.
  - **No verificado**: el cuadro exacto a mitad de la inclinación en un teléfono real (solo se probó en Chromium headless y con timers falsos en jsdom).
