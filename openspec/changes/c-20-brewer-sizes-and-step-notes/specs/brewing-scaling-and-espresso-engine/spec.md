# Spec Delta

## ADDED Requirements

### Requirement: Evaluación de umbrales según el tamaño elegido
El motor SHALL evaluar café y agua contra la capacidad del tamaño elegido de la cafetera, con las mismas reglas de estado y de mensajes que la evaluación por método, y los mensajes de exceso o falta de agua SHALL nombrar el tamaño y su límite.

#### Scenario: Prensa francesa de 500 ml
- **WHEN** se evalúa la prensa francesa con el tamaño `500` y 600 ml de agua
- **THEN** retorna `status: "above_max"` con un mensaje que nombra la prensa de 500 ml y el límite de 500 ml

#### Scenario: Tamaño predeterminado sin cambios visibles
- **WHEN** se evalúa la V60 con el tamaño predeterminado `02`, 15 g y 240 ml
- **THEN** el resultado es el mismo que antes de este cambio (`status: "ok"`)

### Requirement: Rango sugerido según la proporción activa
El motor SHALL calcular el rango sugerido de café como la intersección entre la capacidad de café del tamaño y la capacidad de agua dividida por la proporción activa, y el de agua de forma equivalente, para que todo valor dentro del rango sugerido evalúe `"ok"`. Si la intersección es vacía, SHALL informar que la proporción no entra en ese tamaño.

#### Scenario: AeroPress Original con la receta de Hoffmann
- **WHEN** se calcula el rango sugerido de la AeroPress `original` con la proporción `1:18.18`
- **THEN** el café sugerido termina en el máximo que mantiene el agua dentro de la capacidad (alrededor de 14 g) y cualquier dosis dentro del rango evalúa `"ok"`

#### Scenario: Proporción que no entra en el tamaño
- **WHEN** la proporción activa exige más agua de la que el tamaño admite incluso con el café mínimo
- **THEN** el rango sugerido se informa como vacío y la estación lo indica sin bloquear el cálculo

### Requirement: Mínimo de agua de AeroPress compatible con concentrados
El tamaño `original` de AeroPress SHALL admitir un mínimo de agua que incluya la receta Alan Adler en su dosis y proporción por defecto, para que una receta del catálogo nunca avise con sus propios valores por defecto.

#### Scenario: Alan Adler por defecto
- **WHEN** se carga la receta `aeropress-alan-adler` con 16 g y proporción `1:6` (96 ml)
- **THEN** la evaluación retorna `status: "ok"`

#### Scenario: Ninguna receta del catálogo avisa por defecto
- **WHEN** se evalúa cada receta del catálogo con su dosis por defecto, cada perfil de intensidad y el tamaño predeterminado de su cafetera
- **THEN** ninguna retorna `"below_min"` ni `"above_max"`
