# Design

## Context

- **Cómo reparte hoy la escena** (`src/features/brewing/scene/scene-state.ts`):
  - Fase que vierte: el chorro dura `POUR_WINDOW = 0.6` del paso (todo el paso en inmersión sin agitador y en espresso).
  - Fase que vierte y agita: agita desde `POUR_THEN_STIR_SPLIT = 0.6` hasta el final.
  - Fase que solo agita: agita el paso entero.
  - No usa la duración en segundos ni el texto.
- **Qué recibe la escena:** la directiva y las fases vecinas (`phases`, `phaseIndex`). Las fases escaladas ya traen `startTimeSeconds`/`endTimeSeconds`, así que la duración está disponible sin cambiar el motor.
- **Origen del progreso:** en vivo viene de `useLiveSceneProgress`, que muestrea el reloj monotónico cada 125 ms y solo re-renderiza `LiveBrewScene`. En `idle` la vista previa usa `IDLE_PREVIEW_PROGRESS = 0.5`.
- **Recetas propias:** `deriveSvgDirective` (`custom-recipe.engine.ts`) arma la directiva desde el tipo de paso.
- **Panel del temporizador:** `BrewTimer.tsx` es un `<aside>` sticky en escritorio y bajo la calculadora en el celular. Contiene:
  - barra de modo cocina (estado, pantalla activa, sonido);
  - anillo y escena (`LiveBrewScene`);
  - flechas y puntos de fase;
  - tarjeta del paso con swipe;
  - "Siguiente" (un solo paso);
  - botones de iniciar, pausar y reiniciar.

  El estado del temporizador vive en el panel (`useBrewTimer`). En el celular hay una barra fija de inicio (C-17 D-07).
- **Revisión de recetas contra la animación** (hecha el 2026-12-12): los pasos que no coinciden con su texto están en la tabla de D-03.

## Goals / Non-Goals

**Goals:**
- Que cada gesto de la escena dure lo que dice el texto de la receta y que los reposos se vean.
- Mantener la animación de las fases sin línea de tiempo (recetas propias e importadas) igual que hoy.
- Un modo foco a página completa con temporizador, escena, paso activo y pasos siguientes, que no corte la preparación.
- Que la escena ande más fluida en el celular: granos en reposo sin una animación por grano, estación sin dibujar detrás del foco y una prueba acotada para la cuchara (D-08 y D-10).

**Non-Goals:**
- Dibujar gestos nuevos (retirar espuma con dos cucharas, sellar la AeroPress con el émbolo, verter el concentrado en la taza).
- Cambiar duraciones totales, gramos o proporciones de las recetas.
- Pantalla completa del navegador (Fullscreen API).
- Editar la línea de tiempo desde el creador de recetas.

## Decisions

### D-01 Línea de tiempo opcional en la directiva
- **Campo nuevo:** `SvgStageDirectiveSchema` suma `gestures?: { pourSeconds?: number; agitateSeconds?: number }`, en segundos desde el inicio de la fase. El orden es fijo: vertido, agitación y reposo hasta el final.
- **Validaciones** (en el `superRefine` de la fase, porque necesitan la duración):
  - valores ≥ 0;
  - `pourSeconds` solo con `pourStream ≠ none`;
  - `agitateSeconds` solo con `agitator ≠ none`;
  - `pourSeconds + agitateSeconds ≤ endTimeSeconds − startTimeSeconds`.
- **Compatibilidad:** sin `gestures` la fase se valida igual que hoy. Las recetas propias guardadas y el JSON importado no cambian.

*Alternativa descartada*: una lista libre de gestos con inicio y fin (`[{kind, from, to}]`). Es más flexible, pero ninguna receta del catálogo necesita otro orden que vertido, agitación y reposo, y valida peor.
*Alternativa descartada*: deducir los tiempos del texto. Es frágil y no se puede traducir.

### D-02 La escena convierte segundos a progreso
- **Entrada nueva:** `deriveSceneState` recibe la duración de la fase (de `phases[phaseIndex]`; si falta, usa el reparto anterior).
- **Ventanas en progreso:**
  - vertido = `pourSeconds / duración`;
  - agitación = `[vertido, (pourSeconds + agitateSeconds) / duración]`;
  - reposo = desde el fin de la agitación hasta el final.
