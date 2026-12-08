# Spec Delta

## ADDED Requirements

### Requirement: Descripción opcional por paso
El editor de recetas SHALL ofrecer en cada fase un campo de descripción opcional de hasta 240 caracteres, con contador y etiqueta accesible. Si tiene texto, SHALL usarse como instrucción del paso en el cronograma y en el temporizador, admitiendo los marcadores `{{waterGrams}}` y `{{cumulativeWaterGrams}}`. Si está vacío, se usa el texto automático actual.

#### Scenario: Paso con descripción
- **WHEN** el usuario escribe "Verté en espiral y esperá que baje" en la descripción de una fase y guarda
- **THEN** el cronograma y la tarjeta del paso en el temporizador muestran ese texto

#### Scenario: Paso sin descripción
- **WHEN** el usuario deja vacía la descripción de una fase con agua y guarda
- **THEN** el paso muestra el texto automático con los gramos de esa fase

#### Scenario: Duplicar una receta del catálogo
- **WHEN** el usuario duplica una receta del catálogo
- **THEN** cada fase trae como descripción el texto original de la receta, listo para editar

#### Scenario: Límite de largo
- **WHEN** el usuario intenta escribir más de 240 caracteres
- **THEN** el campo no acepta más texto y el contador indica el máximo
