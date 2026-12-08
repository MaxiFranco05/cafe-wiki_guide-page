# Spec Delta

## MODIFIED Requirements

### Requirement: Orden de la estación en mobile
En pantallas menores a 1024 px la estación SHALL mantener el orden: controles de dosis, intensidad y molienda → temporizador visual → cronograma de pasos en texto, en todos los estados; fuera de `idle`, la acción principal y Reiniciar SHALL quedar fijas sobre la barra de pestañas mientras el temporizador esté visible. Fuera de `idle`, los controles de dosis e intensidad SHALL reducirse a una línea de resumen (modo cocina), y en `idle` SHALL aparecer una barra de inicio fija cuando el temporizador no esté a la vista.

#### Scenario: Ejecución en un teléfono
- **WHEN** el usuario inicia el temporizador en un viewport de 390 px
- **THEN** el orden de bloques no cambia y el botón Pausar permanece al alcance sobre la barra de pestañas

#### Scenario: Modo cocina al iniciar
- **WHEN** el usuario inicia el temporizador en un viewport de 390×844
- **THEN** los controles de dosis e intensidad se reemplazan por una línea de resumen con receta, café, agua, ratio y temperatura, y la vista se desplaza hasta que el temporizador queda arriba de la pantalla (sin animación de desplazamiento con movimiento reducido)

#### Scenario: Salida del modo cocina
- **WHEN** el temporizador vuelve a `idle` (Reiniciar) o llega a `completed`
- **THEN** los controles de dosis e intensidad vuelven a mostrarse completos con los valores con que se inició

#### Scenario: Barra de inicio fija en reposo
- **WHEN** el temporizador está en `idle`, la dosis es válida y el temporizador no está visible en un viewport de 390×844
- **THEN** sobre la barra de pestañas aparece una barra "Iniciar" con la duración total; al tocarla, el temporizador inicia y la vista se desplaza hasta él; la barra desaparece cuando el temporizador entra en pantalla

### Requirement: Controles de ciclo de vida del temporizador
La estación SHALL ofrecer controles táctiles de al menos 48 × 48 px para Iniciar, Pausar, Reanudar y Reiniciar a `00:00`, mostrando en cada estado (`idle`, `running`, `paused`, `completed`) solo las acciones válidas, con etiquetas accesibles resueltas por i18n. El dial del reloj SHALL funcionar además como control táctil de Iniciar, Pausar y Reanudar, y Reiniciar SHALL requerir una confirmación.

#### Scenario: Iniciar
- **WHEN** el usuario pulsa Iniciar con una dosis válida
- **THEN** el temporizador pasa a `running`, el reloj comienza a avanzar y el control principal cambia a Pausar

#### Scenario: Pausar y reanudar
- **WHEN** el usuario pausa a los `01:10` y reanuda 30 segundos de reloj después
- **THEN** mientras está pausado el reloj permanece en `01:10`, y al reanudar continúa desde `01:10`

#### Scenario: Reiniciar
- **WHEN** el usuario pulsa Reiniciar en cualquier estado distinto de `idle`
- **THEN** el botón pasa a "Tocá de nuevo para reiniciar" durante 3 segundos sin detener el temporizador; si lo pulsa otra vez en ese lapso, el temporizador vuelve a `idle`, el reloj muestra `00:00` y la fase activa es la fase 1; si no, el botón vuelve a su estado normal

#### Scenario: Dosis inválida
- **WHEN** el campo de café está vacío o fuera de formato
- **THEN** Iniciar está deshabilitado y no se crea ninguna ejecución

#### Scenario: Tocar el dial
- **WHEN** el usuario toca el dial del reloj en `idle` con dosis válida, en `running` o en `paused`
- **THEN** el temporizador inicia, pausa o reanuda respectivamente, igual que el control principal; el dial se anuncia como botón con la etiqueta de la acción y muestra una pista breve ("Tocá para pausar")

#### Scenario: Dial en estado completado o con dosis inválida
- **WHEN** el temporizador está `completed` o la dosis es inválida en `idle`
- **THEN** tocar el dial no tiene efecto y el dial no se anuncia como botón activo

## ADDED Requirements

### Requirement: Vista previa de pasos con swipe
La tarjeta del paso SHALL permitir deslizar horizontalmente para ver el paso anterior o siguiente sin mover el reloj. En `running` o `paused`, la tarjeta SHALL indicar que es una vista previa y SHALL volver sola al paso activo. Las flechas y los puntos de fase SHALL conservar su comportamiento de salto.

#### Scenario: Ver el siguiente paso mientras corre
- **WHEN** el temporizador corre en la fase 1 y el usuario desliza la tarjeta hacia la izquierda
- **THEN** la tarjeta muestra la fase 2 con la marca "Vista previa" y la acción "Volver al paso actual", el reloj sigue en la fase 1 y la escena no cambia

#### Scenario: Volver al paso activo
- **WHEN** la tarjeta está en vista previa durante la ejecución
- **THEN** vuelve al paso activo al tocar "Volver al paso actual", tras 5 segundos sin interacción, o inmediatamente si cambia la fase activa

#### Scenario: Gesto rápido y límites
- **WHEN** el usuario hace un gesto rápido corto, o desliza más allá del primer o último paso
- **THEN** el gesto rápido cambia de paso aunque no supere la distancia mínima, y en los extremos la tarjeta se resiste y vuelve a su lugar sin cambiar de paso

#### Scenario: Swipe en reposo
- **WHEN** el temporizador está en `idle` y el usuario desliza la tarjeta
- **THEN** cambia el paso previsualizado, igual que las flechas en reposo

#### Scenario: Movimiento reducido
- **WHEN** `prefers-reduced-motion: reduce` está activo
- **THEN** el cambio de paso por swipe se resuelve con un fundido de opacidad, sin desplazamiento

### Requirement: Pasos completados descartados del cronograma
Durante la ejecución, al terminar cada fase su fila del cronograma SHALL salir deslizándose hacia la derecha mientras se desvanece y luego colapsarse, dejando visibles la fase activa y las siguientes. Una fila "Completados (N)" SHALL permitir mostrar y ocultar las fases terminadas.

#### Scenario: Fin de una fase
- **WHEN** el temporizador cruza el final de la fase 1
- **THEN** la fila de la fase 1 se desliza hacia la derecha y desaparece, la fase 2 queda primera, y aparece "Completados (1)"

#### Scenario: Ver completados
- **WHEN** el usuario toca "Completados (2)"
- **THEN** las dos fases terminadas se muestran atenuadas encima de la fase activa, y un segundo toque las oculta

#### Scenario: Reposo y finalización
- **WHEN** el temporizador está en `idle` o `completed`
- **THEN** el cronograma muestra todas las fases y no aparece la fila de completados

#### Scenario: Movimiento reducido
- **WHEN** `prefers-reduced-motion: reduce` está activo y termina una fase
- **THEN** la fila desaparece con un fundido de opacidad, sin deslizamiento

### Requirement: Vibración al cambiar de fase
Cuando el dispositivo lo soporte y las alertas no estén silenciadas, la estación SHALL emitir una vibración corta al cambiar de fase y una vibración distinta al completar la preparación, junto con las alertas sonoras existentes.

#### Scenario: Cambio de fase en un teléfono compatible
- **WHEN** el temporizador cruza a una nueva fase con las alertas activas en un dispositivo con vibración
- **THEN** se emite una sola vibración corta

#### Scenario: Silenciado
- **WHEN** las alertas están silenciadas
- **THEN** no se emite sonido ni vibración
