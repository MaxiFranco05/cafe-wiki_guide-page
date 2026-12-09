# Proposal

## Why

En un teléfono, `/flavor-wheel` no muestra ninguna rueda: solo un acordeón, con la guía ocupando la primera pantalla y una hoja inferior que tapa la lista al elegir un sabor. Además, al abrir la app con una conexión lenta la primera pantalla queda vacía hasta que carga React. El usuario aprobó los mockups de ambas mejoras el 2026-12-08 (rueda B y carga A4).

## What Changes

- En pantallas de 360 a 767 px, `/flavor-wheel` muestra una **rueda compacta** de dos anillos: las 9 familias con nombre en el anillo interior y las subfamilias sin nombre en el exterior. Al tocar una familia, la rueda se acerca y sus subfamilias ocupan el anillo completo, con nombre. El centro vuelve a la vista general.
- Debajo de la rueda se ven los descriptores de la subfamilia elegida, y el detalle del nodo se abre en el lugar (sin hoja inferior ni fondo oscurecido).
- Un selector **Rueda / Lista** permite pasar a una lista en mosaico (familia → subfamilia → descriptor). Por debajo de 360 px la lista es la vista por defecto. La elección se recuerda en el dispositivo.
- **BREAKING (spec)**: el acordeón deja de ser la exploración principal en móvil; lo reemplazan la rueda compacta y la lista en mosaico.
- **Splash de carga**: si la app tarda más de 400 ms en montar, se ve un grano color botón (`--accent-primary`) que respira sobre `--bg-canvas`, y se desvanece al montar la primera ruta.
- Se actualizan los specs por arreglos ya hechos en `dev` el 2026-12-08: los chips de filtro del inicio bajan de línea en vez de desplazarse de costado, y la navegación entre rutas restaura la posición del scroll.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `interactive-sca-flavor-wheel-ui`: la exploración en pantallas angostas pasa del acordeón a la rueda compacta con lista alternativa; el panel de detalle en móvil es en línea; la guía se reduce.
- `app-shell-and-foundation`: splash de carga inicial y restauración del scroll entre rutas.
- `home-method-selector-ui`: los chips de filtro bajan de línea en pantallas angostas.

## Impact

- `src/features/flavor-wheel/` (vista, componente nuevo `CompactFlavorWheelSvg`, lista en mosaico, CSS, tests).
- `src/adapters/storage.adapter.ts` (preferencia `flavorWheelMobileView`).
- `index.html` y `src/main.tsx` (splash en línea y su retiro).
- `src/i18n/locales/es/*.json` (textos nuevos).
- Design system: sin tokens nuevos (`--accent-primary` y `--bg-canvas` ya existen); se mantiene la revisión 8.
