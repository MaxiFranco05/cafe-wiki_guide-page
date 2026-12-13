# C-22 — Mockups de modo foco y ritmo de la escena

- **Design system**: Revisión 8 (`design-system/tokens.css`, `design-system/brand.js`). Sin tokens ni fotos nuevas.
- **Approval**: approved (2026-12-12, by user), revisión 2: lista sin scroll con animación, Atrás cierra el foco, la misma animación de lista fuera del foco y el bloque de rendimiento (variante B). La revisión 1 se aprobó con cambios el mismo día: tabla D-03 y propuestas 1–7.
- **Fuentes**: `design.md` D-03 (tabla de tiempos), D-05 (vista previa), D-06 (modo foco) y D-07 (textos); panel real de `/brew/french-press` y `/brew/v60` capturado el 2026-12-12 como base visual.

## Archivos

| Archivo | Qué muestra |
|---|---|
| `focus.html` | Estación de V60 Hoffmann (1 taza) con el temporizador. Es interactivo: el botón de modo foco abre la vista, la X o Escape la cierran, el Tab queda dentro y Pausar/Reanudar cambia el estado. |
| `scene-rhythm.html` | Ritmo de la escena en la prensa estándar (romper la costra) y en el bloom de Hoffmann en V60: barras de hoy y de C-22, cuadros reales de la escena y la tabla D-03 completa. |
| `assets/brew-timer.css`, `assets/brew-scene.css` | Copias de `BrewTimer.css` y `scene/brew-scene.css` de la app (2026-12-12), para que el panel y la escena se vean igual que hoy. Solo usan tokens. |
| `steps-motion.html` | Revisión 2: animación de la lista de pasos siguientes en cada estado, congelada en varios instantes y repetida en vivo. |
| `assets/upcoming-motion.js`, `assets/upcoming.css` | Lista sin scroll y su animación, compartidas por `focus.html` y `steps-motion.html`. |
| `assets/scene-frames.js` | Marcado real de `ProceduralBrewScene`, generado con `assets/render-frames.mjs` (Vite SSR + `renderToStaticMarkup`). |

| URL | Estado |
|---|---|
| `focus.html?state=running&callout=1` | Panel normal en marcha, con el botón de entrada resaltado |
| `focus.html?state=running&focus=1` | Modo foco en marcha: fase 2 de 6, 0:58, resta 0:12 |
| `focus.html?state=paused&focus=1` | Modo foco en pausa |
| `focus.html?state=last&focus=1` | Modo foco en el último paso (Drawdown, 2:30) |
| `focus.html?state=idle` | Sin iniciar (el botón también está disponible) |
| `focus.html?state=running&focus=1&demo=1` | Modo foco que avanza de paso solo cada 3,2 s (las flechas y los puntos también cambian de paso) |
| `&reduced=1` | Simula `prefers-reduced-motion` |
| `&capture=1` | Oculta el panel de opciones y la animación de entrada (capturas) |

## Capturas (`previews/`)

Cada estado está en `-mobile-390x844.png` y `-desktop-1440x900.png`:
`c22-01-entry-button`, `c22-02-focus-running`, `c22-03-focus-paused`, `c22-04-focus-last-step` y `c22-05-scene-rhythm` (página completa).

## Propuestas del mockup que ajustan `design.md` D-06

1. **Flechas junto al título de la fase**: en foco, "Fase 2 de 6 · Pulso 2" queda entre las flechas de 44 px, en una sola fila. Ahorra la fila de flechas de 48 px y deja lugar a la lista en 390×844.
2. **Sin puntos de fase, "Siguiente" ni la ayuda de deslizar en foco**: la lista de pasos siguientes ya cumple esa función. La tarjeta se sigue pudiendo deslizar.
3. **Botones lado a lado**: Pausar/Reanudar y Reiniciar van en una fila, fijos abajo, en el celular y en escritorio.
4. **Encabezado de la receta en escritorio**: la barra superior del foco muestra "V60 Hoffmann (1 taza)" y el resumen `brew.kitchen.summary` ("15 g · 250 ml · 1:16,7 · 95 °C"). En el celular no entra y se omite.
5. **Último paso**: la lista muestra "Último paso" (`brew.timer.lastStep`, ya existe) con un ícono de check, sin texto nuevo.
6. **Escritorio**: anillo de 340 px y escena de 320 px lado a lado a la izquierda; tarjeta, lista y botones a la derecha, con los botones abajo de todo.
7. **Botón de entrada**: ícono de cuatro esquinas, 44 px, mismo estilo que el de sonido, a su derecha. En foco se reemplaza por la X en el mismo lugar.

