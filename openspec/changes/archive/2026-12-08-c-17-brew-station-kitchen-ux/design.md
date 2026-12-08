# Design

## Context

- La estación vive en `src/features/brewing/views/BrewStationView.tsx`:
  - `BrewControls.tsx` maneja intensidad, café y agua.
  - `GrindRecommendationBadge.tsx` muestra la molienda.
  - `PhaseTimelinePreview.tsx` muestra el cronograma.
  - `BrewTimer.tsx` arma el reloj, la escena, la tarjeta del paso, las flechas, los puntos y las acciones.
- El temporizador usa el motor puro `src/domain/timer/brew-timer.engine.ts` (`startTimer`, `pauseTimer`, `resumeTimer`, `resetTimer`, `jumpToPhase`) a través de `useBrewTimer`. Este change no toca el motor.
- Las alertas pasan por `useKitchenAdapters` → `audio.playEvent(event)`, y ya existen los pulsos 3-2-1, el tono de fase y el de final. 
- La molienda hoy es `method.baseGrindKey` (texto) más `resolveGrindTip()`, que devuelve el ajuste `finer | standard | coarser`. No hay datos numéricos.
- Restricciones del proyecto:
  - `src/domain/` sin DOM.
  - Las Web APIs van solo en `src/adapters/`.
  - Textos en i18n, cero hex sueltos y cero emojis.
  - Animaciones solo con `transform` y `opacity`, respetando `prefers-reduced-motion`.
  - El estado de alta frecuencia del timer queda aislado.

## Goals / Non-Goals

**Goals:**
- Iniciar y pausar sin buscar el botón: con el dial, con la barra fija y con el modo cocina.
- Que la dosis se ajuste con el pulgar y se entienda cuánto rinde.
- Dar una referencia de molienda simple y compacta, nítida, y un rango con fuente.

**Non-Goals:**
- Tabla de clics por molinillo. Necesita un catálogo de datos propio con fuentes por modelo.
- Swipe vertical, cambios en el motor del temporizador, cambios en Espresso más allá de ocultar las tazas.

## Decisions

### D-01 Estimación de tazas en el motor puro
`estimateCups({ totalWaterMl, coffeeGrams, cupSizeMl })` vive en `src/domain/brewing/scaling.engine.ts`, junto a `estimateTablespoons`.
- Resta una retención de 2 ml por gramo (`GROUNDS_RETENTION_ML_PER_GRAM = 2`), redondea al medio más cercano con un mínimo de `0.5`, y lanza un error tipado ante entradas no finitas o una taza no positiva.
- Los tamaños son constantes del dominio: `CUP_SIZES_ML = { small: 150, medium: 240, large: 350 }`.
- *Supuesto*: 2 ml/g es la retención habitual de filtro e inmersión. Para AeroPress es algo menor, pero alcanza para una estimación "≈".
- *Alternativa descartada*: dividir el agua total sin restar la retención. Sobrestima alrededor de un 12 %.

### D-02 Controles −/+ con repetición
Un componente `DoseStepper` envuelve cada campo con un − y un + (44×44, `aria-label` desde i18n).
- **Repetición**: al mantener apretado, `pointerdown` aplica un paso, espera 400 ms y repite cada 90 ms hasta `pointerup`, `pointercancel` o `pointerleave`.
- **Gestos del sistema**: `user-select: none` y `-webkit-touch-callout: none` evitan el menú contextual de iOS.
- **Teclado**: Enter y Espacio aplican un solo paso, sin repetición.
- **Cálculo**: el paso se aplica sobre el valor parseado. Si el campo es inválido, parte del `defaultDoseGrams`. El resultado se acota a `[1, 2000]` y entra por los handlers existentes (`handleCoffeeChange` / `handleWaterChange`), así no se duplica el escalado.
- **Pista visual**: el número va dentro de su propio recuadro con borde y `cursor: text`. Sin ícono de lápiz: dentro de otra tarjeta, el recuadro ya se lee como campo (pedido del usuario, 2026-12-07).

