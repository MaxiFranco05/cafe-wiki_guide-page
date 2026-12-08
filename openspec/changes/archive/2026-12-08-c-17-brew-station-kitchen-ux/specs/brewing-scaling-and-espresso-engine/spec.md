# Spec Delta

## ADDED Requirements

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
