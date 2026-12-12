# brewing-scaling-and-espresso-engine Specification

## Purpose
Provee el núcleo matemático funcional puro (`Functional Core`) para el escalado bidireccional entre café y agua en métodos de filtro e inmersión, la distribución exacta de agua por fase sin deriva de redondeo, el cálculo simultáneo de los 3 estilos de Espresso por rendimiento en taza (*yield*), la estimación orientativa en cucharadas soperas, la evaluación no bloqueante de límites físicos (`RangeThreshold`) y la recomendación dinámica de molienda según la dosis.

## Requirements

### Requirement: Bidirectional Proportional Scaling
El motor de preparación MUST escalar proporcionalmente entre gramos de café seco (`coffeeGrams`) y mililitros de agua (`waterMl`) según el `ratio` del perfil activo en los métodos de filtro e inmersión (`RN-BR-01`), redondeando el agua total al entero más cercano (`1 ml`) y la dosis de café a un decimal (`0.1 g`).

#### Scenario: Calculate total water from dry coffee dose
- **WHEN** se invoca `calculateScaledRecipe` para el método `v60` en el perfil `"normal"` (`ratio: 16.67`) con `{ coffeeGrams: 22 }`
- **THEN** el resultado retorna `coffeeGrams: 22` y `totalWaterMl: 367` (`Math.round(22 * 16.67)`)
- **AND** si no se especifica ni `coffeeGrams` ni `waterMl`, utiliza `method.defaultDoseGrams` (`15 g` → `250 ml` en V60 normal)

#### Scenario: Calculate dry coffee dose from total water volume
- **WHEN** se invoca `calculateScaledRecipe` para un método de filtro o inmersión con `{ waterMl: 367 }` y `ratio: 16.67`
- **THEN** el resultado recalcula `coffeeGrams: 22.0` (`round(367 / 16.67, 1)`) y conserva `totalWaterMl: 367`
- **AND** para `{ waterMl: 250 }` en ratio `16.0` (ej. Chemex normal), recalcula `coffeeGrams: 15.6` (`round(250 / 16.0, 1)`)

---

### Requirement: Phase Water Distribution and Rounding Reconciliation
Al escalar una receta, el motor SHALL calcular `phaseWaterGrams` y `targetCumulativeGrams` para cada fase multiplicando el agua o rendimiento total por `waterShare`, reconciliando cualquier diferencia de redondeo de `±1 g` en la última fase con vertido (`waterShare > 0`) para que la suma de `phaseWaterGrams` coincida exactamente con el total (`RN-BR-02`).

#### Scenario: Distribute phase water and reconcile rounding drift on final pour
- **WHEN** se escala una receta cuyo `totalWaterMl` (ej. `333 ml` o `367 ml`) produce una diferencia de `±1 g` al redondear individualmente `Math.round(totalWaterMl * phase.waterShare)` en cada fase con `waterShare > 0`
- **THEN** la última fase con `waterShare > 0` absorbe la diferencia de redondeo de modo que la suma de `phaseWaterGrams` de todas las fases sea exactamente igual a `totalWaterMl`
- **AND** las fases posteriores sin vertido (`waterShare === 0`, como `drawdown`, `steep` o `plunge`) mantienen `phaseWaterGrams: 0` y `targetCumulativeGrams: totalWaterMl`

---

### Requirement: Fixed Phase Timeline Stability
El motor de escalado MUST preservar inmutables los tiempos `startTimeSeconds`, `endTimeSeconds` de cada fase y `totalDurationSeconds` del perfil seleccionado sin importar cuánto se escale la dosis de café o el volumen de agua (`RN-BR-03`, `DD-02`).

#### Scenario: Phase timestamps remain unchanged across extreme doses
- **WHEN** se invoca `calculateScaledRecipe` en `v60` (`normal`) con `{ coffeeGrams: 12 }` y luego con `{ coffeeGrams: 32 }`
- **THEN** ambas recetas escaladas conservan exactamente los mismos `startTimeSeconds` (`0`, `45`, `120`, `165`), `endTimeSeconds` (`45`, `120`, `165`, `210`) y `totalDurationSeconds` (`210`) que la receta base del catálogo

---