### D-03 Rendimiento en 3 tamaños, a la derecha del título del agua
- **Ubicación**: va en la fila del título del pozo de agua, alineado a la derecha, en el lugar que ocupaba la temperatura: `Agua total ……… 1½ ☕ · 1 ☕ · ½ ☕`. Queda simétrico con "~2 cdas" en el pozo de café.
- **Formato**: 12 px, con números e íconos en `--text-primary` y las tazas de 11, 13 y 15 px de alto.
- **Temperatura**: pasa a la fila del pie, a la derecha del rango (`Rango sugerido: 150–600 ml · 93 °C`), en lugar de "±10 ml".
- **Cálculo**: cada número sale de `estimateCups` con su `CUP_SIZES_ML`. Las fracciones se muestran como `½` en fuente sans.
- **Accesibilidad**: un texto `sr-only` da la versión hablada ("Rinde aproximadamente 1½ tazas chicas, 1 taza mediana, ½ taza grande").
- No agrega altura: los pozos de café y agua quedan iguales (121 px a 390×844).
- Se oculta en Espresso.
- *Descartado (2026-12-07)*: el selector de tamaño, la fila con tarjeta, la línea suelta debajo de los pozos y las tazas pegadas al título del lado izquierdo.

### D-04 Catálogo de rangos de molienda con fuente
`src/data/grind/grind-reference.ts` se valida con un esquema Zod propio (`src/domain/schemas/grind.schema.ts`). No toca `BrewMethodSchema`, así el cambio no alcanza al catálogo crítico de métodos.
- **Rangos por método (µm)**:
  - V60: 400–700.
  - Chemex y Melitta: 410–930, la entrada general de pour-over. La fuente no tiene una entrada propia para Melitta.
  - AeroPress: 320–960.
  - Prensa francesa: 690–1300.
  - Espresso: 180–380.
- **Fuente**: `{ name: 'Honest Coffee Guide', url: 'https://honestcoffeeguide.com/coffee-grind-size-chart/', accessedOn: '2026-12-07' }`. La página la actualizó por última vez el 10/11/2025 y aclara que los rangos son orientativos.
- **Tests**: cada método del catálogo tiene un rango, con `min < max` y todo dentro de 0–1400.

### D-05 Referencia de molienda a la derecha, desvanecida en la tarjeta
Mismo recurso que el hero del inicio: la referencia ocupa la **mitad derecha del encabezado** de la tarjeta de molienda, de borde a borde (`.grind-visual`, 52 % de ancho, detrás del texto).
- **Desvanecido**: un degradé la funde hacia la izquierda en el marrón de la tarjeta (`--bg-surface` → transparente en el 50 %) y un poco hacia abajo.
- **Nitidez**: la mitad visible se ve nítida, sin filtros de brillo ni desenfoque.
- **Texto**: queda a la izquierda, con un ancho máximo del 62 %. La etiqueta "Estándar" lleva un fondo oscuro translúcido para leerse sobre la imagen.
- **Altura**: el bloque mide 121 px, sin franja extra.

**Elegido por el usuario (2026-12-07): foto macro** (opción A del mockup), con **una sola serie de fotos que cumpla todo**: primer plano, nitidez, misma luz y mismo encuadre en todos los niveles, y una licencia que permita usarla.

**Serie elegida**: Wikimedia Commons, autor **Alorin**, licencia **CC BY 4.0**. Son ~14 g del mismo café en el mismo bol blanco de 70 mm, con la misma luz, a cuatro puntos de molienda. Los originales son PNG de 3167×3167 px; con un recorte central de ~1000 px el bol desaparece y queda la molienda a pantalla completa, nítida.
- fina: `File:Finely_grounded_coffee_beans_in_white_bowl.png`
- media: `File:Grounded_coffee_beans_in_white_bowl.png`
- media-gruesa: `File:Less_coarsely_grounded_coffee_beans_in_white_bowl.png`
- gruesa: `File:Coarsely_grounded_coffee_beans_in_white_bowl.png`

Nivel por método (catálogo de D-04, ahora con 4 niveles):
- Espresso → fina.
- V60, AeroPress y Melitta → media.
- Chemex → media-gruesa (coincide con su `baseGrind` "Media-gruesa").
- Prensa francesa → gruesa.

Licencia y descarga:
- **CC BY 4.0 exige crédito**. El pie de la tarjeta muestra "Foto: Alorin, CC BY 4.0", con enlace al archivo en Commons, junto a "Fuente". Además se registra en `design-system/brand.md`.
- **Descarga**: con permiso explícito del usuario se descargan los 4 originales de Commons, se recortan al centro y se exportan a `public/images/grind/{fine,medium,medium-coarse,coarse}.jpg` (600×400, menos de ~70 KB). `design-system/README.md` sube a la revisión 6, solo por assets.

