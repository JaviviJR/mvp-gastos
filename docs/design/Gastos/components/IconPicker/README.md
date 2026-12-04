# IconPicker

Selector del icono de una categoría entre la lista corta de Lucide del README (sección Iconos): `fieldset.g-icons` (`role="radiogroup"`, con `legend` «Icono») y un `button.g-icon-opt` por icono, con `role="radio"`, `aria-checked` y `aria-label` con el uso («Supermercado»).

- Rejilla de botones de 44px que se adapta al ancho (`auto-fill`). Iconos de 20px en `text`.
- El elegido se rellena con el color de la categoría (`--c` en el fieldset) y el icono pasa a `on-cat`: así se ve el resultado final.
- Teclado como un grupo de radio: flechas (también arriba y abajo por filas) y Espacio.
- La lista es ampliable: basta con añadir nombres de Lucide al array del selector.
