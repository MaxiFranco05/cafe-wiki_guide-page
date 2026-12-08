# Design

## Context

- La home vive en `src/features/brewing/views/HomeMethodSelectorView.tsx` y arma las tarjetas con `MethodCard.tsx` + `deriveMethodCardViewModel` (`utils/method-card.mapper.ts`).
- La foto de cada método sale de `METHOD_VISUAL_ASSETS` en `utils/brew-station.helpers.ts`. Ese mapa lo usan la home y la estación `/brew/:methodSlug`. Hoy reutiliza fotos de otros métodos porque se armó antes de la Rev 5 del Design System, que agregó `melitta-`, `aeropress-` y `french-press-moody.jpg` para la Wiki (`src/features/wiki/components/BrewerPhoto.tsx` ya las usa).
- Las 12 fotos de `public/images/coffee/` miden 1200×670 y pesan entre 60 y 103 KB.
- El último método visitado ya se guarda: `BrewStationView` llama a `rememberBrewMethod()` y `src/shared/hooks/useLastBrewMethod.ts` expone `useLastBrewMethod()`, que devuelve `v60` cuando no hay nada guardado. La navegación (`TopNavbar`, `BottomTabBar`) ya lo usa para el enlace "Estación de Preparación".
- Restricciones del proyecto: textos en `src/i18n/locales/es/ui.json`, cero hex sueltos (solo tokens), cero emojis, animaciones solo con `transform`/`opacity` y respeto de `prefers-reduced-motion`.

## Goals / Non-Goals

**Goals:**
- Que cada método tenga su propia foto en la home y en la estación, sin repetir la del hero.
- Que la home en 390×844 muestre el título de "Métodos de Extracción" en la primera pantalla y que la página baje de ~3460 px a menos de ~2300 px (el mockup mide 2259 px).
- Que ninguna foto mueva el layout al cargar.

**Non-Goals:**
- No se generan ni compran fotos nuevas. Si el usuario quiere fotos nuevas, va en otro change que suba la revisión del Design System.
- No se agregan `srcset` ni formatos WebP/AVIF. Sigue en el backlog de `CHANGES.md`.
- No cambia el catálogo de métodos, los filtros disponibles ni las rutas.

## Decisions

### D-01 Mapa de fotos único por método
`METHOD_VISUAL_ASSETS` pasa a: `v60` → `v60-moody.jpg`, `chemex` → `immersion-moody.jpg`, `melitta` → `melitta-moody.jpg`, `aeropress` → `aeropress-moody.jpg`, `french-press` → `french-press-moody.jpg`, `espresso` → `espresso-moody.jpg`. Se quitan los `objectPosition` que compensaban el recorte de fotos ajenas, salvo que el mockup muestre que hace falta alguno.
- *Alternativa descartada*: unificar este mapa con `BREWER_PHOTOS` de la Wiki. Usan claves distintas (`espresso` vs. `espresso-machine`, que en la Wiki muestra la máquina de barra) y no vale la pena acoplar dos features por 6 entradas. Un test cruzado asegura que las 5 cafeteras compartidas usen la misma foto en los dos mapas.

### D-02 Foto del hero
El hero usa una foto del Design System que no aparezca en ninguna tarjeta de método. El mockup compara dos opciones:
- **A. `pro-machine-moody.jpg`** (actual). Ya no se repite porque la AeroPress deja de usarla.
- **B. `siphon-moody.jpg`** (sifón en barra, encuadre más amplio y cálido).

**Elegida por el usuario (2026-12-07): A**, con el botón "Continuar con {método}". Si se aprueba el reemplazo por fotos reales de stock, la foto del hero se cambia en ese change, no en este.

La foto elegida queda en una constante de la vista (`HOME_HERO_PHOTO`). El texto alternativo (`home.heroMediaAlt`) se ajusta a la foto elegida. La foto de granos (`beans-moody.jpg`) se mantiene en la tarjeta de la Wiki.

