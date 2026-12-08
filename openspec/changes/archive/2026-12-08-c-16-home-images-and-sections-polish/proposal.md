# Proposal

## Why

La home (`/`) muestra fotos que no corresponden a la cafetera de la tarjeta: AeroPress usa la máquina de espresso del hero, Prensa Francesa repite la foto de la Chemex y Melitta repite la de la V60, aunque las fotos correctas ya existen en `public/images/coffee/` desde la Rev 5 del Design System (las usa la Wiki). Además, en mobile el hero ocupa casi toda la primera pantalla, los filtros ocupan dos filas, cada tarjeta mide 280 px (la página llega a ~3460 px) y las dos tarjetas de descubrimiento (Wiki y Rueda SCA) tienen pesos visuales muy distintos.

## What Changes

- **Fotos correctas por método**: AeroPress → `aeropress-moody.jpg`, Prensa Francesa → `french-press-moody.jpg`, Melitta → `melitta-moody.jpg`. Ninguna foto se repite entre el hero y las tarjetas de métodos.
- **Carga de imágenes**: las fotos de tarjetas y de descubrimiento se cargan en diferido (`loading="lazy"`, `decoding="async"`) y todas declaran su tamaño intrínseco (`width`/`height` 1200×670) para que la página no salte al cargar. La foto del hero carga con prioridad alta.
- **Hero**:
  - En mobile, la foto pasa a ser una franja de ~150 px arriba y el texto se compacta para que "Métodos de Extracción" aparezca en la primera pantalla a 390×844.
  - Se elimina la etiqueta "6 MÉTODOS CALIBRADOS · ESCALADO EN VIVO" (pedido del usuario, 2026-12-07: no suma información).
  - El botón principal lleva al último método usado (`lastSelectedMethodSlug`, ya guardado en `storageAdapter`) con el texto "Continuar con {método}". Si no hay método guardado, abre la Hario V60 como hoy.
  - La foto del hero sale de las fotos existentes del Design System. En el mockup se comparan dos opciones (máquina de barra o sifón) para que el usuario elija.
- **Filtros**: en mobile pasan a una sola fila con desplazamiento horizontal. Se mantienen los 5 filtros y sus contadores.
- **Tarjeta de método en mobile**: versión compacta horizontal (foto a la izquierda, datos a la derecha, ~120 px de alto). En tablet y desktop se mantiene la tarjeta alta con foto de fondo.
- **Descubrimiento (Wiki y Rueda SCA)**: ambas tarjetas comparten estructura (foto o ilustración, etiqueta, título, descripción y botón con el mismo peso) y la misma altura. El emblema de la rueda se reemplaza por una mini rueda SCA con los colores semánticos de los tokens.
- **Métrica de Espresso**: la tarjeta muestra `Ratio 1:2` como las demás, en lugar de `Yield 1:2` (pedido del usuario, 2026-12-07).
- **Buscador del encabezado**: texto de ejemplo más corto en mobile ("Buscar en la guía") para que no se corte.
- **Limpieza**: se eliminan las claves de texto de la home que ya no usa ningún componente (`heroCtaWiki`, `wikiBannerTitle`, `wikiBannerDesc`, `wikiBannerCta`) y se corrige documentación desactualizada (revisión del Design System en `CLAUDE.md`/`AGENTS.md`, peso real de las fotos en `design-system/README.md` y `CHANGES.md`).

## Capabilities

### New Capabilities

_Ninguna._

### Modified Capabilities

- `home-method-selector-ui`: cambia la identidad visual de la tarjeta (foto propia por método, sin repetir la del hero, y variante compacta en mobile), el botón principal del hero (último método usado con alternativa V60), la presentación de los filtros en mobile, la carga de imágenes y el balance de las tarjetas de Wiki y Rueda SCA.

## Impact

- **Código**: `src/features/brewing/utils/brew-station.helpers.ts` (mapa de fotos), `src/features/brewing/views/HomeMethodSelectorView.tsx`, `src/features/brewing/components/MethodCard.tsx`, `src/shared/components/GlobalSearch.tsx`, `src/i18n/locales/es/ui.json`.
- **Tests**: `home-method-selector.test.tsx`, `method-card.test.tsx`, `method-card.mapper.test.ts` y `brew-station.helpers.test.ts` (nuevo caso de fotos únicas y del botón "Continuar con").
- **Estación `/brew/:methodSlug`**: no usa la foto del método (`getMethodVisualAsset` solo lo usa la tarjeta de la home), así que no cambia.
- **Sin cambios** en dominio (`src/domain/`), esquemas Zod, `storageAdapter`, tokens ni fotos del Design System (no sube la revisión).
- **Fuera de alcance**: fotos nuevas (generadas o de banco), versiones WebP/AVIF con `srcset` (sigue en el backlog de `CHANGES.md`) y cambios en otras rutas.
- **Governance**: BAJO (UI de catálogo, sin datos de usuario nuevos).
