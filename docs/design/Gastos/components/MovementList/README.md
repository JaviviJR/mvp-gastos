# MovementList

Lista de movimientos agrupada por día, pensada para leer cientos de filas sin cansar la vista.

Estructura: `ul.g-list` › `li.g-list__day` (fecha y total del día) y una fila por movimiento con `style="--c: var(--cat-<color>)"`, donde `<color>` es el que el usuario eligió para la categoría (`naranja`, `ambar`, `rojo`, `rosa`, `morado`, `azul`, `turquesa`, `verde`, `marron`). Sin categoría: sin `--c`, el círculo sale en `sin-categoria` con el «?».

1. `g-row__icon`: círculo de 40px en el color de la categoría con su icono de Lucide en `on-cat`.
2. `g-row__main`: `g-row__concept` (concepto, una línea con elipsis) y `g-row__meta` (cuenta, tipo o categoría en `text-muted`).
3. Importe `g-row__amount` alineado a la derecha con cifras tabulares, y saldo tras el movimiento `g-row__balance` opcional.

Reglas de lectura:
- Gastos en `text` con «−» (signo menos, U+2212). Ingresos en `income` con «+». Nunca rojo para un gasto normal.
- Separadores de 1px en `border`; hover en `surface-muted`.
- `g-list--compact` reduce la fila a 44px para vistas de tabla larga.
- Fechas de cabecera como «Martes, 24/11/2026».

Va dentro de `g-card g-card--flush`.

Comportamiento en las pantallas:
- Cada fila es un `button.g-row` que abre el detalle. La fila seleccionada lleva `is-sel` (`primary-soft`).
- El total de cada día va en `text`, no en gris, para poder repasar el día de un vistazo.
- La cabecera «Saldo» tiene un botón para ocultar o mostrar esa columna.
- En escritorio la lista comparte fila con el DetailPanel. En móvil, la meta de cada fila es «Categoría · tipo».

Cabecera de la lista (`g-listbar`), encima de las columnas: recuento y neto del filtro («19 movimientos · neto +2.175,00 €») a la izquierda; a la derecha, «Sugerir para N sin categoría» (`g-btn--secondary g-btn--sm` con el icono `sparkles`; solo si el filtro tiene movimientos sin categoría) y «Seleccionar» (`g-btn--ghost g-btn--sm`).

**Modo selección** (para pedir sugerencias de varios movimientos):
- «Seleccionar» añade `g-list--select` a la lista: cada fila muestra delante una casilla (`g-row__check`, la de Checkbox) y pulsar la fila la marca o desmarca en lugar de abrir el detalle (`aria-pressed` en la fila). La fila marcada lleva `is-sel`. El panel de detalle se cierra mientras dura el modo.
- Abajo aparece la barra fija `g-selbar` (`role="region"`, `aria-label="Selección"`): «N seleccionados», «Cancelar» y el botón principal «Sugerir categoría» (desactivado con 0). Al terminar la revisión, la selección se vacía y se sale del modo.
- En móvil, el mismo botón «Seleccionar» de la cabecera de la lista; mantener pulsada una fila también entra en el modo con esa fila marcada.
