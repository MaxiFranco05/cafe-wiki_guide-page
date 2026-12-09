## ADDED Requirements

### Requirement: Splash de carga inicial
`index.html` SHALL incluir en línea un splash visible desde el primer pintado: fondo `--bg-canvas` y solo un grano en `--accent-primary`, sin texto, que respira animando solo `transform`. El splash SHALL quedarse hasta que la primera ruta montó y las fotos de su primera pantalla cargaron (o fallaron), con un máximo de 3 s; luego SHALL desvanecerse con `opacity`, quitarse del DOM y anunciarse como estado de carga mientras está.

#### Scenario: Carga rápida
- **WHEN** la app y la foto del hero cargan rápido
- **THEN** el grano se ve un instante y se desvanece sin que la foto aparezca de golpe

#### Scenario: Carga lenta
- **WHEN** la foto del hero tarda en cargar
- **THEN** el grano sigue en pantalla hasta que la foto cargó y recién ahí se desvanece y desaparece del DOM

#### Scenario: Movimiento reducido
- **WHEN** el sistema pide movimiento reducido y la carga es lenta
- **THEN** el grano se muestra quieto

#### Scenario: Foto que no carga
- **WHEN** una foto de la primera pantalla no termina de cargar en 3 s
- **THEN** el splash se desvanece igual

### Requirement: Restauración del scroll entre rutas
Al navegar a otra ruta, la página SHALL empezar arriba; al volver con atrás o adelante del navegador, SHALL restaurar la posición en la que estaba esa entrada del historial. Un cambio que solo afecta los parámetros de la URL (por ejemplo `?node=` o filtros) SHALL dejar el scroll donde está, y un enlace con ancla SHALL dejar que el navegador maneje el desplazamiento.

#### Scenario: Abrir una ficha empieza arriba
- **WHEN** el usuario está a mitad de la lista de la Wiki y abre una ficha
- **THEN** la ficha se muestra desde arriba

#### Scenario: Volver restaura la posición
- **WHEN** el usuario vuelve atrás desde la ficha
- **THEN** la lista aparece en la misma posición en la que estaba

#### Scenario: Cambiar solo parámetros no mueve la página
- **WHEN** cambia solo `?node=` en `/flavor-wheel`
- **THEN** la página no se desplaza
