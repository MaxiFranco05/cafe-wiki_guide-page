# Design

## Context

- Los umbrales viven en `method.thresholds` (`src/data/methods/*.ts`) y modelan un solo tamaño por cafetera. `calculateScaledRecipe` llama a `evaluateRangeThresholds(method.thresholds, café, agua)` (`src/domain/brewing/scaling.engine.ts:294`).
- C-19 separó el mensaje de agua del de café (`brew.warnings.waterAboveMax` / `waterBelowMin` con `warningParams`) y ya está archivado en los specs principales (tarea 0.1). C-20 agrega requisitos nuevos y no modifica ese.
- Los topes de café y agua de prensa y AeroPress son separados (café máximo 65 g y 30 g). Ese tope de café era un sustituto del volumen: la auditoría del mockup mostró que una prensa de 350 ml "no admite" una receta 1:5 de 150 ml, cuando en realidad entra.
- "Rango sugerido" en `BrewControls.tsx` muestra `minCoffeeGrams–maxCoffeeGrams` y `minWaterMl–maxWaterMl` fijos, sin mirar la proporción de la receta.
- Los campos y los −/+ usan un tope fijo de 2000: `MAX_SAFE_BREW_INPUT` en `brew-station.helpers.ts`, `MAX_VALUE` en `DoseStepper.tsx` y `max="2000"` en `BrewControls.tsx` y `EspressoYieldCards.tsx`.
- Las preferencias por cafetera están en `MethodPreferenceConfigSchema` (`src/adapters/storage.adapter.ts`): `coffeeGrams`, `waterMl`, `profileId`, `selectedRecipeId`.
- El creador ya guarda una instrucción por fase en todo el flujo, pero el editor no tiene un campo para escribirla:
  - El borrador (`CustomRecipeDraftSchema.phases[].instruction`, máximo 240) la recibe.
  - El formulario (`EditorForm.phases[].instruction`) la carga del texto original al duplicar.
  - `buildCustomRecipe` la convierte en `customInstruction`.
  - El cronograma y el temporizador la interpolan.

## Goals / Non-Goals

**Goals:**
- Que avisos, rango sugerido y topes correspondan a la cafetera real del usuario.
- Que en prensa y AeroPress el límite sea el volumen que ocupan café y agua juntos, no un tope de café aparte.
- Que nunca se muestre un "rango sugerido" que dispare un aviso.
- Un aviso "Cerca del límite" desde el 90 % de un máximo de capacidad.
- Un solo mensaje a la vez: título explícito y un texto corto con el número y, si hace falta, la acción.
- Cero cambios visibles en V60, Chemex, Melitta y espresso para quien no elige tamaño (el predeterminado es el actual). En prensa y AeroPress cambia el rango sugerido, porque cambia el modelo de capacidad.
- Descripción propia por paso en recetas personalizadas.

**Non-Goals:**
- Escalar el dibujo de la escena según el tamaño.
- Cambiar dosis por defecto o proporciones de las recetas.
- Tamaños propios definidos por el usuario.
- Línea de tiempo de gestos de la animación (change aparte).

## Decisions

### D-01 Catálogo de tamaños
Cada tamaño tiene un tipo de límite (`kind`):
- `separate` (V60, Chemex, Melitta): rangos de café y de agua independientes. El café queda en el cono y a la jarra solo baja el líquido, así que el café no ocupa lugar en el recipiente del agua.
- `volume` (AeroPress, prensa francesa): café mínimo, agua mínima y capacidad total. El café y el agua comparten el recipiente.
- `coffee` (espresso): solo rango de café de la canasta.