- **Reposo:** sin chorro ni agitador y con la cámara de costado. La cama (`restSink`) y el agua del filtro bajan durante el reposo en lugar de desde el 60 %.
- **Sin `gestures`:** se mantienen `POUR_WINDOW` y `POUR_THEN_STIR_SPLIT`, para que las fases propias sigan iguales y los tests de C-06/C-19 no cambien.
- **Rendimiento:** la duración solo cambia de fase en fase, así que sigue re-renderizando solo `LiveBrewScene` (`RN-UX-04`). Con `prefers-reduced-motion` la escena sigue sin animar el remolino, como hoy.

### D-03 Tiempos del catálogo según el texto
- **Alcance:** solo las fases que vierten y agitan, las que solo agitan, y las de vertido cuyo texto pide un reposo o un tiempo.
- **Vertidos comunes** ("verté N g hasta N g") quedan sin `gestures`: el 60 % actual ya muestra vertido y bajada del nivel.
- **Valores propuestos**, a revisar con el mockup:

| Receta · fase | Duración | Texto | Vertido | Agitación | Reposo |
|---|---|---|---|---|---|
| `french-press-standard` · break_settle | 60 s | romper la costra y decantar 1 min | — | 10 s | 50 s |
| `french-press-hoffmann` · skim_crust | 30 s | revolver la costra y retirar espuma | — | 10 s | 20 s |
| `french-press-classic-quick` · pour_stir | 30 s | verter y revolver 3 s | 20 s | 3 s | 7 s |
| `aeropress-standard` · infusion | 25 s | verter, revolver 3 veces y sellar | 15 s | 5 s | 5 s |
| `aeropress-hoffmann-ultimate` · swirl_settle | 30 s | un giro y esperar 30 s | — | 5 s | 25 s |
| `aeropress-alan-adler` · stir | 10 s | revolver 10 s | — | 10 s | 0 |
| `aeropress-inverted` · bloom_stir | 30 s | verter y revolver suave | 15 s | 10 s | 5 s |
| `v60-standard` · bloom | 45 s | verter, agitar el cono y desgasificar | 15 s | 5 s | 25 s |
| `v60-standard` · pour2 | 40 s | verter suave y swirl leve | 25 s | 5 s | 10 s |
| `v60-hoffmann-1cup` · bloom | 45 s | verter en 10 s, swirl y reposar | 10 s | 5 s | 30 s |
| `v60-hoffmann-1cup` · pulse5 | 15 s | verter y girar suave | 10 s | 3 s | 2 s |
| `v60-scott-rao` · bloom | 45 s | verter y remover con cuchara | 15 s | 10 s | 20 s |
| `v60-scott-rao` · rao_spin | 10 s | una vuelta y Rao Spin | — | 5 s | 5 s |
| `chemex-standard` · bloom | 45 s | verter y agitar la jarra | 15 s | 5 s | 25 s |
| `chemex-hoffmann` · bloom | 45 s | verter, swirl y esperar | 15 s | 5 s | 25 s |
| `chemex-hoffmann` · stir | 15 s | vuelta horaria y antihoraria | — | 6 s | 9 s |
| `chemex-hoffmann` · swirl | 10 s | girar para aplanar | — | 5 s | 5 s |
| `chemex-four-pulse` · bloom | 45 s | verter y desgasificar 45 s | 15 s | — | 30 s |
| `melitta-standard` · bloom | 45 s | humedecer y reposar 45 s | 15 s | — | 30 s |
| `melitta-controlled-pulses` · bloom | 45 s | verter en espiral y esperar 45 s | 15 s | — | 30 s |
| `v60-kasuya-4-6` · pour1 | 45 s | verter y dejar drenar por completo | 15 s | — | 30 s |

- **Prensado:** el émbolo (`pressing`) sigue recorriendo la fase completa, porque todos los textos de prensado piden presionar durante la fase.
- **Pendiente para otro change:** "sellá con el émbolo" (AeroPress estándar) y "retirá la espuma" (Hoffmann prensa) no tienen dibujo propio, así que su parte del paso se ve como reposo.

