# C-20 — Mockups de tamaño de cafetera y descripción por paso

- **Design system**: Revisión 8 (`design-system/tokens.css`, `design-system/brand.js`). Sin tokens ni fotos nuevas.
- **Approval**: approved (2026-12-11, by user), revisión 7
- **Fuentes**: `design.md` D-01 (tabla de tamaños), D-03 (rango alcanzable), D-04 (mensajes), D-05 (topes), D-07 (selector) y D-08 (descripción por paso); capturas de la app real (`/brew/v60` y "Duplicar receta") tomadas el 2026-12-09 como base visual.

## Archivos y estados

`station.html` es interactivo: el selector abre y cierra (Escape también cierra), elegir un tamaño reevalúa rango y avisos, y los −/+ de café recalculan el agua. `editor.html` actualiza contador, vista previa e inserción de marcadores mientras se escribe.

| URL | Estado |
|---|---|
| `station.html` | V60 02 (predeterminado), selector cerrado |
| `station.html?open=1` | Selector abierto, V60 01/02/03 |
| `station.html?method=french&size=500&open=1` | Selector abierto, prensa 350/500/1000/1500 ml |
| `station.html?method=aeropress` | AeroPress Hoffmann: rango 11–15 g y 200–279 ml (hoy dice 11–30 g) |
| `station.html?method=french&size=350&recipe=concentrate` | "No entra": receta propia 1:5 en la prensa de 350 ml |
| `station.html?method=french&size=500&dose=32` | Aviso de agua que nombra la prensa de 500 ml |
| `station.html?size=01&dose=21` | Aviso de café que nombra el V60 01 |
| `station.html?method=aeropress&dose=99` | Tope de entrada: café en 37 g y + deshabilitado |
| `station.html?state=running` | Temporizador en marcha: selector y controles bloqueados |
| `editor.html` | "Duplicar receta" con descripción por paso, marcadores y fase vacía con texto automático |
| `&capture=1` | Oculta el panel de opciones (capturas) |

## Capturas (`previews/`)

Cada estado está en `-mobile-390x844.png` y `-desktop-1440x900.png`:
`c20-01-v60-default`, `c20-02-selector-open-v60`, `c20-03-selector-open-press`, `c20-04-range-aeropress-hoffmann`, `c20-05-range-no-fit`, `c20-06-warning-water-size`, `c20-07-warning-coffee-size`, `c20-08-input-cap`, `c20-09-running-locked`, `c20-12-editor-step-notes` (más `c20-12-editor-step-notes-top-mobile-390x844.png`).

## Propuestas del mockup que ajustan `design.md`

1. **Tope de café vinculado al de agua (ajuste a D-05)**: con los valores de D-05, la AeroPress acepta 69 g de café, y a 1:18,2 eso da 1254 ml, casi el doble del tope de agua (690 ml). El mockup usa como tope efectivo de café `min(tope de café, tope de agua ÷ proporción)` (37 g en Hoffmann).
2. **Marcadores legibles en la descripción (ajuste a D-08)**: en lugar de mostrar `{{waterGrams}}` y `{{cumulativeWaterGrams}}`, el campo usa `{agua}` y `{acumulado}`, con botones para insertarlos y una vista previa "Se verá así" con los gramos de la dosis de referencia. Al guardar se convierten a los marcadores del motor.
3. **Nombres de tamaño de la prensa**: "Prensa 350 ml · 3 tazas", "Prensa 500 ml · 4 tazas", "Prensa 1 L · 8 tazas", "Prensa 1,5 L · 12 tazas" (tazas de 125 ml, como las nombra Bodum).
4. **Etiqueta "Más común"** en el tamaño predeterminado de la lista.

## Variantes compactas (revisión 2, 2026-12-11)

Pedido del usuario: no agrandar la calculadora. El selector de tamaño sale de la tarjeta y pasa al encabezado, junto a la receta. El tamaño se recuerda por cafetera en `localStorage` (D-06) y, si nunca se eligió, se usa el predeterminado. `compact-variants.html` muestra la estación completa con cada combinación (`?v=A|B|C|D&cups=1|2|3`, `&open=1` abre el selector y `&tip=1` el tooltip de tazas).

| Variante | Selector de tamaño | Alto extra |
|---|---|---|
| A · Dos desplegables | Píldora de receta + píldora chica "02" con ícono de cono, en la misma fila | 0 (en móvil la receta se corta: "V60 Estándar (3 Ve…") |
| B · Desplegable dividido | Una sola píldora con dos zonas: receta y "02" separados por una línea | 0 |
| C · Ícono con insignia | Botón cuadrado de 48 px con el cono y una insignia "02" | 0 |
| D · Junto al nombre | Chip "02" al lado de "Hario V60", porque el tamaño es de la cafetera | 0 |

