# C-16 — Mockups de la home

- **Design system**: Revisión 5 (`design-system/tokens.css`, `design-system/brand.js`). Fotos tomadas de `public/images/coffee/`, sin fotos nuevas.
- **Approval**: approved (2026-12-07, by user). Hero A con historial; Espresso con `Ratio 1:2`. Capturas de referencia: `previews/c16-home-a-history-*.png` y las demás de `previews/` (en las anteriores al 2026-12-07 todavía aparece la etiqueta del hero y `Yield 1:2`).

## Pantallas y estados

| Archivo | Estado |
|---|---|
| `home.html` | Home `/` completa: hero, métodos con filtros, Wiki y Rueda SCA |
| `home.html?hero=b` | Hero con la opción B (sifón) en lugar de la A (máquina de barra) |
| `home.html?history=1` | Con historial: el botón principal dice "Continuar con AeroPress" |
| `home.html?capture=1` | Oculta el panel de opciones del mockup (para capturas) |
| `home.html?capture=1&full=1` | Página completa con todas las fotos cargadas y la barra inferior al final |

El panel "Opciones del mockup" (arriba a la derecha) permite alternar la foto del hero y el historial sin recargar. Los filtros funcionan.

## Capturas (`previews/`)

- `c16-home-a-mobile-390x844.png`: primera pantalla mobile, hero A, sin historial.
- `c16-home-a-mobile-390-full.png`: página completa en mobile.
- `c16-home-b-history-mobile-390x844.png`: primera pantalla mobile, hero B, con historial.
- `c16-home-a-desktop-1440-full.png`: página completa en desktop, hero A.
- `c16-home-b-history-desktop-1440x900.png`: primera pantalla en desktop, hero B, con historial.

## Cómo abrirlo

La página carga los tokens y las fotos con rutas relativas a la raíz del repo, así que hay que servir la raíz:

```powershell
python -m http.server 8731 --bind 127.0.0.1
```

Después abrir `http://127.0.0.1:8731/openspec/changes/c-16-home-images-and-sections-polish/mockups/home.html`. En `.claude/launch.json` también existe la configuración `mockups-static`.

## Simplificaciones

La barra superior y la barra inferior son una versión simplificada del `AppShell` real, sin el fondo de granos ni los íconos reales de las pestañas. La implementación usa el `AppLayout` existente sin cambios, salvo el texto de ejemplo del buscador.