### D-04 Recetas propias
`deriveSvgDirective` suma `gestures` por tipo de paso: `stir` → `agitateSeconds: min(10, duración)` y `swirl` → `min(5, duración)`. Los demás tipos quedan sin `gestures`. Así un "Revolver" de 60 s en una receta propia ya no anima 60 s de cuchara.

### D-05 Vista previa en `idle`
- Con `gestures`, la vista previa muestra el centro del gesto principal: la mitad del vertido si vierte, si no la mitad de la agitación, y si no hay gestos sigue en 0,5.
- Así la tarjeta en reposo no muestra un instante del reposo, que sería el estado más quieto.

### D-06 Modo foco en el mismo panel
Revisión 2 del mockup aprobada el 2026-12-12 (ajustes 1–8 de `mockups/README.md`), con los detalles de D-09.

- **Mismo componente:** el modo foco es el mismo `<aside>` del temporizador con `data-focus="true"`, no un portal ni una copia. Así no se desmonta `useBrewTimer`, el reloj sigue y la pantalla activa, el sonido y la vibración siguen sin cortes.
- **Estilo:** en foco pasa a `position: fixed; inset: 0`, por encima del encabezado y de la barra de pestañas, con el fondo del canvas y `100dvh`.
- **Accesibilidad:** en foco el `<aside>` lleva `role="dialog"`, `aria-modal="true"` y `aria-label`, y retiene el Tab dentro.
- **Página de fondo:** el `<html>` bloquea el scroll mientras el modo está abierto y la barra fija de inicio del celular se oculta. El resto de la estación queda `inert` y con `content-visibility: hidden` (D-09).
- **Entrada:** botón de 44 px con ícono de cuatro esquinas, en la barra de modo cocina, a la derecha del de sonido y con su mismo estilo. Texto accesible "Modo foco". Disponible en todos los estados.
- **Salida:**
  - X de 44 px en el mismo lugar que el botón de entrada, con texto accesible "Salir del modo foco";
  - la tecla Escape hace lo mismo;
  - el botón o gesto Atrás del celular también cierra el foco: al entrar se agrega una entrada al historial con la misma dirección (`history.pushState`, marcada en `history.state`), y la X y Escape la descartan. Después de recargar, D-09 evita el Atrás "muerto";
  - al salir, el foco del teclado vuelve al botón de entrada.
- **Contenido en foco:**
  - anillo, escena más grande, tarjeta con swipe y botones;
  - las flechas de fase van a los lados del título de la fase, en una sola fila ("Fase 2 de 6 · Pulso 2");
  - sin puntos de fase, sin "Siguiente" y sin la ayuda de deslizar: la lista de pasos siguientes cumple esa función;
  - Pausar/Reanudar y Reiniciar van lado a lado, fijos abajo;
  - en escritorio, la barra superior muestra el nombre de la receta y el resumen `brew.kitchen.summary`; en el celular se omite.
- **Lista de pasos siguientes:**
  - filas fijas de 44 px (inicio, título y acumulado en balanza), sin recuadro y **sin scroll**: se muestran solo las filas enteras que entran en el alto libre, recalculado con `ResizeObserver`;
  - cuando termina un paso o se avanza con la flecha, la lista sube tantas filas como pasos se avanzaron, en 360 ms con `--ease-in-out`; la fila que sale se apaga en el lugar en los primeros 216 ms. Al volver a un paso anterior, la lista baja;
  - en el último paso, la lista muestra "Último paso" (`brew.timer.lastStep`) con un ícono de check;
  - en pausa o mientras se espía otro paso deslizando la tarjeta, la lista no se mueve;
  - con `prefers-reduced-motion`, sin desplazamiento: fundido de 140 ms.
- **Distribución:**
  - en el celular, una columna: barra con la X arriba, escena, tarjeta, lista y botones fijos abajo;
  - en escritorio (≥ 1024 px), dos columnas: anillo de 340 px y escena de 320 px a la izquierda; tarjeta, lista y botones a la derecha, con los botones abajo de todo.
- **Movimiento:** entrada con opacidad y escala corta (`--duration-normal`), sin animación con `prefers-reduced-motion`. Todo con `transform` y `opacity`.
- **No se recuerda:** el modo no se guarda en preferencias. Al recargar la página vuelve la vista normal.

