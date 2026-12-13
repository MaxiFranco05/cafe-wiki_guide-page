# Spec Delta

## ADDED Requirements

### Requirement: Línea de tiempo de gestos por fase
La directiva visual de cada fase SHALL admitir una línea de tiempo de gestos opcional, en segundos desde el inicio de la fase: duración del vertido y duración de la agitación que le sigue. La validación SHALL rechazar valores negativos, una agitación sin agitador declarado, un vertido sin vertido declarado y una suma mayor que la duración de la fase. Una fase sin línea de tiempo sigue siendo válida, así que las recetas guardadas o importadas antes de este cambio cargan sin migración.

#### Scenario: Línea de tiempo válida
- **WHEN** se valida una fase de 45 s con vertido en espiral y giro que declara 10 s de vertido y 5 s de agitación
- **THEN** la fase es válida

#### Scenario: Línea de tiempo que no entra en la fase
- **WHEN** se valida una fase de 30 s que declara 20 s de vertido y 15 s de agitación
- **THEN** la validación falla indicando que la línea de tiempo supera la duración de la fase

#### Scenario: Receta propia anterior a este cambio
- **WHEN** se importa el JSON de una receta propia cuyas fases no tienen línea de tiempo
- **THEN** la importación es válida y las fases se animan con el reparto anterior

### Requirement: Línea de tiempo del catálogo según el texto de la receta
Cada fase del catálogo que vierte o agita SHALL declarar una línea de tiempo coherente con su instrucción, de modo que la duración de cada gesto y la existencia de un reposo coincidan con lo que dice el texto.

#### Scenario: Prensa francesa estándar
- **WHEN** se carga la fase "Romper costra y reposo" de `french-press-standard` (60 s)
- **THEN** declara 10 s de agitación con cuchara y ningún vertido, así que los 50 s restantes son reposo

#### Scenario: Revolver 3 segundos
- **WHEN** se carga la fase de vertido y revuelto de `french-press-classic-quick`, cuya instrucción pide revolver 3 segundos
- **THEN** declara 3 s de agitación después del vertido

#### Scenario: Bloom de Hoffmann en V60
- **WHEN** se carga el bloom de `v60-hoffmann-1cup`, cuya instrucción pide verter en 10 s y hacer un swirl
- **THEN** declara 10 s de vertido y una agitación corta, y el resto de la fase es reposo

### Requirement: Línea de tiempo de las recetas propias
Al construir una receta propia, el sistema SHALL derivar la línea de tiempo de cada fase de su tipo: revolver declara 10 s de agitación y girar 5 s, acotados a la duración de la fase. Las fases de vertido, espera, drenaje, prensado y extracción no declaran línea de tiempo y se animan como hasta ahora.

#### Scenario: Paso de revolver de 60 s
- **WHEN** se construye una receta propia con una fase de tipo revolver de 60 s
- **THEN** la fase declara 10 s de agitación y ningún vertido

#### Scenario: Paso de girar más corto que el valor por defecto
- **WHEN** se construye una receta propia con una fase de tipo girar de 3 s
- **THEN** la fase declara 3 s de agitación
