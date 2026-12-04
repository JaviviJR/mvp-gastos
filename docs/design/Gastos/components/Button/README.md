# Button

Botón con esquinas redondeadas en cuatro variantes: principal, secundario, fantasma e icono.

- `g-btn g-btn--primary`: la acción principal de la pantalla (Cargar extracto, Guardar). Una por vista.
- `g-btn g-btn--secondary`: acciones de apoyo (Cancelar, Cerrar). Fondo `surface`, borde `border-strong`.
- `g-btn g-btn--ghost`: acciones de baja prioridad dentro de tarjetas (Ver como tabla, Limpiar filtros). Texto `primary`.
- `g-btn--sm`: 36px de alto, para barras de filtros y cabeceras de tarjeta. Por defecto 44px (objetivo táctil).
- `g-btn--icon`: circular, 44×44; pon siempre `aria-label`.

Radio `radius-md` (12px), padding horizontal `space-5`, texto `body-strong`. Foco: contorno de 2px en `focus` con 2px de separación. Deshabilitado: atributo `disabled` (opacidad 45 %).

Lo que aporta quien lo usa: el texto, el icono de Lucide opcional (18px, `stroke="currentColor"`) y el manejador del clic. Los estilos están en `components/bundle.css`.