*Alternativa descartada*: la API Fullscreen del navegador. En iPhone no permite poner un elemento en pantalla completa, y salir con gestos del sistema dejaría el estado desincronizado. Se puede sumar más adelante como opción.
*Alternativa descartada*: abrir el modo foco en una ruta propia (`/brew/:slug/focus`). Remontaría el temporizador y perdería el estado en curso.

### D-07 Textos
Textos nuevos en `ui.json`:
- `brew.timer.focus.enter` ("Modo foco");
- `brew.timer.focus.exit` ("Salir del modo foco");
- `brew.timer.focus.dialogAria` ("Preparación en modo foco");
- `brew.timer.focus.upcomingTitle` ("Pasos siguientes");
- `brew.timer.focus.upcomingItem` ("{start} · {title} · → {cumulative} g").

Sin textos fijos ni emojis en componentes.

### D-08 Granos en reposo: giro a saltos (variante B)
B aprobada por el usuario el 2026-12-12 tras comparar en `mockups/grains-compare.html`. Solo A quedó descartada.

- **Problema:** en los reposos cada grano tiene su propia animación CSS (`.scene-spin`, una vuelta por minuto, hasta 175 granos). Mantiene el SVG entero repintándose 60 veces por segundo. Medido en build de producción, 390×844 y CPU 4× más lenta: inmersión 26 cuadros/s y prensado 8.
- **Decisión:** los granos con período de reposo (≥ 60 s) no llevan animación CSS. Todos comparten un solo ángulo, una vuelta por minuto, que avanza a saltos.
- **Ritmo: 5 a 6 saltos por segundo** (elegido por el usuario el 2026-12-13, en `mockups/decisions-1-grains.html`, pregunta 1). Se implementa con 6 por segundo (un salto de 1° cada ~167 ms). 2,5 por segundo se veía trabado; 10 o más cuesta casi lo mismo que hoy.
- **Contador propio de los granos:** el ángulo avanza con un contador de la escena, separado de las actualizaciones de `LiveBrewScene` y del temporizador (`RN-UX-04`). El mismo ritmo vale antes de iniciar (vista previa), en marcha y en pasos largos. Así se cierran también las preguntas de la fuente de tiempo en `idle` y de los pasos largos.
- **Medición** (misma corrida, `.playwright-mcp/perf10.js`, build de producción, 390×844, CPU 4×), cuadros/s sin iniciar · en marcha: hoy 12 · 12; 6 por segundo 59 · 22; 4 por segundo 79 · 30; 2,5 por segundo 99 · 32. Los `steps()` de CSS no sirven (23 · 16). Los valores absolutos varían entre sesiones en esta máquina; se comparan dentro de una corrida.
- **Causa medida:** cualquier cambio en la escena obliga a recalcular el estilo y la disposición de todo el SVG (~680 nodos). Por eso el costo crece con la cantidad de actualizaciones por segundo, no con la técnica.
- Los granos que giran más rápido (chorro, cuchara, remolino) siguen con su animación CSS. En pausa, con movimiento reducido y al completar, los granos quedan quietos, como hoy.
- **Ángulo con el tiempo total de la preparación** (elegido por el usuario el 2026-12-13, tanda 1, pregunta 2): el giro sigue de un paso al otro sin cortes. Con el tiempo del paso volvería a 0° en cada paso (por ejemplo, un salto de 150° de la infusión al reposo en la AeroPress estándar). Antes de iniciar, el contador arranca desde 0.

*Alternativa descartada*: A, granos totalmente quietos en reposo. Rinde parecido (86 cuadros/s en inmersión), pero el usuario la descartó porque la escena queda completamente quieta.

### D-09 Cronograma, estación detrás del foco y Atrás (tanda 2)
Elegido por el usuario el 2026-12-13 en `mockups/decisions-2-focus.html`.

- **Cronograma fuera del foco:** cuando termina un paso, su fila se desliza a la derecha y se apaga mientras la lista sube, en un solo movimiento de 360 ms (`--ease-in-out`). Reemplaza los dos tiempos de hoy (220 ms + 200 ms de `useFlipList`). La lista del foco no se desliza: sube y la fila se apaga en el lugar. Con movimiento reducido, solo un fundido.
- **Estación detrás del foco:** con el foco abierto, el resto de la estación queda `inert` y con `content-visibility: hidden`: no se dibuja ni recibe toques ni lectores de pantalla. Al salir, el cronograma aparece ya al día, sin animar los pasos que terminaron durante el foco.
- **Atrás después de recargar:** la entrada del historial que agrega el foco queda marcada en `history.state`. Si después de recargar Atrás cae en esa entrada con el foco cerrado, la app sigue de largo una vez más, así un solo Atrás vuelve a la página anterior. Recargar sigue volviendo a la vista normal.

