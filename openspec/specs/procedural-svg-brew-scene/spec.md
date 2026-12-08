# procedural-svg-brew-scene Specification

## Purpose

Define el comportamiento del sistema de primitivas SVG reutilizables y del componente `<ProceduralBrewScene />` que representan en tiempo real la geometría del recipiente, el nivel de infusión interpolado, el vertido, la cama de café y las acciones mecánicas de cada fase en la estación de preparación (`US-006`, `RN-UX-04`).

## Requirements

### Requirement: Siluetas de recipientes y máscaras de recorte por método
El sistema SHALL describir cada uno de los 6 valores de `vesselType` (`cone_v60`, `hourglass_chemex`, `wedge_melitta`, `cylinder_aeropress`, `beaker_french_press`, `portafilter_espresso`) como un modelo de perfiles por altura (anillos con radio horizontal y de profundidad) proyectado según el ángulo de cámara, con trazos de `--svg-vessel-stroke`, vidrio de `--svg-vessel-glass` y filtro de papel visible en los métodos de goteo. En los métodos de goteo de doble cámara (`cone_v60`, `hourglass_chemex`, `wedge_melitta`) el líquido filtrado SHALL acumularse solo en la jarra o servidor inferior, mientras la cama de café y el agua sobre ella quedan dentro del filtro, sin desbordar su borde superior.

#### Scenario: Renderizado de los 6 tipos de recipiente
- **WHEN** `ProceduralBrewScene` recibe una directiva con cualquiera de los 6 valores válidos de `vesselType`
- **THEN** el SVG expone `data-vessel="<vesselType>"`, dibuja el modelo del recipiente sin colisiones de IDs entre instancias simultáneas y en métodos pour-over (`cone_v60`, `hourglass_chemex`, `wedge_melitta`) confina la subida de líquido filtrado a la jarra inferior y muestra el filtro de papel dentro del dripper

### Requirement: Interpolación lineal del nivel de líquido por progreso de fase
El sistema SHALL interpolar el nivel entre `liquidFillStartRatio` y `liquidFillEndRatio` ($L(p) = \text{start} + (\text{end} - \text{start}) \cdot \text{clamp}(p, 0, 1)$) y dibujar la superficie del líquido como un disco proyectado a esa altura, con capa de espuma crema en `portafilter_espresso`.

#### Scenario: Interpolación exacta en el inicio, mitad y final de la fase
- **WHEN** una fase declara `liquidFillStartRatio: 0.2` y `liquidFillEndRatio: 0.8` y se evalúa con `progress = 0`, `0.5` y `1`
- **THEN** la escena expone `data-liquid-level` de `0.20`, `0.50` y `0.80` respectivamente (saturando `progress < 0` en `0` y `progress > 1` en `1`) y en `portafilter_espresso` mantiene la capa de crema sobre el líquido

### Requirement: Primitiva de chorro de vertido parametrizada
El sistema SHALL mostrar un chorro activo solo cuando la directiva vierte (`gentle`, `steady` o `spiral`) y la fase está dentro de su ventana de vertido: el primer 60 % de la fase en pour-over y en inmersión con agitador, y la fase completa en inmersión sin agitador y en espresso. El chorro de filtro e inmersión SHALL usar `--svg-water-stream`, salir de un pico de pava que lo acompaña y terminar en ondas de impacto sobre la superficie activa. En `portafilter_espresso`, `steady` SHALL mostrar dos chorros `--svg-coffee-crema` y `gentle` SHALL mostrar gotas.

#### Scenario: Omisión del chorro cuando pourStream es none
- **WHEN** `directive.pourStream` tiene el valor `none`
- **THEN** no se renderiza ningún trazo de vertido activo en la escena SVG y `data-pour-active="none"`

#### Scenario: Chorro solo dentro de la ventana de vertido
- **WHEN** una fase pour-over con `pourStream: "steady"` se evalúa con `progress = 0.3` y con `progress = 0.8`
- **THEN** con `0.3` la escena expone `data-pour-active="steady"` y dibuja chorro, pico de pava e impacto, y con `0.8` expone `data-pour-active="none"` sin chorro, manteniendo `data-pour-stream="steady"` de la directiva

#### Scenario: Chorro espiral en método de filtro vs extracción en Espresso
- **WHEN** `directive.pourStream` es `spiral` en `cone_v60` dentro de la ventana de vertido o `steady` en `portafilter_espresso`
- **THEN** el sistema renderiza en V60 un chorro `--svg-water-stream` cuya posición de impacto recorre una espiral según el progreso, con el recorrido previsto visible desde arriba, y en Espresso dos chorros `--svg-coffee-crema` que terminan en la superficie de la taza

