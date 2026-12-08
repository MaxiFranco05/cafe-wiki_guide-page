# C-17 — Mockups de la estación de preparación

- **Design system**: Revisión 5 (`design-system/tokens.css`, `design-system/brand.js`). Sin fotos nuevas.
- **Approval**: approved (2026-12-07, by user), revisión 7 con la serie de fotos de Alorin.
- **Fotos de molienda**: serie de Alorin en Wikimedia Commons (CC BY 4.0). El mockup las carga desde `upload.wikimedia.org` solo para revisar; en la implementación se descargan con permiso del usuario (ver `design.md` D-05).

## Archivo y estados

`station.html` es interactivo: los botones −/+ (con repetición al mantener), el rendimiento en 3 tamaños de taza a la derecha de "Agua total" (con la temperatura en el pie del pozo), el dial, el swipe de la tarjeta, el descarte de pasos completados, la confirmación de reinicio y la barra de inicio funcionan con un reloj simulado. El panel "Opciones del mockup" salta entre estados.

| URL | Estado |
|---|---|
| `station.html` | Reposo: −/+, rendimiento en 3 tamaños, barra de inicio fija |
| `?level=fine` / `medium` / `medium-coarse` / `coarse` | Foto de molienda del nivel, a la derecha y desvanecida, con crédito en el pie |
| `?state=running&t=58` | En ejecución en la fase 2: modo cocina, dial "Tocá para pausar", "Completados (1)" |
| `?state=running&t=58&peek=1` | Vista previa del paso 3 durante la ejecución |
| `?state=paused&t=118&confirm=1` | En pausa con "Tocá de nuevo para reiniciar" |
| `?state=idle&dose=11` | Dosis chica: molienda "Más fina" con el rango en micrones al pie |
| `&freeze=1` | Congela el reloj (capturas) · `&speed=10` acelera la simulación · `&capture=1` oculta el panel |

## Capturas (`previews/`)

- `c17-idle-mobile-390x844.png`
- `c17-running-mobile-390x844.png`
- `c17-running-timeline-mobile-390x844.png`
- `c17-peek-mobile-390x844.png`
- `c17-paused-confirm-reset-mobile-390x844.png`
- `c17-grind-finer-mobile-390x844.png`
- `c17-idle-desktop-1440-full.png`
- `c17-running-desktop-1440x900.png`
- `c17-grind-photo-fine-mobile-390x844.png`, `c17-grind-photo-medium-mobile-390x844.png`, `c17-grind-photo-medium-coarse-mobile-390x844.png`, `c17-grind-photo-coarse-mobile-390x844.png`

## Cómo abrirlo

Servir la raíz del repo (`mockups-static` en `.claude/launch.json`, o `python -m http.server 8731 --bind 127.0.0.1`) y abrir `http://127.0.0.1:8731/openspec/changes/c-17-brew-station-kitchen-ux/mockups/station.html`.

## Simplificaciones

La escena SVG es un dibujo fijo de V60, no la escena procedural real, y el encabezado y las barras son versiones simplificadas del `AppShell`. La implementación conserva `ProceduralBrewScene`, `MethodSwitcher` y `RecipeLibraryControls` sin cambios.
