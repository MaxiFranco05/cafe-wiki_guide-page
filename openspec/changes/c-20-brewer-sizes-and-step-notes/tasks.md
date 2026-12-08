# Tasks

## 0. Gate de diseño (antes de implementar)

- [ ] 0.1 Archivar C-19 (`/opsx:archive c-19-brew-scene-camera-tilt`) para que su delta de avisos quede en los specs principales antes de tocar el validador; verificar con `openspec list --specs`
- [ ] 0.2 Mockups en `mockups/` (selector de tamaño cerrado y abierto, rango sugerido incluido "no entra", aviso con el tamaño, descripción por paso en el editor) importando `design-system/tokens.css` y `brand.js`, renderizados a 390×844 y 1440×900 en `mockups/previews/`
- [ ] 0.3 Aprobación del usuario del mockup y de la tabla de tamaños D-01, registrada en `design.md` (`Approval: approved`)

## 1. Catálogo de tamaños (TDD)

- [ ] 1.1 `BrewerSizeSchema` y su catálogo con invariantes (mínimos ≤ máximos, un predeterminado por cafetera, máximo creciente), con tests en `src/domain/__tests__/brewer-sizes.catalog.test.ts`
- [ ] 1.2 `src/data/methods/brewer-sizes.ts` con la tabla aprobada y textos `labelKey`/`capacityKey` en `methods.json`; test de que el predeterminado reproduce los umbrales actuales (salvo el mínimo de agua de la AeroPress)
- [ ] 1.3 `resolveSizeThresholds` y `withBrewerSize`, con tests de que la V60 `02` da el mismo resultado que hoy y la prensa `500` avisa sobre 500 ml

## 2. Rango, mensajes y topes (TDD)

- [ ] 2.1 `suggestedRange` con redondeo hacia adentro y caso "no entra", con test de que todo valor del rango evalúa `"ok"` en todas las recetas, perfiles y tamaños
- [ ] 2.2 Mensajes de café y agua con `{min}`/`{max}`/`{size}` y razón física por cafetera, con test de i18n que resuelve todas las claves y parámetros para cada tamaño
- [ ] 2.3 Mínimo de agua de AeroPress `original` en 80 ml, con test de que ninguna receta del catálogo avisa con su dosis y perfil por defecto
- [ ] 2.4 `inputCapsFor` (valores de D-05), con tests

## 3. Preferencias

- [ ] 3.1 `brewerSizeId` opcional en `MethodPreferenceConfigSchema` con caída al predeterminado, con tests de preferencias antiguas y de un id desconocido

## 4. Estación

- [ ] 4.1 Selector de tamaño según el mockup aprobado: accesible, persistido por cafetera y deshabilitado en `running`/`paused`, con tests de componente
- [ ] 4.2 "Rango sugerido" desde `suggestedRange` con el tamaño y la proporción activos, con test de AeroPress Hoffmann (≈14 g)
- [ ] 4.3 Topes de café y agua por cafetera en `BrewControls`, `DoseStepper` y `EspressoYieldCards` en lugar de 2000, con tests de ajuste al tope y botón + deshabilitado

## 5. Editor de recetas

- [ ] 5.1 Campo "Descripción (opcional)" por fase con `maxLength` 240, contador y placeholder con el texto automático, con tests de guardado con y sin texto y de duplicado con el texto original
- [ ] 5.2 Textos nuevos del editor y la estación en `src/i18n/locales/es/*.json`, sin textos fijos en componentes

## 6. Verificación

- [ ] 6.1 `npx tsc --noEmit` y `npx vitest run` en verde
- [ ] 6.2 Capturas en la app a 390×844 y 1440×900 (selector, rango, aviso con tamaño, editor) comparadas con el mockup en `mockups/verify/`, sin errores de consola; registrar `Visual verify` en `design.md`

## Workflow follow-up

- Commit en `dev` con Conventional Commits, con confirmación del usuario.
- `/opsx:archive c-20-brewer-sizes-and-step-notes` y sumar C-19 y C-20 a `CHANGES.md`.
