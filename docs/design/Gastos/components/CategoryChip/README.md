# CategoryChip

Píldora con punto de color para mostrar la categoría de un movimiento, más la variante de filtro.

- `g-chip` con `style="--c: var(--cat-<color>)"` y un `span.g-chip__dot`. `<color>` es el color que el usuario eligió para esa categoría: `naranja`, `ambar`, `rojo`, `rosa`, `morado`, `azul`, `turquesa`, `verde` o `marron`. El texto va siempre en `text` sobre `surface-muted`: el color vivo está solo en el punto, así se lee bien aunque haya muchos.
- **Sin categoría:** sin `--c` (o `--c: var(--sin-categoria)`): el punto sale en el gris reservado y el texto es «Sin categoría».
- `g-chip--filter` con `aria-pressed`: filtros conmutables. Activo: `primary-soft` con borde `primary`.

El nombre de la categoría siempre acompaña al punto: dos categorías pueden tener el mismo color.
