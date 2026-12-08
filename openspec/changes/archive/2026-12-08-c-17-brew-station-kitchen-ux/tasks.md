# Tasks

> Criterio de aceptación visual: `mockups/station.html` y sus capturas en `mockups/previews/`, aprobados por el usuario (ver `design.md` → UI Mockups). No empezar el grupo 1 sin `Approval: approved`.

## 1. Dominio y datos (TDD estricto)

- [x] 1.1 Escribir primero los tests de `estimateCups` en `scaling.engine.test.ts` con los 5 escenarios de la spec (mediana `1`, chica `1.5`, 450 ml/30 g `1.5`, mínimo `0.5` y error tipado ante entradas inválidas). Verificar que fallan y después implementar `estimateCups`, `CUP_SIZES_ML` y `GROUNDS_RETENTION_ML_PER_GRAM` (D-01). Pasa con `npx vitest run src/domain`.
- [x] 1.2 Escribir primero los tests del catálogo de molienda: un rango y un nivel de foto (`fine | medium | medium-coarse | coarse`) por cada método de `METHODS_CATALOG`, `min < max`, dentro de 0–1400 µm, y fuente con URL y fecha. Después crear `src/domain/schemas/grind.schema.ts` y `src/data/grind/grind-reference.ts` (D-04). Pasa con `npx vitest run`.

## 2. Adaptador de vibración

- [x] 2.1 Test primero de `vibration.adapter.ts`: patrón de fase, patrón de final, no hace nada si está silenciado o si no existe `vibrate`. Implementar (D-11) y exportarlo desde `src/adapters/index.ts`.
- [x] 2.2 Conectar la vibración en `useKitchenAdapters.playEvent` solo para `phase_transition` y `brew_completed`. Test en `use-kitchen-adapters.test.tsx`: los pulsos 3-2-1 no vibran y con `muted` no hay llamadas.

## 3. Controles de dosis, tazas y molienda

- [x] 3.1 Tests de `DoseStepper` en `brew-controls.test.tsx`:
  - +1 g en café (15 → 16 g y agua 256 ml).
  - −10 ml en agua (240 → 230 ml y café 14.4 g).
  - Repetición al mantener apretado con timers falsos de Vitest.
  - Límite en 1 g con − deshabilitado.
  - Deshabilitado con la receta bloqueada.
  - Teclado sin repetición.
- [x] 3.2 Implementar `DoseStepper` y el recuadro editable (borde y `cursor: text`, sin lápiz) en `BrewControls.tsx` (D-02), usando solo tokens y textos i18n. Los tests 3.1 y los existentes de `brew-controls` pasan, y un test comprueba que los pozos de café y agua no contienen la fila de rendimiento.
- [x] 3.3 Implementar el rendimiento en tazas a la derecha del título "Agua total" y mover la temperatura a la fila del rango sugerido (D-03), con los 3 tamaños desde `estimateCups` y texto `sr-only`. Tests: con 15 g/240 ml muestra `1½ · 1 · ½` y el texto accesible; la temperatura aparece en el pie del pozo de agua; con 30 g muestra `3 · 2 · 1`; en Espresso no aparece; los pozos no cambian de altura.
- [x] 3.4 Pedir permiso al usuario para descargar los 4 originales de Alorin en Wikimedia Commons (D-05; nombre, origen y tamaño). Recortarlos al centro y exportarlos a 600×400 en `public/images/grind/{fine,medium,medium-coarse,coarse}.jpg`. Registrar autor, licencia CC BY 4.0 y enlaces en `design-system/brand.md`, y subir `design-system/README.md` a la revisión 6 (solo assets).
- [x] 3.5 Implementar la referencia de molienda elegida en la mitad derecha del encabezado, con el desvanecido en `--bg-surface` (D-05), y la línea "Partícula orientativa … µm" con el enlace a la fuente en `GrindRecommendationBadge`. Tests: Espresso, V60, Chemex y Prensa francesa usan el nivel fina, media, media-gruesa y gruesa; el crédito "Foto: Alorin, CC BY 4.0" enlaza al archivo de Commons; la referencia es `aria-hidden` y el nivel se anuncia como texto; V60 muestra "400–700 µm" y el enlace; con dosis pequeña la etiqueta es "Más fina" y ni la referencia ni el rango cambian.