## Cuadros de la escena

Los cuadros de "Hoy" son la escena actual en ese segundo. Los de "C-22" en vertido y agitación también. El reposo de C-22 todavía no existe en la app, así que se aproxima con la escena actual:
- prensa, segundo 30: misma fase sin cuchara, con la cama al 40 % de la bajada (20 de 50 s de reposo);
- V60, segundo 30: misma fase sin giro y con chorro `steady` después de la ventana de vertido, para que la cámara quede de costado y el agua del filtro baje del pico del bloom.

## Cómo abrirlo

Servir la raíz del repo (`mockups-static` en `.claude/launch.json`, o `python -m http.server 8731 --bind 127.0.0.1`) y abrir `http://127.0.0.1:8731/openspec/changes/c-22-brew-gesture-timeline-and-focus-mode/mockups/focus.html` o `.../scene-rhythm.html`.

Para regenerar los cuadros de la escena, desde la raíz del repo: `node openspec/changes/c-22-brew-gesture-timeline-and-focus-mode/mockups/assets/render-frames.mjs openspec/changes/c-22-brew-gesture-timeline-and-focus-mode/mockups/assets`.

## Simplificaciones

El encabezado, la navegación y la calculadora son versiones simplificadas y no cambian en C-22. Los textos son los de `ui.json` y `recipes.json` más los nuevos de D-07.

## Revisión 2 (2026-12-12): pasos siguientes sin scroll y con animación

Pedido del usuario: la lista de pasos no debe tener barra de desplazamiento; deben verse los que entran y subir con una animación cada vez que termina un paso.

- **Sin scroll**: filas fijas de 44 px. Se muestran solo las filas enteras que entran en el alto libre (se recalcula con `ResizeObserver` al girar el teléfono o cambiar la ventana); las demás quedan recortadas, nunca con scroll. En 390×844 entran 5 filas; en 375×667, una (`c22-06`).
- **Sin recuadro**: la lista son filas con separadores, sin caja alrededor, para que el espacio libre en escritorio no se vea como una caja vacía.
- **Animación al cambiar de paso** (`steps-motion.html`):
  - termina un paso o se avanza con la flecha: la lista sube tantas filas como pasos se avanzaron, en 360 ms con `--ease-in-out`; la fila que sale se apaga en los primeros 216 ms y la que entra aparece desde abajo;
  - paso anterior: la lista baja y el paso que vuelve entra desde arriba;
  - al último paso: sale la última fila y aparece "Último paso";
  - preparación lista: la lista se apaga y la tarjeta pasa al resumen de "Preparación lista";
  - sin iniciar: cambiar el paso de la vista previa mueve la lista igual;
  - en pausa o mientras se espía otro paso deslizando la tarjeta, la lista no se mueve: sigue al paso activo;
  - `prefers-reduced-motion`: sin desplazamiento ni destello, fundido de 140 ms;
  - la tarjeta usa el destello dorado que ya existe (SU-02). Todo con `transform` y `opacity`.
- **Propuesta 8 · Atrás cierra el modo foco**: al entrar se agrega una entrada al historial con la misma URL (`history.pushState`); el botón o gesto Atrás del celular cierra el modo foco en lugar de salir de la estación y cortar la preparación. La X y Escape consumen esa entrada. Al recargar se vuelve a la vista normal.

Capturas nuevas o rehechas: `c22-02` a `c22-04` (lista sin scroll), `c22-06-focus-small-phone-375x667.png` y `c22-07-steps-motion` (página completa, celular y escritorio).

## Rendimiento: granos en reposo (2026-12-12)

**Aprobada (2026-12-12, by user): variante B, giro a pasitos.** Solo A queda descartada, porque deja la escena completamente quieta. Ver D-08 en `design.md`.

