## REMOVED Requirements

### Requirement: Acordeón táctil en pantallas angostas
**Reason**: El acordeón ocultaba la forma de rueda en móvil y duplicaba el detalle con una hoja inferior. Lo reemplazan la rueda compacta y la lista en mosaico (mockups aprobados el 2026-12-08).
**Migration**: La selección sigue en `?node=`; los enlaces profundos existentes abren la rueda compacta con la familia del nodo ampliada.

## ADDED Requirements

### Requirement: Selector Rueda / Lista en pantallas angostas
En pantallas de menos de 768 px, la vista SHALL ofrecer dos formas de explorar, **Rueda** y **Lista**, con un selector accesible (`aria-pressed`) que recuerda la elección en el dispositivo. Sin una elección guardada, la vista por defecto SHALL ser **Rueda** desde 360 px y **Lista** por debajo de 360 px. Rueda, lista y la rueda de escritorio SHALL compartir la misma selección, y ningún cambio de selección SHALL desplazar la página.

#### Scenario: Lista por defecto en pantallas muy chicas
- **WHEN** el usuario abre `/flavor-wheel` en una pantalla de 320 px sin una vista guardada
- **THEN** ve el mosaico de familias y el selector con **Lista** activo

#### Scenario: La vista elegida se recuerda
- **WHEN** el usuario cambia a **Lista** y más tarde vuelve a abrir `/flavor-wheel` en el mismo dispositivo
- **THEN** la vista abre en **Lista**

#### Scenario: Selección compartida
- **WHEN** el usuario selecciona **Mora** en la rueda compacta y luego la pantalla pasa a 1440 px
- **THEN** la rueda de escritorio muestra Mora seleccionado dentro de la rama Frutal ampliada

### Requirement: Lista en mosaico
La **Lista** SHALL mostrar un mosaico de familias en dos columnas, con su color y cantidad de descriptores. Al tocar una familia SHALL mostrar sus subfamilias con un botón para volver, y al tocar una subfamilia SHALL mostrar sus descriptores, cada uno seleccionable.

#### Scenario: Bajar por la lista
- **WHEN** en la Lista el usuario toca **Frutal** y luego **Frutos rojos**
- **THEN** ve las subfamilias de Frutal y después los descriptores de Frutos rojos

### Requirement: Rueda compacta en pantallas angostas
La **Rueda** SHALL mostrar dos anillos: las 9 familias con su nombre localizado en el anillo interior (en una o dos líneas, de al menos 11 px, con la tinta de mayor contraste) y sus subfamilias sin nombre en el exterior. Al seleccionar una familia o un nodo dentro de ella, SHALL ampliarse: las subfamilias de esa familia ocupan el anillo completo con su nombre y el centro es un botón que vuelve a las 9 familias. Cada sector SHALL ser un botón enfocable con nombre accesible, y debajo SHALL listarse los descriptores de la subfamilia seleccionada.

#### Scenario: Rueda compacta al abrir en mobile
- **WHEN** el usuario abre `/flavor-wheel` en una pantalla de 390 px sin una vista guardada
- **THEN** ve la rueda de dos anillos con los nombres de las 9 familias y el selector con **Rueda** activo

#### Scenario: Ampliar una familia
- **WHEN** el usuario toca **Frutal** en la rueda compacta
- **THEN** la rueda muestra solo las 4 subfamilias de Frutal con su nombre y el centro ofrece volver

#### Scenario: Elegir subfamilia y descriptor
- **WHEN** con Frutal ampliada el usuario toca **Cítrico** y luego **Naranja**
- **THEN** debajo de la rueda se listan Pomelo, Naranja, Limón y Lima, Naranja queda seleccionado y su detalle aparece debajo

#### Scenario: Volver a las familias
- **WHEN** con una familia ampliada el usuario activa el botón central
- **THEN** la rueda vuelve a mostrar las 9 familias y la URL ya no incluye `node`

#### Scenario: Movimiento reducido en la rueda compacta
- **WHEN** el sistema pide movimiento reducido y el usuario amplía una familia
- **THEN** la rueda cambia sin animación

## MODIFIED Requirements

### Requirement: Panel de detalle del nodo
Al seleccionar cualquier nodo, la vista SHALL mostrar un panel (lateral en pantallas de 768 px o más, en línea debajo de la rueda o la lista en pantallas angostas) con: la ruta jerárquica del nodo, en la que cada nivel superior se puede tocar para seleccionarlo; su nombre y color; su nota de cata localizada; los nodos hijos cuando es familia o subfamilia, cada uno seleccionable; y las fichas de Wiki en las que aparece ese nodo o alguno de sus descendientes, agrupadas en **Orígenes**, **Varietales** y **Procesos**, omitiendo los grupos vacíos. Si ninguna ficha lo menciona, el panel SHALL indicarlo. El panel SHALL poder cerrarse, lo que quita la selección y devuelve el foco al nodo que lo abrió.

#### Scenario: Detalle de un descriptor con fichas
- **WHEN** el usuario selecciona **Mora**
- **THEN** el panel muestra la ruta **Frutal › Frutos rojos › Mora**, la nota de cata de Mora y las fichas de Wiki que incluyen Mora agrupadas por categoría

#### Scenario: Detalle de una familia
- **WHEN** el usuario selecciona **Frutal**
- **THEN** el panel muestra la nota de cata de Frutal, sus 4 subfamilias como opciones seleccionables, y las fichas que incluyen cualquier sabor de la familia

#### Scenario: Ruta navegable
- **WHEN** el panel muestra **Mora** y el usuario toca **Frutos rojos** en la ruta
- **THEN** Frutos rojos queda seleccionado y el panel muestra su detalle

#### Scenario: Nodo sin fichas relacionadas
- **WHEN** el usuario selecciona un nodo que ninguna ficha de la Wiki menciona
- **THEN** el panel muestra su nota de cata y un mensaje que indica que todavía no hay fichas con ese sabor

#### Scenario: Cerrar el panel
- **WHEN** el usuario cierra el panel
- **THEN** no queda ningún nodo seleccionado y la URL ya no incluye `node`

#### Scenario: Panel en línea en mobile
- **WHEN** en una pantalla de 390 px el usuario selecciona **Naranja**
- **THEN** el detalle aparece debajo de los descriptores, sin hoja inferior ni fondo oscurecido, y la página no se desplaza sola

### Requirement: Guía inicial orientada a la cata
Sin ningún nodo seleccionado, la vista SHALL mostrar una guía breve, sin jerga técnica, que parta de una pregunta sobre lo que el usuario siente en la taza y lo invite a empezar por la familia más general antes de bajar al descriptor. En pantallas angostas la guía SHALL reducirse a una línea debajo de la rueda o la lista, para que la exploración quede en la primera pantalla, y SHALL poder ocultarse; una vez ocultada, SHALL permanecer oculta en ese dispositivo.

#### Scenario: Guía al abrir sin selección
- **WHEN** el usuario abre `/flavor-wheel` sin parámetros en una pantalla de 1440 px
- **THEN** ve la guía que pregunta qué siente en la taza y sugiere empezar por una familia como Frutal, Dulce o Tostado

#### Scenario: Guía de una línea en mobile
- **WHEN** el usuario abre `/flavor-wheel` sin parámetros en una pantalla de 390 px
- **THEN** la rueda compacta queda en la primera pantalla y debajo una sola línea invita a tocar la familia que más se parezca a lo que siente

#### Scenario: Ocultar la guía en mobile
- **WHEN** en una pantalla de 390 px el usuario oculta la línea de la guía y vuelve a abrir `/flavor-wheel` más tarde
- **THEN** la línea de la guía no aparece