### Requirement: Simultaneous Three-Style Espresso Yield Calculation
Para el modo `espresso_yield_ratio`, el motor SHALL calcular simultáneamente a partir de una dosis única de café seco (`doseGrams`) los 3 estilos estándar por rendimiento en taza (`RN-BR-06`, `DD-03`): Ristretto (`1:1.5`, ventana `20–25 s`), Normale (`1:2.0`, ventana `25–30 s`) y Lungo (`1:3.0`, ventana `30–35 s`).

#### Scenario: Calculate Ristretto, Normale, and Lungo yields for an 18 g dose
- **WHEN** se invoca `calculateEspressoStyles` con el método `espresso` y `doseGrams: 18`
- **THEN** retorna los 3 estilos calculados en simultáneo:
  - `ristretto`: `ratio: 1.5`, `yieldGrams: 27` (`18 * 1.5`), `targetWindowSeconds: { min: 20, max: 25 }`
  - `normale`: `ratio: 2.0`, `yieldGrams: 36` (`18 * 2.0`), `targetWindowSeconds: { min: 25, max: 30 }`
  - `lungo`: `ratio: 3.0`, `yieldGrams: 54` (`18 * 3.0`), `targetWindowSeconds: { min: 30, max: 35 }`
- **AND** cada estilo incluye sus fases escaladas donde `targetCumulativeGrams` equivale a `yieldGrams` (redondeado a `0.1 g` cuando la dosis produce decimales, ej. `17 g * 1.5 = 25.5 g`)

---

### Requirement: Orientative Tablespoon Equivalence
El motor SHALL proveer el cálculo de equivalencia orientativa en cucharadas soperas colmadas a partir de los gramos de café seco (`SU-01`), utilizando una base calibrada de `7.5 g` por cucharada sopera y redondeando el resultado a un decimal (`0.1` cdas) para asistir a usuarios sin balanza digital.

#### Scenario: Estimate tablespoons from dry coffee grams
- **WHEN** se invoca `estimateTablespoons(15)`
- **THEN** retorna `2` (equivalente a `15 / 7.5 = 2.0` cucharadas soperas)
- **AND** cuando se invoca `estimateTablespoons(22)`, retorna `2.9` (`round(22 / 7.5, 1)`)

---

### Requirement: Non-Blocking Physical Threshold Evaluation
El validador de umbrales MUST evaluar las cantidades de café y agua frente al `RangeThreshold` del método (`RN-RG-01`, `RN-RG-02`, `RN-RG-03`), retornando `"invalid_input"` para valores `<= 0` o no finitos, `"below_min"` o `"above_max"` con su clave i18n sin bloquear el cálculo cuando excede el rango físico, y `"ok"` dentro del rango operativo. Cuando el café está dentro de su rango y solo el agua lo excede, la clave y sus parámetros MUST describir el agua (con el límite en ml), no la dosis de café.

#### Scenario: Reject non-positive or non-finite inputs
- **WHEN** se invoca `evaluateRangeThresholds` con `coffeeGrams <= 0`, `waterMl <= 0`, `NaN` o `Infinity`
- **THEN** retorna `status: "invalid_input"`, `isValidInput: false` y la clave de mensaje i18n de entrada inválida (`RN-RG-02`)

#### Scenario: Trigger non-blocking warning below minimum or above maximum thresholds
- **WHEN** se evalúa `v60` (`minCoffeeGrams: 10`, `maxCoffeeGrams: 36`, `minWaterMl: 150`, `maxWaterMl: 600`) con `coffeeGrams: 9.9`
- **THEN** retorna `status: "below_min"`, `isValidInput: true` y `warningKey: "methods.v60.warnings.belowMin"`
- **AND** cuando se evalúa con `coffeeGrams: 36.1`, retorna `status: "above_max"`, `isValidInput: true` y `warningKey: "methods.v60.warnings.aboveMax"`

#### Scenario: Water-only breach names the water limit
- **WHEN** se evalúa `aeropress` (`maxCoffeeGrams: 30`, `maxWaterMl: 260`) con `coffeeGrams: 15` y `waterMl: 273`, o `v60` con `coffeeGrams: 12` y `waterMl: 149`
- **THEN** retorna `status: "above_max"` con `warningKey: "brew.warnings.waterAboveMax"` y `warningParams: { max: 260 }`, o `status: "below_min"` con `warningKey: "brew.warnings.waterBelowMin"` y `warningParams: { min: 150 }`, y el mensaje resuelto menciona los ml y no la dosis de café

