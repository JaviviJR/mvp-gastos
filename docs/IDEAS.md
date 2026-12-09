# Ideas para más adelante

Ideas fuera del plan actual. No se implementan hasta pasarlas a [PLAN-v2.md](PLAN-v2.md) como una parte nueva.

- Hoja móvil para el panel de detalle de Movimientos (DetailPanel): en vez de que el panel caiga en el flujo debajo de toda la lista en pantallas estrechas, abrirlo como una hoja (bottom sheet) sobre la lista, según el diseño. Mencionado en el criterio de Parte 7 de PLAN-v2.md como pendiente, junto con la nota y «Sugerir».
- Hoja «Más filtros» en Movimientos para móvil: según el diseño (`MovilFiltros.dc.html`), en pantallas estrechas solo se ven la búsqueda y el periodo, y la categoría, el tipo y el importe van en una hoja con etiquetas visibles. De momento la barra de filtros (Parte 8) se reparte en varias líneas.
- Variación frente al mes anterior en Resumen: mostrar, en las cifras y en cada categoría, cuánto ha cambiado respecto al periodo anterior, como hace el diseño (`Resumen.dc.html`). La calcula el backend y viene en cada respuesta; el front solo la pinta.