### D-03 Botón principal del hero: último método usado
Se agrega a `useLastBrewMethod.ts` una lectura que distingue "sin historial" (`useStoredLastBrewMethod(): BrewMethodSlug | null`), reutilizando la misma validación Zod y la misma suscripción. Con historial, el botón dice `home.heroCtaContinue` ("Continuar con {method}") y lleva a `/brew/<slug>`. Sin historial, mantiene `home.heroCtaBrew` ("Abrir Hario V60").
- *Alternativa descartada*: usar `useLastBrewMethod()` tal cual. Devuelve `v60` también sin historial, así que mostraría "Continuar con Hario V60" a alguien que nunca preparó nada.
- *Alternativa descartada*: que el botón baje a la lista de métodos. Rompería el acceso de un toque a la estación (`US-001 CA-2`).

### D-04 Hero compacto en mobile
Debajo de `md`, la foto pasa arriba como franja de 150 px con un degradé hacia la superficie, y el texto queda debajo con menos padding (`p-5`). Los dos botones quedan en una fila: el principal ocupa el ancho sobrante y el secundario es más angosto ("Wiki y Rueda"). Se elimina la etiqueta del hero ("6 MÉTODOS CALIBRADOS · ESCALADO EN VIVO") y su clave `home.heroBadge`. En `md` y más se mantiene la grilla de dos columnas actual.

### D-05 Filtros en una fila en mobile
Debajo de `sm`, el grupo de filtros usa `flex-nowrap overflow-x-auto` con `scroll-snap-type: x proximity`, sin scrollbar visible y con un padding lateral que deja ver que hay más filtros. Al recibir foco, cada chip llama a `scrollIntoView({ inline: 'nearest', block: 'nearest' })`. Con `prefers-reduced-motion` el desplazamiento no es suave. Desde `sm` vuelve el `flex-wrap` actual.

### D-06 Tarjeta compacta en mobile, misma tarjeta en desktop
`MethodCard` mantiene un solo componente y un solo enlace, con dos layouts por CSS responsive en lugar de dos componentes:
- **Menos de `sm`**: grilla `[104px_1fr]`, alto ~120 px. La foto queda a la izquierda con radio propio. A la derecha van la etiqueta de categoría y la silueta en una fila, el título y las métricas. En mobile la etiqueta usa el nombre corto del filtro (`Filtro`, `Inmersión`, `Híbrido`, `Presión`), porque "Híbrido · Inmersión + Presión" empujaba la silueta fuera de la tarjeta. Se oculta la descripción (sigue en la estación) y el nombre de la receta pasa a texto chico debajo del título.
- **Desde `sm`**: la tarjeta alta actual con foto de fondo, sin cambios visuales salvo la foto correcta.
- Las columnas de la grilla de la home y de la tarjeta usan `minmax(0, 1fr)`: con `1fr` a secas, el contenido que no hace wrap (filtros, etiquetas) ensanchaba la columna y generaba scroll horizontal en mobile.
- *Alternativa descartada*: un carrusel horizontal de tarjetas en mobile. Esconde métodos y suma un patrón de interacción nuevo.

### D-07 Tarjetas de descubrimiento balanceadas
Las dos tarjetas usan la misma estructura: media de 120 px arriba en mobile o a la derecha en desktop, etiqueta, título, descripción y botón. Los dos botones usan la variante dorada contorneada (`border-gold`, texto dorado) con el mismo peso. La Wiki usa `beans-moody.jpg`. La Rueda usa una mini rueda SVG de 2 anillos con los 9 colores `--flavor-*`, construida a mano en un componente chico (`FlavorWheelEmblem`) en lugar de importar `SunburstFlavorWheelSvg`, para no cargar la geometría y el catálogo de la rueda en el bundle de la home. En desktop la grilla pasa a `1fr 1fr` con `items-stretch`.

### D-08 Carga de imágenes
Todas las `<img>` de la home declaran `width={1200} height={670}`. El hero usa `fetchPriority="high"` y `loading="eager"`. Las tarjetas y el descubrimiento usan `loading="lazy"` y `decoding="async"`.

### D-09 Buscador
`GlobalSearch` usa `nav.search.placeholderShort` ("Buscar en la guía") debajo de `sm` y el texto actual desde `sm`. Se implementa con dos claves y una media query (`useMediaQuery`, ya existe en `flavor-wheel/hooks`, se mueve a `src/shared/hooks/`) en lugar de truncar con CSS, para que el lector de pantalla no lea un texto cortado.

## Risks / Trade-offs

