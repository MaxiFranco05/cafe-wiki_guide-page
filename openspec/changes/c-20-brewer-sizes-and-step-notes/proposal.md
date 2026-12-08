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
- La receta Alan Adler avisa con su propia dosis por defecto: 96 ml, debajo del mínimo de 150 ml.
- Los campos de café y agua aceptan hasta 2000 en todas las cafeteras.
- El creador de recetas no deja escribir una descripción por paso, aunque el modelo ya la guarda.

## What Changes

- **Tamaño de cafetera elegible**:
  - Cada cafetera ofrece sus tamaños comerciales habituales: V60 01/02/03; Chemex 3/6/8/10 tazas; Melitta 1x2/1x4/1x6; AeroPress Go/Original/XL; prensa francesa 350/500/1000/1500 ml; canasta de espresso simple/doble/triple.
  - Cada tamaño define su capacidad: café y agua mínimos y máximos.
  - La estación muestra el tamaño activo y permite cambiarlo. La elección se recuerda por cafetera.
  - El tamaño por defecto es el que la app usa hoy, así que sin tocar nada todo se ve igual.
- **Avisos y rango sugerido según el tamaño y la receta**:
  - El validador evalúa contra los límites del tamaño elegido.
  - El "Rango sugerido" de café y agua se ajusta a la proporción activa: muestra solo los valores en los que ni el café ni el agua salen de la capacidad.
  - Los textos de los avisos nombran el tamaño ("supera la capacidad de la prensa de 500 ml").
- **Tope de entrada por cafetera**: los campos y los botones −/+ de café y agua dejan de aceptar 2000. El tope es la capacidad del tamaño más grande de esa cafetera con un margen, para que el aviso siga apareciendo antes del tope.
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

- `brewing-scaling-and-espresso-engine`: la evaluación de umbrales usa la capacidad del tamaño elegido y expone el rango sugerido según la proporción activa.
- `brew-station-calculator-ui`: selector de tamaño en la estación, rango sugerido según la receta, y tope de entrada y botones −/+ según la cafetera.
- `brew-recipe-selection-and-editor-ui`: campo de descripción opcional por paso en el editor.

## Impact

- **Datos y dominio**:
  - Nuevo catálogo de tamaños en `src/data/methods/` con esquema Zod en `src/domain/schemas/`.
  - Cambia `threshold.validator.ts` (umbrales del tamaño y rango alcanzable).
  - Cambia `scaling.engine.ts`, que recibe el tamaño.
  - Ajuste del mínimo de agua de la AeroPress.
- **Preferencias**: `MethodPreferenceConfigSchema` suma `brewerSizeId` opcional. Las preferencias guardadas sin ese campo usan el tamaño por defecto, así que no hace falta migración.
- **UI**:
  - Cambian `BrewControls.tsx` (rango y topes), `DoseStepper.tsx` y `EspressoYieldCards.tsx` (topes).
  - Se suma un selector de tamaño en la estación.
  - Cambia `CustomRecipeEditorModal.tsx` (campo de descripción).
  - Nuevos textos en los diccionarios `es`.
- **Fuera de alcance**:
  - El dibujo de la escena no cambia de escala con el tamaño.
  - Las recetas no cambian sus dosis por defecto.
  - La línea de tiempo de gestos de la animación va en otro change.
- **Design system**: sin tokens nuevos. Es un cambio visual (selector y campo nuevos), así que pasa por el gate de mockups antes de implementar.
