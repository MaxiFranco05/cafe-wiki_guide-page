# Proposal

## Why

Las 12 fotos del inicio y de la Wiki (`public/images/coffee/*-moody.jpg`) se ven generadas por IA. Eso le resta credibilidad a una guía técnica y puede ahuyentar a quien entra por primera vez. C-16 dejó afuera el cambio de fotos, así que hoy siguen las mismas.

## What Changes

- Reemplazar las 12 fotos por fotos reales con licencia libre (Unsplash y Pexels, sin atribución obligatoria). Todas son oscuras, con contraste y con la cafetera visible. Cubren:
  - el hero del inicio y la máquina de espresso de la Wiki;
  - las 6 cafeteras del inicio;
  - Moka, Sifón, Cezve y Goteo eléctrico de la Wiki;
  - los granos del bloque Wiki del inicio y de la portada de la Wiki.
- El set aprobado es el "Barra cálida" (set 2), con el hero y el Espresso tomados del set "Claroscuro" (set 1).
- Mantener los nombres de archivo y el tamaño de 1200×670, así no cambian las rutas ni `COFFEE_PHOTO_SIZE`.
- Actualizar los textos alternativos que describen la foto anterior: hero, banner de granos y portada de la Wiki.
- Registrar en el design system el origen, autor, licencia y enlace de cada foto, y subir el design system a la revisión 7 (solo assets).

## Capabilities

### New Capabilities

- `editorial-photography`: biblioteca de fotos del sitio, con origen y licencia verificables, un estilo común y textos alternativos fieles a cada foto.

### Modified Capabilities

Ninguna. Las tarjetas, el hero y la Wiki conservan su comportamiento: solo cambian los archivos de imagen y los textos alternativos.

## Impact

- `public/images/coffee/*.jpg` (12 archivos) y su copia en `design-system/assets/photos/`.
- `src/i18n/locales/es/ui.json` (textos alternativos).
- `design-system/brand.md`, `design-system/README.md` (revisión 7) y `.active-orchestrator-state.json`.
- Precaché de la PWA: unos 1,1 MB de fotos nuevas. Los archivos actuales pesan parecido, se medirá antes y después.
