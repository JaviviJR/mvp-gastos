# Navigation

La navegación principal, en todas las pantallas salvo Login: barra superior en escritorio (`g-nav`) y barra inferior en móvil (`g-tabbar`) con una hoja «Más».

**Escritorio** — `header.g-nav` › `div.g-nav__in`:
1. Marca `a.g-nav__brand` (cuadrado `g-nav__mark` + «Gastos»), que lleva a Movimientos.
2. `nav.g-nav__links` (`aria-label="Principal"`) con `a.g-nav__link`: Movimientos, Resumen, Categorías, Histórico. La pantalla actual lleva `aria-current="page"` (`primary-soft`, negrita).
3. `div.g-nav__tools`, a la derecha: control de tema (`g-seg g-seg--icons`, `aria-label="Tema"`, Claro / Oscuro / Sistema), «Cargar extracto» (`g-btn--primary`) y Cerrar sesión (`g-btn--icon` con `log-out` y `aria-label="Cerrar sesión"`).

**Móvil** — la cabecera de cada pantalla lleva el título y el botón redondo «Cargar extracto» (`upload`). Abajo, `nav.g-tabbar` con cuatro `a.g-tab` (icono de 22px + etiqueta de 12px): Movimientos (`arrow-left-right`), Resumen (`chart-column`), Categorías (`tags`) y Más (`ellipsis`, es un `button` con `aria-expanded`). «Más» abre una `g-sheet` con `ul.g-menu`: Histórico (`history`), el tema (`g-seg g-seg--full`) y Cerrar sesión (`log-out`).

Por qué así: en el móvil caben cuatro destinos cómodos de 48px; Histórico es de consulta ocasional y el tema y cerrar sesión se usan poco, así que van en «Más». «Cargar extracto» no es una pantalla, sino el Modal de carga, por eso es un botón y no una pestaña.

El tema: Claro pone `data-theme="light"` en `<html>`, Oscuro `data-theme="dark"` y Sistema quita el atributo (sigue a `prefers-color-scheme`). Quien lo use guarda la elección (por ejemplo en `localStorage`) y repinta los gráficos de Chart.js al cambiar.