### D-10 Cuchara y criterio de rendimiento (tanda 3)
Elegido por el usuario el 2026-12-13 en `mockups/decisions-3-perf.html`.

- **Cuchara dentro de C-22:** se prueba una mejora acotada de la escena mientras la cuchara gira. Se queda solo si suma al menos 10 cuadros/s en romper costra sin cambiar el dibujo. Si no, se descarta, se anota el resultado acá y la causa de fondo (cada cambio recalcula todo el SVG) pasa a un change propio de rendimiento.
- **Resultado de la prueba (2026-12-13, `.playwright-mcp/perf11.js`):** vista previa de romper costra en la prensa estándar (cuchara y 176 granos girando con CSS), build de producción, 390×844, CPU 4×, tres pasadas intercaladas. Sin cambios: 40, 41 y 43 cuadros/s. Granos en un SVG aparte, con el resto del dibujo quitado: 26, 30 y 29. Granos y cuchara en ese SVG aparte: 24, 30 y 28. **Se descarta**: empeora unos 12 cuadros/s. Los granos son ~700 de los ~740 nodos de la escena, así que separarlos no achica lo que el navegador recalcula, y suma un segundo SVG. La causa de fondo (176 animaciones por grano, cada una dentro de su propio plano 3D) pasa a un change propio de rendimiento de la escena.
- **Medición final (tarea 4.2, 2026-12-14, `.playwright-mcp/perf12.js`):** antes de C-22 (`dd3a339`, mismo código sin C-22; el tag `v1.1.0` no está en el repo local) contra C-22, en la misma corrida, con build de producción, 390×844, CPU 4× y prensa estándar. Tres pasadas intercaladas, sin service worker (un primer intento midió un build viejo guardado por el service worker y se descartó). Cuadros/s, mediana (antes → C-22):

  | Estado | Antes | C-22 | Criterio |
  |---|---|---|---|
  | Sin iniciar · inmersión | 30 | 111 | 3,7×, cumple (≥ 1,5×) |
  | Vertido | 86 | 91 | cumple (no menos) |
  | Inmersión, en marcha | 28 | 93 | 3,3×, cumple; meta de 60 alcanzada |
  | Romper costra con cuchara | 24 | 24 | cumple (no menos) |
  | Prensado | 7 | 22 | 3,1×, cumple; meta de 30 no alcanzada |

  La prueba de la cuchara de 2.6 comparó dos variantes dentro del mismo build servido por el service worker, así que la comparación relativa sigue valiendo.
- **Criterio de aceptación relativo:** se miden la v1.1.0 y C-22 en la misma corrida (build de producción, 390×844, CPU 4×). En los reposos (vista previa, inmersión, prensado), C-22 da al menos 1,5 veces los cuadros/s de la v1.1.0; en el resto de las fases, no menos que la v1.1.0.
- **Metas, no bloqueantes:** 60 cuadros/s en la inmersión y 30 en el prensado, en las mismas condiciones. Se registran los valores obtenidos aunque no se alcancen.

## Risks / Trade-offs

- **Tiempos discutibles:** hay valores sin un número exacto en el texto ("revolvé suave"). → Se revisan en el mockup y son datos con test, fáciles de ajustar.
- **Escena con dos lógicas** (con y sin `gestures`). → Tests de ambas rutas; sin `gestures` los tests actuales no cambian.
- **Foco atrapado en un `fixed` sobre la página:** el teclado virtual del celular o el scroll de iOS pueden mover la vista. → Bloquear el scroll del documento y usar `100dvh`. Probar en 390×844 con la barra de pestañas.
- **Entrada del historial y React Router:** la entrada que agrega el foco tiene la misma dirección, así que el router no cambia de ruta, pero recibe `popstate`. → El cierre por Atrás se maneja en el panel y se prueba que la ruta y el estado del temporizador no cambian.
- **Mejora de la cuchara incierta:** lo medido indica que el costo es recalcular todo el SVG. → Se acota a una prueba con criterio de corte (D-10).
- **El panel en foco ocupa la barra fija de inicio y la navegación:** el usuario puede no saber cómo salir. → X siempre visible de 44 px y Escape. La salida no depende del estado del temporizador.

