# Spec Delta

## MODIFIED Requirements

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