- `grains-compare.html` (rehecha el 2026-12-12 tras "no noto mucho la diferencia"): la escena real de la v1.1.0 (prensa estándar) tres veces por fase, con insignia por columna (HOY / A / B) y una tarjeta arriba por variante con "Se ve", "Por dentro" y cuadros/s. Controles: estado; velocidad ×1, ×10 y ×60; lupa en los granos; mostrar "Qué se anima" (granos con animación propia en un color, granos a pasitos en otro), "Rastro desde el inicio" o "Como en la app"; fluidez "Simular teléfono lento" (cada columna se redibuja solo a sus cuadros/s medidos, con un aro de prueba de 3 s) o "Tu pantalla". Cada celda dice qué se ve, qué pasa por dentro y una barra de cuadros/s.
- Cuadros: `assets/grain-frames.js`, generado con `node <mockups>/assets/render-grains.mjs <mockups>/assets` desde la raíz del repo.
- Cuadros por segundo: build de producción, 390×844, CPU 4× más lenta (CDP), aplicando cada variante a la app real. Inmersión 26 → 86 (A) / 91 (B); sin iniciar 30 → 121 / 115; prensado 8 → 31 / 37; vertido y cuchara sin cambio.
- Capturas: `previews/c22-08-grains-running-*`, `c22-09-grains-idle-*`, `c22-10-grains-paused-desktop-1440x900.png` (en `?capture=1&t=15`).

## Decisiones pendientes por tandas (2026-12-12)

- `decisions-1-grains.html` (tanda 1, giro de los granos con B): pregunta 1, vista previa antes de iniciar (quietos, animación de hoy o contador propio); pregunta 2, ángulo con el tiempo del paso o con el tiempo total (AeroPress estándar, infusión a reposo, con gráfico del ángulo); pregunta 3, pasos muy largos (solo con la escena o mínimo 2 veces por segundo). Muestra una pregunta por vez (selector y botones anterior y siguiente; solo se montan las escenas de esa pregunta) y el selector **Color**: "Como en la app" (marrón, por defecto) o "Marcar granos". URL: `?q=q2`, `?color=marked`. Capturas: `previews/c22-11-decisions-grains-*`. Los cuadros suman `aero-steep` a `assets/grain-frames.js`.
- Pregunta 1 rehecha (2026-12-13) tras "2 saltos por segundo se ve trabado, quiero un punto medio": compara hoy (suave), 6, 4 y 2,5 saltos por segundo, con control **Tamaño** ("Tamaño del teléfono", escena de 170 px sin lupa, o "Ampliado"). Medido en la misma corrida (`.playwright-mcp/perf10.js`, build de producción, 390×844, CPU 4×), cuadros/s sin iniciar · en marcha: hoy 12 · 12; 6/s 59 · 22; 4/s 79 · 30; 2,5/s 99 · 32. Los `steps()` de CSS no sirven: 23 · 16.
- **Decisión (2026-12-13, by user): 5 a 6 saltos por segundo**; se implementa con 6 por segundo y un contador propio de los granos (ver D-08). Resuelve las preguntas 1 y 3 de la tanda 1.
- **Decisión (2026-12-13, by user): ángulo con el tiempo total de la preparación** (pregunta 2). Tanda 1 cerrada.
- `decisions-2-focus.html` (tanda 2): pregunta 1, animación del cronograma al terminar un paso (como hoy, igual que el foco, o mezcla), con "Terminar paso" y modo automático; pregunta 2, estación detrás del foco (inactiva y sin dibujar, inactiva dibujándose, o sin dibujar y animar al salir), con rayos X y contador de redibujos; pregunta 3, Atrás después de recargar con el foco abierto (dejarlo, saltar la entrada vacía o volver al foco), con historial simulado. Control de movimiento normal o reducido. Capturas: `previews/c22-12-decisions-focus-q1-*` y `-q2-*`.
- **Decisiones tanda 2 (2026-12-13, by user):** cronograma con la mezcla (se desliza mientras sube, 360 ms); estación detrás del foco sin dibujar; Atrás salta la entrada vacía después de recargar. Ver D-09 en `design.md`.
- `decisions-3-perf.html` (tanda 3): pregunta 1, la cuchara (probarla en C-22, change propio de rendimiento o cuchara a 12 saltos por segundo, con la escena real a tamaño de teléfono); pregunta 2, mínimo de cuadros por segundo en la spec (relativo en la misma corrida, fijo o solo registrar), con gráfico de lo medido el 2026-12-13.
- **Decisiones tanda 3 (2026-12-13, by user):** la cuchara se prueba dentro de C-22 (se queda si suma al menos 10 cuadros/s); criterio relativo en la misma corrida, con metas de 60 (inmersión) y 30 (prensado). Ver D-10 en `design.md`. Las tres tandas quedan cerradas.
