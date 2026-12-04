# Banner

Aviso en línea, dentro de la página: `g-banner` (éxito o información, sobre `primary-soft`) y `g-banner--error` (borde `expense`).

- **El de importación** aparece solo justo después de una carga, nunca de forma permanente. Resume: movimientos nuevos, categorizados automáticamente, duplicados descartados y pendientes ignorados («Has importado 16 movimientos nuevos de extracto_noviembre.xlsx: 13 categorizados automáticamente, 3 duplicados descartados y 2 pendientes ignorados»). Lleva «Revisar» si quedan movimientos sin categoría, y se puede cerrar.
- **El de error** explica qué ha pasado y cómo arreglarlo, en dos líneas («No hemos podido leer «movimientos.pdf»» / «Sube el Excel (.xlsx) que descargas desde la web de tu banco.»). También se usa para las credenciales incorrectas del Login y para el fallo de las sugerencias con IA (con «Reintentar»).
- `role="status"` para el aviso informativo y `role="alert"` para el error.
