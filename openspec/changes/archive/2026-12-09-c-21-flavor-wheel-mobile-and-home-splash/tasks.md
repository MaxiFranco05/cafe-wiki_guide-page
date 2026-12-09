# Tasks

## 1. Datos y preferencias
- [x] 1.1 Agregar `flavorWheelMobileView` a `UserPreferencesSchema` con test del adaptador
- [x] 1.2 Agregar `layoutCompactWheel` y `splitLabel` a `utils/wheel-geometry.ts` con tests

## 2. Rueda compacta y lista (mockup `mockups/flavor-wheel-mobile.html`)
- [x] 2.1 `CompactFlavorWheelSvg`: vista general con nombres de familia, vista ampliada con subfamilias y botón central, sectores enfocables
- [x] 2.2 `FlavorTileList`: mosaico de familias → subfamilias → descriptores
- [x] 2.3 Descriptores de la subfamilia seleccionada como chips debajo de la rueda
- [x] 2.4 Selector Rueda/Lista con vista por defecto según ancho y preferencia guardada
- [x] 2.5 `FlavorWheelView` en angosto: quitar acordeón, hoja y fondo; detalle en línea; guía de una línea ocultable
- [x] 2.6 Textos en `src/i18n/locales/es/` y estilos con tokens; movimiento reducido
- [x] 2.7 Tests de la vista angosta (rueda, ampliar, volver, lista, preferencia, detalle en línea)

## 3. Splash de carga (mockup `mockups/home-splash.html`, variante A4)
- [x] 3.1 Splash en línea en `index.html` con retardo de 400 ms
- [x] 3.2 `dismissBootSplash()` llamado desde `main.tsx` después del primer render, con test
- [x] 3.3 Test que compara los colores del splash con `tokens.css`

## 4. Verificación
- [x] 4.1 `npx vitest run --maxWorkers=2` y `tsc` limpios
- [x] 4.2 Verificación visual a 390×844, 320×700 y 1440×900 contra los mockups
