# brewer-size-catalog Specification

## Purpose
Describe los tamaños comerciales de cada cafetera con su capacidad física, para que los avisos de rango, el rango sugerido y los topes de entrada correspondan a la cafetera que el usuario realmente tiene.

## Requirements

### Requirement: Catálogo de tamaños por cafetera
El sistema SHALL definir, para cada uno de los 6 métodos, una lista ordenada de tamaños con identificador estable, talle (S/M/L/XL), nombre visible localizado y capacidad física según su tipo de límite:
- `separate` (V60, Chemex, Melitta): café mínimo y máximo en g y agua mínima y máxima en ml;
- `volume` (AeroPress, prensa francesa): café mínimo en g, agua mínima en ml y capacidad total en ml, compartida por café y agua;
- `coffee` (espresso): café mínimo y máximo en g.

#### Scenario: Tamaños disponibles por cafetera
- **WHEN** se consulta el catálogo de tamaños
- **THEN** V60 ofrece `01`, `02` y `03`; Chemex `3`, `6`, `8` y `10` tazas; Melitta `1x2`, `1x4` y `1x6`; AeroPress `go`, `original` y `xl`; prensa francesa `350`, `500`, `1000` y `1500` ml; y espresso canasta `single`, `double` y `triple`, con el predeterminado marcado (`02`, `6`, `1x4`, `original`, `1000`, `double`)

#### Scenario: Capacidad de volumen de la prensa
- **WHEN** se consulta el tamaño `350` de la prensa francesa
- **THEN** su tipo es `volume`, con café mínimo 10 g, agua mínima 150 ml y capacidad total 350 ml

#### Scenario: Capacidades válidas y crecientes
- **WHEN** se valida el catálogo con su esquema
- **THEN** cada tamaño tiene mínimos menores o iguales que sus máximos, en los tamaños `volume` el café mínimo × 1,1 ml/g más el agua mínima entra en la capacidad total, y dentro de cada cafetera el agua máxima, la capacidad total o el café máximo en espresso crece de un tamaño al siguiente

### Requirement: Tamaño predeterminado
Exactamente un tamaño por método SHALL ser el predeterminado. En V60, Chemex, Melitta y espresso su capacidad SHALL coincidir con los umbrales que la app usaba antes de este cambio; en AeroPress y prensa francesa SHALL conservar los mínimos anteriores (salvo el agua mínima de la AeroPress) y usar como máximo la capacidad total.

#### Scenario: Predeterminado de la V60
- **WHEN** se consulta el tamaño predeterminado de la V60
- **THEN** es `02`, con café 10–36 g y agua 150–600 ml, igual que los umbrales anteriores

#### Scenario: Predeterminado de la prensa francesa
- **WHEN** se consulta el tamaño predeterminado de la prensa francesa
- **THEN** es `1000`, de tipo `volume`, con café mínimo 12 g, agua mínima 180 ml y capacidad total 1000 ml

### Requirement: Tamaño elegido por cafetera
El sistema SHALL recordar en las preferencias locales el tamaño elegido para cada cafetera. Una preferencia sin tamaño, o con un tamaño que ya no existe, SHALL usar el tamaño predeterminado sin borrar el resto de la preferencia.

#### Scenario: Preferencia anterior a este cambio
- **WHEN** se cargan preferencias guardadas antes de que existiera el tamaño
- **THEN** la estación usa el tamaño predeterminado de cada cafetera y conserva dosis, perfil y receta elegida

#### Scenario: Tamaño desconocido
- **WHEN** la preferencia guarda un tamaño que no existe en el catálogo
- **THEN** se usa el tamaño predeterminado y el resto de la preferencia se mantiene

### Requirement: Tope de entrada por cafetera
El sistema SHALL definir para cada cafetera un tope de entrada de café y de agua a partir de su tamaño más grande aumentado un 25 %, coherente con la proporción activa: en los tamaños `volume`, café y agua a esa proporción SHALL ocupar como mucho la capacidad aumentada (café × 1,1 ml/g + agua); en los `separate`, el tope de café por la proporción no SHALL superar el tope de agua, ni a la inversa. Ese tope reemplaza al valor fijo de 2000 para todas las cafeteras.

#### Scenario: Tope de la prensa francesa
- **WHEN** se calcula el tope de la prensa francesa, cuyo tamaño más grande admite 1500 ml, con la proporción `1:16.67`
- **THEN** el tope de café es 105 g y el de agua 1758 ml

#### Scenario: Tope de la V60
- **WHEN** se calcula el tope de la V60, cuyo tamaño más grande admite 60 g y 1000 ml, con la proporción `1:16`
- **THEN** el tope de café es 75 g y el de agua 1200 ml
