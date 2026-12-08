# Identidad de Marca y Reglas Visuales (`brand.md`) — Revisión 3

## 1. Nombre del Producto
- **Nombre comercial definitivo**: `(TBD)` — actualmente representado por el nombre provisional **Atelier Brew (TBD)** en `design-system/brand.js`.
- **Nombre de trabajo del repositorio**: `cafeteria-wiki_guide-page`.

## 2. Posicionamiento y Tono Visual (Aprobado en Revisión 3 — Dark-Only)
- **Personalidad**: *Dark-Only Specialty Roastery & Moody Low-Exposure Photography*.
- **Principios de diseño**:
  1. **Modo oscuro único sin blanco ni negro puro**: Todo el lienzo opera en espresso profundo (`#120E0C`), superficies `#1B1512` y controles `#281F1A`, integrando de forma continua y atmosférica las tarjetas fotográficas oscuras de baja exposición sin transiciones chocantes hacia fondos claros.
  2. **Fotografía moody saturada (`design-system/assets/photos/*.jpg`, 12 fotos: 5 generales + 7 de cafeteras desde Rev 5)**: Desde la Rev 7 (C-18) son fotos reales de Unsplash y Pexels (ver "Fotos del inicio y de la Wiki"), guardadas como copia local sin dependencias externas, con *scrim* oscuro gradual para texto crema (`#F7EFE2`) y etiquetas doradas (`#DF9E52`) garantizando contraste `>= 4.5:1`.
  3. **Ergonomía de mesada en móvil (`>= 44px` + Botones Apilados `w-full`)**: En la estación de preparación, `Iniciar` (cobre sólido `--accent-primary`) y `Reiniciar` (tintado suave `--accent-primary-soft` o dorado translúcido) se apilan verticalmente al 100% del ancho con altura mínima `48px`.
  4. **Cero emojis**: Toda iconografía usa SVG geométricos limpios con `stroke-width="1.75"`.


## Fotos de molienda (Rev 6, C-17)

Fina, media y media-gruesa: recorte central (1200×800 → 600×400) de una misma serie de Wikimedia Commons, autor **Alorin**, licencia **[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)**. La licencia exige crédito: la tarjeta de molienda de la estación muestra "Foto: Alorin, CC BY 4.0" con enlace al archivo.

| Archivo | Original |
|---|---|
| `grind-fine.jpg` | [Finely grounded coffee beans in white bowl](https://commons.wikimedia.org/wiki/File:Finely_grounded_coffee_beans_in_white_bowl.png) |
| `grind-medium.jpg` | [Grounded coffee beans in white bowl](https://commons.wikimedia.org/wiki/File:Grounded_coffee_beans_in_white_bowl.png) |
| `grind-medium-coarse.jpg` | [Less coarsely grounded coffee beans in white bowl](https://commons.wikimedia.org/wiki/File:Less_coarsely_grounded_coffee_beans_in_white_bowl.png) |
| `grind-coarse.jpg` | Rev 8 (C-19): [ground-coffee-in-cup-with-paper-filter-7125650](https://www.pexels.com/photo/ground-coffee-in-cup-with-paper-filter-7125650/), autor **Michael Burrows**, [Pexels License](https://www.pexels.com/license/). Recorte 900×600 de la zona nítida (de 1200×1800) → 600×400, con ajuste de tono hacia el marrón cálido de la serie de Alorin (sombras levantadas con gamma 0,62 y ganancia R 1,35 / G 1,02 / B 0,55). Reemplaza a la de Alorin, que por la cascarilla clara se leía como yerba mate. |

## Fotos del inicio y de la Wiki (Rev 7, C-18)

Fotos reales descargadas el 2026-12-08 desde el CDN de cada sitio, ya recortadas a 1200×670. Ambas licencias permiten uso gratuito, también comercial, y no exigen atribución; igual se registra el crédito. Estilo común: escena oscura y con contraste, luz cálida puntual y la cafetera como sujeto principal.

| Lugar | Archivo | Sitio | Autor | Licencia | Original |
|---|---|---|---|---|---|
| Hero del inicio y máquina de espresso de la Wiki | `pro-machine-moody.jpg` | Pexels | zehra-k | [Pexels License](https://www.pexels.com/license/) | [close-up-of-espresso-machine-brewing-coffee-29621590](https://www.pexels.com/photo/close-up-of-espresso-machine-brewing-coffee-29621590/) |
| Hario V60 | `v60-moody.jpg` | Unsplash | seanbenesh | [Unsplash License](https://unsplash.com/license) | [qA02F8NIk5U](https://unsplash.com/photos/qA02F8NIk5U) |
| Chemex | `immersion-moody.jpg` | Pexels | vintagelenses | [Pexels License](https://www.pexels.com/license/) | [bowl-with-liquid-and-vase-with-strings-14747990](https://www.pexels.com/photo/bowl-with-liquid-and-vase-with-strings-14747990/) |
| Melitta | `melitta-moody.jpg` | Pexels | jonathanborba | [Pexels License](https://www.pexels.com/license/) | [person-preparing-a-coffee-26711778](https://www.pexels.com/photo/person-preparing-a-coffee-26711778/) |
| AeroPress | `aeropress-moody.jpg` | Pexels | masudriguez | [Pexels License](https://www.pexels.com/license/) | [woman-brewing-coffee-at-cafe-20372609](https://www.pexels.com/photo/woman-brewing-coffee-at-cafe-20372609/) |
| Prensa francesa | `french-press-moody.jpg` | Pexels | pudinx | [Pexels License](https://www.pexels.com/license/) | [photo-of-a-french-press-coffee-maker-12247242](https://www.pexels.com/photo/photo-of-a-french-press-coffee-maker-12247242/) |
| Espresso | `espresso-moody.jpg` | Pexels | userpascal | [Pexels License](https://www.pexels.com/license/) | [freshly-brewed-espresso-in-glass-cup-32488184](https://www.pexels.com/photo/freshly-brewed-espresso-in-glass-cup-32488184/) |
| Moka | `moka-moody.jpg` | Pexels | three-shots | [Pexels License](https://www.pexels.com/license/) | [stainless-steel-coffee-maker-on-stove-714563](https://www.pexels.com/photo/stainless-steel-coffee-maker-on-stove-714563/) |
| Sifón | `siphon-moody.jpg` | Unsplash | onice | [Unsplash License](https://unsplash.com/license) | [m3gnv-H69Rs](https://unsplash.com/photos/m3gnv-H69Rs) |
| Cezve | `cezve-moody.jpg` | Pexels | rukiye-demir | [Pexels License](https://www.pexels.com/license/) | [coffee-cup-in-metal-tableware-11065388](https://www.pexels.com/photo/coffee-cup-in-metal-tableware-11065388/) |
| Goteo eléctrico | `electric-drip-moody.jpg` | Pexels | thirdman | [Pexels License](https://www.pexels.com/license/) | [coffee-being-brewed-8937257](https://www.pexels.com/photo/coffee-being-brewed-8937257/) |
| Granos (inicio y portada de la Wiki) | `beans-moody.jpg` | Unsplash | timmossholder | [Unsplash License](https://unsplash.com/license) | [YC6RVdoTtIk](https://unsplash.com/photos/YC6RVdoTtIk) |
