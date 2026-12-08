# C-19: mockups de la escena con cámara

- **Design system**: revisión 6 (`design-system/tokens.css`, `design-system/brand.js`). Sin tokens nuevos. Los tonos de superficie salen de `color-mix` entre tokens existentes.
- **Revisión**: 2 (2026-12-08): drenado entre vertidos, drenado final con el filtro lleno, molienda granulada, slurry y café filtrado distinguibles, filtro de papel, goteo, pico de pava, colocación de émbolo y tapa, y prensado que compacta la molienda.
- **Revisión**: 3 (2026-12-08): sin patrón granulado. Materiales lisos y comparación de textura A (liso + vetas) vs. B (partículas).
- **Revisión**: 4 (2026-12-08): partículas de B chicas, al azar, mayormente marrón oscuro y distribuidas según el estado (mezcla, reposo, costra y prensado).
- **Approval**: approved (2026-12-08, by user — revisión 4 con textura B)

## Archivos

- `scene.html`: página interactiva con tres secciones:
  - **En la estación**: la escena a tamaño real junto al dial (150 px en mobile, 180 px en desktop). Recorre las fases de cada receta con la cámara elegida por gesto (design.md D-01).
  - **Las 6 cafeteras con el mismo estilo**: galería con el mismo motor, y botones y slider para inclinarlas todas juntas.
  - **Textura: A vs B en cada cafetera**: cada cafetera en un paso con slurry en movimiento, con A y B lado a lado, y cámara según la fase, de costado o desde arriba. El espresso no aparece porque no muestra slurry, y en su lugar va el reposo de la AeroPress (las partículas se hunden).
  - **De cerca**: cuchara en AeroPress, romper la costra y prensado en prensa francesa, swirl en V60, y tapa con filtro y volteo de la AeroPress invertida (propuesta, D-06).
- `scene-engine.js`: motor del mockup (modelo de anillos, proyección, gestos).

## Parámetros de URL

| Parámetro | Efecto |
|---|---|
| `recipe=v60` / `chemex` / `melitta` / `aeropress` / `apinv` / `french` / `espresso` | Receta de la estación (`apinv` = AeroPress invertida, propuesta) |
| `phase=N` y `q=0..1` | Fase y progreso iniciales |
| `mode=tilt` / `cut` / `reduced` | Transición: inclinar cámara, corte directo o movimiento reducido |
| `phi=50` | Fuerza el ángulo de la estación, en grados (para capturar la vista 3/4 en medio del giro) |
| `gallery=side` / `top` | Cámara inicial de la galería |
| `tex=a` / `b` | Textura de la estación |
| `abcam=phase` / `side` / `top` | Cámara de la comparación A vs B |
| `now=2300` | Instante fijo del reloj con `freeze=1` |
| `freeze=1` | Congela el reloj (capturas) |
| `capture=1` | Oculta el panel de opciones |

## Capturas (`previews/`)

- Mobile 390×844:
  - `c19-v60-bloom-top-mobile-390x844.png`: bloom del V60 desde arriba, con espiral guiada, pico de pava y molienda granulada.
  - `c19-v60-tilt-50deg-mobile-390x844.png`: cuadro intermedio de la inclinación (50°, vista 3/4).
  - `c19-v60-pour1-side-mobile-390x844.png`: primer vertido de costado (filtro subiendo, goteo y server).
  - `c19-melitta-pour1-pour-mobile-390x844.png` y `c19-melitta-pour1-drain-mobile-390x844.png`: el mismo vertido, primero llenando y después drenando antes del siguiente.
  - `c19-v60-drawdown-start-mobile-390x844.png` y `c19-v60-drawdown-end-mobile-390x844.png`: el drenado empieza con el filtro lleno y termina con la jarra llena.
  - `c19-aeropress-stir-top-mobile-390x844.png`: cuchara de la AeroPress desde arriba.
  - `c19-aeropress-press-mobile-390x844.png`: prensado de la AeroPress, con la pastilla de molienda y la taza llenándose.
  - `c19-apinv-cap-mobile-390x844.png`: tapa con el filtro bajando sobre la AeroPress invertida.
  - `c19-apinv-flip-mobile-390x844.png`: AeroPress invertida en medio del volteo.
  - `c19-french-press-mid-mobile-390x844.png`: prensado a mitad de recorrido (slurry debajo de la malla, café limpio arriba).
  - `c19-gallery-side-mobile-390x844.png` y `c19-gallery-top-mobile-390x844.png`: las 6 cafeteras de costado y desde arriba.
  - `c19-closeups-mobile-390x844.png`: tarjetas "de cerca".
- Comparación de textura (revisión 3): `c19-ab-phase-desktop-1440x900.png`, `c19-ab-top-desktop-1440x900.png`, `c19-ab-side-desktop-1440x900.png` y `c19-ab-phase-mobile-390x844.png`.
- Partículas B por estado (revisión 4): `c19-b-aeropress-rest-early`, `c19-b-aeropress-rest-late`, `c19-b-french-crust`, `c19-b-french-stir-side`, `c19-b-french-press` y `c19-b-aeropress-stir-top` (`-mobile-390x844.png`), más la hoja `c19-b-particles-sheet.png`.
- Desktop 1440×900:
  - `c19-v60-bloom-desktop-1440x900.png`
  - `c19-full-desktop-1440.png`: página completa.

## Cómo abrirlo

Servir la raíz del repo (`mockups-static` en `.claude/launch.json`, o `python -m http.server 8731 --bind 127.0.0.1`) y abrir `http://127.0.0.1:8731/openspec/changes/c-19-brew-scene-camera-tilt/mockups/scene.html`.

## Simplificaciones

- El mockup recalcula los paths SVG en cada cuadro. La implementación arma la escena en capas con `transform` (design.md D-03) para cumplir `RN-UX-04`.
- La tarjeta de la estación es una versión reducida de la de C-17: dial, escena y cronograma. El resto de la estación no cambia.
- Cada fase dura 6 s en la demo (con velocidad ×0,5, ×1 o ×2). El reloj muestra el tiempo real de la receta.
- La receta "AeroPress invertida" es una propuesta para revisar (D-06): todavía no existe en el catálogo.
