# ColorPicker

Selector del color de una categoría entre los de la paleta `cat-*`: `fieldset.g-swatches` (`role="radiogroup"`, con `legend` «Color») y un `button.g-swatch` por color con `style="--c: var(--cat-<color>)"`, `role="radio"`, `aria-checked` y `aria-label` con el nombre del color («Naranja»).

- Círculos de 36px. El elegido lleva un doble aro (`surface` + `text`) y la marca `check` en `on-cat`.
- Orden fijo de la paleta: naranja, ámbar, rojo, rosa, morado, azul, turquesa, verde, marrón. El gris `sin-categoria` nunca aparece.
- Teclado como un grupo de radio: flechas para moverse, Espacio para elegir.
- Al crear una categoría se propone el primer color que aún no use ninguna categoría (si todos están usados, el menos usado). Es el mismo criterio que usa la IA cuando propone una categoría nueva.
