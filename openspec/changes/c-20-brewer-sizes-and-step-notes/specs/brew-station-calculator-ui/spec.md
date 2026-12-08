# Spec Delta

## ADDED Requirements

### Requirement: Selector de tamaño de cafetera
La estación SHALL mostrar el tamaño activo de la cafetera junto a los controles de dosis y permitir elegir otro de su catálogo con un control accesible por teclado y lector de pantalla. Cambiar de tamaño SHALL reevaluar avisos y rango sugerido sin cambiar la dosis, y SHALL quedar bloqueado durante la preparación.

#### Scenario: Elegir una prensa de 500 ml
- **WHEN** el usuario abre `/brew/french-press` y elige el tamaño de 500 ml
- **THEN** el rango sugerido de agua termina en 500 ml, la elección se recuerda al volver a la página y la dosis no cambia

#### Scenario: Bloqueado durante la preparación
- **WHEN** el temporizador está `running` o `paused`
- **THEN** el selector de tamaño se muestra deshabilitado

#### Scenario: Espresso
- **WHEN** el usuario abre `/brew/espresso`
- **THEN** el selector ofrece las canastas simple, doble y triple, y el rango sugerido es de café

### Requirement: Rango sugerido según la receta y el tamaño
El texto "Rango sugerido" de café y de agua SHALL mostrar el rango calculado con la proporción activa y el tamaño elegido, de modo que el usuario nunca vea un rango que dispare un aviso. Si la proporción no entra en el tamaño, SHALL indicarlo en lugar del rango.

#### Scenario: AeroPress de Hoffmann
- **WHEN** el usuario elige la receta de Hoffmann en `/brew/aeropress` con el tamaño `original`
- **THEN** el rango sugerido de café termina cerca de 14 g en lugar de 30 g

### Requirement: Tope de entrada y botones según la cafetera
Los campos de café y agua, y sus botones −/+, SHALL respetar el tope de entrada de la cafetera activa en lugar de 2000. Al llegar al tope, el botón + SHALL quedar deshabilitado y un valor tecleado por encima SHALL ajustarse al tope.

#### Scenario: Tope de agua en V60
- **WHEN** el usuario teclea 5000 ml en el agua de `/brew/v60`
- **THEN** el valor se ajusta al tope de agua de la V60, el botón + de agua queda deshabilitado y la receta se recalcula con ese valor