Alternativas descartadas (2026-12-07):
- **Las de Pexels** (`36343661`, `33371822`, `20385579`, `7125650`): eran de autores y encuadres distintos y no formaban una serie pareja.
- **Las imágenes que mandó el usuario**:
  - La 1 tiene marca de agua de 123RF (licencia paga).
  - La 4 tiene tamaño de vista previa de iStock (licencia paga).
  - La 2 y la 3 son de una misma serie, pero no se pudo rastrear su origen sin una búsqueda inversa por imagen. Tampoco aparecen en las guías de molienda revisadas (Trade, Homegrounds, Honest Coffee Guide), así que su licencia es desconocida.
- **El aglomerado de puntos SVG** (opción B del mockup).

Detalles comunes:
- **Accesibilidad**: la referencia es `aria-hidden`, y el nivel se anuncia como texto.
- Al pie sigue la línea "Partícula orientativa **400–700 µm**" con el enlace "Fuente".
- *Descartado (2026-12-07)*:
  - La escala de 7 niveles.
  - Las fotos oscurecidas en franja superior.
  - La textura CSS de `radial-gradient`.
  - La miniatura, la franja y los chips de partículas.
  - Las imágenes de referencia del usuario, que tienen marca de agua de un tercero.

### D-06 Dial como botón
El anillo (`.brew-timer-ring`) pasa a ser un `<button>` con `aria-label` igual al de la acción principal. La escena SVG queda fuera del botón. Debajo del total se muestra una pista corta ("Tocá para empezar", "Tocá para pausar", "Tocá para seguir") en `--text-muted`. Al presionar: `scale(0.97)` en 120 ms. En `completed` o con dosis inválida, queda `disabled`.

### D-07 Modo cocina y barra de inicio (debajo de 1024 px)
- **Activación**: `isKitchenMode = status === 'running' || status === 'paused'`.
- **Resumen**: `BrewStationView` reemplaza la sección de controles por `BrewSessionSummary` (receta · café g · agua ml · 1:16 · 93 °C, con ícono de candado).
- **Desplazamiento**: al pasar de `idle` a `running`, el temporizador recibe `scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' })`, con `scroll-margin-top` igual al alto del encabezado sticky. Solo ocurre en el gesto de inicio, nunca durante la ejecución.
- **Barra de inicio**: `StickyStartBar` se muestra en `idle` con dosis válida cuando un `IntersectionObserver` informa que el temporizador no está visible. Al tocarla llama a `timerRef.current.start()` y hace el mismo desplazamiento. En desktop no aparece, porque el temporizador ya es sticky.

### D-08 Vista previa con swipe
El estado local de `BrewTimer` suma `peekIndex: number | null`. La tarjeta escucha pointer events con `touch-action: pan-y`, así el scroll vertical queda para el navegador.
- **Intención horizontal**: se decide tras 8 px de movimiento con `|dx| > |dy|`. Después se toma `setPointerCapture` y se ignoran otros dedos.
- **Arrastre**: se escribe `transform: translateX()` directo en el elemento, no mediante variables CSS. Más allá del primer o último paso se aplica resistencia (`dx * 0.3`).
- **Al soltar**: cambia de paso si `|dx| > 25 %` del ancho o si la velocidad supera 0.11 px/ms. La tarjeta sale en 200 ms con `--ease-out` y la nueva entra desde el lado opuesto. Si no cambia, vuelve a su lugar en 200 ms.
- **En `idle`**: el swipe usa `onPreviewPhaseChange`, igual que las flechas.
- **En `running` o `paused`**: el swipe fija `peekIndex`, la tarjeta muestra "Vista previa · Paso N" y "Volver al paso actual", y se limpia a los 5 s, al tocar volver o al cambiar `activeIndex`. La escena y el reloj no se tocan.
- **Movimiento reducido**: fundido de opacidad de 150 ms, sin desplazamiento.
- *Alternativa descartada*: que el swipe salte de fase durante la ejecución, como las flechas. Un roce accidental movería el reloj, y lo que se necesita en la mesada es espiar el próximo paso.

