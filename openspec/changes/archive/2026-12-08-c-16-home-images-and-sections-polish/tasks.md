# Tasks

> Criterio de aceptación visual: `mockups/home.html` y sus capturas en `mockups/previews/` aprobados por el usuario (ver `design.md` → UI Mockups). No empezar el grupo 1 sin `Approval: approved`.

## 1. Fotos correctas por método

- [x] 1.1 Test primero en `brew-station.helpers.test.ts`: los 6 métodos resuelven fotos distintas, AeroPress → `aeropress-moody.jpg`, Prensa Francesa → `french-press-moody.jpg`, Melitta → `melitta-moody.jpg`, y ninguna coincide con la foto del hero. Verificar que falla con `npx vitest run src/features/brewing/__tests__/brew-station.helpers.test.ts`.
- [x] 1.2 Actualizar `METHOD_VISUAL_ASSETS` en `brew-station.helpers.ts` (D-01), quitar los `objectPosition` que ya no hacen falta y exportar `HOME_HERO_PHOTO` con la foto aprobada en el mockup (D-02). El test 1.1 pasa.
- [x] 1.3 Test cruzado: las 5 cafeteras que existen en `METHOD_VISUAL_ASSETS` y en `BREWER_PHOTOS` de la Wiki usan la misma foto. Pasa con `npx vitest run`.

## 2. Hero: último método y layout compacto

- [x] 2.1 Test primero en `src/shared/hooks/__tests__` (o junto a los de `useLastBrewMethod`): `useStoredLastBrewMethod()` devuelve `null` sin historial o con un valor inválido, y el slug guardado cuando existe. Se actualiza al llamar `rememberBrewMethod()`. Implementar en `useLastBrewMethod.ts` reutilizando la validación y la suscripción (D-03). Los tests pasan.
- [x] 2.2 Agregar `home.heroCtaContinue` ("Continuar con {method}") en `ui.json` y borrar `home.heroBadge`. Ajustar `home.heroMediaAlt` a la foto elegida. `i18n.integration.test.ts` pasa.
- [x] 2.3 Tests en `home-method-selector.test.tsx`: con `lastSelectedMethodSlug = 'aeropress'` el botón dice "Continuar con AeroPress" y su `href` es `/brew/aeropress`; sin historial dice "Abrir Hario V60" con `/brew/v60`. La foto del hero tiene `loading="eager"`, `fetchpriority="high"`, `width="1200"` y `height="670"`.
- [x] 2.4 Reescribir el hero de `HomeMethodSelectorView.tsx` según D-04 y el mockup: franja de foto arriba en mobile, botones en una fila y la grilla actual desde `md`. Los tests 2.3 pasan y no hay hex sueltos (`grep -n "#[0-9a-fA-F]\{3,6\}" src/features/brewing/views/HomeMethodSelectorView.tsx` sin resultados).

## 3. Filtros y tarjetas de método

- [x] 3.1 Tests en `home-method-selector.test.tsx`: el grupo de filtros no hace wrap debajo de `sm` (clases `flex-nowrap overflow-x-auto`) y al enfocar un chip se llama a `scrollIntoView` con `inline: 'nearest'` (mock en jsdom). Los tests de filtrado, contadores y `aria-pressed` siguen pasando.
- [x] 3.2 Implementar los filtros en una fila en mobile (D-05), con desplazamiento suave solo si no hay `prefers-reduced-motion`. Los tests 3.1 pasan.
- [x] 3.3 Tests en `method-card.test.tsx`: la foto de la tarjeta tiene `loading="lazy"`, `decoding="async"`, `width="1200"` y `height="670"`, y siguen presentes el título, la categoría, la silueta, las 3 métricas y el `href`.
- [x] 3.4 Implementar el layout compacto de `MethodCard` debajo de `sm` (D-06) con un solo enlace, clases responsive, columnas `minmax(0, 1fr)` y etiqueta corta de categoría en mobile (nueva clave `home.categoryBadgesShort.*`). Los tests 3.3 pasan y la tarjeta alta desde `sm` queda igual que en el mockup.

- [x] 3.5 Espresso muestra `Ratio 1:2` en la tarjeta: `deriveMethodCardViewModel` usa `methods.ratioLabel` para todos los métodos y se borra `methods.yieldLabel` de `ui.json` (confirmar antes con `grep -rn yieldLabel src` que no lo usa la estación). Actualizar `method-card.mapper.test.ts`, `method-card.test.tsx` e `i18n.integration.test.ts`; pasan con `npx vitest run`.

## 4. Descubrimiento, buscador y limpieza

- [x] 4.1 Crear `FlavorWheelEmblem` (SVG de 2 anillos con los 9 tokens `--flavor-*`, `aria-hidden`) y rearmar las tarjetas de Wiki y Rueda con la misma estructura y el mismo botón (D-07). En `home-method-selector.test.tsx`, los enlaces a `/wiki` y `/flavor-wheel` siguen funcionando y la foto de la Wiki es lazy con tamaño declarado.
- [x] 4.2 Mover `useMediaQuery` de `src/features/flavor-wheel/hooks/` a `src/shared/hooks/` y actualizar los imports de la rueda. `npx vitest run src/features/flavor-wheel` pasa.
- [x] 4.3 Agregar `nav.search.placeholderShort` ("Buscar en la guía") y usarlo en `GlobalSearch` debajo de `sm` (D-09). Un test verifica el texto según la media query.
- [x] 4.4 Borrar de `ui.json` las claves sin uso `home.heroCtaWiki`, `home.wikiBannerTitle`, `home.wikiBannerDesc` y `home.wikiBannerCta` (antes, confirmar con `grep -rn` que no las usa ningún archivo de `src/`). `i18n.integration.test.ts` pasa.
- [x] 4.5 Corregir la documentación desactualizada: revisión del Design System (Rev 5) en `CLAUDE.md` y `AGENTS.md`, que deben quedar idénticos; peso real de las fotos (60–103 KB) en `design-system/README.md` y en el backlog de `CHANGES.md`; y registrar C-16 en `CHANGES.md` (fase y tabla resumen), dejando el catálogo editorial del backlog sin número asignado (C-17 pasa a ser `c-17-brew-station-kitchen-ux`).

## 5. Verificación

- [x] 5.1 `npm run build` (tsc + vite), `npx vitest run` y el lint del proyecto pasan sin errores.
- [x] 5.2 Visual verify contra el mockup aprobado: levantar `vite-dev` y capturar `/` a 390×844 y 1440×900, sin historial y con historial (`lastSelectedMethodSlug = 'aeropress'`), más `/brew/aeropress`, `/brew/french-press` y `/brew/melitta` en las dos medidas. Guardar en `mockups/verify/`. Comprobar 0 errores de consola y 0 requests fallidos, que "Métodos de Extracción" se ve sin hacer scroll a 390×844, que no hay scroll horizontal y que la altura total de `/` en mobile es menor a ~2300 px. Registrar el resultado en `design.md` (`Visual verify:`).

## Workflow follow-up

- `/opsx:archive c-16-home-images-and-sections-polish` y marcar `[x]` C-16 en `CHANGES.md`.
- Commit con Conventional Commits y push a `dev` solo con confirmación del usuario.
- Fuera de este change: fotos nuevas para el hero (sube la revisión del Design System) y versiones WebP/AVIF con `srcset`.
