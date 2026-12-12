# Tasks

## 0. Gate de diseño (antes de implementar)

- [x] 0.1 Archivar C-19 (`/opsx:archive c-19-brew-scene-camera-tilt`) para que su delta de avisos quede en los specs principales antes de tocar el validador; verificar con `openspec list --specs`
- [x] 0.2 Mockups en `mockups/` (selector de tamaño cerrado y abierto, rango sugerido incluido "no entra", avisos con texto corto, "Cerca del límite", modelo de volumen, descripción por paso en el editor) importando `design-system/tokens.css` y `brand.js`, renderizados a 390×844 y 1440×900 en `mockups/previews/`
- [x] 0.3 Aprobación del usuario del mockup, de la tabla de tamaños D-01 y de los textos de D-04, registrada en `design.md` (`Approval: approved`)

## 1. Catálogo de tamaños (TDD)

- [x] 1.1 `BrewerSizeSchema` como unión discriminada por `kind` (`separate`, `volume`, `coffee`) y su catálogo con invariantes (mínimos ≤ máximos, mínimos que entran en el total en `volume`, un predeterminado por cafetera, máximo creciente), con tests en `src/domain/__tests__/brewer-sizes.catalog.test.ts`
- [x] 1.2 `src/data/methods/brewer-sizes.ts` con la tabla aprobada, `tier` y textos `labelKey`/`detailKey` en `methods.json`; test de que el predeterminado reproduce los umbrales actuales en V60, Chemex, Melitta y espresso, y los mínimos en prensa y AeroPress (salvo el agua de la AeroPress)
- [x] 1.3 `maxTotalVolumeMl` opcional en `RangeThresholdSchema`, `resolveSizeThresholds` y `withBrewerSize`, con tests de que la V60 `02` da el mismo resultado que hoy y la prensa `500` con 30 g / 500 ml da `volumeAboveMax` (~533 ml)

## 2. Evaluación, rango, mensajes y topes (TDD)

- [x] 2.1 Regla de volumen en `evaluateRangeThresholds` (`BED_ML_PER_G = 1.1`, `breachedReasons` con `volume_above_max`) respetando el orden de D-02, con tests de la prensa `350` a 1:5 (ok, ~183 ml) y con 20 g (~355 ml)
- [x] 2.2 Aviso de cercanía (`noticeKey`/`noticeParams`, `NEAR_LIMIT_RATIO = 0.9`) solo con `status: "ok"`, sin cercanía en espresso, con tests de prensa `350` 18 g / 300 ml (~320 ml), V60 `02` 33 g y espresso `double` 21 g; revisar que los usos de `status` en la UI sigan correctos
- [x] 2.3 `suggestedRange` para `separate` y `volume`, con redondeo hacia adentro y caso "no entra" con su motivo, con test de que todo valor del rango evalúa `"ok"` en todas las recetas, perfiles y tamaños, y casos de D-03
- [x] 2.4 Mensajes de D-04: tres títulos fijos, `volumeAboveMax`, `notices.*`, `noFit*` y claves por método reescritas con `{min}`/`{max}`, con test de i18n que resuelve todas las claves y parámetros para cada tamaño
- [x] 2.5 Agua mínima de AeroPress `original` en 80 ml, con test de que ninguna receta del catálogo avisa ni da cercanía con su dosis y perfil por defecto
- [x] 2.6 `inputCapsFor(methodId, ratio)` con las fórmulas y ejemplos de D-05, con tests

## 3. Preferencias

- [x] 3.1 `brewerSizeId` opcional en `MethodPreferenceConfigSchema` con caída al predeterminado, con tests de preferencias antiguas y de un id desconocido

## 4. Estación

- [x] 4.1 Selector de tamaño en la píldora de la receta según el mockup aprobado: accesible, persistido por cafetera y deshabilitado en `running`/`paused`, con tests de componente
- [x] 4.2 "Rango sugerido" desde `suggestedRange` con el tamaño y la proporción activos ("—" si no entra), con tests de AeroPress Hoffmann (11–15 g) y prensa `500` (agua hasta 469 ml)
- [x] 4.3 Un solo aviso a la vez en `RangeWarningBanner` (prioridad "No entra", advertencia, cercanía; títulos explícitos; estilo neutro para "Cerca del límite"), con tests de componente
- [x] 4.4 Topes de café y agua por cafetera y proporción en `BrewControls`, `DoseStepper` y `EspressoYieldCards` en lugar de 2000, con tests de ajuste al tope y botón + deshabilitado
- [x] 4.5 `CupYield` en una fila compacta debajo de los pozos (D-09), con test del `aria-label`

## 5. Editor de recetas

- [x] 5.1 Campo "Descripción (opcional)" por fase con `maxLength` 240, contador y placeholder con el texto automático, con tests de guardado con y sin texto y de duplicado con el texto original
- [x] 5.2 Textos nuevos del editor y la estación en `src/i18n/locales/es/*.json`, sin textos fijos en componentes

## 6. Verificación

- [x] 6.1 `npx tsc --noEmit` y `npx vitest run` en verde
- [x] 6.2 Capturas en la app a 390×844 y 1440×900 (selector, rango, avisos, "Cerca del límite", "No entra", tazas, editor) comparadas con el mockup en `mockups/verify/`, sin errores de consola; registrar `Visual verify` en `design.md`

## Workflow follow-up

- Commit en `dev` con Conventional Commits, con confirmación del usuario.
- `/opsx:archive c-20-brewer-sizes-and-step-notes` y sumar C-19 y C-20 a `CHANGES.md`.
