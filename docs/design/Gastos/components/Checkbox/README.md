# Checkbox

Casilla de verificación propia: `label.g-check` › `input[type=checkbox]` + `span.g-check__text` (con `strong` para el texto principal y `span` para la ayuda).

- Casilla de 20px, borde `border-strong` (3:1), radio 6px. Marcada: relleno `primary` con la marca en `on-primary`. Foco: contorno `focus` de 2px.
- `g-check--box`: dentro de una caja `surface-muted` con padding, para la opción destacada del panel de detalle: «Aplicar también a N movimientos con la misma descripción» (marcada por defecto), con la ayuda «Y a los que lleguen en próximos extractos.».
- La misma casilla, sin texto visible (con `aria-label`), es la de cada fila en el modo selección de MovementList (`g-row__check`) y la de cada fila del Modal de sugerencias.
- Es un `<input>` nativo: el teclado (Espacio) y los lectores de pantalla funcionan solos.