| Cafetera | Tamaño (id) | Talle | Límite | Fuente |
|---|---|---|---|---|
| V60 | `01` (1–2 tazas) | S | café 8–20 g, agua 120–320 ml | Hario, práctico 240–320 ml |
| | **`02`** (1–4 tazas) | M | café 10–36 g, agua 150–600 ml | Actual |
| | `03` (1–6 tazas) | L | café 15–60 g, agua 250–1000 ml | Fuentes entre 700 y 1000 ml |
| Chemex | `3` tazas | S | café 12–28 g, agua 180–450 ml | 15 oz ≈ 444 ml |
| | **`6`** tazas | M | café 20–55 g, agua 300–900 ml | Actual, 30 oz ≈ 887 ml |
| | `8` tazas | L | café 25–72 g, agua 400–1180 ml | 40 oz |
| | `10` tazas | XL | café 30–90 g, agua 500–1470 ml | 50 oz |
| Melitta | `1x2` | S | café 8–20 g, agua 120–350 ml | |
| | **`1x4`** | M | café 10–35 g, agua 150–550 ml | Actual |
| | `1x6` | L | café 15–48 g, agua 250–750 ml | 75 cl |
| AeroPress | `go` | S | café ≥ 10 g, agua ≥ 80 ml, total 237 ml | 8 oz (AeroPress) |
| | **`original`** | M | café ≥ 11 g, agua ≥ 80 ml, total 296 ml | 10 oz (AeroPress). Agua mínima 150 → 80 para concentrados (Alan Adler) |
| | `xl` | L | café ≥ 20 g, agua ≥ 150 ml, total 591 ml | 20 oz (AeroPress) |
| Prensa francesa | `350` ml (3 tazas) | S | café ≥ 10 g, agua ≥ 150 ml, total 350 ml | Bodum Chambord, tazas de 125 ml |
| | `500` ml (4 tazas) | M | café ≥ 12 g, agua ≥ 180 ml, total 500 ml | Bodum Chambord |
| | **`1000`** ml (8 tazas) | L | café ≥ 12 g, agua ≥ 180 ml, total 1000 ml | Actual, Bodum Chambord |
| | `1500` ml (12 tazas) | XL | café ≥ 30 g, agua ≥ 500 ml, total 1500 ml | Bodum Chambord |
| Espresso | `single` | S | café 7–11 g | |
| | **`double`** | M | café 14–22 g | Actual |
| | `triple` | L | café 19–25 g | |

- En negrita, el predeterminado. En V60, Chemex, Melitta y espresso sus valores son los umbrales de hoy. En AeroPress y prensa los mínimos son los de hoy (salvo el agua de la AeroPress) y el máximo pasa a ser el volumen total.
- Esquema Zod `BrewerSizeSchema` en `src/domain/schemas/brewer-size.schema.ts`, unión discriminada por `kind`, y datos en `src/data/methods/brewer-sizes.ts`.
  - Invariantes en `superRefine`: mínimos ≤ máximos; en `volume`, los mínimos entran en la capacidad (`café mínimo × 1,1 + agua mínima ≤ total`); un solo predeterminado por cafetera; el máximo de agua o el total (el de café en espresso) crece de un tamaño al siguiente.
  - Cada tamaño tiene `tier` (S/M/L/XL), `labelKey` y `detailKey` en `methods.json`. El nombre no repite la marca, porque la lista ya la nombra en su título: "02 · 1–4 tazas", "Original", "3 tazas".

*Alternativa descartada*: un solo tamaño "grande" para todas las cafeteras. Elimina avisos útiles para quien tiene la versión chica.
*Alternativa descartada*: topes separados de café y agua también en prensa y AeroPress. Rechaza recetas que entran (1:5 en una prensa de 350 ml) y acepta otras que desbordan.