| Tazas | Indicador |
|---|---|
| 1 · Íconos + tooltip | Los íconos actuales con un ícono de información; al tocar se abre "Rinde aproximadamente" con las 3 tazas y sus ml |
| 2 · Texto + tooltip | "≈ 1 taza" (la mediana) con el mismo tooltip |
| 3 · Línea bajo los pozos | Texto "Rinde ≈ 1½ tazas chicas · 1 mediana · ½ grande" (suma una línea) |

Capturas: `previews/c20-v{A..D}-{closed,open}-*.png`, `previews/c20-cups{1,2}-tooltip-*.png`, `previews/c20-cups3-line-*.png` y las hojas `c20-compact-variants-mobile-sheet.png`, `c20-compact-variants-desktop-sheet.png` y `c20-cups-variants-mobile-sheet.png`.

La variante elegida reemplaza al selector dentro de la tarjeta de `station.html`; los demás estados de ese archivo (rango, "no entra", avisos, topes) no cambian.

## Revisión 3 (2026-12-11): B y D con talles

El usuario eligió B y D para el selector, y la variante 3 para las tazas.

- **Talles S/M/L/XL** como etiqueta corta del tamaño, más la capacidad: "M · 600 ml". La lista muestra el talle, el nombre comercial ("V60 02 · 1–4 tazas"), el rango de café y "hasta X". Talles por cafetera: V60 01/02/03 = S/M/L; Chemex 3/6/8/10 = S/M/L/XL; Melitta 1x2/1x4/1x6 = S/M/L; AeroPress Go/Original/XL = S/M/L; prensa 350/500/1000/1500 = S/M/L/XL; canasta simple/doble/triple = S/M/L.
- **B pulido**: la zona del tamaño muestra el talle resaltado y la capacidad ("M 600 ml"), y cada zona tiene su propio estado al pasar el puntero.
- **D pulido**: chip "M 600 ml" al lado del nombre. Con nombres largos ("Prensa francesa") en 390 px, el chip baja a la línea de abajo.
- **Tazas 3**: una fila "Rinde ≈" con tres celdas (ícono, cantidad, tipo de taza y sus ml), debajo de los pozos.
- **Tooltip de tazas 2**: "Con 240 ml rinde: 1½ tazas chicas de 150 ml · 1 taza mediana de 240 ml · ½ taza grande de 350 ml".

URLs: `compact-variants.html?v=B|D&m=v60|press&cups=2|3` (`&open=1`, `&tip=1`). Capturas: `previews/c20-r3-*` y las hojas `c20-r3-BD-mobile-sheet.png`, `c20-r3-cups-mobile-sheet.png` y `c20-r3-desktop-sheet.png`.

## Revisión 4 (2026-12-11): elegida B + tazas en una línea

`station.html` ya usa la variante elegida: el tamaño es la zona derecha de la píldora de la receta ("M 600 ml") y el rendimiento es una sola línea de texto bajo los pozos ("Rinde ≈ 1½ chicas 150 · 1 mediana 240 · ½ grande 350 ml"), sin tarjeta. Se verificó que la línea entra en un renglón a 390 y 360 px. Las capturas `c20-01` a `c20-09` de `previews/` son de esta revisión; las hojas resumen son `c20-final-mobile-sheet.png` y `c20-final-desktop-sheet.png`. `compact-variants.html` queda como registro de la exploración.

## Revisión 5 (2026-12-11): capacidad por volumen y aviso "Cerca del límite"

El usuario detectó que "no entra" con 150 ml en una prensa de 350 ml no tenía sentido: el tope de café de la prensa era una aproximación para proporciones normales, no un límite físico. Cambios en `station.html`:

- **Cafeteras de inmersión (prensa francesa y AeroPress)**: el límite es el volumen total, `café × 1,1 ml/g + agua ≤ capacidad`, con mínimos de café y de agua. Capacidades: prensa 350/500/1000/1500 ml (Bodum) y AeroPress Go/Original/XL 237/296/591 ml (8/10/20 oz, AeroPress). El 1,1 ml/g sale de la densidad medida del café molido (ver `design.md` D-02; hasta la revisión 7 era 1,7).
- **Conos (V60, Melitta) y Chemex**: siguen con rangos separados de café y agua.
- **Un solo mensaje a la vez**: advertencia, "Cerca del límite" (desde el 90 % de un máximo, con estilo neutro) o "No entra" (reemplaza a la advertencia). Los pozos ya no repiten "No entra": muestran "Rango sugerido: —".

