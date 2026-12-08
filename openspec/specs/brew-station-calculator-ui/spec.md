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