### Requirement: Estados visuales de la cama de café
El sistema SHALL distinguir tres materiales lisos por luminosidad: la molienda (la más oscura y opaca), el slurry (molienda suspendida en agua) y el café filtrado (el más claro). El slurry SHALL mostrar granos de molienda chicos, mayormente marrón oscuro, con posiciones pseudoaleatorias estables, cuya distribución sigue el estado: esparcidos y girando con el líquido al verter o agitar, cayendo al fondo en reposo, cargados hacia arriba con costra y comprimidos debajo de la malla o el émbolo al prensar. `bubbling_bloom` SHALL mostrar burbujas de desgasificación.

#### Scenario: Transición entre cama en bloom y cama asentada
- **WHEN** `coffeeBedTurbulence` cambia de `bubbling_bloom` a `settled`
- **THEN** la escena actualiza `data-turbulence`, muestra burbujas de $\text{CO}_2$ sobre la superficie en el bloom y una cama compacta y opaca al terminar el drenaje

#### Scenario: Granos que caen al fondo en reposo
- **WHEN** una fase de inmersión sin vertido ni agitador avanza de `progress = 0.1` a `progress = 0.95`
- **THEN** la altura media de los granos del slurry baja y al final la mayoría queda en la franja inferior de la cámara

#### Scenario: Granos sin patrones geométricos
- **WHEN** se generan los granos de un volumen de slurry
- **THEN** su ángulo y su altura no están correlacionados (no forman una hélice ni una línea), y la cantidad de granos crece con el volumen del slurry

### Requirement: Activación condicional de agitador, émbolo y goteo de portafiltro
El sistema SHALL mostrar la cuchara con remolino en la superficie cuando `spoon_stir` está activo y la órbita del recipiente con remolino cuando `vessel_swirl` está activo, ambos vistos desde arriba. En una fase que vierte y agita, primero vierte y agita recién desde el 60 % de la fase. `plungerState` SHALL diferenciar el émbolo hueco con junta de `cylinder_aeropress` (que se coloca al empezar el reposo) de la tapa con varilla y malla de `beaker_french_press`. En `pressing` el recorrido sigue `progress` y compacta la molienda en el fondo. En pour-over y al prensar la AeroPress SHALL caer goteo hacia el recipiente de abajo.

#### Scenario: Agitación y presión de émbolo según directiva
- **WHEN** una fase declara `agitator: "spoon_stir"` sin vertido, o `plungerState: "pressing"` con `progress = 0.5` en `cylinder_aeropress` o `beaker_french_press`
- **THEN** la escena activa `data-agitator-active="spoon_stir"` con la cuchara y el remolino desde arriba, o posiciona el émbolo de esa cafetera a mitad de recorrido dentro de la cámara, sin atravesar la tapa, con la molienda compactándose debajo y café limpio arriba de la malla

#### Scenario: Primero verter, después agitar
- **WHEN** una fase declara `pourStream: "steady"` y `agitator: "spoon_stir"` y se evalúa con `progress = 0.3` y con `progress = 0.8`
- **THEN** con `0.3` hay chorro y no hay cuchara, y con `0.8` hay cuchara y no hay chorro

### Requirement: Accesibilidad de movimiento reducido e integración en BrewStationView
El sistema SHALL respetar `@media (prefers-reduced-motion: reduce)` y la prop `reducedMotion`: desactiva las animaciones continuas (giro de granos, remolino, ondas, gotas, burbujas, órbita) y cambia de cámara sin inclinación, mientras conserva el nivel interpolado `L(p)`, la cámara de la fase y los indicadores estáticos. `<ProceduralBrewScene />` SHALL integrarse en `BrewStationView` para previsualizar cualquier fase seleccionada.

#### Scenario: Previsualización por fase y modo prefers-reduced-motion activo
- **WHEN** el usuario selecciona una fase en `BrewStationView` (o activa la vista previa de una fase) con `reducedMotion={true}`
- **THEN** `ProceduralBrewScene` refleja la directiva de esa fase con `data-reduced-motion="true"`, muestra la cámara de esa fase sin animar el cambio, suprime los bucles infinitos de animación y mantiene visibles la altura exacta de líquido y los elementos estáticos

### Requirement: Cámara por gesto
El sistema SHALL elegir la vista de cada fase a partir de su directiva: desde arriba para el vertido en espiral y mientras hay cuchara o swirl activos, y de costado (inclinación leve) en todos los demás casos. `portafilter_espresso` SHALL verse siempre de costado. La escena SHALL exponer la vista actual en `data-camera`.

