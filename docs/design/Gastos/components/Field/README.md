# Field

Campo de formulario con etiqueta encima, control de 44px y texto de ayuda o error debajo.

Estructura: `label.g-field` › `span.g-field__label` + `input.g-input` (o `select.g-input`) + `span.g-field__hint` opcional.

- Búsqueda: envuelve el input en `span.g-field__control` con un SVG delante; el padding izquierdo se ajusta solo.
- Fechas: muestra y acepta `dd/mm/aaaa`; `inputmode="numeric"` y el formato en el texto de ayuda o en el placeholder.
- Importes: `g-input--num` alinea a la derecha con cifras tabulares; acepta coma decimal (`1234,56` y `1.234,56`).
- Contraseña: `type="password"` y `autocomplete="current-password"`; usuario con `autocomplete="username"`.
- Error: `g-field--error` en el contenedor y `aria-invalid="true"` en el input; el texto de ayuda pasa a `expense` y explica cómo corregirlo.

Borde `border-strong` (3:1 sobre `surface`), foco con borde `focus` y halo `primary-soft`, radio `radius-md`.

En la barra de filtros (`g-filters`) los campos no llevan etiqueta visible: búsqueda con icono, Dropdowns e importe, con la etiqueta en `g-sr` para lectores de pantalla.

- **Fechas Desde/Hasta:** solo dentro del Dropdown de periodo. Al elegir «Personalizado…», debajo de los meses aparece `g-dd__range` con dos campos compactos «Desde» y «Hasta» (`dd/mm/aaaa`, etiqueta visible pequeña) y el botón «Aplicar». El botón del Dropdown muestra entonces «01/11/2026 – 15/11/2026».
- **Importe mínimo y máximo:** dos `g-input g-input--num g-input--sm` (36px, 104px de ancho) con placeholder «Mín. €» y «Máx. €» y un guion entre ellos, agrupados en `g-range`. En móvil van en la hoja «Más filtros», a todo el ancho y con etiqueta visible.
