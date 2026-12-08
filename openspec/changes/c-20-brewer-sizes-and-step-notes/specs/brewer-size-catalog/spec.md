# Spec Delta

## Purpose

Describe los tamaños comerciales de cada cafetera con su capacidad física, para que los avisos de rango, el rango sugerido y los topes de entrada correspondan a la cafetera que el usuario realmente tiene.

## ADDED Requirements

### Requirement: Catálogo de tamaños por cafetera
El sistema SHALL definir, para cada uno de los 6 métodos, una lista ordenada de tamaños con identificador estable, nombre visible localizado y capacidad física: café mínimo y máximo en g y, salvo en espresso, agua mínima y máxima en ml. Exactamente un tamaño por método SHALL ser el predeterminado y su capacidad SHALL coincidir con los umbrales que la app usaba antes de este cambio, salvo los mínimos corregidos de la AeroPress.

#### Scenario: Tamaños disponibles por cafetera
- **WHEN** se consulta el catálogo de tamaños
- **THEN** V60 ofrece `01`, `02` y `03`; Chemex `3`, `6`, `8` y `10` tazas; Melitta `1x2`, `1x4` y `1x6`; AeroPress `go`, `original` y `xl`; prensa francesa `350`, `500`, `1000` y `1500` ml; y espresso canasta `single`, `double` y `triple`, con el predeterminado marcado (`02`, `6`, `1x4`, `original`, `1000`, `double`)

#### Scenario: Capacidades válidas y crecientes
- **WHEN** se valida el catálogo con su esquema
- **THEN** cada tamaño tiene mínimos menores o iguales que sus máximos, y dentro de cada cafetera el agua máxima (o el café máximo en espresso) crece de un tamaño al siguiente

### Requirement: Tamaño elegido por cafetera
El sistema SHALL recordar en las preferencias locales el tamaño elegido para cada cafetera. Una preferencia sin tamaño, o con un tamaño que ya no existe, SHALL usar el tamaño predeterminado sin borrar el resto de la preferencia.

#### Scenario: Preferencia anterior a este cambio
- **WHEN** se cargan preferencias guardadas antes de que existiera el tamaño
- **THEN** la estación usa el tamaño predeterminado de cada cafetera y conserva dosis, perfil y receta elegida

#### Scenario: Tamaño desconocido
- **WHEN** la preferencia guarda un tamaño que no existe en el catálogo
- **THEN** se usa el tamaño predeterminado y el resto de la preferencia se mantiene

### Requirement: Tope de entrada por cafetera
El sistema SHALL definir para cada cafetera un tope de entrada de café y de agua: la capacidad máxima de su tamaño más grande, aumentada un 25 % y redondeada hacia arriba (al gramo y a la decena de ml). Ese tope reemplaza al valor fijo de 2000 para todas las cafeteras.

#### Scenario: Tope de la prensa francesa
- **WHEN** se calcula el tope de la prensa francesa, cuyo tamaño más grande admite 1500 ml
- **THEN** el tope de agua es 1880 ml