### D-02 Modelo de capacidad y evaluación
- `resolveSizeThresholds(method, sizeId) → RangeThreshold` construye los umbrales del tamaño sobre los del método: mantiene las claves de mensaje y los umbrales de molienda, y cambia mínimos y máximos. `calculateScaledRecipe` recibe un `method` con esos umbrales (`withBrewerSize(method, sizeId)`), así que su firma no cambia.
- `RangeThresholdSchema` suma `maxTotalVolumeMl` opcional. En un tamaño `volume`, `resolveSizeThresholds` lo completa con el total y llena `maxCoffeeGrams` y `maxWaterMl` con los máximos implícitos (`(total − agua mínima) / 1,1` y `total − café mínimo × 1,1`), para que los usos actuales sigan tipando. Con `maxTotalVolumeMl` presente, el validador no evalúa esos dos máximos por separado.
- Volumen ocupado = café × `BED_ML_PER_G` + agua, con `BED_ML_PER_G = 1,1` (constante en `src/domain/schemas/brewer-size.schema.ts`, aprobada el 2026-12-12).
  - Sale de la densidad de partícula del café tostado molido, 0,91–0,92 g/cm³ (picnómetro con tolueno, Nakilcioğlu-Taş y Ötleş, 2019): 1 / 0,91 ≈ 1,1 ml/g. Es el volumen del café recién mojado, con gas en los poros.
  - Ya empapado ocupa menos: la densidad real del sólido es 1,09–1,36 g/cm³ (picnómetro de helio, Singh et al., 1997), o sea 0,74–0,92 ml/g. El 1,1 deja ese margen.
  - Reemplaza al 1,7 inicial, que salía de la densidad del grano entero (incluye el hueco interno que la molienda abre) y sobrestimaba.
  - Es distinto de `GROUNDS_RETENTION_ML_PER_GRAM = 2` (agua que retiene el café, usada para el rendimiento en tazas).
- Orden de evaluación: café debajo del mínimo, agua debajo del mínimo, volumen sobre el total (o café y agua sobre sus máximos en `separate` y `coffee`), y recién después el aviso de cercanía. El primero que se cumple decide el mensaje.
- `status` no cambia de valores (`ok`, `below_min`, `above_max`, `invalid_input`); `breachedReasons` suma `volume_above_max`.
- Aviso de cercanía: con `status: "ok"`, el validador devuelve `noticeKey` y `noticeParams` cuando un máximo de capacidad llega al 90 % (`NEAR_LIMIT_RATIO = 0.9`): el volumen total en `volume`, o el café o el agua en `separate` (el que esté más cerca). En espresso no hay aviso de cercanía, porque el rango de la canasta es un rango de dosis y 20 g en una doble es normal. Sin cercanía, `noticeKey: null`.
  - Va en un campo aparte para no cambiar el contrato vigente: un borde exacto sigue dando `status: "ok"` y `warningKey: null`.

*Alternativa descartada*: un quinto parámetro en `calculateScaledRecipe`. Toca todas las llamadas existentes sin ganar nada.
*Alternativa descartada*: un estado `near_max`. Cambia el resultado de los bordes exactos que el spec principal ya define como `"ok"`.

### D-03 Rango sugerido alcanzable
Función pura `suggestedRange(thresholds, ratio, isEspresso)`:
- `separate`: café = [max(café mín, agua mín / r), min(café máx, agua máx / r)].
- `volume`: café = [max(café mín, agua mín / r), total / (1,1 + r)].
- agua = café × r con los mismos bordes; en espresso, solo café.
- Redondeo hacia adentro: café [⌈mín⌉, ⌊máx⌋], agua [⌈mín × r⌉, ⌊máx × r⌋], para que todo valor mostrado evalúe `"ok"` (con o sin aviso de cercanía).
- Si ⌈mín⌉ > ⌊máx⌋, devuelve `{ fits: false }` con el dato que lo impide (D-04).

Ejemplos verificados con el motor: prensa 350 a 1:5 → 30–57 g y 150–286 ml; prensa 350 a 1:16,67 → 10–19 g y 167–328 ml; prensa 500 a 1:16,67 → 201–469 ml de agua; AeroPress Original a 1:18,18 (Hoffmann) → 11–15 g y 200–279 ml; V60 02 a 1:16 → 10–36 g y 160–576 ml; V60 01 a 1:5 → no entra.

### D-04 Un mensaje a la vez, título explícito y texto corto
- La estación muestra un solo cuadro. Prioridad: "No entra" (rango vacío), después la advertencia del validador y después el aviso de cercanía.
- Títulos fijos y explícitos, como hasta ahora: "Advertencia de rango físico" (advertencia), "Cerca del límite" (cercanía) y "No entra" (rango vacío). Claves `brew.warnings.title`, `brew.notices.title` y `brew.warnings.noFitTitle`.
- Lo que se acorta es el texto: una frase con el número y, si hace falta, la acción. No repite el nombre ni la capacidad del tamaño, que ya se ven en la píldora.
- La advertencia usa el estilo de aviso actual (`--status-warning-*`). La cercanía usa un estilo neutro (`--border-strong` y `--accent-gold-soft`), con `role="status"`, porque no es un error.
- Con "No entra", los pozos muestran "Rango sugerido: —".

