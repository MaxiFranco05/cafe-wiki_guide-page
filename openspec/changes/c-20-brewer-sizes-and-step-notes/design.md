# Design

## Context

- Los umbrales viven en `method.thresholds` (`src/data/methods/*.ts`) y modelan un solo tamaño por cafetera. `calculateScaledRecipe` llama a `evaluateRangeThresholds(method.thresholds, café, agua)` (`src/domain/brewing/scaling.engine.ts:294`).
- C-19 ya separó el mensaje de agua del de café (`brew.warnings.waterAboveMax` / `waterBelowMin` con `warningParams`). Ese delta todavía no está archivado y modifica el mismo requisito, así que C-20 agrega requisitos nuevos y no lo modifica.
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
- Que nunca se muestre un "rango sugerido" que dispare un aviso.
- Cero cambios visibles para quien no elige tamaño (el predeterminado es el actual), salvo los mínimos corregidos.
- Descripción propia por paso en recetas personalizadas.

**Non-Goals:**
- Escalar el dibujo de la escena según el tamaño.
- Cambiar dosis por defecto o proporciones de las recetas.
- Tamaños propios definidos por el usuario.
- Línea de tiempo de gestos de la animación (change aparte).

## Decisions

### D-01 Catálogo de tamaños (valores propuestos, a confirmar en la revisión del mockup)
Se basa en las capacidades publicadas (Hario, Chemex, AeroPress, Bodum Chambord, Melitta, guías de canastas). Las capacidades de agua son prácticas: dejan margen bajo el borde, la tapa o el émbolo.

| Cafetera | Tamaño (id) | Café g | Agua ml | Notas |
|---|---|---|---|---|
| V60 | `01` (1–2 tazas) | 8–20 | 120–320 | Práctico 240–320 ml |
| | **`02`** (1–4 tazas) | 10–36 | 150–600 | Actual |
| | `03` (1–6 tazas) | 15–60 | 250–1000 | Fuentes entre 700 y 1000 ml |
| Chemex | `3` tazas | 12–28 | 180–450 | 15 oz ≈ 444 ml |
| | **`6`** tazas | 20–55 | 300–900 | Actual, 30 oz ≈ 887 ml |
| | `8` tazas | 25–72 | 400–1180 | 40 oz |
| | `10` tazas | 30–90 | 500–1470 | 50 oz |
| Melitta | `1x2` | 8–20 | 120–350 | |
| | **`1x4`** | 10–35 | 150–550 | Actual |
| | `1x6` | 15–48 | 250–750 | 75 cl |
| AeroPress | `go` | 10–18 | 80–230 | 8 oz |
| | **`original`** | 11–30 | **80**–260 | Mínimo 150 → 80 para concentrados (Alan Adler: 80–120 ml) |
| | `xl` | 20–55 | 150–550 | ~590 ml |
| Prensa francesa | `350` ml | 10–24 | 150–350 | |
| | `500` ml | 12–33 | 180–500 | |
| | **`1000`** ml | 12–65 | 180–1000 | Actual |
| | `1500` ml | 30–100 | 500–1500 | |
| Espresso | `single` | 7–11 | — | |
| | **`double`** | 14–22 | — | Actual |
| | `triple` | 19–25 | — | |

- En negrita, el predeterminado. Sus valores son los umbrales de hoy (salvo el mínimo de agua de la AeroPress), así que nadie ve un cambio si no elige tamaño.
- Esquema Zod `BrewerSizeSchema` en `src/domain/schemas/brewer-size.schema.ts` y datos en `src/data/methods/brewer-sizes.ts`.
  - Invariantes en `superRefine`: mínimos ≤ máximos, un solo predeterminado por cafetera, máximo creciente dentro de cada cafetera.
  - Cada tamaño tiene `labelKey` y `capacityKey` en `methods.json` (por ejemplo, "V60 02 · 1–4 tazas").

*Alternativa descartada*: un solo tamaño "grande" para todas las cafeteras. Elimina avisos útiles para quien tiene la versión chica.

### D-02 El tamaño reemplaza los umbrales, sin tocar el motor
`resolveSizeThresholds(method, sizeId) → RangeThreshold` construye los umbrales del tamaño sobre los del método: mantiene las claves de mensaje y los umbrales de molienda, y cambia mínimos y máximos. `calculateScaledRecipe` recibe un `method` con esos umbrales (`withBrewerSize(method, sizeId)`), así que el motor de escalado y su firma no cambian.

*Alternativa descartada*: un quinto parámetro en `calculateScaledRecipe`. Toca todas las llamadas existentes sin ganar nada.

### D-03 Rango sugerido alcanzable
Función pura `suggestedRange(thresholds, ratio, isEspresso)`:
- café = [max(cafeMin, aguaMin/ratio), min(cafeMax, aguaMax/ratio)];
- agua = café × ratio con los mismos bordes;
- en espresso, solo café.

