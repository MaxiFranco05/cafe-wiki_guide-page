# Spec Delta

## ADDED Requirements

### Requirement: Selector de tamaño de cafetera
La estación SHALL mostrar el tamaño activo (talle y capacidad) en la zona derecha de la píldora de la receta, y permitir elegir otro de su catálogo con una lista accesible por teclado y lector de pantalla. Cambiar de tamaño SHALL reevaluar avisos y rango sugerido sin cambiar la dosis, y SHALL quedar bloqueado durante la preparación.

#### Scenario: Elegir una prensa de 500 ml
- **WHEN** el usuario abre `/brew/french-press` con la receta Ultimate French Press (`1:16.67`) y elige el tamaño de 500 ml
- **THEN** la píldora muestra "M 500 ml", el rango sugerido de agua termina en 469 ml, la elección se recuerda al volver a la página y la dosis no cambia

#### Scenario: Bloqueado durante la preparación
- **WHEN** el temporizador está `running` o `paused`
- **THEN** el selector de tamaño se muestra deshabilitado con la nota "Detené el temporizador para cambiar el tamaño."

#### Scenario: Espresso
- **WHEN** el usuario abre `/brew/espresso`
- **THEN** el selector ofrece las canastas simple, doble y triple, y el rango sugerido es de café

### Requirement: Rango sugerido según la receta y el tamaño
El texto "Rango sugerido" de café y de agua SHALL mostrar el rango calculado con la proporción activa y el tamaño elegido, de modo que el usuario nunca vea un rango que dispare un aviso. Si la proporción no entra en el tamaño, SHALL mostrar "Rango sugerido: —".

#### Scenario: AeroPress de Hoffmann
- **WHEN** el usuario elige la receta de Hoffmann en `/brew/aeropress` con el tamaño `original`
- **THEN** el rango sugerido de café es 11–15 g en lugar de 11–30 g

### Requirement: Un solo aviso de rango a la vez
La estación SHALL mostrar como mucho un cuadro de aviso, con un título explícito y un texto corto. La prioridad SHALL ser: "No entra" cuando el rango sugerido está vacío, después la advertencia del validador y después el aviso de cercanía. La advertencia SHALL usar el estilo de aviso y el título "Advertencia de rango físico"; la cercanía, un estilo neutro y el título "Cerca del límite"; el rango vacío, el título "No entra". Los tres SHALL anunciarse con `role="status"`.

#### Scenario: Prensa de 350 ml desbordada
- **WHEN** el usuario usa la prensa `350` con la receta Ultimate French Press, 20 g y la proporción `1:16.67`
- **THEN** se ve un solo cuadro con el título "Advertencia de rango físico" y el texto "Ocupa ~355 ml y entran 350. Bajá la dosis o elegí un tamaño mayor."

#### Scenario: Prensa de 350 ml casi llena
- **WHEN** el usuario usa la prensa `350` con la receta Ultimate French Press, 18 g y la proporción `1:16.67`
- **THEN** se ve un solo cuadro neutro con el título "Cerca del límite" y el texto "Ocupa ~320 ml de 350. Dejá lugar para revolver."

#### Scenario: Proporción que no entra
- **WHEN** el usuario usa la V60 `01` con una receta `1:5`
- **THEN** se ve solo el cuadro "No entra" con el texto "Con 1:5, llegar a 120 ml pide 24 g y el máximo es 20 g. Elegí otro tamaño u otra receta.", y los dos pozos muestran "Rango sugerido: —"

### Requirement: Tope de entrada y botones según la cafetera
Los campos de café y agua, y sus botones −/+, SHALL respetar el tope de entrada de la cafetera activa con la proporción activa en lugar de 2000. Al llegar al tope, el botón + SHALL quedar deshabilitado y un valor tecleado por encima SHALL ajustarse al tope.

#### Scenario: Tope de agua en V60
- **WHEN** el usuario teclea 5000 ml en el agua de `/brew/v60` con una receta `1:16`
- **THEN** el valor se ajusta a 1200 ml, el botón + de agua queda deshabilitado y la receta se recalcula con ese valor

### Requirement: Rendimiento en tazas en una fila compacta
El rendimiento en tazas SHALL mostrarse en una fila de un renglón debajo de los pozos, sin tarjeta: por cada tamaño de taza, su ícono, la cantidad y, apilados, el tipo de taza y sus ml. La fila SHALL entrar en un renglón de 320 a 1440 px y SHALL tener un `aria-label` con la frase completa.

#### Scenario: Fila en móvil
- **WHEN** el usuario abre la estación a 390 px de ancho
- **THEN** la fila de tazas ocupa un solo renglón, sin desborde horizontal, y omite el texto "Rinde ≈"
