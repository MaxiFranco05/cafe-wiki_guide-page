# Spec Delta

## ADDED Requirements

### Requirement: Vibración háptica encapsulada en un adaptador
Un adaptador de vibración SHALL encapsular `navigator.vibrate` en `src/adapters/`, exponer patrones para cambio de fase y finalización, respetar el estado `muted` y no fallar donde la API no existe.

#### Scenario: Dispositivo compatible
- **WHEN** `navigator.vibrate` existe, `muted = false` y se invoca `pulse("phase_transition")`
- **THEN** el adaptador llama a `navigator.vibrate` una vez con el patrón corto de cambio de fase

#### Scenario: Silenciado o sin soporte
- **WHEN** `muted = true` o `navigator.vibrate` no existe
- **THEN** `pulse(...)` retorna sin llamar a la API ni arrojar errores