- [La foto de la estación también cambia para AeroPress, Prensa Francesa y Melitta] → Es lo esperado. Se revisa en verify que el encuadre funcione también en la cabecera de `/brew/:methodSlug`.
- [La descripción del método desaparece de la tarjeta en mobile] → Se mantiene en la estación, y las métricas, la categoría y el autor siguen visibles. Si el usuario la quiere, el mockup puede sumar una línea.
- [Mover `useMediaQuery` a `shared` toca imports de la rueda SCA] → Es un cambio mecánico cubierto por los tests existentes de la rueda.
- [`scrollIntoView` en el foco de los filtros puede mover la página verticalmente] → Se usa `block: 'nearest'`, y un test lo cubre en jsdom con un mock.

## Migration Plan

No hay migración de datos: `lastSelectedMethodSlug` ya existe en las preferencias. Para volver atrás alcanza con revertir el commit, porque no cambian el esquema de almacenamiento, los tokens ni los assets.

## Open Questions

- Foto del hero (D-02, opción A o B): se resuelve al aprobar el mockup y solo cambia una constante y un texto alternativo.

## UI Mockups

- **Design system revision**: 5 (`design-system/README.md`, `Approval: approved`; coincide con `visual_design.revision: 5` y `mode: system-and-mockups` en `.active-orchestrator-state.json`).
- **Decision**: yes (2026-12-05)
- **Mockups**: `openspec/changes/c-16-home-images-and-sections-polish/mockups/home.html` (incluye selector A/B de foto del hero y simulación de "con historial / sin historial") + `mockups/README.md`.
- **Approval**: approved (2026-12-07, by user — hero A con "Continuar con {método}", sin etiqueta del hero; las fotos de stock van en un change aparte). Enmienda pedida en el mismo mensaje y aplicada al mockup: Espresso muestra `Ratio 1:2` en lugar de `Yield 1:2`.
- **Preview**: rendered (2026-12-05, Playwright vía `http://127.0.0.1:8731` (`mockups-static`), capturas en `mockups/previews/`: `c16-home-a-mobile-390x844.png`, `c16-home-a-mobile-390-full.png`, `c16-home-b-history-mobile-390x844.png`, `c16-home-a-desktop-1440-full.png`, `c16-home-b-history-desktop-1440x900.png`; 0 errores de consola salvo el 404 de `favicon.ico` del servidor estático). Medido a 390×844: sin scroll horizontal, "Métodos de Extracción" termina en y=540 (zona visible hasta y=780), tarjeta compacta de 121 px y página de 2259 px. A 1440×900, las dos tarjetas de descubrimiento miden 232 px.
- **Revisión 2026-12-07 (pedida por el usuario)**: hero A con historial elegido; se elimina la etiqueta del hero. Capturas nuevas: `c16-home-a-history-mobile-390x844.png` ("Métodos de Extracción" termina en y=561, sin scroll horizontal) y `c16-home-a-history-desktop-1440x900.png`.
- **Visual verify**: passed (2026-12-08 — app real en `localhost:5174` (dev server; 5173 ocupado) vs. mockup aprobado; capturas en `mockups/verify/`; 0 errores de consola, sin requests fallidos).
  - 390×844 sin historial: hero con franja de foto, "Abrir Hario V60", sin etiqueta; "Métodos de Extracción" termina en y=523 (zona visible hasta y=780); filtros en una fila con scroll; tarjetas compactas con etiqueta corta; foto propia por método (8 fotos distintas cargadas); sin scroll horizontal; página de 2291 px (< 2300).
  - 390×844 con `lastSelectedMethodSlug = 'aeropress'`: "Continuar con AeroPress".
  - 1440×900 con historial: hero de dos columnas, tarjetas altas con foto correcta (AeroPress, Prensa Francesa y Melitta), Espresso con "Ratio 1:2", Wiki y Rueda del mismo alto (249 px), emblema de la rueda.
  - **Corregido durante verify (menor)**: en desktop, con "Continuar con AeroPress", los dos botones del hero quedaban en dos filas (faltaban 2 px); el botón principal pasa a `md:px-4`.
  - **No aplica**: la estación `/brew/:methodSlug` no usa la foto del método (solo la tarjeta de la home), así que no hay cambio visible allí. La propuesta lo afirmaba por error y se corrigió.
