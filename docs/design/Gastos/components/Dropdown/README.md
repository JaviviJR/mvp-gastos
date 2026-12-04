# Dropdown

Desplegable propio para elegir una opción de una lista (periodo, categoría); sustituye al `<select>` nativo porque su lista abierta no admite estilos.

- Botón: `g-input g-dd__btn` con `aria-haspopup="listbox"` y `aria-expanded`. A la izquierda, icono o punto de color opcional; a la derecha, la flecha `g-dd__chev`, que gira al abrir.
- Lista: `g-dd__list` (`role="listbox"`), tarjeta `surface` con borde `border`, radio 14px y `shadow-raised`.
- Opciones: `g-dd__opt` (`role="option"`, `aria-selected`). La elegida va en `primary-soft`, en negrita y con marca de verificación. Las categorías llevan su círculo de 28px con el color y el icono que eligió el usuario; «Sin categoría» va al final, con el círculo gris y el «?».
- Se cierra al elegir o al pulsar fuera. Quien lo use debe añadir el teclado: flechas, Intro y Escape.
- En la barra de filtros la etiqueta no se ve (`g-sr`), pero existe. En móvil el botón muestra una etiqueta corta («Nov 2026») y la lista los textos completos.
