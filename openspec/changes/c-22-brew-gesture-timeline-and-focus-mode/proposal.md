# Proposal

## Why

La escena de preparación no sigue el texto de la receta:
- **Reparto fijo:** cada paso se reparte con proporciones fijas. Si vierte, el chorro dura el 60 % del paso; el gesto (cuchara o giro) dura el resto, o el paso entero si no hay vertido.
- **Ejemplo:** en la prensa francesa estándar, "Rompé la costra superficial con una cuchara y dejá decantar 1 minuto" se dibuja como 60 s de cuchara sin parar.
- **Otras recetas:**
  - "revolvé 3 segundos" dura 12 s;
  - el bloom de Hoffmann ("verté en 10 s") vierte durante ~27 s;
  - los reposos ("dejá decantar", "esperá", "desgasificar") no se ven nunca.
- **Origen:** la revisión de C-19 lo detectó y lo dejó para otro change, y C-20 lo dejó fuera de alcance.

Además, la v1.1.0 a veces anda lenta en el celular. Medido en el build de producción con el procesador 4 veces más lento, la escena baja a 8–26 cuadros/s en los reposos: cada grano tiene su propia animación y cualquier cambio obliga a recalcular todo el dibujo.

Por último, mientras se prepara, el temporizador, la escena y los pasos que siguen comparten la pantalla con la calculadora, el selector de receta y el cronograma. Durante la preparación solo importan el temporizador, la escena y los pasos, y en el celular hay que hacer scroll para verlos.

## What Changes

- **Línea de tiempo de gestos por paso:**
  - Cada fase puede declarar en segundos cuánto dura el vertido y cuánto la agitación (cuchara o giro). El resto del paso es reposo: la cama se asienta, la costra decanta o el filtro drena.
  - La escena usa esos segundos en lugar del 60/40 fijo, con la cámara de cada gesto (desde arriba al agitar, de costado en el reposo).
  - Las recetas del catálogo cargan los segundos que dice su texto.
  - Las recetas propias derivan un valor por tipo de paso: revolver 10 s y girar 5 s. Los pasos de vertido siguen como hoy.
  - Una fase sin línea de tiempo se anima como hoy, así que las recetas importadas o guardadas antes no cambian. No hace falta migración.
- **Modo foco de la preparación:**
  - Un botón en el panel del temporizador lo agranda a toda la página con el temporizador, la escena, la tarjeta del paso activo y la lista de pasos que siguen.
  - Una X en la esquina superior derecha (y la tecla Escape) vuelve a la vista normal.
  - El temporizador, el sonido y la pantalla activa siguen sin cortes al entrar o salir del modo.
  - Se puede entrar en cualquier estado del temporizador.
  - La lista de pasos siguientes no tiene scroll: muestra las filas que entran y sube con una animación cada vez que termina un paso.
  - El botón Atrás del celular cierra el modo foco en lugar de salir de la estación.
  - El resto de la estación queda inactivo y sin dibujar detrás del foco.
- **Cronograma fuera del foco:** cuando termina un paso, la fila se desliza a la derecha mientras la lista sube, en un solo movimiento de 360 ms.
- **Rendimiento de la escena:**
  - Los granos en reposo dejan de tener una animación cada uno: giran juntos una vuelta por minuto, a 6 saltos por segundo, con un contador propio y el tiempo total de la preparación.
  - Se prueba una mejora acotada para la cuchara, que se queda solo si suma al menos 10 cuadros/s.
  - Criterio: en la misma corrida, al menos 1,5 veces los cuadros/s de la v1.1.0 en los reposos y no menos en el resto. Metas: 60 en la inmersión y 30 en el prensado.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `procedural-svg-brew-scene`: el chorro, la agitación y la cámara siguen la línea de tiempo de gestos de la fase cuando existe, en lugar de la ventana fija del 60 %. Los granos en reposo giran a saltos con un contador propio.
- `multi-recipe-and-custom-recipes-domain`: las fases suman una línea de tiempo de gestos opcional; el catálogo la declara según el texto de cada receta y las recetas propias la derivan del tipo de paso.
- `brew-timer-live-execution-ui`: modo foco con temporizador, escena, paso activo y pasos siguientes a página completa, con salida por X, Escape y Atrás; lista sin scroll que sube al terminar cada paso; nueva animación del cronograma.

## Impact

- **Dominio y datos:**
  - Cambian `SvgStageDirectiveSchema`, porque suma la línea de tiempo opcional, y `custom-recipe.engine.ts`, porque la deriva para las recetas propias.
  - Cambian las recetas del catálogo en `src/data/recipes/*.ts`.
- **Escena:**
  - Cambian `scene-state.ts` y `ProceduralBrewScene.tsx`.
  - Cambian `SceneEffects.tsx` (`GrainField`) y `brew-scene.css`: los granos en reposo giran con un contador propio en lugar de una animación CSS por grano.
  - La escena necesita la duración de la fase, que ya está en las fases escaladas.
- **UI:**
  - Cambian `BrewTimer.tsx` y `BrewTimer.css`.
  - Se suma la lista de pasos siguientes dentro del panel en modo foco.
  - Cambia `BrewStationView.tsx`, que oculta la barra fija de inicio y deja inactivo el resto de la estación en modo foco.
  - Cambian `PhaseTimelinePreview.tsx`, `useFlipList.ts` y `BrewTimer.css` por la nueva animación del cronograma.
  - El modo foco agrega una entrada al historial del navegador con la misma dirección.
  - Hay textos nuevos en `src/i18n/locales/es/ui.json`.
- **Fuera de alcance:**
  - Animar acciones que la escena no dibuja hoy, como retirar la espuma con dos cucharas o sellar la AeroPress con el émbolo.
  - La API de pantalla completa del navegador: el modo foco ocupa la página, no la pantalla.
  - Cambiar los tiempos totales de las recetas.
- **Design system:**
  - Sin tokens nuevos.
  - Es un cambio visual (botón, vista a página completa y otro ritmo de la animación), así que pasa por el gate de mockups antes de implementar.