#### Scenario: Exact boundary values are accepted as normal operating range
- **WHEN** se evalúan los bordes exactos de cualquiera de los 6 métodos de `RN-RG-03` (ej. `10 g / 150 ml` o `36 g / 600 ml` en V60, y `14 g` o `22 g` sin `waterMl` en Espresso)
- **THEN** `evaluateRangeThresholds` retorna `status: "ok"`, `isValidInput: true` y `warningKey: null`

### Requirement: Dynamic Grind Size Recommendation
El sistema SHALL resolver dinámicamente la clave i18n de recomendación de molienda según la dosis de café seco y los umbrales de cama hidráulica del método (`RN-BR-04`), indicando molienda más fina debajo de `smallDoseGrindTipThresholdGrams`, más gruesa encima de `largeDoseGrindTipThresholdGrams` y molienda base estándar en el rango medio.

#### Scenario: Resolve finer, standard, or coarser grind tip by dose
- **WHEN** se invoca `resolveGrindTip` para `v60` (`smallDoseGrindTipThresholdGrams: 12`, `largeDoseGrindTipThresholdGrams: 30`)
- **THEN** con `11.5 g` (`< 12 g`) retorna `adjustment: "finer"` y la clave i18n del tip de dosis pequeña
- **AND** con `15 g` (`12 g <= D <= 30 g`) retorna `adjustment: "standard"` y `tipKey: "methods.v60.baseGrind"`
- **AND** con `31 g` (`> 30 g`) retorna `adjustment: "coarser"` y la clave i18n del tip de dosis grande

---

### Requirement: Pure Functional Core Isolation and Localization Keys
Todo el motor de escalado y validación en `src/domain/` MUST implementarse como funciones puras deterministas sin importar `react`, el DOM, `window` ni `navigator`, y MUST retornar únicamente claves de diccionario i18n sin textos visibles hardcodeados (`RN-I18N-01`).

#### Scenario: Domain engine executes in a pure Node environment without browser globals
- **WHEN** se importan y ejecutan `scaling.engine.ts` y `threshold.validator.ts` en entorno Vitest `node`
- **THEN** ninguna función accede a APIs del navegador ni muta los objetos `BrewMethod` o `RecipeProfile` de entrada (`Object.isFrozen` / inmutabilidad preservada)
- **AND** todas las claves devueltas (`warningKey`, `tipKey`, `baseGrindKey`) existen en el diccionario `esDictionary` de `src/i18n`

### Requirement: Orientative Cup Count Estimation
El motor SHALL estimar de forma orientativa cuántas tazas rinde una preparación de filtro, inmersión o híbrida restando al agua total la retención del café molido (2 ml por gramo de café seco) y dividiendo por el tamaño de taza, con el resultado redondeado al medio más cercano y un mínimo de `0.5`. La función SHALL ser pura y no aplicar a Espresso.

#### Scenario: Taza mediana
- **WHEN** se invoca `estimateCups({ totalWaterMl: 240, coffeeGrams: 15, cupSizeMl: 240 })`
- **THEN** retorna `1` (`(240 - 30) / 240 = 0.875`, redondeado al medio más cercano)

#### Scenario: Taza chica
- **WHEN** se invoca `estimateCups({ totalWaterMl: 240, coffeeGrams: 15, cupSizeMl: 150 })`
- **THEN** retorna `1.5` (`210 / 150 = 1.4`)

#### Scenario: Preparación grande
- **WHEN** se invoca `estimateCups({ totalWaterMl: 450, coffeeGrams: 30, cupSizeMl: 240 })`
- **THEN** retorna `1.5` (`(450 - 60) / 240 = 1.625`)

#### Scenario: Mínimo
- **WHEN** el agua neta es menor que media taza o no es positiva
- **THEN** retorna `0.5`

#### Scenario: Entradas inválidas
- **WHEN** `cupSizeMl` no es positivo o alguna entrada no es un número finito
- **THEN** la función lanza un error tipado en lugar de devolver `NaN` o `Infinity`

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