### D-09 Pasos completados del cronograma
`PhaseTimelinePreview` recibe `liveState`, que ya existe. En `running` o `paused`, las filas con `index < activeIndex` salen así:
1. Se aplica `translateX(24px)` y `opacity: 0` en 220 ms con `--ease-out`.
2. La fila sale del flujo.
3. Las filas restantes se reacomodan con FLIP: se mide la posición anterior y se anima `translateY` hasta 0 en 200 ms. Así no se anima `height`.

La fila "Completados (N)" es un botón con `aria-expanded`. Al expandirse, muestra las filas terminadas atenuadas, sin animación de entrada. Con movimiento reducido, la salida es solo de opacidad y no hay FLIP.

### D-10 Reinicio en dos toques
Un estado local `confirmingReset` dura 3 s. El primer toque cambia la etiqueta a "Tocá de nuevo para reiniciar", aplica el estilo de advertencia (`--status-warning`) y lo anuncia en la región viva. El segundo toque llama a `timer.reset()`. Funciona igual con dedo, teclado y lector de pantalla.
- *Alternativa descartada*: mantener apretado para reiniciar. No sirve con teclado ni con lector de pantalla.
- *Alternativa descartada*: "Deshacer". Exige que el motor restaure un tiempo arbitrario.

### D-11 Adaptador de vibración
`src/adapters/vibration.adapter.ts` expone `createVibrationAdapter({ navigatorLike })` con `pulse(event)`: `[40]` al cambiar de fase y `[80, 60, 80]` al completar. Respeta `muted` y no hace nada si no existe `vibrate`. `useKitchenAdapters.playEvent` lo llama junto al audio solo para `phase_transition` y `brew_completed`, no para los pulsos 3-2-1.

## Risks / Trade-offs

- [El swipe puede chocar con el scroll vertical en Android] → Se usa `touch-action: pan-y` y la intención horizontal se decide a los 8 px. Se prueba en un dispositivo real durante verify.
- [El desplazamiento automático al iniciar puede desorientar] → Ocurre solo en el gesto de inicio. Sin animación con movimiento reducido.
- [Vibración: Safari en iOS no soporta `navigator.vibrate`] → La función se degrada sin errores. El sonido y el destello visual siguen funcionando.
- [Los rangos en micrones son orientativos y la fuente es una sola] → Se cita la fuente y la fecha de consulta, y la interfaz dice "orientativa". El catálogo queda listo para sumar fuentes.
- [El FLIP del cronograma agrega complejidad] → Está aislado en un hook (`useFlipList`) con test, y se desactiva con movimiento reducido.

## Migration Plan

No hay migración: no cambian las preferencias persistidas ni los esquemas existentes. Para volver atrás alcanza con revertir el commit.

## UI Mockups

- **Design system revision**: 5 (`design-system/README.md`, `Approval: approved`; coincide con `visual_design.revision: 5` y `mode: system-and-mockups`).
- **Decision**: yes (2026-12-07)
- **Mockups**: `openspec/changes/c-17-brew-station-kitchen-ux/mockups/station.html`, interactivo, + `mockups/README.md`.
- **Revisión 2026-12-07 (pedida por el usuario)**: el rendimiento muestra los 3 tamaños de taza a la vez en una fila a todo el ancho (sin selector ni preferencia), se quita el ícono de lápiz y la escala de molienda pasa a una línea con el rango en micrones. También se corrigió que "Reiniciar" se veía en reposo. Capturas re-renderizadas: `c17-idle-mobile`, `c17-grind-finer-mobile`, `c17-running-timeline-mobile`, `c17-idle-desktop-1440-full` y `c17-running-desktop`.
- **Revisión 2 del 2026-12-07 (pedida por el usuario)**: rendimiento en una línea discreta y foto real de referencia de molienda. Se aprobó con esas correcciones, pero el usuario después las rechazó.
- **Revisión 3 del 2026-12-07 (pedida por el usuario)**:
  - El rendimiento en tazas pasa junto al título "Agua total".
  - Se quitan las fotos de molienda.
  - Se ofrecen 3 opciones de referencia hechas en CSS (D-05: A, B y C).
  - Capturas: `c17-idle-mobile`, `c17-grind-option-{a,b,c}-mobile-390x844.png` y `c17-idle-desktop-1440-full` (con la opción B).