Si el mínimo supera al máximo, devuelve `{ fits: false }` y la estación muestra "Esta proporción no entra en {tamaño}" en lugar del rango. Redondeo hacia adentro (café hacia arriba en el mínimo y hacia abajo en el máximo), para que todo valor mostrado evalúe `"ok"`.

### D-04 Mensajes que nombran el tamaño
- Los mensajes de agua de C-19 suman `{size}`: "Agua superior a {max} ml: supera la capacidad de {size}…".
- Los de café pasan a una plantilla genérica con `{min}`/`{max}`/`{size}`, más la razón física de cada cafetera sin números. Los números hoy están fijos en el texto (por ejemplo, "Dosis superior a 36 g: … cono estándar 02") y quedarían mal con otro tamaño.
- El validador devuelve `warningParams` con `size` resuelto por el llamador.

### D-05 Tope de entrada por cafetera
`inputCapsFor(methodId)` (pura) toma el tamaño más grande de la cafetera, multiplica su máximo de café y de agua por 1,25 y redondea hacia arriba: café al gramo, agua a la decena de ml.
- Resultado: V60 75 g / 1250 ml, Chemex 113 g / 1840 ml, Melitta 60 g / 940 ml, AeroPress 69 g / 690 ml, prensa 125 g / 1880 ml, espresso 32 g.
- Para espresso, el rendimiento se acota a café máximo × 4: 125 g.
- El margen deja ver el aviso de "superior" antes de que el campo se trabe.
- Reemplaza `MAX_SAFE_BREW_INPUT`, `MAX_VALUE` y los `max="2000"`.

### D-06 Preferencia del tamaño
`MethodPreferenceConfigSchema` suma `brewerSizeId: z.string().min(1).optional().catch(undefined)`. Al resolver, un id desconocido cae al predeterminado. No hace falta migración, porque Zod tolera la ausencia del campo.

### D-07 Selector de tamaño (UI, se define en el mockup)
- Va en la tarjeta de la calculadora, en la fila superior: el tamaño activo con su capacidad (por ejemplo, "V60 02 · 1–4 tazas"), y al tocarlo un listado de los tamaños de esa cafetera.
- Control nativo accesible: `<select>` estilizado o lista con `role="listbox"`, según el mockup.
- Deshabilitado mientras el temporizador está en `running` o `paused`.
- Cambiar de tamaño no mueve la dosis: solo reevalúa avisos y rango.

### D-08 Descripción por paso en el editor
- Un `<textarea>` por fase, debajo de tipo, título, duración y agua.
  - Etiqueta "Descripción (opcional)", `maxLength=240` y contador "n/240".
  - Placeholder con el texto automático que se usaría.
- Una fase nueva arranca vacía. Una duplicada trae el texto original con sus marcadores (`{{waterGrams}}`…), que el motor ya interpola.
- Al guardar con el campo vacío, `buildCustomRecipe` usa el texto automático (comportamiento actual).

## Risks / Trade-offs

- **Valores de capacidad discutibles** (las fuentes difieren, sobre todo V60 03 y Chemex 3). → Se confirman en la revisión del mockup, y son datos fáciles de ajustar con test de invariantes.
- **Más opciones en la estación.** → El selector muestra solo el tamaño activo en una línea; la lista aparece al tocar.
- **Conflicto con el delta de C-19** sobre el mismo requisito de avisos. → C-20 solo agrega requisitos, y C-19 se archiva antes de implementar C-20.
- **Mensajes de café reescritos.** → Test de i18n que resuelve todas las claves y parámetros para cada tamaño.

## Migration Plan

- Sin migración de datos: `brewerSizeId` es opcional y el predeterminado reproduce los umbrales actuales.
- Rollback: revertir el change. Las preferencias con `brewerSizeId` siguen cargando en la versión anterior (Zod descarta la clave desconocida).

## Open Questions

- Valores finales de la tabla D-01: se confirman al aprobar el mockup y pueden ajustarse sin cambiar specs ni tareas.

## UI Mockups

- **Design system revision**: 8 (`design-system/README.md`, `Approval: approved`; `visual_design.mode: system-and-mockups`).
- **Decision**: yes (2026-12-08)
- **Mockups**: pendiente, en `openspec/changes/c-20-brewer-sizes-and-step-notes/mockups/`. Pantallas:
  - selector de tamaño en la estación, cerrado y abierto, a 390×844 y 1440×900;
  - rango sugerido según receta y tamaño, incluido "no entra";
  - avisos que nombran el tamaño;
  - campo de descripción por paso en el editor.
- **Approval**: pending
- **Preview**: pending
- **Visual verify**: pending
