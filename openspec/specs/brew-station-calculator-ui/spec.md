# brew-station-calculator-ui Specification

## Purpose
Define cómo el usuario ajusta la dosis en la estación de preparación `/brew/:methodSlug`: campos de café y agua reconocibles como editables con botones −/+, rendimiento orientativo en tazas de 3 tamaños y rango de molienda en micrones con fuente citada.

## Requirements

### Requirement: Campos de dosis reconocibles como editables
Los campos de café seco y agua total SHALL mostrar el número dentro de un recuadro propio con borde visible y cursor de texto, sin ícono de lápiz, y SHALL conservar la edición directa por teclado con el escalado bidireccional existente. Los recuadros de café y agua SHALL tener la misma altura.

#### Scenario: Campo en reposo
- **WHEN** el usuario abre `/brew/v60` en `idle`
- **THEN** los campos de café y agua muestran el número en un recuadro con borde visible, ambos recuadros tienen la misma altura, y al tocarlos el valor queda enfocado para editar

#### Scenario: Campos bloqueados durante la preparación
- **WHEN** el temporizador está `running` o `paused`
- **THEN** los campos y sus botones −/+ se muestran deshabilitados

### Requirement: Botones −/+ para café y agua
Cada campo de dosis SHALL ofrecer botones − y + de al menos 44 × 44 px con etiqueta accesible. El paso SHALL ser 1 g para el café y 10 ml para el agua. Mantener apretado un botón SHALL repetir el paso, y cada cambio SHALL recalcular la receta con el escalado bidireccional.

#### Scenario: Sumar café
- **WHEN** el café es `15 g` con ratio `1:16` y el usuario toca + en café
- **THEN** el café pasa a `16 g` y el agua se recalcula a `256 ml`

#### Scenario: Restar agua
- **WHEN** el agua es `240 ml` con ratio `1:16` y el usuario toca − en agua
- **THEN** el agua pasa a `230 ml` y el café se recalcula a `14.4 g`

#### Scenario: Mantener apretado
- **WHEN** el usuario mantiene apretado + en café durante 1 segundo
- **THEN** el café sube varios gramos de a 1 g, sin saltos mayores al paso, y deja de subir al soltar

#### Scenario: Límites
- **WHEN** el café es `1 g` y el usuario toca −
- **THEN** el valor no baja de `1 g` y el botón − queda deshabilitado

### Requirement: Rendimiento en tazas de 3 tamaños
Para métodos de filtro, inmersión e híbridos, la estación SHALL mostrar en la fila del título "Agua total", alineado a la derecha, en tamaño chico y color de texto principal, el rendimiento del motor puro para las tazas chica (150 ml), mediana (240 ml) y grande (350 ml) a la vez, cada valor junto a su ícono. La temperatura del agua SHALL pasar a la fila del rango sugerido. Espresso SHALL NOT mostrar el rendimiento.

#### Scenario: Receta base de V60
- **WHEN** el usuario abre `/brew/v60` con `15 g` y `240 ml`
- **THEN** la temperatura aparece en la fila del rango sugerido y, a la derecha del título "Agua total", se ve `1½` junto a la taza chica, `1` junto a la mediana y `½` junto a la grande, y un lector de pantalla anuncia "Rinde aproximadamente 1½ tazas chicas, 1 taza mediana, ½ taza grande"

#### Scenario: Cambio de dosis
- **WHEN** el usuario sube la dosis a `30 g` (`480 ml`)
- **THEN** el rendimiento se actualiza a `3` chicas, `2` medianas y `1` grande

#### Scenario: Espresso
- **WHEN** el usuario abre `/brew/espresso`
- **THEN** no se muestra el rendimiento en tazas

### Requirement: Referencia visual y rango de molienda
La tarjeta de molienda SHALL mostrar, en la mitad derecha de su encabezado y desvanecida hacia la izquierda en el color de la tarjeta, una referencia visual nítida del nivel que corresponde al método (fina, media, media-gruesa o gruesa), y una línea discreta con el rango orientativo en micrones, un enlace a la fuente y el crédito de la foto que exija su licencia. La etiqueta de ajuste por dosis y el texto de recomendación SHALL mantenerse.

#### Scenario: Referencia según el método
- **WHEN** el usuario abre `/brew/espresso`, `/brew/v60`, `/brew/chemex` o `/brew/french-press`
- **THEN** la referencia visual corresponde al nivel fino, medio, medio-grueso o grueso respectivamente, el nivel también se anuncia como texto y el crédito de la foto es visible

#### Scenario: Altura contenida
- **WHEN** la tarjeta de molienda se muestra en 390×844
- **THEN** el bloque de molienda (referencia, texto y rango) no supera los 130 px de alto y el texto sigue legible sobre el desvanecido

#### Scenario: V60 en dosis estándar
- **WHEN** el usuario abre `/brew/v60` con `15 g`
- **THEN** la tarjeta de molienda muestra la etiqueta "Estándar", el texto de recomendación y, al pie, "Partícula orientativa 400–700 µm" con el enlace "Fuente"

#### Scenario: Ajuste por dosis pequeña
- **WHEN** la dosis baja del umbral de dosis pequeña del método
- **THEN** la etiqueta pasa a "Más fina", y ni la referencia visual ni el rango en micrones cambian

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
