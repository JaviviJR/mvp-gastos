# Gastos

Gastos es una aplicación web personal para cargar el Excel de movimientos que se descarga desde la web del banco, categorizarlos y ver los gastos por mes y por categoría. Las categorías las crea el usuario, con el color y el icono que elija. Su diseño es moderno y amable, como una app de banca móvil actual: esquinas redondeadas, tarjetas con sombras muy suaves, un verde azulado de marca y colores vivos reservados a las categorías. Por encima de todo tiene que seguir leyéndose bien cuando hay cientos de movimientos.

## Principios

- **Calma en las listas, color en las categorías.** El texto y los importes van en `text`; el color vivo vive en el círculo de categoría (`cat-*`) y en los gráficos. Una lista larga no debe parecer un semáforo.
- **Las cifras mandan.** Importes siempre con cifras tabulares (`font-variant-numeric: tabular-nums`) y alineados a la derecha, para comparar de un vistazo.
- **Signo antes que color.** Ingresos con «+» en `income`, gastos con «−» en `text`. `expense` se reserva a errores y alertas.
- **Suave, no difuso.** Radios generosos (`radius-md` en controles, `radius-lg` en tarjetas, `radius-xl` en la tarjeta de saldo) y una sola sombra ligera, `shadow-card`.
- **Nada se guarda sin confirmar.** Las sugerencias de categoría con IA son propuestas: el usuario las acepta o las cambia una a una.

## Tono y textos

Español de España, tuteo, frases cortas. «Carga tu extracto», «No hemos podido leer este fichero. Comprueba que es el Excel (.xlsx) que descargas de tu banco.» Nada de jerga bancaria si hay una palabra normal: «movimientos», no «apuntes contables». El único fichero que se admite es el Excel (.xlsx) del banco: los textos nunca hablan de otros formatos.

## Formato de números y fechas

| Dato | Formato | Ejemplo |
| --- | --- | --- |
| Importe | punto de miles, coma decimal, espacio y € detrás | `1.234,56 €` |
| Gasto | signo menos tipográfico (U+2212) | `−1.234,56 €` |
| Ingreso | signo más explícito | `+2.150,00 €` |
| Fecha | día/mes/año con ceros | `05/03/2026` |
| Cabecera de día | día de la semana + fecha | `Martes, 24/11/2026` |
| Mes | nombre en minúscula + año | `noviembre de 2026` |

En JavaScript:

```js
const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
eur.format(1234.56);            // "1.234,56 €"
const fecha = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
fecha.format(new Date(2026, 2, 5)); // "05/03/2026"
```

Ojo: con `es-ES`, `Intl` no pone punto de miles en números de 4 cifras salvo que pases `useGrouping: 'always'` (`1234,56 €` frente a `1.234,56 €`). Para gastos, sustituye el guion por «−» y usa `signDisplay: 'always'` en ingresos. El formato del Excel del banco es fijo: fechas `dd/mm/aaaa` e importes con coma decimal.

## Color

Dos temas, **Claro** y **Oscuro**, con los mismos nombres de token; el oscuro sube la luminosidad de marca y categorías para mantener el contraste. Todo texto cumple 4.5:1 sobre su fondo en ambos temas. El usuario elige el tema con el control Claro / Oscuro / Sistema de la navegación (por defecto, Sistema): `data-theme="light"`, `data-theme="dark"` o sin atributo en `<html>`.

