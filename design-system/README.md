# Design System — Cafetería Wiki & Guide Page

- **Mode:** `system-and-mockups`
- **Revision:** `8` (2026-12-08: `grind-coarse.jpg` pasa a una foto de Pexels (Michael Burrows) sin cascarilla clara (C-19); sin cambios de tokens. Rev 7: 2026-12-08: las 12 fotos del inicio y de la Wiki pasan a ser fotos reales de Unsplash y Pexels (C-18), créditos en `brand.md`, sin cambios de tokens. Rev 6: +4 fotos de molienda (C-17), Alorin CC BY 4.0)
- **Approval:** `approved (2026-11-17, by user — Café · Chocolate · Blanco Beige + Fondo 2 Ondas & Granos)`

## Propósito y Fuentes
Fundación visual portable del proyecto en **modo oscuro único (Dark-Only Café · Chocolate · Blanco Beige, Rev 4)** para que toda la interfaz (`#160D08` canvas / `#281911` surface / `#1B100A` elevated) combine un fondo orgánico 100% HTML+CSS (`Ondas & Granos`) y fotografía oscura sólo dentro de contenedores acotados de tarjeta/wiki, garantizando lectura nítida con texto crema cálido (`#F7F1E7`), cobre tostado (`#944E29`) y crema dorada (`#E4C49B`).

- **Fuentes de referencia**:
  - [discovery/discovery.md](../discovery/discovery.md)
  - [knowledge-base/01_vision_y_objetivos.md](../knowledge-base/01_vision_y_objetivos.md)
  - [knowledge-base/04_modelo_de_datos.md](../knowledge-base/04_modelo_de_datos.md)
  - [knowledge-base/05_reglas_de_negocio.md](../knowledge-base/05_reglas_de_negocio.md)
  - Mockup Dark-Only en `openspec/changes/c-01-foundation-and-ui-shell/mockups/02-profesional-barismo.html`

## Archivos del Sistema de Diseño
- `design-system/README.md`: Política visual (`system-and-mockups`), estado de aprobación y guía de reemplazo.
- `design-system/brand.md`: Reglas de identidad, tono visual (*Dark-Only Specialty Roastery & Moody Editorial*), fotografía generada y política cero emojis.
- `design-system/brand.js`: Constante única `BRAND_NAME` y binding automático para `[data-brand-name]`.
- `design-system/tokens.css`: Variables CSS Dark-Only (`#120E0C` canvas, `#1B1512` surface, `#281F1A` elevated, `#16110E` dark-card, acentos `#DF6B3E` / `#DF9E52`), paleta semántica de 9 anillos SCA, curvas `cubic-bezier` y `@media (prefers-reduced-motion: reduce)`.
- `design-system/assets/logo.svg`: Isotipo vectorial V60 con etiqueta explícita `PROVISIONAL`.
- `design-system/assets/photos/*.jpg`: 12 fotografías generadas localmente (espejadas en `public/images/coffee/`). Rev 1–4: `pro-machine-moody.jpg`, `v60-moody.jpg`, `espresso-moody.jpg`, `immersion-moody.jpg` (Chemex), `beans-moody.jpg`. Rev 5 (fichas de cafeteras de la Wiki, C-10): `melitta-moody.jpg`, `aeropress-moody.jpg`, `french-press-moody.jpg`, `moka-moody.jpg`, `siphon-moody.jpg`, `cezve-moody.jpg`, `electric-drip-moody.jpg`. Rev 6 (referencia de molienda, C-17): `grind-fine.jpg`, `grind-medium.jpg`, `grind-medium-coarse.jpg`, `grind-coarse.jpg` (espejadas en `public/images/grind/`, 600×400, ~77 KB). Pendiente: versiones WebP/AVIF con `srcset` (hoy 1200×670 px y 60–103 KB cada una).

## Decisiones Abiertas `(TBD)` y Pasos Exactos de Reemplazo

1. **Nombre definitivo de la marca `(TBD)`**: Editar `BRAND_NAME` y `BRAND_SHORT` en `design-system/brand.js`.
2. **Logotipo definitivo `(TBD)`**: Reemplazar `design-system/assets/logo.svg` manteniendo el contenedor `#16110E` y contraste claro sobre oscuro.
3. **Ajustes de paleta o fotos**: Editar `:root` en `design-system/tokens.css` o reemplazar `design-system/assets/photos/*.jpg`, incrementar `Revision:` en este `README.md` y re-renderizar los mockups afectados.
