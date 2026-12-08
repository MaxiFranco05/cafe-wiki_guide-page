# C-18 · Mockups de fotografía

Design system: revisión 6. Las fotos se cargan desde Unsplash y Pexels; todavía no se descargó ninguna.

| Archivo | Qué muestra |
|---|---|
| `home.html` | El Home actual (mismo layout que C-16) con un selector de fotos: **Elegido** (el set a aprobar), **Actuales**, **1 · Claroscuro** y **2 · Barra cálida**. Abajo, las 4 cafeteras que solo usa la Wiki. |
| `photos.html` | Primera ronda: tres estilos (Barra nocturna, Luz de ventana, Mesa blanca). Descartada. |
| `candidates.json` | Autor, sitio y enlace de cada foto de los sets `s1`, `s2` y `final`. |
| `research/` | Hojas de contacto usadas para elegir. |
| `previews/` | Capturas a 1440×900 y 390×844. `home-final-*` es el set a aprobar. |

**Cómo verlo:** levantar `mockups-static` (puerto 8731) y abrir `http://localhost:8731/openspec/changes/c-18-stock-photography/mockups/home.html`. Con `?set=final|actual|s1|s2` se elige el set desde la URL.

Approval: approved (2026-12-08, by user)