| Caso | Título | Texto (ejemplo) | Clave |
|---|---|---|---|
| Café bajo | Advertencia de rango físico | "Mínimo 10 g: la cama queda fina y canaliza." | `methods.<id>.warnings.belowMin` |
| Agua baja | Advertencia de rango físico | "Mínimo 150 ml: no cubre bien el café." | `brew.warnings.waterBelowMin` |
| Café alto (cono, canasta) | Advertencia de rango físico | "Máximo 20 g: no entra en el cono. Bajá la dosis o elegí un tamaño mayor." | `methods.<id>.warnings.aboveMax` |
| Agua alta (cono) | Advertencia de rango físico | "Máximo 320 ml: supera la capacidad. Usá menos café o un tamaño mayor." | `brew.warnings.waterAboveMax` |
| Volumen alto | Advertencia de rango físico | "Ocupa ~355 ml y entran 350. Bajá la dosis o elegí un tamaño mayor." | `brew.warnings.volumeAboveMax` |
| Cerca, volumen | Cerca del límite | "Ocupa ~320 ml de 350. Dejá lugar para revolver." | `brew.notices.nearVolume` |
| Cerca, café | Cerca del límite | "33 de 36 g. Verté despacio." | `brew.notices.nearCoffee` |
| Cerca, agua | Cerca del límite | "560 de 600 ml. Verté despacio." | `brew.notices.nearWater` |
| No entra, volumen | No entra | "Con 1:5, aun con lo mínimo ocupa ~X ml de Y. Elegí otro tamaño u otra receta." | `brew.warnings.noFitVolume` |
| No entra, agua mínima | No entra | "Con 1:5, llegar a 120 ml pide 24 g y el máximo es 20 g. Elegí otro tamaño u otra receta." | `brew.warnings.noFitWaterMin` |
| No entra, café mínimo | No entra | "Con 1:50, 8 g ya son 400 ml y el máximo es 320 ml. Elegí otro tamaño u otra receta." | `brew.warnings.noFitCoffeeMin` |

- Las claves por método conservan su nombre (el spec principal las nombra) y pasan a una frase corta con `{min}` o `{max}`, sin números fijos. Razón física por cafetera:
  - café bajo: V60 y Melitta "la cama queda fina y canaliza"; Chemex "el agua drena despareja"; AeroPress y prensa "la taza sale aguada"; espresso "el agua canaliza";
  - café alto: V60 "no entra en el cono"; Chemex "no entra en el filtro"; Melitta "el filtro se estanca"; espresso "la canasta toca la ducha"; AeroPress "no entra en la cámara" y prensa "no entra en el vaso", que solo se ven si se evalúa sin agua (con un tamaño de volumen manda el total).
- El texto del agua alta no habla de la dosis ("Usá menos café o un tamaño mayor."), porque el spec vigente de C-19 pide que el mensaje de agua mencione los ml y no la dosis de café.
- Los números del volumen ocupado se redondean al ml; los de café y la proporción usan el mismo formato que el resto de la estación (`formatBrewNumber`).

### D-05 Tope de entrada coherente con la proporción
`inputCapsFor(methodId, ratio)` (pura) parte del tamaño más grande de la cafetera con un margen del 25 %, y devuelve topes de café y agua coherentes entre sí con la proporción activa:
- `volume`: V = total × 1,25; café = ⌊V / (1,1 + r)⌋; agua = ⌊V / (1 + 1,1 / r)⌋.
- `separate`: cc = ⌈café máx × 1,25⌉; cw = agua máx × 1,25 redondeada hacia arriba a la decena; café = min(cc, ⌊cw / r⌋); agua = min(cw, ⌊cc × r⌋).
- Espresso (canasta triple, 25 g): café = ⌈25 × 1,25⌉ = 32 g; rendimiento = 25 × 1,25 × 4 = 125 g.
- Ejemplos: V60 a 1:16 → 75 g / 1200 ml; prensa a 1:16,67 → 105 g / 1758 ml; AeroPress a 1:18,18 → 38 g / 696 ml.
- El margen deja ver el aviso antes de que el campo se trabe. Reemplaza `MAX_SAFE_BREW_INPUT`, `MAX_VALUE` y los `max="2000"`.

