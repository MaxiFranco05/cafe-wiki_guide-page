# Tasks

## 0. Gate de diseño (antes de implementar)

- [x] 0.1 Mockups en `mockups/` importando `design-system/tokens.css` y `brand.js`:
  - modo foco en el celular y en escritorio, con la preparación en marcha, en pausa y en el último paso;
  - botón de entrada en el panel;
  - ritmo de la escena (vertido, agitación y reposo) en la prensa estándar y en el bloom de Hoffmann.

  Renderizados a 390×844 y 1440×900 en `mockups/previews/`.
- [x] 0.2 Aprobación del usuario del mockup (revisión 2), de la tabla de tiempos D-03 y de las decisiones D-08 a D-10, registrada en `design.md` (`Approval: approved`)

## 1. Línea de tiempo en el dominio (TDD)

- [x] 1.1 `gestures` opcional en `SvgStageDirectiveSchema`, con validación por fase (no negativos, vertido y agitación solo si la directiva los declara, suma ≤ duración). Tests de una fase válida, una que no entra y una receta propia vieja sin `gestures` que importa igual.
- [x] 1.2 Tiempos de la tabla D-03 en `src/data/recipes/*.ts`. Tests de que el catálogo valida y de los casos de la prensa estándar (10 s de cuchara), la Inmersión Clásica Rápida (3 s) y el bloom de Hoffmann en V60 (10 s de vertido).
- [x] 1.3 `deriveSvgDirective` deriva `gestures` para `stir` (10 s) y `swirl` (5 s), acotados a la duración. Tests de un revolver de 60 s y un girar de 3 s.

## 2. Escena (TDD)

- [ ] 2.1 `deriveSceneState` con la duración de la fase: ventanas de vertido, agitación y reposo en segundos, cámara de costado en el reposo, y cama y filtro que bajan desde el fin de la agitación. Tests de los escenarios del spec (romper la costra en los segundos 5 y 30, bloom en los segundos 5, 12 y 30, agitación corta en los segundos 21 y 27).
- [ ] 2.2 Sin `gestures`, el reparto 60/40 de siempre. Los tests actuales de la escena pasan sin cambios.
- [ ] 2.3 Vista previa en `idle` en el centro del gesto principal (D-05), con test.
- [ ] 2.4 `ProceduralBrewScene` y `LiveBrewScene` pasan la duración de la fase a la escena, sin re-renderizar el temporizador por tick (`RN-UX-04`). Test de `data-agitator-active` y `data-camera` con el reloj en vivo.
- [ ] 2.5 Granos en reposo a saltos (D-08): función pura del ángulo (tiempo total → grados, 6 saltos por segundo) con tests de los escenarios del spec (63° a los 10,50 s, 180° a los 90 s sin volver a 0°). `GrainField` deja de poner animación CSS en los granos de reposo; un contador propio de la escena aplica el ángulo sin re-renderizar el temporizador, en `idle` y en marcha, y se detiene en pausa, al completar y con movimiento reducido. Tests de componente.
- [ ] 2.6 Prueba acotada para la cuchara (D-10): medir romper costra antes y después. Se queda solo si suma al menos 10 cuadros/s sin cambiar el dibujo; si no, se revierte y se anota el resultado en D-10.

## 3. Modo foco y cronograma

- [ ] 3.1 Botón "Modo foco" (44 px, cuatro esquinas, a la derecha del de sonido) y estado `focus` en `BrewTimer`. El mismo `<aside>` pasa a página completa con `role="dialog"`, `aria-modal` y nombre accesible. Tests de entrada en `idle`, `running` y `paused` sin que cambie el reloj.
- [ ] 3.2 X en el lugar del botón de entrada y Escape para salir, con el foco de vuelta en el botón de entrada; el Tab queda retenido dentro del modo. Tests de componente.
- [ ] 3.3 Atrás cierra el foco (D-06, D-09): entrada en el historial con `history.pushState` marcada en `history.state`; la X y Escape la descartan; después de recargar, Atrás salta esa entrada una vez. Tests con el historial del navegador simulado, sin cambiar de ruta ni de estado del temporizador.
- [ ] 3.4 Lista de pasos siguientes (D-06): filas de 44 px sin scroll ni recuadro, solo las que entran enteras (`ResizeObserver`); sube con la fila que se apaga en 360 ms al avanzar y baja al volver; "Último paso" con check; no se mueve en pausa ni al espiar; fundido de 140 ms con movimiento reducido. Tests.
- [ ] 3.5 Distribución de D-06 en `BrewTimer.css`: flechas a los lados del título de la fase, sin puntos ni "Siguiente" en foco, botones lado a lado fijos abajo; una columna en el celular y dos desde 1024 px (anillo de 340 px y escena de 320 px), con el nombre de la receta y el resumen en la barra superior de escritorio. Bloqueo de scroll del documento, barra fija de inicio oculta y entrada sin animación con `prefers-reduced-motion`.
- [ ] 3.6 Estación detrás del foco (D-09): el resto de la estación con `inert` y `content-visibility: hidden` mientras el foco está abierto; al salir, el cronograma al día sin animar lo que cambió. Tests.
- [ ] 3.7 Cronograma fuera del foco (D-09): la fila se desliza a la derecha y se apaga mientras la lista sube, en un solo movimiento de 360 ms; con movimiento reducido, fundido. Actualizar `PhaseTimelinePreview`, `useFlipList` y sus tests.
- [ ] 3.8 Textos de D-07 en `src/i18n/locales/es/ui.json`, sin textos fijos en componentes.

## 4. Verificación

- [ ] 4.1 `npx tsc --noEmit` y `npx vitest run` en verde (con `--maxWorkers=2` si la suite completa se corta por tiempo)
- [ ] 4.2 Rendimiento (D-10): v1.1.0 y C-22 en la misma corrida, build de producción, 390×844, CPU 4×, en vista previa, vertido, inmersión, romper costra y prensado. Cumplir 1,5 veces en los reposos y no menos en el resto; registrar en `design.md` los valores y si se alcanzaron las metas de 60 (inmersión) y 30 (prensado).
- [ ] 4.3 Capturas de la app a 390×844 y 1440×900 comparadas con el mockup en `mockups/verify/`:
  - modo foco en marcha, en pausa y en el último paso;
  - salida con X, con Escape y con Atrás;
  - lista de pasos siguientes al avanzar de fase;
  - cronograma fuera del foco al terminar un paso;
  - escena de la prensa estándar en los segundos 5 y 30, con los granos en reposo a saltos.

  Sin errores de consola. Registrar `Visual verify` en `design.md`.

## Workflow follow-up

- Commit en `dev` con Conventional Commits, con confirmación del usuario.
- `/opsx:archive c-22-brew-gesture-timeline-and-focus-mode` y sumar C-22 a `CHANGES.md`.
