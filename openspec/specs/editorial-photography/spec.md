# editorial-photography Specification

## Purpose
Define cómo se eligen, se registran y se muestran las fotografías del sitio, para que sean reales, de licencia libre, con un estilo común y descritas con fidelidad.

## Requirements

### Requirement: Fotografía real con licencia verificable

Cada foto del inicio y de la Wiki SHALL ser una fotografía real publicada con una licencia que permita su uso comercial sin pago. Su autor, sitio de origen, licencia y enlace a la página original SHALL quedar registrados en el design system.

#### Scenario: Registro completo de una foto

- **WHEN** se revisa el registro de fotos del design system
- **THEN** cada archivo de `public/images/coffee/` figura con autor, sitio de origen, licencia y enlace a la página original

#### Scenario: Foto sin origen verificable

- **WHEN** una foto candidata no tiene página de origen con licencia visible
- **THEN** no se incorpora al sitio

### Requirement: Estilo fotográfico común

Las fotos de las cafeteras, del hero y de los granos SHALL compartir un mismo estilo: escena oscura y con contraste, luz cálida puntual y la cafetera reconocible como sujeto principal.

#### Scenario: Grilla de métodos del inicio

- **WHEN** se muestran las 6 tarjetas de métodos
- **THEN** cada tarjeta muestra una foto distinta en la que se reconoce la cafetera de ese método, y ninguna repite la foto del hero

#### Scenario: Cafeteras de la Wiki

- **WHEN** se abre la ficha de Moka, Sifón, Cezve o Goteo eléctrico
- **THEN** su foto muestra esa cafetera con el mismo estilo que las fotos del inicio

### Requirement: Texto alternativo fiel a la foto

El texto alternativo de cada foto con contenido SHALL describir lo que muestra la foto actual. SHALL resolverse desde el diccionario de i18n.

#### Scenario: Hero del inicio

- **WHEN** un lector de pantalla llega a la foto del hero
- **THEN** escucha una descripción de lo que muestra esa foto, no de una foto anterior

### Requirement: Peso y tamaño estables

Cada foto SHALL publicarse en 1200×670 px, el tamaño declarado en las etiquetas `img`, y SHALL pesar como máximo 250 KB.

#### Scenario: Sin salto de diseño

- **WHEN** la página carga las fotos
- **THEN** el tamaño reservado coincide con el de la imagen y el contenido no se desplaza