- **Revisión 4 del 2026-12-07 (pedida por el usuario)**:
  - La temperatura del agua baja al pie del pozo y las tazas quedan pegadas a "Agua total".
  - Se descarta la textura CSS.
  - Se ofrecen 3 opciones nuevas de molienda (D-05: A foto en miniatura, B foto en franja, C partículas minimalistas).
  - Capturas: `c17-idle-mobile`, `c17-grind-option-{a,b,c}-mobile-390x844.png`, `c17-grind-photo-{fine,coarse}.png` y `c17-idle-desktop-1440-full` (con la opción A).
- **Revisión 5 del 2026-12-07 (pedida por el usuario)**:
  - Las tazas pasan a la derecha del título "Agua total".
  - La referencia de molienda va a la mitad derecha del encabezado, desvanecida en el marrón de la tarjeta, con dos opciones: A foto macro y B aglomerado de puntos.
  - Capturas: `c17-idle-mobile`, `c17-grind-option-{a,b}-mobile-390x844.png`, `c17-grind-photo-{fine,coarse}.png`, `c17-grind-dots-{fine,coarse}.png` y `c17-idle-desktop-1440-full` (con A).
- **Revisión 6 del 2026-12-07 (pedida por el usuario)**: se elige la foto macro, y la foto gruesa pasa a la `20385579` (tonos cálidos como fina y media), recortada para ocultar el borde del frasco. Capturas: `c17-grind-option-a-mobile-390x844.png` (media), `c17-grind-photo-fine-mobile-390x844.png` y `c17-grind-photo-coarse-mobile-390x844.png`.
- **Revisión 7 del 2026-12-07 (pedida por el usuario: buscar origen y una serie que cumpla todo)**: se reemplazan las fotos de Pexels por la serie de Alorin (Wikimedia Commons, CC BY 4.0), con 4 niveles y crédito en el pie. Capturas: `c17-grind-photo-{fine,medium,medium-coarse,coarse}-mobile-390x844.png` y `c17-idle-desktop-1440-full`.
- **Approval**: approved (2026-12-07, by user — revisión 7: tazas a la derecha de "Agua total", temperatura en el pie del pozo y referencia de molienda con la serie de Alorin (CC BY 4.0, 4 niveles) a la derecha, desvanecida en la tarjeta, con crédito en el pie)
- **Ajuste posterior (2026-12-08, pedido por el usuario)**: la foto de molienda llegaba al borde de la tarjeta con un corte recto. Se comparó una máscara elíptica (opción 1) contra una rectangular con bordes desvanecidos (opción 2); el usuario eligió la **opción 2**: dos degradés lineales cruzados (`mask-composite: intersect`) que funden la foto a la izquierda, a la derecha y suavemente arriba y abajo. Comparación en `mockups/verify/c17-grind-fade-compare.png`.
- **Visual verify**: passed (2026-12-08 — app real en `localhost:5174` (dev server; 5173 ocupado) vs. mockup aprobado (revisión 7); capturas en `mockups/verify/`; 0 errores de consola).
  - 390×844 en reposo: botones −/+, recuadros de café y agua de 123 px cada uno, tazas a la derecha de "Agua total" ("1½ · 1 · ½", texto accesible correcto), temperatura en el pie, dial con "Tocá para empezar", sin scroll horizontal.
  - 390×844 molienda: foto media de Alorin a la derecha desvanecida en la tarjeta, "Estándar", rango 400–700 µm, "Fuente · Foto: Alorin, CC BY 4.0"; la barra "Listo para empezar · 3:00" aparece cuando el temporizador no se ve.
  - 390×844 en ejecución (46 s): resumen del modo cocina "V60 Estándar (3 Vertidos) · 15 g · 240 ml · 1:16 · 93 °C", "Completados (1)", dial "Tocá para pausar", acciones fijas sobre la barra de pestañas.
  - 1440×900 Chemex: controles visibles junto al temporizador, tazas "3 · 2 · 1", foto media-gruesa, rango 410–930 µm.
  - **No verificado en un teléfono real**: el swipe y la repetición de −/+ al mantener apretado solo se probaron con tests en jsdom; queda pendiente probarlos en un dispositivo.