| URL | Estado |
|---|---|
| `station.html` | V60 02 (predeterminado), selector cerrado |
| `?open=1` / `?method=french&size=500&open=1` | Selector abierto (V60 y prensa) |
| `?method=aeropress` | AeroPress Hoffmann: rango 11–15 g y 200–279 ml |
| `?method=french&size=350&recipe=concentrate&dose=30` | 1:5 en la prensa de 350 ml: entra (30 g + 150 ml ≈ 183 ml), sin aviso |
| `?method=french&size=350&dose=18` | Cerca del límite: ~320 de 350 ml |
| `?method=french&size=350&dose=20` | Supera la capacidad: ~355 ml |
| `?size=01&dose=21` | Aviso de café en V60 01 |
| `?size=01&recipe=concentrate` | "No entra": 1:5 en V60 01 |
| `?method=aeropress&dose=99` | Tope de entrada: 37 g y + deshabilitado |
| `?state=running` | Selector bloqueado |

Capturas: `previews/c20-01` a `c20-11` (estación) y `c20-12` (editor), en `-mobile-390x844.png` y `-desktop-1440x900.png`. El modelo se verificó con un script contra todo el catálogo: ningún valor dentro del rango sugerido avisa (71.372 combinaciones de receta, perfil y tamaño) y ninguna receta avisa ni queda "cerca del límite" con su dosis por defecto.

## Revisión 6 (2026-12-11): textos cortos

Pedido del usuario: avisos cortos, sin redundancias ("…superan los 500 ml de la prensa de 500 ml"), que se lean de un vistazo.

- Cada aviso es un título de una o dos palabras y una frase con el número y, si hace falta, la acción. Nunca repite el nombre ni la capacidad del tamaño: ya se ven en la píldora.
- Títulos: "Poco café", "Poca agua", "Demasiado café", "Demasiada agua", "Se desborda", "Casi lleno" (antes "Cerca del límite") y "No entra con 1:{ratio}". Se elimina "Advertencia de rango físico".
- Ejemplos: "Ocupa ~367 ml y entran 350. Bajá la dosis o elegí un tamaño mayor."; "Ocupa ~331 ml de 350. Dejá lugar para revolver."; "Máximo 20 g: el cono desborda. Bajá la dosis o elegí un tamaño mayor."; "Llegar a 120 ml pide 24 g y el máximo es 20 g. Elegí otro tamaño u otra receta." Tabla completa en `design.md` D-04.
- Lista de tamaños sin la marca repetida ("02 · 1–4 tazas", "Original", "3 tazas"), café como "desde 12 g de café" y pie "Queda guardado para la próxima vez."
- Nota del selector bloqueado: "Detené el temporizador para cambiar el tamaño."
- En espresso no hay "Casi lleno": el rango de la canasta es de dosis y 20 g en una doble es normal.

Capturas `c20-01` a `c20-11` re-renderizadas a 390×844 y 1440×900, sin errores de página, sin desborde horizontal y con un solo cuadro de aviso por estado.

## Revisión 7 (2026-12-11): vuelven los títulos explícitos

Pedido del usuario: los títulos cortos de la revisión 6 ("Se desborda", "Casi lleno", etc.) no gustaron; lo que se acorta es el texto, no el título.

- Títulos fijos, como antes: "Advertencia de rango físico", "Cerca del límite" y "No entra". Reemplazan a los de la revisión 6.
- Los textos siguen cortos y sin repetir el tamaño. "No entra" lleva la proporción en el texto ("Con 1:5, llegar a 120 ml pide 24 g y el máximo es 20 g. Elegí otro tamaño u otra receta.").
- Se evita "desborda" también en el texto: café alto en el cono dice "Máximo 20 g: no entra en el cono."; agua alta, "Máximo 320 ml: supera la capacidad."

Capturas `c20-01` a `c20-11` re-renderizadas a 390×844 y 1440×900, sin errores de página, sin desborde horizontal y con un solo cuadro por estado.

## Revisión 8 (2026-12-12): 1,1 ml/g por gramo de café

Pedido del usuario: comprobar la fórmula con fuentes. La constante pasa de 1,7 a 1,1 ml/g, según la densidad de partícula del café molido (0,91–0,92 g/cm³; ver `design.md` D-02). Los textos no cambian; cambian los números de los ejemplos: prensa de 350 ml con 20 g, ~355 ml; con 18 g, ~320 ml; AeroPress Hoffmann, 11–15 g. Capturas `c20-04` a `c20-07` y `c20-10` re-renderizadas. Los ejemplos de las revisiones anteriores quedan como registro.

## Cómo abrirlo

Servir la raíz del repo (`mockups-static` en `.claude/launch.json`, o `python -m http.server 8731 --bind 127.0.0.1`) y abrir `http://127.0.0.1:8731/openspec/changes/c-20-brewer-sizes-and-step-notes/mockups/station.html` o `.../editor.html`.

## Simplificaciones

El encabezado, la navegación y el panel del temporizador son versiones simplificadas; el temporizador, la escena y las fases no cambian en C-20. Las tazas y cucharadas son aproximadas. Los textos de aviso son borradores para `ui.json`.
