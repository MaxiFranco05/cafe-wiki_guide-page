# Tasks

> Criterio de aceptación visual: el set "Elegido" de `mockups/home.html` y sus capturas `mockups/previews/home-final-*.jpg`, aprobados por el usuario (ver `design.md` → UI Mockups). No empezar el grupo 1 sin `Approval: approved` y sin el permiso de descarga.

## 1. Fotos

- [x] 1.1 Con el permiso del usuario, bajar las 12 fotos de D-02 desde el CDN del sitio de origen (1200×670, calidad 82). Guardarlas en una carpeta temporal y verificar con PIL que cada una mide 1200×670 y pesa como máximo 250 KB.
- [x] 1.2 Reemplazar los 12 archivos de `public/images/coffee/` y su copia en `design-system/assets/photos/` con los mismos nombres. Ver cada foto antes de copiarla.
- [x] 1.3 Si un recorte pierde la cafetera, ajustar `objectPosition` en `METHOD_VISUAL_ASSETS` o en el CSS de la Wiki, nunca cambiando la foto sin aprobación.

## 2. Textos y créditos

- [x] 2.1 Reescribir `heroMediaAlt`, `wikiBannerAlt` y `heroAlt` de la Wiki en `ui.json` según D-03. Ajustar los tests que comparan esos textos.
- [x] 2.2 Agregar a `design-system/brand.md` la tabla de créditos (lugar, archivo, sitio, autor, licencia, enlace). Subir `design-system/README.md` y `.active-orchestrator-state.json` a la revisión 7, con solo assets.
- [x] 2.3 Actualizar la revisión en `AGENTS.md` y `CLAUDE.md`, manteniéndolos idénticos.

## 3. Verificación

- [x] 3.1 `npm run build`, `npx vitest run` y el lint pasan. Comparar el peso del precaché de la PWA antes y después.
- [x] 3.2 Visual verify contra el mockup aprobado:
  - Levantar `vite-dev` y capturar `/` a 390×844 y 1440×900.
  - Capturar también la portada de la Wiki y las fichas de V60, Moka, Sifón, Cezve, Goteo eléctrico y Máquina de espresso.
  - Guardar en `mockups/verify/`.
  - Comprobar 0 errores de consola y 0 requests fallidos.
  - Registrar el resultado en `design.md`.

## Workflow follow-up

- `/opsx:archive c-18-stock-photography`, registrar C-18 en `CHANGES.md` y marcarlo `[x]`.
- Commit con Conventional Commits y push a `dev` solo con confirmación del usuario.
