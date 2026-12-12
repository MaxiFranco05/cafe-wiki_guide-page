# Proposal

## Why

Los límites físicos de la estación modelan un solo tamaño por cafetera:
- V60 02;
- Chemex de 6 tazas;
- Melitta 1x4;
- AeroPress Original;
- prensa francesa de 1 L;
- canasta doble de espresso.

Quien usa una prensa de 350 ml o una V60 03 recibe avisos que no corresponden a su cafetera, o no recibe los que sí le corresponden. Además, la auditoría del 2026-12-08 (C-19) encontró:
- El rango sugerido de café no tiene en cuenta la receta. La AeroPress dice "11–30 g", pero con la proporción de Hoffmann el agua pasa los 260 ml desde 15 g.
- En prensa y AeroPress el tope de café es un sustituto del volumen. Una receta 1:5 de 150 ml "no entra" en una prensa de 350 ml, cuando en realidad ocupa ~183 ml.
- La receta Alan Adler avisa con su propia dosis por defecto: 96 ml, debajo del mínimo de 150 ml.
- Los campos de café y agua aceptan hasta 2000 en todas las cafeteras.
- El creador de recetas no deja escribir una descripción por paso, aunque el modelo ya la guarda.

## What Changes

- **Tamaño de cafetera elegible**:
  - Cada cafetera ofrece sus tamaños comerciales habituales: V60 01/02/03; Chemex 3/6/8/10 tazas; Melitta 1x2/1x4/1x6; AeroPress Go/Original/XL; prensa francesa 350/500/1000/1500 ml; canasta de espresso simple/doble/triple.
  - Cada tamaño define su capacidad. En V60, Chemex y Melitta, café y agua mínimos y máximos por separado. En prensa y AeroPress, mínimos de café y agua y un volumen total que ocupan café y agua juntos (café × 1,1 ml/g + agua, según la densidad medida del café molido). En espresso, el rango de café de la canasta.
  - La estación muestra el tamaño activo en la píldora de la receta y permite cambiarlo. La elección se recuerda por cafetera.
  - El tamaño por defecto es el que la app usa hoy. En V60, Chemex, Melitta y espresso, sin tocar nada todo se ve igual; en prensa y AeroPress cambia el rango sugerido por el modelo de volumen.
- **Avisos y rango sugerido según el tamaño y la receta**:
  - El validador evalúa contra los límites del tamaño elegido.
  - El "Rango sugerido" de café y agua se ajusta a la proporción activa: muestra solo los valores en los que ni el café ni el agua salen de la capacidad.
  - Un aviso "Cerca del límite", con estilo neutro, desde el 90 % de un máximo de capacidad.
  - Un solo mensaje a la vez, con el título explícito de siempre ("Advertencia de rango físico") y un texto corto con el número y la acción ("Ocupa ~355 ml y entran 350. Bajá la dosis o elegí un tamaño mayor."). No repite el tamaño, que ya se ve en la píldora.
  - "No entra" reemplaza al aviso cuando ninguna dosis cabe con esa proporción.
- **Tope de entrada por cafetera**: los campos y los botones −/+ de café y agua dejan de aceptar 2000. El tope sale del tamaño más grande de esa cafetera con un margen y es coherente con la proporción activa, para que el aviso siga apareciendo antes del tope.
- **Rendimiento en tazas en una fila compacta** debajo de los pozos, sin tarjeta.
- **Mínimos corregidos**:
  - El mínimo de agua de la AeroPress baja para aceptar concentrados como el de Alan Adler. Esa receta deja de avisar con su dosis por defecto.
  - Los rangos de café pasan a ser alcanzables con la capacidad de agua del tamaño.
- **Descripción opcional por paso en el creador de recetas**:
  - Cada paso tiene un campo de texto opcional (hasta 240 caracteres) que reemplaza el texto automático en el cronograma y en el temporizador.
  - Al duplicar una receta del catálogo, el campo viene con el texto original para poder editarlo.

## Capabilities

### New Capabilities

- `brewer-size-catalog`: catálogo de tamaños por cafetera con su capacidad física, tamaño por defecto, tope de entrada y preferencia persistida del tamaño elegido.

### Modified Capabilities

- `brewing-scaling-and-espresso-engine`: la evaluación de umbrales usa la capacidad del tamaño elegido (con modelo de volumen en prensa y AeroPress), suma el aviso de cercanía, expone el rango sugerido según la proporción activa y acorta los mensajes.
- `brew-station-calculator-ui`: selector de tamaño en la píldora de la receta, rango sugerido según la receta, un solo aviso a la vez, tope de entrada y botones −/+ según la cafetera, y tazas en una fila compacta.
- `brew-recipe-selection-and-editor-ui`: campo de descripción opcional por paso en el editor.

## Impact

- **Datos y dominio**:
  - Nuevo catálogo de tamaños en `src/data/methods/` con esquema Zod en `src/domain/schemas/`.
  - Cambia `threshold.validator.ts` (umbrales del tamaño, volumen total, aviso de cercanía y rango alcanzable). `RangeThresholdSchema` suma `maxTotalVolumeMl` opcional.
  - Cambia `scaling.engine.ts`, que recibe el tamaño.
  - Ajuste del mínimo de agua de la AeroPress.
- **Preferencias**: `MethodPreferenceConfigSchema` suma `brewerSizeId` opcional. Las preferencias guardadas sin ese campo usan el tamaño por defecto, así que no hace falta migración.
- **UI**:
  - Cambian `BrewControls.tsx` (rango y topes), `DoseStepper.tsx` y `EspressoYieldCards.tsx` (topes), `RangeWarningBanner.tsx` (un aviso a la vez y cercanía) y `CupYield` (fila compacta).
  - Se suma un selector de tamaño en la estación.
  - Cambia `CustomRecipeEditorModal.tsx` (campo de descripción).
  - Nuevos textos en los diccionarios `es`, y textos de aviso por método reescritos cortos y sin números fijos.
- **Fuera de alcance**:
  - El dibujo de la escena no cambia de escala con el tamaño.
  - Las recetas no cambian sus dosis por defecto.
  - La línea de tiempo de gestos de la animación va en otro change.
- **Design system**: sin tokens nuevos. Es un cambio visual (selector y campo nuevos), así que pasa por el gate de mockups antes de implementar.