### D-06 Preferencia del tamaño
`MethodPreferenceConfigSchema` suma `brewerSizeId: z.string().min(1).optional().catch(undefined)`. Al resolver, un id desconocido cae al predeterminado. No hace falta migración, porque Zod tolera la ausencia del campo.

### D-07 Selector de tamaño (UI elegida en el mockup: variante B)
- No va en la tarjeta de la calculadora, para no sumarle alto: es la zona derecha de la píldora de la receta ("desplegable dividido"). A la izquierda queda la receta y a la derecha el talle con la capacidad ("M 600 ml"), separados por una línea. Cada zona abre lo suyo.
- Talle corto S/M/L/XL por cafetera (`tier` en D-01).
- Al tocarla se abre una lista `role="listbox"` anclada a la píldora, con el título "Tamaño de tu {cafetera}". Cada opción muestra talle, nombre sin la marca ("02 · 1–4 tazas", "3 tazas"), café ("10–36 g de café" o "desde 12 g de café"), "hasta X" y "Más común" en el predeterminado. Al pie: "Queda guardado para la próxima vez." Escape cierra la lista.
- Deshabilitado mientras el temporizador está en `running` o `paused`, con la nota "Detené el temporizador para cambiar el tamaño."
- Cambiar de tamaño no mueve la dosis: solo reevalúa avisos y rango.
- En móvil la receta se corta con puntos suspensivos y se oculta la proporción/temperatura de la píldora (como hoy).

### D-08 Descripción por paso con marcadores legibles (aprobado el 2026-12-12)
- Cada fase del editor suma "Descripción (opcional)": `textarea` de hasta 240 caracteres con contador, y como placeholder el texto automático que tendría el paso.
- Marcadores legibles `{agua}` y `{acumulado}`, con botones "+ {agua}" y "+ {acumulado}" que los insertan en el cursor ("+ {acumulado}" no aparece en el bloom). Sus nombres salen del diccionario (`brew.recipes.editor.markers.*`), así que cada idioma tiene los suyos.
- Al guardar se convierten a los marcadores del motor (`{{waterGrams}}`, `{{cumulativeWaterGrams}}`), y al duplicar o editar se convierten de vuelta. Lo guardado y lo compartido en JSON no depende del idioma.
- Debajo, "Se verá así" con los gramos de la dosis de referencia resaltados en el color del agua; con el campo vacío dice "Vacío: texto automático".
- El usuario escribe hasta 240 caracteres. Como `{{waterGrams}}` es más largo que `{agua}`, `CustomRecipeDraftSchema` acepta hasta 600 en el texto guardado.

### D-09 Rendimiento en tazas en una fila compacta
- `CupYield` sale del encabezado del pozo de agua y pasa a una fila de 22 px de alto debajo de los pozos, sin tarjeta.
- Cada taza es una celda: ícono (el contorno actual de `CupYield`, a 13, 15 y 18 px según el tamaño), cantidad y, apiladas a la derecha, el tipo de taza y sus ml ("chicas" sobre "150 ml").
- La cantidad usa `--font-sans` 600 a 14 px con números tabulares (no la mono), para que las fracciones (½) se lean bien; los ml van en mono chica.
- Singular o plural según la cantidad. La cantidad mínima es ½, porque la estimación de tazas vigente nunca baja de media taza.
- "Rinde ≈" adelante en pantallas de más de 400 px; en móvil se omite para que la fila entre en un renglón (verificado de 320 a 1440 px).
- `aria-label` de la fila con la frase completa ("Rinde aproximadamente 1½ tazas chicas de 150 ml, …"); los íconos son decorativos.

## Risks / Trade-offs

