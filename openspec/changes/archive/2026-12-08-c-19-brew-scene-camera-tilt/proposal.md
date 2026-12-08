# Proposal

## Why

La escena de preparación (`ProceduralBrewScene`) dibuja todos los pasos de costado. Los gestos horizontales no se entienden así:
- El vertido en espiral se ve como una línea que se balancea de izquierda a derecha, sin mostrar el círculo que el usuario tiene que trazar con la pava.
- Revolver con cuchara o girar el dripper (swirl) tampoco se leen bien de costado.

El usuario eligió mostrar esos pasos desde arriba (vista cenital). El cambio de vista entre pasos no puede ser un corte brusco: la cámara se inclina de forma continua, y en el camino aparece una vista 3/4.

## What Changes

- **Cámara por gesto**: la escena elige la vista a partir de la directiva de cada fase, sin datos nuevos en las recetas.
  - **Arriba (cenital)**: vertido en espiral (`pourStream: spiral`), revolver con cuchara (`spoon_stir`) y girar el recipiente (`vessel_swirl`).
  - **Costado (~10°)**: vertido fijo o suave, bloom sin espiral, reposo, prensado del émbolo y drenado, porque ahí importa ver el llenado.
  - **Espresso**: siempre de costado.
- **Transición "inclinar cámara"**:
  - Al cambiar de fase con cambio de vista, la cámara rota ~0,9 s con aceleración suave (ease-in-out) entre costado y arriba.
  - Durante el giro, el chorro se atenúa para que se mueva una sola cosa a la vez.
  - Con `prefers-reduced-motion` el cambio es un corte directo, sin rotación.
- **Modelo de cafetera por anillos** (**BREAKING**, interno de la escena):
  - Cada cafetera (dripper, server, cámara, jarra) se describe como perfiles por altura, con radio X/Y por anillo, más detalles planos (asas) y bandas (collar de madera de la Chemex).
  - La misma geometría se proyecta desde cualquier ángulo de cámara. Reemplaza los paths de perfil fijo de `VesselSilhouette`, `CoffeeBed`, `LiquidLevel` y las máscaras de `chamber-geometry`.
  - La vista de costado se recalibra para mantener el estilo aprobado: trazos, tokens y proporciones.
  - El portafiltro y la taza de espresso se modelan con el mismo motor para que el estilo sea consistente, aunque no se inclinen.
- **Vista cenital de los agitadores**:
  - Cuchara vista desde arriba: cazoleta y mango, recorriendo un círculo, con un vórtice en espiral en la superficie.
  - Swirl: el recipiente describe una órbita pequeña y el líquido gira.
- **Ciclo real del agua en pour-over**:
  - Cada vertido ocupa la primera parte de la fase. Después el chorro se corta y el agua del filtro baja hasta casi la cama, antes del vertido siguiente.
  - El último vertido deja el filtro lleno, y el drenado lo vacía mientras se llena la jarra.
  - Gotas caen de la salida del filtro a la jarra mientras hay agua drenando.
  - Se ve el filtro de papel dentro del vidrio, y el pico de la pava acompaña al chorro (también en la espiral).
- **Materiales distinguibles**: la molienda es opaca y granulada, la mezcla de molienda y agua (slurry) es oscura con partículas, y el café filtrado es liso. Hoy los tres se ven como el mismo líquido.
- **Pasos de armado visibles**:
  - AeroPress: el émbolo baja y se coloca al empezar el reposo.
  - AeroPress invertida: la tapa con el papel baja y se coloca antes de voltear.
  - Prensado (prensa francesa y AeroPress): la malla o el émbolo empuja la molienda suspendida hasta compactarla en el fondo, y arriba queda café limpio.
- **Espresso**: la preinfusión muestra primeras gotas y no chorros llenos.
- **Espiral guiada por el progreso**: en la espiral, la posición del chorro sale del `progress` de la fase, como el nivel de líquido. La vista cenital muestra el recorrido previsto (punteado) y el rastro reciente, para que el usuario vea dónde verter en ese momento.
- **AeroPress invertida** (D-06):
  - La receta clásica `aeropress-inverted`, que ya está en el catálogo, marca la orientación de cada fase.
  - Nueva rotación de volteo: la AeroPress gira 180° en el plano de la pantalla sobre la taza en la fase de volteo, antes del prensado.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `procedural-svg-brew-scene`:
  - Siluetas y máscaras pasan a un modelo de anillos proyectado según la cámara.
  - Se agregan la regla de cámara por gesto, la transición de inclinación con su alternativa de movimiento reducido, la vista cenital de espiral, cuchara y swirl, y el chorro espiral atado a `progress`.
  - El chorro se muestra solo durante la ventana de vertido de la fase.
  - El nivel del filtro sube y baja según la secuencia de fases, con goteo al server.
  - La cama distingue molienda, slurry y café filtrado.
  - Se muestran la colocación del émbolo y la tapa, y el prensado compacta la molienda.
- `core-schemas-and-methods-catalog`: `SvgStageDirective` suma una orientación opcional del recipiente (`upright` / `inverted` / `flipping`). Si falta, vale `upright`, así las recetas existentes no cambian.

## Impact

- **Código**:
  - Cambian `src/features/brewing/components/ProceduralBrewScene.tsx` y `svg-primitives/*` (motor de anillos, proyección, cámara, agitadores).
  - Cambian las animaciones de escena en `src/index.css`.
  - Cambian `src/domain/schemas/brewing.schema.ts` (orientación opcional) y las fases de `aeropress-inverted` en `src/data/recipes/aeropress.ts`.
- **Rendimiento (`RN-UX-04`)**:
  - La geometría proyectada se calcula solo cuando cambian el ángulo de cámara o el nivel, no en cada tick.
  - Las animaciones continuas (órbita de la espiral, cuchara, ondas) siguen usando solo `transform` y `opacity`.
  - La inclinación anima un único valor de ángulo durante ~0,9 s.
- **Sin dependencias nuevas**: nada de Three.js ni WebGL, todo es SVG.
- **Tests**:
  - Cambian los tests de `procedural-brew-scene.test.tsx`.
  - Se agregan tests puros de la proyección y de la regla de cámara.
- **Design system**: sin tokens nuevos. Usa los `--svg-*` y `--accent-*` de la revisión 6.
