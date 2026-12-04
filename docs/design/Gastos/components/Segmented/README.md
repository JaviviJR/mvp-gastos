# Segmented

Selector de 2 a 4 opciones excluyentes en una pastilla gris; la elegida se eleva en `surface` con `shadow-card`.

Uso: `div.g-seg[role=group]` con botones `g-seg__opt` y `aria-pressed`. Para filtros rápidos como Todos / Gastos / Ingresos. En móvil ocupa todo el ancho, con columnas iguales (`display: grid`).

- `g-seg--icons`: solo iconos, 36×36 por opción, con `aria-label` en cada botón. Es el control de tema de la navegación de escritorio: Claro (`sun`), Oscuro (`moon`), Sistema (`monitor`); por defecto, Sistema.
- `g-seg--full`: tres columnas iguales con icono y texto, para el tema en la hoja «Más» del móvil.
