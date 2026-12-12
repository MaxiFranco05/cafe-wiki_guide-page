# Spec Delta

## ADDED Requirements

### Requirement: Evaluación de umbrales según el tamaño elegido
El motor SHALL evaluar café y agua contra la capacidad del tamaño elegido de la cafetera, con las mismas reglas de estado que la evaluación por método. En los tamaños de tipo `volume`, el máximo SHALL ser el volumen ocupado (café × 1,1 ml/g + agua) frente a la capacidad total, en lugar de máximos separados de café y agua. El orden SHALL ser: café bajo el mínimo, agua bajo el mínimo y después el máximo, y el primero que se cumple SHALL decidir la clave y sus parámetros.

#### Scenario: Prensa de 350 ml con una receta 1:5
- **WHEN** se evalúa la prensa francesa con el tamaño `350`, 30 g de café y 150 ml de agua
- **THEN** retorna `status: "ok"` (ocupa ~183 ml de 350) y `noticeKey: null`

#### Scenario: Prensa de 500 ml desbordada
- **WHEN** se evalúa la prensa francesa con el tamaño `500`, 30 g de café y 500 ml de agua
- **THEN** retorna `status: "above_max"` con `warningKey: "brew.warnings.volumeAboveMax"` y `warningParams: { occupied: 533, capacity: 500 }`

#### Scenario: Cono con exceso de café
- **WHEN** se evalúa la V60 con el tamaño `01`, 21 g de café y 336 ml de agua
- **THEN** retorna `status: "above_max"` con `warningKey: "methods.v60.warnings.aboveMax"` y `warningParams: { max: 20 }`

#### Scenario: Tamaño predeterminado sin cambios visibles
- **WHEN** se evalúa la V60 con el tamaño predeterminado `02`, 15 g y 240 ml
- **THEN** el resultado es el mismo que antes de este cambio (`status: "ok"`, `warningKey: null`) y `noticeKey: null`

### Requirement: Aviso de cercanía al límite
Con `status: "ok"`, el motor SHALL devolver `noticeKey` y `noticeParams` cuando un máximo de capacidad llega al 90 %: el volumen ocupado frente a la capacidad total en los tamaños `volume`, o el café o el agua frente a su máximo en los `separate` (el que esté más cerca). En espresso no SHALL haber aviso de cercanía. Sin cercanía, `noticeKey` SHALL ser `null`. El aviso no cambia `status` ni `warningKey`.

#### Scenario: Prensa de 350 ml casi llena
- **WHEN** se evalúa la prensa francesa con el tamaño `350`, 18 g de café y 300 ml de agua
- **THEN** retorna `status: "ok"`, `warningKey: null`, `noticeKey: "brew.notices.nearVolume"` y `noticeParams: { occupied: 320, capacity: 350 }`

#### Scenario: Cono casi lleno de café
- **WHEN** se evalúa la V60 con el tamaño `02`, 33 g de café y 528 ml de agua
- **THEN** retorna `status: "ok"`, `noticeKey: "brew.notices.nearCoffee"` y `noticeParams: { coffee: 33, max: 36 }`

#### Scenario: Espresso sin aviso de cercanía
- **WHEN** se evalúa el espresso con la canasta `double` y 21 g de café
- **THEN** retorna `status: "ok"` y `noticeKey: null`

### Requirement: Rango sugerido según la proporción activa
El motor SHALL calcular el rango sugerido de café y de agua con la proporción activa y la capacidad del tamaño (en los tamaños `volume`, con el volumen ocupado), redondeado hacia adentro, para que todo valor dentro del rango evalúe `"ok"`. Si el rango queda vacío, SHALL informar que la proporción no entra en ese tamaño, con el dato que lo impide.

#### Scenario: AeroPress Original con la receta de Hoffmann
- **WHEN** se calcula el rango sugerido de la AeroPress `original` con la proporción `1:18.18`
- **THEN** el café sugerido es 11–15 g y el agua 200–279 ml, y cualquier dosis dentro del rango evalúa `"ok"`

#### Scenario: Prensa de 350 ml con una receta 1:5
- **WHEN** se calcula el rango sugerido de la prensa `350` con la proporción `1:5`
- **THEN** el café sugerido es 30–57 g y el agua 150–286 ml

#### Scenario: Proporción que no entra en el tamaño
- **WHEN** se calcula el rango sugerido de la V60 `01` con la proporción `1:5`
- **THEN** el rango se informa como vacío, porque llegar a 120 ml de agua pide 24 g y el máximo es 20 g, y el cálculo no se bloquea

### Requirement: Mínimo de agua de AeroPress compatible con concentrados
El tamaño `original` de AeroPress SHALL admitir un mínimo de agua que incluya la receta Alan Adler en su dosis y proporción por defecto, para que una receta del catálogo nunca avise con sus propios valores por defecto.

#### Scenario: Alan Adler por defecto
- **WHEN** se carga la receta `aeropress-alan-adler` con 16 g y proporción `1:6` (96 ml)
- **THEN** la evaluación retorna `status: "ok"`

#### Scenario: Ninguna receta del catálogo avisa por defecto
- **WHEN** se evalúa cada receta del catálogo con su dosis por defecto, cada perfil de intensidad y el tamaño predeterminado de su cafetera
- **THEN** ninguna retorna `"below_min"` ni `"above_max"`, y ninguna devuelve aviso de cercanía

### Requirement: Mensajes de rango cortos
Cada clave de advertencia o de cercanía SHALL resolverse en una frase corta con el número del límite y, si hace falta, la acción, sin repetir el nombre ni la capacidad del tamaño elegido. Las claves de café por método (`methods.<id>.warnings.belowMin` y `aboveMax`) SHALL recibir el límite como `{min}` o `{max}` en lugar de tenerlo fijo en el texto.

#### Scenario: Mensaje de café bajo en la V60
- **WHEN** se resuelve `methods.v60.warnings.belowMin` con `{ min: 10 }`
- **THEN** el texto es "Mínimo 10 g: la cama queda fina y canaliza."

#### Scenario: Mensaje de volumen
- **WHEN** se resuelve `brew.warnings.volumeAboveMax` con `{ occupied: 355, capacity: 350 }`
- **THEN** el texto es "Ocupa ~355 ml y entran 350. Bajá la dosis o elegí un tamaño mayor."

#### Scenario: Todas las claves resuelven en todos los tamaños
- **WHEN** se resuelven las claves de advertencia, cercanía y "no entra" con sus parámetros para cada tamaño del catálogo
- **THEN** ningún texto queda con un marcador sin reemplazar