## Migration Plan

- Sin migración: `gestures` es opcional, las recetas guardadas siguen válidas y el modo foco no se persiste.
- Rollback: revertir el change. Las recetas propias guardadas después incluirían `gestures`, y la versión anterior los descartaría al validar con Zod, porque el objeto de la directiva no es estricto. Se verifica en el test de importación.

## Open Questions

- Ninguna. La tabla D-03 se aprobó con la revisión 1 y las dudas de interpretación se cerraron en D-08, D-09 y D-10.

## UI Mockups

- **Design system revision**: 8 (`design-system/README.md`, `Approval: approved`; `visual_design.mode: system-and-mockups`).
- **Decision**: yes (2026-12-12)
- **Mockups**: `mockups/` (ver `mockups/README.md`):
  - `focus.html`: botón de entrada y modo foco en marcha, en pausa y en el último paso;
  - `scene-rhythm.html`: ritmo de la escena en la prensa estándar y el bloom de Hoffmann en V60, y la tabla D-03;
  - `steps-motion.html`: animación de la lista de pasos siguientes (revisión 2);
  - `grains-compare.html`: granos en reposo, hoy y optimizado;
  - `decisions-1-grains.html`, `decisions-2-focus.html` y `decisions-3-perf.html`: decisiones por tandas (D-08, D-09 y D-10).

  Ajustes propuestos a D-06 en `mockups/README.md` (flechas junto al título de la fase, botones lado a lado, sin puntos ni "Siguiente" en foco).
- **Approval**: approved (2026-12-12, by user), revisión 2:
  - lista de pasos siguientes sin scroll y con animación (`mockups/steps-motion.html`);
  - propuesta 8: Atrás cierra el modo foco;
  - la misma animación de lista (360 ms) fuera del foco;
  - bloque de rendimiento: granos en reposo con la variante B (D-08), estación detrás del foco fuera de pantalla y capas separadas para lo que se mueve (`mockups/grains-compare.html`).

  Revisión 1 aprobada con cambios (2026-12-12, by user): tabla D-03 y ajustes 1–7 de `mockups/README.md`.
- **Preview**: rendered (2026-12-12, `mockups/previews/c22-01` a `c22-07`, 390×844 y 1440×900, más 375×667)
- **Visual verify**: passed with fixes (2026-12-14, `mockups/verify/c22-v01` a `c22-v09`, dev server; sin errores de consola). Revisado:
  - modo foco en marcha (390×844 y 1440×900), en pausa y en el último paso (390×844), contra `previews/c22-02` a `c22-04`: coinciden;
  - botón de entrada junto al de sonido en la vista normal (`c22-v05`);
  - salida con Escape y con Atrás del navegador (la ruta no cambia y la preparación sigue); la X, con tests de componente;
  - prensa estándar, romper costra: cuchara desde arriba en el segundo 5 y reposo de costado en el 30, con 175 granos en reposo a un solo ángulo (`c22-v06`, `c22-v07`);
  - cronograma fuera del foco a mitad de la salida y al final (`c22-v08`, `c22-v09`).

  Diferencias encontradas y corregidas en la verificación:
  - (blocker) el panel en foco quedaba debajo del encabezado y de la barra de pestañas, porque `<main>` es su propio contexto de apilamiento: se levanta `<main>` mientras el foco está abierto;
  - (major) en escritorio la escena medía 180 px por el tope del panel normal: en foco ocupa sus 320 px;
  - (major) en el cronograma, el FLIP pisaba el deslizamiento de la fila que sale, medía posiciones relativas a la ventana (un scroll entre dos pasos hacía saltar la lista) y la fila que sale bajaba 40 px al aparecer "Completados (1)". Ahora la fila se queda en su lugar mientras se desliza y se apaga, y las demás suben desde donde estaban.

  Sin revisar en captura: pausa y último paso a 1440×900 (misma distribución que en marcha).
