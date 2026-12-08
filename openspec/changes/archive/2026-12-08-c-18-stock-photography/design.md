# Design

## Context

El inicio y la Wiki leen 12 fotos de `public/images/coffee/`, todas en 1200×670:

- `getMethodVisualAsset`, `HOME_HERO_PHOTO` y `COFFEE_PHOTO_SIZE` en `brew-station.helpers.ts`.
- `BREWER_PHOTOS` en `BrewerPhoto.tsx`. La máquina de espresso de la Wiki reutiliza la foto del hero.
- Las tarjetas aplican su propio filtro de contraste, saturación y brillo, así que la foto original puede ser algo más clara que como se ve en el sitio.

## Goals / Non-Goals

**Goals:**

- Reemplazar las 12 fotos sin tocar rutas, tamaños ni componentes.
- Dejar registrado el origen y la licencia de cada foto.

**Non-Goals:**

- Cambiar el layout, los filtros CSS o el degradado de las tarjetas.
- Fotos de la Estación de preparación o de la molienda (C-17 ya las resolvió).

## Decisions

### D-01 Selección por estilo, no por fotógrafo

Ningún fotógrafo de Unsplash o Pexels cubre las 12 cafeteras (el que más cubre llega a 5). La búsqueda fue así:

1. Se juntaron unas 1.600 fotos gratuitas, buscando cada cafetera también con "dark", "moody" y "black background".
2. Se midió el brillo, el contraste y los tonos de cada foto, y quedaron las oscuras y con contraste.
3. Se revisaron a ojo y se descartaron las caseras o amateur.

Alternativas descartadas:
- "Luz de ventana" y "Mesa blanca": el usuario pidió fotos oscuras y con contraste.
- "Claroscuro" completo: en varias fotos la cafetera queda en segundo plano.

### D-02 Set aprobado

Es el set "Barra cálida", con el hero y el Espresso tomados del set "Claroscuro". Las fotos se bajan del CDN del sitio de origen ya recortadas a 1200×670 y con calidad 82, y se guardan con el nombre actual de cada archivo.

