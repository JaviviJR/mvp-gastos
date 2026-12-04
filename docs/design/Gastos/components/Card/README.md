# Card

Contenedor blanco (o `surface` en oscuro) con radio `radius-lg`, padding `space-6` y la sombra muy suave `shadow-card`.

- `g-card`: tarjeta estándar. Cabecera opcional `g-card__head` con `g-card__title` y una acción `g-btn--ghost g-btn--sm`.
- `g-card--hero`: tarjeta de saldo, fondo `secondary`, radio `radius-xl`. Rótulo `g-overline` y cifra `g-amount-lg`. Una por pantalla.
- `g-card--flush`: sin padding, para meter una `MovementList` de borde a borde.
- `g-card--drop`: zona de carga de extractos con borde discontinuo; añade `is-over` mientras se arrastra un fichero encima (pasa a `primary-soft` y `shadow-raised`).

Separa tarjetas con `space-4` en móvil y `space-6` en escritorio. No pongas tarjetas dentro de tarjetas.

Para el saldo encima de la lista usa SummaryStrip, no tres tarjetas: con todo el ancho de la pantalla quedan grandes y vacías. `g-card--hero` queda para tarjetas sueltas, como en la pantalla de carga terminada.
