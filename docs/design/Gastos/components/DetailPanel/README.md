# DetailPanel

Columna fija a la derecha de la lista de movimientos en escritorio: `g-layout` › `g-layout__main` + `g-panel`. Empieza a la misma altura que la lista y se queda fija al hacer scroll (`position: sticky`).

- **Sin selección:** resumen del periodo (gasto por categoría en porcentaje) y, si los hay, el aviso «N movimientos sin categoría · Revisar», con el botón «Sugerir para N» (IA).
- **Con selección:** la fila se marca con `is-sel`. El panel muestra el concepto, la fecha, el importe en `amount-lg`, la categoría (Dropdown grande con el círculo del color y el icono que eligió el usuario) con el botón «Sugerir» al lado, la casilla «Aplicar también a N movimientos con la misma descripción» (Checkbox, marcada por defecto), una nota y los datos del banco (`g-kv`). Botones Cerrar y Guardar. Al guardar se queda abierto con el cambio aplicado.
- **Sugerencia (IA):** al pulsar «Sugerir», bajo el Dropdown aparece una tarjeta `g-suggest`: mientras carga, una línea esqueleto y «Buscando categoría…»; luego, la categoría propuesta (con «Nueva» si no existe) y los botones Cambiar y Aceptar. Aceptar pone la propuesta en el Dropdown (y crea la categoría si es nueva); no se guarda hasta pulsar Guardar. Si falla, «No hemos podido sugerir una categoría» con «Reintentar».
- **Por debajo de 1.100 px** el panel pasa debajo de la lista.
- **En móvil** el mismo contenido va en una hoja (`g-sheet`, ver Modal).