#### Scenario: Espiral desde arriba y vertido fijo de costado
- **WHEN** la escena recibe una fase de bloom con `pourStream: "spiral"` y después una fase con `pourStream: "steady"` y `agitator: "none"`
- **THEN** expone `data-camera="top"` en la primera y `data-camera="side"` en la segunda

#### Scenario: Vertido fijo con agitador cambia de vista a mitad de fase
- **WHEN** una fase declara `pourStream: "gentle"` y `agitator: "vessel_swirl"` y se evalúa con `progress = 0.3` y con `progress = 0.8`
- **THEN** expone `data-camera="side"` con `0.3` y `data-camera="top"` con `0.8`

#### Scenario: Espresso nunca se inclina
- **WHEN** la escena recibe cualquier fase de `portafilter_espresso`
- **THEN** expone `data-camera="side"`

### Requirement: Transición de cámara por inclinación continua
El sistema SHALL animar el cambio entre vista de costado y vista desde arriba como una inclinación continua de ~0,9 s, pasando por las vistas intermedias. La animación SHALL usar solo `transform` y `opacity`, sin re-renderizar la escena en cada cuadro. Mientras la cámara se mueve, el chorro se atenúa. Con movimiento reducido el cambio es inmediato.

#### Scenario: Cambio de vista sin corte
- **WHEN** la escena pasa de una fase con `data-camera="side"` a una con `data-camera="top"` sin movimiento reducido
- **THEN** el contenedor expone `data-tilting="true"` mientras dura la inclinación y vuelve a `false` al terminar, y durante ese tiempo no se re-renderiza el árbol de la escena

#### Scenario: Cambio inmediato con movimiento reducido
- **WHEN** ocurre el mismo cambio con `reducedMotion={true}`
- **THEN** la escena queda en la vista nueva en el mismo render, sin `data-tilting="true"`

### Requirement: Agua en el filtro y goteo según la secuencia de fases
El sistema SHALL calcular el agua sobre la cama de un pour-over a partir de la fase actual y de sus vecinas. Un vertido seguido de otro vertido SHALL subir durante la ventana de vertido y drenar casi hasta la cama antes de terminar. El último vertido SHALL dejar el filtro lleno, y el drenado SHALL empezar lleno y vaciarse mientras se llena la jarra. Mientras hay agua sobre la cama, se vierte o se drena, SHALL caer goteo del filtro a la jarra.

#### Scenario: Drenaje entre vertidos
- **WHEN** se evalúa un vertido seguido de otro vertido con `progress = 0.55` y con `progress = 1`
- **THEN** el agua sobre la cama (`data-filter-level`) es alta con `0.55` y casi nula con `1`

#### Scenario: El drenado empieza con el filtro lleno
- **WHEN** se evalúa la fase de drenado posterior al último vertido con `progress = 0` y con `progress = 1`
- **THEN** `data-filter-level` empieza alto, termina en `0`, y la jarra termina más llena que al principio

### Requirement: Orientación y volteo de la AeroPress invertida
El sistema SHALL dibujar la AeroPress apoyada sobre el émbolo cuando la directiva declara `vesselOrientation: "inverted"`, colocar la tapa con filtro después del vertido de la última fase invertida y, en una fase `flipping`, girarla 180° en el plano de la pantalla sobre la taza durante el primer 30 % de la fase antes de prensar. Una directiva sin orientación SHALL dibujarse derecha.

#### Scenario: Volteo antes del prensado
- **WHEN** la fase `flip_plunge` de `aeropress-inverted` se evalúa con `progress = 0.15` y con `progress = 0.7`
- **THEN** con `0.15` la escena expone `data-orientation="flipping"` con la cafetera en medio del giro y la taza visible debajo, y con `0.7` la expone derecha, prensando, con la taza llenándose

#### Scenario: Directivas existentes sin orientación
- **WHEN** la escena recibe cualquier directiva sin `vesselOrientation`
- **THEN** expone `data-orientation="upright"` y la dibuja como hasta ahora

### Requirement: Escena congelada al pausar
El sistema SHALL congelar en su posición actual todas las animaciones continuas de la escena (granos, cuchara, remolino, órbita, gotas, ondas y burbujas) mientras la preparación está en pausa o terminada, y SHALL reanudarlas desde ese punto al reanudar.

#### Scenario: Pausar mientras se revuelve
- **WHEN** la preparación está corriendo en un paso con cuchara y el usuario pausa
- **THEN** el contenedor de la escena expone `data-paused="true"`, la cuchara y el remolino quedan quietos donde estaban, y al reanudar vuelve a `data-paused="false"` y siguen girando
