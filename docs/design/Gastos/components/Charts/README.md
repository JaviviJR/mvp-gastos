# Charts

Cifras del mes (`g-kpi`), el gráfico de ingresos y gastos por mes (Chart.js) y el gasto por categoría (filas HTML).

## Ingresos y gastos por mes (Chart.js)

Se dibuja con Chart.js, tipo `bar`, dos series agrupadas. Reglas visuales:

- **Colores:** ingresos en `chart-in` (verde azulado) y gastos en `chart-out` (naranja). Esa pareja está validada para daltonismo en claro y en oscuro. Nunca en rojo, y nunca como color de texto.
- **Barras:** `borderRadius: 4` y `borderSkipped: 'bottom'` (extremos superiores redondeados de 4px), `categoryPercentage: 0.7`, `barPercentage: 0.9`, `maxBarThickness: 26`.
- **Una sola escala:** un eje `y` que empieza en 0, con 3 o 4 líneas de referencia en `border` (`grid.color`), sin línea de eje (`border.display: false`) y etiquetas en `text-muted`, 12px, formato `1.000 €`. Eje `x` sin rejilla, meses abreviados («Nov»).
- **Leyenda arriba, propia:** se desactiva la de Chart.js (`plugins.legend.display: false`) y se pinta encima del gráfico en HTML con cuadrados `g-key` («Ingresos», «Gastos»). Así usa la tipografía, el tema y el foco del sistema, y se lee aunque el canvas no.
- **Tooltip:** al pasar el ratón o con el foco en un mes (`interaction.mode: 'index'`, `intersect: false`) muestra ingresos, gastos y ahorro (ingresos − gastos) del mes, con importes en formato `1.234,56 €`. Fondo `surface`, borde `border`, texto `text`, radio 10px, `padding: 12`, sin cajas de color (`displayColors: true` con `boxWidth: 10`).
- **Ver como tabla:** un botón `g-btn--ghost g-btn--sm` sobre el gráfico alterna con una tabla de los mismos datos (Mes, Ingresos, Gastos, Ahorro). El canvas lleva `role="img"` y un `aria-label` que resume los datos.
- **Al pulsar un mes** se selecciona ese mes en la pantalla.

**Chart.js no lee variables CSS.** Dibuja en un canvas: hay que leer los valores con `getComputedStyle(document.documentElement).getPropertyValue('--chart-in')` (y `--chart-out`, `--text-muted`, `--border`) al crear el gráfico, y volver a leerlos y llamar a `chart.update()` cada vez que cambie el tema: al elegir Claro / Oscuro / Sistema en la navegación y, en modo Sistema, con el evento `change` de `matchMedia('(prefers-color-scheme: dark)')`.

Las clases `g-bars` y `g-tip` se han retirado del sistema.

## Gasto por categoría (HTML)

Filas con círculo de icono (color e icono elegidos por el usuario), nombre, barra en el color de la categoría, importe, porcentaje y variación. «Sin categoría» va al final, en `sin-categoria`. No uses los colores de categoría sin su nombre al lado, ni en gráficos de tarta o barras apiladas: varios se parecen y dos categorías pueden compartir color.

## Cifras

- `g-kpi` con `g-key` en la etiqueta cuando la cifra corresponde a una serie.
- **Variación frente al mes anterior:** en `text-muted` con flecha, sin colores de «bueno» o «malo».