- Base: `bg` (página), `surface` (tarjetas), `surface-muted` (hover, cabeceras de día), `border`, `border-strong` (controles).
- Texto: `text`, `text-muted`.
- Marca: `primary` (verde azulado) con `on-primary` y `primary-soft`; `secondary` (azul marino, se invierte en oscuro) para la franja de saldo; `accent` (ámbar) solo como relleno con `on-accent`.
- Significado: `income` para ingresos, `expense` para errores.
- **Paleta de categorías (9 colores, ampliable):** `cat-naranja`, `cat-ambar`, `cat-rojo`, `cat-rosa`, `cat-morado`, `cat-azul`, `cat-turquesa`, `cat-verde`, `cat-marron`, cada uno con versión clara y oscura e icono `on-cat` encima (≥3:1 en ambos temas). El usuario elige uno al crear o editar una categoría; dos categorías pueden compartir color. Son 9 porque es el máximo que sigue distinguiéndose a simple vista (diferencia ΔE2000 ≥ 13 entre cualquier par en ambos temas); con más, los tonos se pisan. Para ampliarla, añade un token `cat-<color>` con valor claro y oscuro que cumpla on-cat ≥3:1 y ΔE2000 ≥ 13 frente a los demás.
- **Sin categoría:** `sin-categoria`, un gris reservado que no está en la paleta. Círculo gris con «?».
- Con daltonismo se parecen algunos pares (naranja/ámbar y rojo/marrón con protanopía; azul/morado y rojo/verde con deuteranopía; naranja/rosa en oscuro con tritanopía). Por eso el color de categoría siempre va con su icono o su nombre.

## Tipografía

Inter (Google Fonts) con pila de sistema de respaldo. Escala: `display` 28, `title` 20, `subtitle` 16, `body` 15, `small` y `label` 13, `overline` 12, y dos estilos de cifra, `amount` 15 y `amount-lg` 34, siempre tabulares.

## Espaciado y forma

Rejilla de 4px: `space-1` 4 · `space-2` 8 · `space-3` 12 · `space-4` 16 · `space-5` 20 · `space-6` 24 · `space-8` 32 · `space-12` 48. Filas de movimiento con `space-3` vertical y `space-4` horizontal; tarjetas con `space-6`. Controles a 44px de alto.

## Iconos

Set **Lucide** (lucide.dev; en la app, `lucide` o `lucide-static`): trazo de 2px, extremos redondeados, 24×24, `stroke="currentColor"`. Dentro del círculo de categoría van a 18–20px en `on-cat`. En la interfaz se usan, entre otros, `upload`, `sun`, `moon`, `monitor`, `log-out`, `ellipsis`, `pencil`, `trash-2`, `plus`, `check`, `x`, `sparkles` (sugerir con IA), `list-filter`, `chart-column`, `tags` e `history`.

**Iconos de categoría.** El usuario elige uno de esta lista corta y ampliable (nombre exacto en Lucide):

| Icono | Uso típico | Icono | Uso típico |
| --- | --- | --- | --- |
| `shopping-cart` | Supermercado | `shirt` | Ropa |
| `utensils` | Restaurantes | `shopping-bag` | Compras |
| `coffee` | Cafeterías | `heart-pulse` | Salud |
| `car` | Coche | `pill` | Farmacia |
| `fuel` | Gasolina | `dumbbell` | Deporte |
| `bus` | Transporte público | `graduation-cap` | Formación |
| `plane` | Viajes | `baby` | Hijos |
| `house` | Hogar, alquiler | `paw-print` | Mascotas |
| `zap` | Luz | `gift` | Regalos |
| `droplet` | Agua | `clapperboard` | Ocio, cine |
| `wifi` | Internet | `gamepad-2` | Juegos |
| `smartphone` | Móvil | `briefcase` | Nómina |
| `receipt` | Recibos | `piggy-bank` | Ahorro |
| `repeat` | Suscripciones | `landmark` | Banco, impuestos |
| `wrench` | Reparaciones | `banknote` | Efectivo |

Para ampliarla, añade nombres de Lucide a la lista del selector de icono (IconPicker). «Sin categoría» no tiene icono elegible: es el círculo `sin-categoria` con el «?» de `circle-help` sin el aro exterior.

## Colores de gráficos

`chart-in` (ingresos, verde azulado) y `chart-out` (gastos, naranja) son la única pareja para series. Está validada para daltonismo frente a `surface` en ambos temas. Los colores `cat-*` solo van en gráficos con el icono y el nombre de la categoría al lado: varios pares de la paleta se parecen con daltonismo (naranja/ámbar, rojo/marrón, azul/morado) y, como el usuario elige el color, dos categorías pueden incluso compartirlo. El gráfico de ingresos y gastos por mes se dibuja con Chart.js (reglas en Charts): una sola escala vertical, leyenda siempre visible arriba, tooltip con ingresos, gastos y ahorro, y la opción «Ver como tabla».

