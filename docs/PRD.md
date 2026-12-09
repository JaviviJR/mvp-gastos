# PRD - MVP Gastos

## Objetivo

Tener una aplicación web para cargar los extractos de movimientos bancarios que se descargan en Excel desde la web del banco y consultarlos de forma cómoda. La aplicación debe permitir:

- Saber en qué se gasta el dinero cada mes y por categoría.
- Encontrar rápidamente un movimiento concreto.
- Tener controlados gastos como las suscripciones.

Hoy esa información solo está disponible en la web del banco o en el Excel descargado, sin categorías ni totales.

## Usuario

- Uso personal. Al principio habrá un único usuario (el propietario), pero la aplicación debe admitir varios.
- Cada usuario ve y gestiona únicamente sus propios datos: movimientos, categorías e importaciones.
- Los usuarios se crean manualmente fuera de la web. No hay registro público.

## Funcionalidades del MVP

1. **Importar el Excel del banco.**
   - Se sube el fichero exportado por el banco y la app lee la tabla de movimientos: fecha contable, fecha valor, descripción, importe, saldo y divisa. El IBAN se toma de la cabecera del fichero (celda A1).
   - Si el IBAN del fichero no coincide con el de la cuenta del usuario, la importación se rechaza con un mensaje.
   - Los movimientos pendientes se ignoran.
   - Los duplicados se detectan y descartan automáticamente, aunque los periodos importados se solapen.
   - Cada movimiento nuevo cuya descripción coincida exactamente con la de un movimiento ya categorizado recibe automáticamente esa categoría. Si hay varias, se usa la del más reciente.
   - Al terminar se muestra un resumen: movimientos nuevos, categorizados automáticamente, duplicados descartados y pendientes ignorados.
2. **Listar y filtrar movimientos** por rango de fechas, texto de la descripción, importe y categoría (incluido "sin categoría").
3. **Categorizar a mano.**
   - Se asigna o cambia la categoría de un movimiento.
   - Por defecto, la misma categoría se aplica a los demás movimientos del usuario cuya descripción coincida exactamente. El usuario puede elegir aplicarla solo a ese movimiento.
4. **Pedir sugerencias de categoría a la IA.**
   - A la IA se le envía solo la descripción del movimiento y la lista de categorías existentes del usuario.
   - La IA propone una categoría existente o una nueva.
   - El usuario confirma o cambia la sugerencia antes de guardarla.
5. **Ver totales** de gastos e ingresos por mes y por categoría.
6. **Ver gráficos** de gasto por mes y por categoría.

Además, como soporte de lo anterior:

- Inicio y cierre de sesión.
- Gestión de categorías.
- Consulta del histórico de importaciones.

## Fuera del MVP

- Registro de usuarios desde la web.
- Varias cuentas o varios bancos por usuario. El modelo de datos debe permitirlo en el futuro.
- Otros formatos de fichero o de banco distintos del actual.
- Detección de cargos recurrentes o suscripciones.
- Agrupar descripciones parecidas pero no idénticas (por ejemplo, "WWW.AMAZON*ZH1TL9DL5" y "WWW.AMAZON*AI6R26AL5") para categorizarlas juntas.
- Deshacer o borrar una importación.
- Categorización automática por la IA sin confirmación del usuario.
- Presupuestos, alertas y exportación de datos.
- Acceso desde fuera de la red local y aplicación móvil.

## Pantallas y flujos

**Pantallas**

1. **Login**: usuario y contraseña.
2. **Importar**: subir el fichero y ver el resumen del resultado.
3. **Movimientos**: tabla con filtros. Desde aquí se asigna la categoría a mano y se piden sugerencias a la IA (de un movimiento o de una selección), que el usuario acepta o modifica.
4. **Resumen**: totales y gasto por categoría de un mes (por defecto, el último con movimientos) y gráfico de ingresos y gastos de los últimos 12 meses.
5. **Categorías**: crear, editar (nombre, color e icono) y borrar. Al borrar una categoría, sus movimientos quedan sin categoría.
6. **Histórico de importaciones**: listado de solo consulta con fecha de importación, nombre del fichero, periodo cubierto, número de movimientos nuevos, categorizados automáticamente y duplicados.

**Flujo principal**

1. El usuario inicia sesión.
2. Descarga el Excel desde la web del banco y lo sube en "Importar".
3. Revisa el resumen: nuevos, categorizados automáticamente, duplicados y pendientes ignorados.
4. Va a "Movimientos", filtra los que no tienen categoría y los categoriza, a mano o aceptando las sugerencias de la IA. Las categorías manuales se propagan, por defecto, a los movimientos con la misma descripción.
5. Consulta "Resumen" para ver en qué gasta por mes y por categoría.

## Entidades de datos

- **Usuario**: identificador, nombre de usuario, contraseña cifrada.
- **Cuenta**: usuario propietario, IBAN, divisa. En el MVP hay una por usuario y se crea a partir del IBAN de la cabecera del primer fichero importado.
- **Importación**: cuenta, fecha y hora, nombre del fichero, periodo cubierto (desde y hasta), número de movimientos nuevos, número de categorizados automáticamente, número de duplicados descartados.
- **Movimiento**:
  - Datos del fichero: cuenta, importación de origen, fecha contable, fecha valor, descripción, importe (negativo si es gasto), saldo tras el movimiento y divisa.
  - Categorización: categoría (opcional) y origen de la categoría (manual, IA confirmada o automática al importar).
  - Criterio de duplicado: dentro de una cuenta, coinciden fecha contable, fecha valor, descripción, importe y saldo.
- **Categoría**: usuario propietario, nombre (único por usuario), color (de una paleta fija) e icono (de una lista corta).

## Limitaciones

- Se despliega en un servidor de la red local del usuario. No es accesible desde Internet.
- Arquitectura separada: frontend en Vue.js y backend en PHP/Symfony, comunicados mediante una API.
- Acceso con usuario y contraseña. Los datos de cada usuario están aislados.
- Solo se soporta el formato de Excel actual del banco del usuario y una única cuenta por usuario.
- La IA es un servidor Ollama en la red local, con un modelo pequeño (inicialmente `qwen3.5:4b`). Solo recibe descripciones de movimientos y nombres de categorías, nunca importes, saldos, IBAN ni datos del usuario. No requiere Internet ni clave de API.
- El proyecto es independiente: no reutiliza nada de fuera de la carpeta `mvp-gastos`.
