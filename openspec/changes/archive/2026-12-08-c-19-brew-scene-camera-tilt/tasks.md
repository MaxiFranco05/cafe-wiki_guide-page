# Tasks

Criterios de aceptación visuales: mockup aprobado `mockups/scene.html` (revisión 4, textura B) y capturas en `mockups/previews/`.

## 1. Esquema y datos

- [x] 1.1 Agregar `vesselOrientation` opcional (`upright` | `inverted` | `flipping`) a `SvgStageDirectiveSchema` con test de que acepta su ausencia y rechaza valores desconocidos (`npx vitest run src/domain`)
- [x] 1.2 Marcar `inverted` en `bloom_stir` y `fill_steep`, y `flipping` en `flip_plunge` de `aeropress-inverted`, con test del catálogo (`npx vitest run src/domain src/data`)

## 2. Núcleo puro de la escena (TDD)

- [x] 2.1 `scene/projection.ts`: ángulos de cámara, interpolación de anillos, perfil de un volumen entre dos alturas y factor de encuadre, con tests (`npx vitest run src/features/brewing/scene`)
- [x] 2.2 `scene/brewer-models.ts`: modelos de las 6 cafeteras (anillos, cámaras, filtro, accesorios, `zMid`, `kSide`, `kTop`) con tests de invariantes (anillos ordenados, cámaras dentro del cuerpo, cama del filtro debajo del borde)
- [x] 2.3 `scene/scene-state.ts`: `resolveSceneCamera` y `deriveSceneState` (ventana de vertido, primero verter y después agitar, agua del filtro por secuencia, goteo, mezcla de inmersión, émbolo, tapa y volteo), con tests de los escenarios del spec
- [x] 2.4 `scene/grains.ts`: semillas de granos, cantidad por volumen, altura por estado (mezcla, reposo, costra, prensado) y período de giro, con tests de que no forman hélice y caen en reposo

## 3. Escena React por capas

- [x] 3.1 Capas `.scene-disc` y `.scene-profile` con `--cam-sin`, `--cam-cos` y `.scene-zoom`, y volúmenes como unión de perfil y discos (solo `transform` y `opacity`, trazos `non-scaling-stroke`), verificado con tests de estructura
- [x] 3.2 `useCameraTilt`: tween de ~0,9 s con `requestAnimationFrame` que escribe las custom properties y `data-tilting`, inmediato con movimiento reducido, con tests de timers falsos
- [x] 3.3 Cuerpo de cada cafetera: vidrio, filtro de papel, cama, slurry, café, jarra, asas, banda, émbolo, malla, tapa, taza y portafiltro según el estado derivado
- [x] 3.4 Efectos: chorro con pico de pava y espiral guiada, ondas, gotas, burbujas, granos (textura B), cuchara, remolino, órbita del swirl y volteo de la AeroPress
- [x] 3.5 Animaciones CSS en `src/index.css` solo con tokens del design system y apagadas con `prefers-reduced-motion` / `data-reduced-motion`
- [x] 3.6 Reescribir `ProceduralBrewScene` sobre el nuevo motor: mantiene `directive`, `progress`, `reducedMotion` y los `data-*` actuales, suma `phases` y `phaseIndex` opcionales y los `data-camera`, `data-pour-active`, `data-agitator-active`, `data-filter-level`, `data-orientation`
- [x] 3.7 Quitar las primitivas viejas de `svg-primitives/` y mover `clamp01` / `usePrefersReducedMotion` a su nuevo lugar sin romper imports

## 4. Integración y tests

- [x] 4.1 `BrewTimer` pasa `phases` y `phaseIndex` a la escena; la vista previa en reposo usa el progreso representativo de la fase
- [x] 4.2 Reescribir `procedural-brew-scene.test.tsx` contra los escenarios del spec y ajustar `brew-station-view.test.tsx`
- [x] 4.3 `npx tsc -b` y `npx vitest run` sin errores (el proyecto no tiene script de lint; 657 tests en verde)

## 5. Verificación visual

- [x] 5.1 Dev server: capturas 390×844 y 1440×900 de V60 (bloom arriba, vertido de costado, drenado), AeroPress (cuchara, prensado), AeroPress invertida (tapa, volteo) y prensa francesa (costra, prensado) en `mockups/verify/`, comparadas con el mockup aprobado, sin errores de consola
- [x] 5.2 Registrar `Visual verify` en `design.md`

## 6. Ajustes posteriores (pedidos por el usuario el 2026-12-08)

- [x] 6.1 Congelar las animaciones de la escena al pausar o terminar (`paused` → `data-paused`, `animation-play-state: paused`), con tests en `procedural-brew-scene.test.tsx` y `brew-timer.test.tsx`
- [x] 6.2 Tazas del rendimiento: misma silueta recortada en 12/14/17 px y cifras en peso normal, con `cup-yield.test.tsx` y captura `mockups/verify/c19-fix-cups-mobile.png`
- [x] 6.3 Reemplazar la foto de molienda gruesa (parece yerba por la cascarilla) por la de Michael Burrows (Pexels, aprobada por el usuario), con test de crédito en `grind-reference.catalog.test.ts` y capturas `mockups/verify/c19-fix-grind-coarse-*.png`
- [x] 6.4 Avance continuo sin desenfoque: `useLiveSceneProgress` + `LiveBrewScene` muestrean el motor a ~8 Hz solo para la escena, y se quitan las transiciones de `transform` de granos y chorro (causaban el desenfoque), con `use-live-scene-progress.test.tsx` y medición en vivo (~7 actualizaciones/s)
- [x] 6.5 Aviso de rango: si solo el agua está fuera de rango, el aviso nombra el límite de agua en ml (`brew.warnings.waterAboveMax` / `waterBelowMin` con `warningParams`) en vez del texto de la dosis, con tests en `threshold.validator.test.ts` y captura `mockups/verify/c19-fix-water-warning-aeropress-hoffmann.png`
- [x] 6.6 El filtro conserva el agua al revolver o girar después del último vertido (Chemex de Hoffmann, Rao), así el drenado empieza lleno, con test en `scene-state.test.ts` y captura `mockups/verify/c19-fix-chemex-hoffmann-drawdown.png`
- [x] 6.7 Creador de recetas: la preinfusión (`bloom`) de espresso se anima como primeras gotas (`gentle`) en vez de un chorro en espiral que la taza no dibuja, con test en `custom-recipe.engine.test.ts`

## Workflow follow-up

- Commit en `dev` con Conventional Commits, solo con confirmación del usuario.
- `/opsx:archive c-19-brew-scene-camera-tilt` y agregar C-19 a `CHANGES.md`.
