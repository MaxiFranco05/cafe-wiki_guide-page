# Proposal

## Why

Quienes probaron la estación de preparación (`/brew/:methodSlug`) encontraron fricción justo en la mesada:
- Los campos de café y agua no parecen editables.
- Para empezar hay que bajar: a 390×844 el botón "Iniciar extracción" queda a ~1270 px.
- Mientras se prepara, la configuración bloqueada sigue arriba de todo y empuja el temporizador.
- "Reiniciar a 00:00" está al lado de "Pausar", con el mismo tamaño, y un toque de más borra la preparación.
- Los pasos ya hechos siguen ocupando la lista.
- La molienda se describe solo con palabras ("Media-fina (sal de mesa)"), sin una referencia visual.

## What Changes

- **Controles de dosis**:
  - Café y agua tienen botones − y + (1 g y 10 ml por toque, y repetición al mantener apretado).
  - El número queda dentro de su propio recuadro, que ya se lee como campo editable (sin ícono de lápiz).
- **Rendimiento en tazas**: a la derecha del título "Agua total", en chico y en blanco, se muestran los 3 tamaños a la vez, por ejemplo `1½ (taza chica) · 1 (mediana) · ½ (grande)`. La temperatura del agua pasa a la fila del rango sugerido. No hay selector, tarjeta ni preferencia guardada. No aplica a Espresso.
- **Dial táctil**: tocar el reloj inicia, pausa o reanuda la preparación. El botón principal se mantiene.
- **Barra de inicio fija en mobile**: en reposo, si el temporizador no está a la vista, aparece una barra "Iniciar · 3:00" sobre la barra de pestañas. Al tocarla, inicia y lleva la vista al temporizador.
- **Modo cocina en mobile**:
  - Al iniciar, la configuración se reduce a una línea de resumen (receta · café · agua · ratio · temperatura) y la vista se desplaza al temporizador.
  - Al reiniciar o completar, la configuración vuelve a su forma normal.
- **Vista previa con swipe**:
  - Deslizar horizontalmente la tarjeta del paso muestra el paso anterior o el siguiente sin mover el reloj.
  - En ejecución, la tarjeta indica "Vista previa" y vuelve sola al paso actual.
  - Las flechas siguen saltando de fase como hoy.
- **Pasos completados**:
  - Al terminar una fase en ejecución, su fila en el cronograma se desliza hacia la derecha, se desvanece y se colapsa.
  - Una fila "Completados (N)" permite volver a verlos.
- **Reinicio con confirmación**: el primer toque en Reiniciar pide un segundo toque durante 3 s.
- **Vibración al cambiar de fase**, en dispositivos que la soportan, salvo que las alertas estén silenciadas.
- **Referencia de molienda**: se mantienen el texto y la etiqueta de ajuste (Estándar / Más fina / Más gruesa). Se suma una referencia visual del nivel del método en la mitad derecha del encabezado, desvanecida hacia la izquierda en el marrón de la tarjeta, como el hero del inicio. La referencia es una foto macro nítida por nivel (fina, media, media-gruesa o gruesa), de una misma serie con licencia CC BY 4.0 (Alorin, Wikimedia Commons), con crédito visible. Al pie va "Partícula orientativa 400–700 µm" con enlace a la fuente (Honest Coffee Guide).

## Capabilities

### New Capabilities

- `brew-station-calculator-ui`: controles de dosis de la estación (campos editables con −/+), rendimiento en tazas en 3 tamaños, y referencia visual y rango de molienda con fuente.

### Modified Capabilities

- `brew-timer-live-execution-ui`:
  - El orden mobile suma el modo cocina y la barra de inicio fija.
  - Los controles de ciclo de vida suman el dial táctil y la confirmación de reinicio.
  - Se agregan la vista previa con swipe, el descarte de pasos completados y la vibración de cambio de fase.
- `brewing-scaling-and-espresso-engine`: nueva estimación orientativa de tazas en el motor puro.
- `timer-engine-and-kitchen-adapters`: se agrega un adaptador de vibración.

## Impact

- **Dominio** (`src/domain/`): `estimateCups` en `brewing/scaling.engine.ts`, con TDD estricto.
- **Datos**: nuevo catálogo `src/data/grind/` con el rango en micrones por método, validado con Zod y con la fuente citada.
- **Adaptadores**: nuevo `vibration.adapter.ts`. Las preferencias persistidas no cambian.
- **UI**: `BrewControls.tsx`, `BrewTimer.tsx` (+ `BrewTimer.css`), `PhaseTimelinePreview.tsx`, `GrindRecommendationBadge.tsx`, `BrewStationView.tsx` e i18n `ui.json`.
- **Assets**: 4 fotos de molienda de Wikimedia Commons (Alorin, CC BY 4.0) en `public/images/grind/`. El Design System sube a la revisión 6, solo por assets.
- **Sin cambios** en el esquema de métodos y recetas, en el motor del temporizador ni en las rutas.
- **Fuera de alcance**:
  - Tabla de clics por molinillo (Comandante, Timemore, etc.), que va en un change de datos propio.
  - Swipe vertical, descartado porque choca con el scroll.
- **Governance**: MEDIO. Toca la UI del temporizador y el motor puro.