## 4. Temporizador: dial, modo cocina, barra de inicio y reinicio

- [x] 4.1 Tests en `brew-timer.test.tsx`: tocar el dial inicia, pausa y reanuda; queda deshabilitado en `completed` y con dosis inválida; su `aria-label` coincide con la acción principal. Después implementar D-06.
- [x] 4.2 Tests: el primer toque en Reiniciar cambia la etiqueta y no reinicia; el segundo dentro de 3 s reinicia; pasados 3 s vuelve al estado normal (timers falsos). Después implementar D-10.
- [x] 4.3 Tests en `brew-station-live.test.tsx`: en `running` los controles se reemplazan por el resumen con receta, café, agua, ratio y temperatura; al reiniciar vuelven; se llama a `scrollIntoView` solo al iniciar. Después implementar `BrewSessionSummary` y el modo cocina (D-07).
- [x] 4.4 Tests de `StickyStartBar` con `IntersectionObserver` simulado: visible en `idle` con dosis válida y temporizador fuera de vista; oculta cuando el temporizador entra en vista o fuera de `idle`; tocarla inicia. Después implementar (D-07).

## 5. Swipe y cronograma

- [x] 5.1 Tests de la vista previa con swipe (pointer events en jsdom):
  - En `running`, deslizar a la izquierda muestra el paso 2 con "Vista previa" sin cambiar la fase activa.
  - "Volver al paso actual" restaura.
  - A los 5 s vuelve solo.
  - Un cambio de fase limpia la vista previa.
  - En `idle` llama a `onPreviewPhaseChange`.
  - En los extremos no cambia de paso.
- [x] 5.2 Implementar D-08 con transform directo, captura del puntero, umbral de distancia o velocidad y resistencia en los bordes; con movimiento reducido, solo fundido. Los tests 5.1 pasan.
- [x] 5.3 Tests en `brew-feedback-timeline.test.tsx`: en `running` las fases terminadas salen del cronograma y aparece "Completados (N)" con `aria-expanded`; al tocarlo se muestran atenuadas; en `idle` y `completed` se ven todas.
- [x] 5.4 Implementar D-09 (`useFlipList` con test propio) y los estilos en `BrewTimer.css` o un CSS del cronograma, solo con `transform` y `opacity`. Los tests 5.3 pasan.

## 6. Verificación

- [x] 6.1 `npm run build`, `npx vitest run` y el lint pasan. `grep` sin hex sueltos ni emojis en los archivos tocados.
- [x] 6.2 Visual verify contra el mockup aprobado. Levantar `vite-dev` y capturar `/brew/v60` a 390×844 y 1440×900 en reposo (controles, rendimiento en tazas, referencia y rango de molienda), con la barra de inicio, en ejecución (modo cocina, dial, completados) y en vista previa con swipe. Sumar `/brew/espresso` (sin tazas) y `/brew/french-press` (rango 690–1300 µm). Guardar en `mockups/verify/`. Comprobar 0 errores de consola y 0 requests fallidos. Probar el swipe y la repetición de −/+ en un teléfono real o dejarlo anotado como pendiente. Registrar el resultado en `design.md`.

## Workflow follow-up

- `/opsx:archive c-17-brew-station-kitchen-ux`, registrar C-17 en `CHANGES.md` y marcarlo `[x]`.
- Commit con Conventional Commits y push a `dev` solo con confirmación del usuario.
- Fuera de este change: tabla de clics por molinillo (catálogo con fuentes por modelo) y foto real de molienda (depende de las fotos de stock).
