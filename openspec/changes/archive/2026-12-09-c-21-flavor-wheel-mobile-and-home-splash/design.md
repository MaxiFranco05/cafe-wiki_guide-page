# Design

## Context

`/flavor-wheel` ya tiene una rueda radial de escritorio (`SunburstFlavorWheelSvg`, viewBox 600) que se amplía por familia, y en móvil la oculta para mostrar un acordeón y una hoja inferior. La selección vive en `?node=` (`useFlavorSelection`). Los colores de los segmentos salen del catálogo (`colorHex`) suavizados con `softenedFill`, y la tinta de las etiquetas, de `pickLabelTone`.

## Goals / Non-Goals

**Goals**: rueda compacta legible en 360 a 767 px, lista en mosaico como alternativa, detalle en línea, splash de carga que no agrega espera.
**Non-Goals**: cambiar la rueda de escritorio, el catálogo o el panel de detalle en escritorio.

## Decisions

- **D-01 · Componente compacto aparte.** `CompactFlavorWheelSvg` reutiliza `countDescriptors`, `arcPath` y la paleta (`softenedFill`, `pickLabelTone`), pero con su propia geometría (`layoutCompactWheel` en `utils/wheel-geometry.ts`): viewBox 340, anillos [80, 220, 232, 332] / 2 en vista general y [104, 332] / 2 ampliada. Las etiquetas usan 11 px de viewBox (el SVG se dibuja a 290–340 px, así que el tamaño real queda entre 9,4 y 11 px); se parten en dos líneas por el espacio más centrado. Alternativa descartada: escalar la rueda de 600 a 340 px, porque las etiquetas quedarían en 7 px.
- **D-02 · Familia ampliada = familia de la selección.** La rueda compacta se amplía con `focusFamily` (raíz de la ruta), igual que la de escritorio: no hay estado nuevo, y el enlace profundo y la rueda de escritorio siguen funcionando.
- **D-03 · Vista Rueda/Lista en preferencias.** Se agrega `flavorWheelMobileView: 'wheel' | 'list'` al `UserPreferencesSchema` (opcional, con `.catch(undefined)`), escrito con `getSharedStorageAdapter()`. Sin valor, la vista por defecto sale de `(max-width: 359px)`.
- **D-04 · Detalle en línea.** En pantallas angostas `FlavorDescriptorDrawer` se monta con `presentation="aside"` debajo de la exploración; se quitan el portal, el fondo oscurecido y el cierre con Escape de la hoja. Se mantiene la devolución del foco al cerrar.
- **D-05 · Splash en `index.html` hasta que cargan las fotos.** HTML y CSS en línea (la CSP `script-src 'self'` no permite scripts en línea), visible desde el primer pintado y solo con el grano (pedido del usuario el 2026-12-09: sin texto, y que tape la carga de la foto del hero). Los colores repiten `--bg-canvas` y `--accent-primary`; un test los compara con `tokens.css`. `BootSplashDismiss`, junto al `<Outlet />` dentro del `Suspense`, espera las imágenes de `<main>` que están en la primera pantalla y todavía cargan (`load` o `error`, máximo 3 s) y después desvanece el splash en 420 ms y lo quita. "Cargando" queda como `aria-label` en `index.html`, igual que el `<title>`.
- **D-06 · `brand.js` con `defer`.** En la app el script no encuentra nodos (React todavía no renderizó cuando corre), y sin `defer` bloqueaba el primer pintado (Lighthouse: unos 300 ms).

## Risks / Trade-offs

- La rueda compacta no muestra el anillo de descriptores: se ven como chips debajo. Es lo aprobado en el mockup.
- Los valores hex del splash duplican dos tokens. Mitigación: un test compara los valores del splash con `tokens.css`.

## UI Mockups

- Design system revision: 8
- Decision: yes (2026-12-08)
- Mockups: `openspec/changes/c-21-flavor-wheel-mobile-and-home-splash/mockups/` (`flavor-wheel-mobile.html`, `home-splash.html`, variante A4)
- Approval: approved (2026-12-08, by user) — rueda B y carga A4
- Preview: rendered (2026-12-08, 390×844 y 1440×900 en el navegador integrado)
- Visual verify: passed (2026-12-08; 390×844, 320×700 y 1440×900 en vite dev, splash con la carga bloqueada; sin errores de consola)
