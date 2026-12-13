# Spec Delta

## ADDED Requirements

### Requirement: Modo foco de la preparación
El panel del temporizador SHALL ofrecer un botón para entrar en modo foco en cualquier estado del temporizador. En modo foco, la estación SHALL mostrar a toda la página, por encima del resto de la estación y de la navegación, el temporizador con sus controles, la escena, la tarjeta del paso activo y la lista de pasos que siguen al activo. Un botón con una X en el lugar del botón de entrada, la tecla Escape y el botón Atrás del navegador SHALL volver a la vista normal.

#### Scenario: Entrar en modo foco con la preparación en marcha
- **WHEN** el temporizador está `running` en la fase 2 y el usuario toca el botón de modo foco
- **THEN** la vista muestra a página completa el temporizador, la escena, la tarjeta de la fase 2 y la lista de fases 3 en adelante

#### Scenario: Salir con la X o con Escape
- **WHEN** el modo foco está abierto y el usuario toca la X o presiona Escape
- **THEN** la estación vuelve a la vista normal, el foco del teclado vuelve al botón de modo foco y la entrada del historial que agregó el modo foco se descarta

#### Scenario: Salir con Atrás
- **WHEN** el modo foco está abierto con el temporizador `running` y el usuario usa el botón o gesto Atrás
- **THEN** la estación vuelve a la vista normal sin cambiar de ruta y el temporizador sigue corriendo

#### Scenario: Atrás después de recargar con el foco abierto
- **WHEN** el usuario recarga la página con el modo foco abierto y después usa Atrás una vez
- **THEN** la estación se muestra en la vista normal al recargar, y el único Atrás vuelve a la página anterior a la estación en lugar de quedarse en la entrada que había agregado el modo foco

#### Scenario: Lista de pasos siguientes sin scroll
- **WHEN** el modo foco está abierto en un alto de pantalla donde entran 5 filas de pasos siguientes y quedan 8 pasos
- **THEN** la lista muestra solo las 5 filas enteras que entran, sin barra de desplazamiento ni filas cortadas

#### Scenario: La lista sube al avanzar de fase
- **WHEN** en modo foco el temporizador pasa de la fase 2 a la fase 3
- **THEN** la tarjeta muestra la fase 3, la fila de la fase 3 se apaga y la lista sube una fila, y la lista empieza en la fase 4; en la última fase la lista indica que es el último paso

#### Scenario: La lista no se mueve en pausa
- **WHEN** en modo foco el temporizador está `paused` o el usuario desliza la tarjeta para espiar otro paso
- **THEN** la lista de pasos siguientes sigue al paso activo y no se mueve

#### Scenario: Estación inactiva detrás del foco
- **WHEN** el modo foco está abierto
- **THEN** el resto de la estación queda inactivo (`inert`) y sin dibujar (`content-visibility: hidden`), y al salir el cronograma muestra el estado actual sin animar los pasos que terminaron durante el foco

#### Scenario: Accesibilidad del modo foco
- **WHEN** el modo foco está abierto
- **THEN** la vista se anuncia como un diálogo modal con un nombre accesible, el foco de teclado queda dentro de la vista, la X tiene un nombre accesible y la página de atrás no se desplaza

#### Scenario: Movimiento reducido
- **WHEN** el usuario tiene `prefers-reduced-motion: reduce` y entra o sale del modo foco, o avanza de fase dentro del foco
- **THEN** la vista cambia sin animación de entrada ni de salida, y la lista de pasos siguientes cambia con un fundido, sin desplazarse

### Requirement: Preparación continua al entrar y salir del modo foco
Entrar o salir del modo foco SHALL NOT reiniciar, pausar ni adelantar el temporizador, y SHALL NOT cortar el sonido, la vibración ni la pantalla activa. El modo foco no se guarda: al recargar la estación vuelve la vista normal.

#### Scenario: El reloj no salta
- **WHEN** el temporizador está `running` en 1:20 y el usuario entra y sale del modo foco
- **THEN** el reloj sigue desde 1:20 sin saltos ni reinicio, con el mismo estado de sonido y de pantalla activa

#### Scenario: En pausa sigue en pausa
- **WHEN** el temporizador está `paused` y el usuario entra en modo foco
- **THEN** el temporizador sigue en pausa y el botón principal ofrece reanudar

## MODIFIED Requirements

### Requirement: Pasos completados descartados del cronograma
Durante la ejecución, al terminar cada fase su fila del cronograma SHALL deslizarse hacia la derecha mientras se desvanece, y en el mismo movimiento de 360 ms las filas siguientes SHALL subir para ocupar su lugar, dejando visibles la fase activa y las siguientes. Una fila "Completados (N)" SHALL permitir mostrar y ocultar las fases terminadas.

#### Scenario: Fin de una fase
- **WHEN** el temporizador cruza el final de la fase 1
- **THEN** la fila de la fase 1 se desliza hacia la derecha y se apaga mientras la lista sube en un solo movimiento de 360 ms, la fase 2 queda primera, y aparece "Completados (1)"

#### Scenario: Ver completados
- **WHEN** el usuario toca "Completados (2)"
- **THEN** las dos fases terminadas se muestran atenuadas encima de la fase activa, y un segundo toque las oculta

#### Scenario: Reposo y finalización
- **WHEN** el temporizador está en `idle` o `completed`
- **THEN** el cronograma muestra todas las fases y no aparece la fila de completados

#### Scenario: Movimiento reducido
- **WHEN** `prefers-reduced-motion: reduce` está activo y termina una fase
- **THEN** la fila desaparece con un fundido de opacidad, sin deslizamiento