## Pantallas y patrones

- **Navegación (todas las pantallas salvo Login):** en escritorio, barra superior con Movimientos, Resumen, Categorías, Histórico, el control de tema, «Cargar extracto» y Cerrar sesión. En móvil, barra inferior con Movimientos, Resumen, Categorías y Más (hoja con Histórico, tema y Cerrar sesión); «Cargar extracto» es el botón redondo de la cabecera. Importar no es una pantalla: es el Modal de carga.
- **Login:** tarjeta centrada con usuario, contraseña y «Entrar». Credenciales incorrectas: Banner de error encima de los campos y los campos en `g-field--error`.
- **Movimientos (escritorio):** título → SummaryStrip → barra de filtros en una línea (búsqueda, Dropdown de periodo con «Personalizado…», Dropdown de categoría con «Sin categoría», Segmented Todos/Gastos/Ingresos, importe mínimo y máximo) → lista y DetailPanel lado a lado. El recuento y el neto pasan a la cabecera de la lista, junto a «Sugerir para N sin categoría» y «Seleccionar». El panel empieza a la altura de la lista y se queda fijo al hacer scroll.
- **Detalle de un movimiento:** en escritorio, en el panel lateral fijo; en móvil, en una hoja que sube desde abajo (`g-sheet`). Incluye «Sugerir» (IA).
- **Sugerencias con IA:** para un movimiento, desde el panel (la propuesta aparece en el propio panel). Para varios, «Sugerir para N sin categoría» (los sin categoría del filtro actual) o el modo «Seleccionar» de la lista; la revisión va en un Modal (hoja en móvil). Estados de carga (filas esqueleto, Cancelar) y de error (Banner con «Reintentar»).
- **Cargar extracto:** un Modal sobre la página en la que estés (hoja en móvil), en dos pasos: Subir → Listo. Solo el Excel (.xlsx) del banco. El paso Listo y el Banner posterior muestran movimientos nuevos, categorizados automáticamente, duplicados descartados y pendientes ignorados (los que el banco marca como pendientes, sin liquidar, no se importan).
- **Primer uso:** un EmptyState en lugar de la franja, los filtros y la lista.
- **Resumen:** cuatro cifras (ingresos, gastos, ahorro, tasa de ahorro) comparadas con el mes anterior, barras de ingresos y gastos por mes (Chart.js) y gasto por categoría (filas HTML con barra).
- **Categorías:** lista de categorías (icono, nombre, nº de movimientos) con Renombrar/Editar y Borrar; «Nueva categoría» abre un Modal con nombre, ColorPicker e IconPicker. Borrar pide confirmación: sus movimientos quedan sin categoría. Estado vacío cuando aún no hay categorías.
- **Histórico de importaciones:** solo consulta. Tabla con fecha, fichero, periodo, nuevos, categorizados automáticamente, duplicados y pendientes ignorados; en móvil, una tarjeta por importación. Estado vacío.
- **Móvil:** la misma estructura en una columna, con la barra de navegación abajo y etiquetas cortas en los desplegables («Nov 2026»). Los filtros que no caben (categoría, tipo e importe) van en la hoja «Más filtros».

## Componentes

Clases CSS en `components/bundle.css` (prefijo `g-`), sin JavaScript: **Navigation**, **Button**, **Field**, **Checkbox**, **Dropdown**, **Segmented**, **ColorPicker**, **IconPicker**, **Card**, **SummaryStrip**, **CategoryChip**, **MovementList**, **DetailPanel**, **Modal** (con hoja móvil e indicador de pasos), **Banner**, **EmptyState** y **Charts**. Cada uno tiene su guía y su vista previa. La lógica (abrir y cerrar, teclado, foco, tema, Chart.js) la pone el código de la app.

Retirados: `g-badge` (insignia «Nuevo»), `g-bars` y `g-tip` (las barras se dibujan con Chart.js).