- **`BED_ML_PER_G = 1,1` sale de densidades medidas, no de una medición directa en una cafetera.** No hay un dato publicado del volumen que ocupa el café dentro del agua. → Es una constante con test; si una medición casera (café en una jarra medidora con agua) da otro valor, se cambia en un solo lugar.
- **La capacidad nominal se toma como el total de café más agua.** Si una prensa de 500 ml admite 500 ml de agua más el café, el aviso salta antes de tiempo (la receta Prensa Francesa Estándar, 30 g a 1:15, ocupa ~483 ml en la de 500 y muestra "Cerca del límite"). → Se puede medir la cafetera y ajustar el total en el catálogo.
- **Valores de capacidad discutibles** (las fuentes difieren, sobre todo V60 03 y Chemex 3). → Datos fáciles de ajustar con test de invariantes.
- **Más opciones en la estación.** → El selector muestra solo el tamaño activo; la lista aparece al tocar.
- **Mensajes reescritos.** → Test de i18n que resuelve todas las claves y parámetros para cada tamaño y cada caso de D-04.
- Verificado con un script del modelo: 71.372 valores dentro del rango sugerido (todas las recetas, perfiles y tamaños) sin aviso; ninguna receta del catálogo avisa ni queda cerca del límite con su dosis por defecto; ninguna proporción del catálogo da "No entra" en el tamaño predeterminado.

## Migration Plan

- Sin migración de datos: `brewerSizeId` es opcional y el predeterminado reproduce los umbrales actuales en las cafeteras de cono y en espresso.
- Rollback: revertir el change. Las preferencias con `brewerSizeId` siguen cargando en la versión anterior (Zod descarta la clave desconocida).

## Open Questions

- Capacidad real de prensa y AeroPress (nominal o útil): se ajusta en el catálogo si el usuario mide su cafetera, sin cambiar specs ni tareas.
- **Valor de `BED_ML_PER_G` (investigado el 2026-12-12).** No hay una medición publicada del volumen que ocupa el café en agua, pero se puede calcular con densidades medidas:
  - densidad de partícula del café molido fino (incluye los poros cerrados): 0,91–0,92 g/cm³, picnómetro con tolueno, sin diferencia entre tuestes (Nakilcioğlu-Taş y Ötleş, 2019) → ~1,1 ml/g;
  - densidad real del sólido del café tostado: 1,09–1,36 g/cm³, picnómetro de helio (Singh et al., 1997; Corrêa et al., 2016, para el método) → 0,74–0,92 ml/g.
  - El café recién mojado, con gas en los poros, ocuparía ~1,1 ml/g; ya empapado, 0,74–0,92 ml/g. El 1,7 venía de la densidad del grano entero tostado, que incluye el hueco interno que la molienda abre, así que sobrestimaba. Aprobado el 2026-12-12: la constante pasa a 1,1 ml/g (D-02).

## UI Mockups

- **Design system revision**: 8 (`design-system/README.md`, `Approval: approved`; `visual_design.mode: system-and-mockups`).
- **Decision**: yes (2026-12-08)
- **Mockups**: `mockups/station.html` (variante B del selector y tazas en una fila; selector cerrado y abierto, rango según receta y tamaño, modelo de volumen en prensa y AeroPress, advertencia de volumen, "Cerca del límite", "No entra", tope de entrada, selector bloqueado) y `mockups/editor.html` (descripción por paso). `mockups/compact-variants.html` guarda la exploración de variantes A–D y de tazas 1–3. Elegidas por el usuario el 2026-12-11: selector B y tazas en una fila. Textos cortos de avisos en las revisiones 6 y 7 de `mockups/README.md`.
- **Approval**: approved (2026-12-11, by user) — mockup revisión 7 de `station.html` y `editor.html`, tabla D-01 y textos D-04. Marcadores legibles de D-08 aprobados el 2026-12-12.
- **Preview**: rendered (2026-12-11, `mockups/previews/c20-*-mobile-390x844.png` y `c20-*-desktop-1440x900.png`, Playwright)
- **Visual verify**: passed (2026-12-12) — `mockups/verify/c20-01`, `02`, `03`, `06`, `07`, `11` y `12` a 390×844 y 1440×900, contra la app real (`vite-dev`): sin errores de consola ni de red, sin desborde horizontal, fila de tazas de 22 px y un solo aviso por estado.