| Lugar | Archivo | Sitio | Autor | Página | Peso |
|---|---|---|---|---|---|
| Hero del inicio y máquina de espresso de la Wiki | `pro-machine-moody.jpg` | Pexels | zehra-k | [29621590](https://www.pexels.com/photo/close-up-of-espresso-machine-brewing-coffee-29621590/) | 67 KB |
| Hario V60 | `v60-moody.jpg` | Unsplash | seanbenesh | [qA02F8NIk5U](https://unsplash.com/photos/qA02F8NIk5U) | 81 KB |
| Chemex | `immersion-moody.jpg` | Pexels | vintagelenses | [14747990](https://www.pexels.com/photo/bowl-with-liquid-and-vase-with-strings-14747990/) | 51 KB |
| Melitta | `melitta-moody.jpg` | Pexels | jonathanborba | [26711778](https://www.pexels.com/photo/person-preparing-a-coffee-26711778/) | 54 KB |
| AeroPress | `aeropress-moody.jpg` | Pexels | masudriguez | [20372609](https://www.pexels.com/photo/woman-brewing-coffee-at-cafe-20372609/) | 92 KB |
| Prensa francesa | `french-press-moody.jpg` | Pexels | pudinx | [12247242](https://www.pexels.com/photo/photo-of-a-french-press-coffee-maker-12247242/) | 83 KB |
| Espresso | `espresso-moody.jpg` | Pexels | userpascal | [32488184](https://www.pexels.com/photo/freshly-brewed-espresso-in-glass-cup-32488184/) | 56 KB |
| Moka | `moka-moody.jpg` | Pexels | three-shots | [714563](https://www.pexels.com/photo/stainless-steel-coffee-maker-on-stove-714563/) | 57 KB |
| Sifón | `siphon-moody.jpg` | Unsplash | onice | [m3gnv-H69Rs](https://unsplash.com/photos/m3gnv-H69Rs) | 106 KB |
| Cezve | `cezve-moody.jpg` | Pexels | rukiye-demir | [11065388](https://www.pexels.com/photo/coffee-cup-in-metal-tableware-11065388/) | 158 KB |
| Goteo eléctrico | `electric-drip-moody.jpg` | Pexels | thirdman | [8937257](https://www.pexels.com/photo/coffee-being-brewed-8937257/) | 72 KB |
| Granos (inicio y portada de la Wiki) | `beans-moody.jpg` | Unsplash | timmossholder | [YC6RVdoTtIk](https://unsplash.com/photos/YC6RVdoTtIk) | 208 KB |

Total: unos 1,1 MB. Las URLs exactas de descarga están en `mockups/candidates.json` → `final` y en `mockups/home.html` → `SETS.final`.

Las licencias de Unsplash y Pexels permiten usar las fotos gratis, también con fines comerciales, y no exigen atribución. Igual se registra el crédito en `design-system/brand.md`, como se hizo con las fotos de molienda de C-17.

### D-03 Textos alternativos

Se reescriben en `ui.json` los textos que describen la foto anterior:
- `heroMediaAlt`: hoy habla de manómetros iluminados. La foto nueva muestra un portafiltro extrayendo espresso.
- `wikiBannerAlt` y `wiki…heroAlt`: hoy hablan de cucharas de cata. La foto nueva muestra granos tostados saliendo de la tostadora con una pala.

Los textos alternativos de las tarjetas usan el nombre del método, y las leyendas de la Wiki describen la cafetera, no la foto, así que siguen siendo válidos.

### D-04 Design system

Se suben `design-system/README.md` y `.active-orchestrator-state.json` a la revisión 7, que cambia solo assets. Se copian las 12 fotos a `design-system/assets/photos/` y se agregan los créditos a `brand.md`. Ningún token cambia.

## Risks / Trade-offs

- Un autor puede borrar su foto del sitio de origen. Como la copia queda local, el sitio no se rompe, y el crédito con enlace documenta la licencia del momento de la descarga.
- Algunas fotos vienen recortadas por el CDN al centro. Si un encuadre pierde la cafetera, se ajusta con `object-position` en vez de cambiar la foto.
- La foto de granos (208 KB) es la más pesada. Sigue por debajo del máximo de 250 KB de la spec.

## UI Mockups

- Design system revision: 7 (solo assets, sin cambios de tokens; la 6 se usó para el mockup)
- Decision: yes (2026-12-08)
- Mockups: `mockups/home.html` (selector "Elegido" / "Actuales" / set 1 / set 2), `mockups/photos.html` (primera ronda: 3 estilos), `mockups/research/` (hojas de contacto)
- Approval: approved (2026-12-08, by user)
- Preview: rendered (2026-12-08, `mockups/previews/home-final-desktop-1440.jpg`, `mockups/previews/home-final-mobile-390.jpg`)
- Visual verify: passed (2026-12-08, `mockups/verify/`)
  - Inicio (`/`) a 1440×900 y 390×844: coincide con el set "Elegido". Sin imágenes rotas ni desborde horizontal (scrollWidth 1425 y 375).
  - Portada de la Wiki y fichas de V60, Moka, Sifón, Cezve, Goteo eléctrico y Máquina de espresso, en ambos tamaños: 0 errores de consola, 0 requests fallidos.
  - Ajuste por 1.3: en Moka y Goteo eléctrico la cafetera quedaba cortada abajo en la cabecera ancha de la ficha. Se ancló la foto abajo con `BREWER_PHOTO_POSITION` en `BrewerPhoto.tsx`.
  - En móvil la portada de la Wiki no muestra su foto: ya era así antes (`.w-hero-photo { display: none }`).
  - En la captura de página completa a 390 la barra inferior fija tapa una tarjeta. Es un efecto de la captura, no del sitio.

### Notas de apply

- Las fotos se guardaron tal como las entrega el CDN (Pexels con `auto=compress`, Unsplash con `q=75`), sin recodificar. Todas miden 1200×670; la más pesada es `beans-moody.jpg` con 198 KB.
- Ningún test comparaba los textos alternativos, así que no hubo tests que ajustar en 2.1.
- Precaché de la PWA: unos 2383 KiB antes y 2495 KiB después (+111 KiB, solo por las fotos).
