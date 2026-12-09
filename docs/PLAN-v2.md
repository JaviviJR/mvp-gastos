# PLAN v2 - MVP Gastos

Hacer una parte cada vez, marcar las casillas y detenerse para revisión (ver [AGENTS.md](../AGENTS.md)).
Requisitos: [PRD.md](PRD.md). Sustituye a [PLAN.md](PLAN.md) a partir de la parte 3.

**Enfoque:** cada parte se hace de punta a punta (API + pantalla + tests) y deja algo usable. Las funcionalidades se añaden de menos a más. El diseño de `docs/design/` se aplica a cada pantalla cuando le toca, y puede ajustarse al caso de uso.

---

## Parte 1 — Esqueleto de punta a punta

**Objetivo:** que `docker compose up` levante nginx, PHP/Symfony, Vue/Vite y PostgreSQL, y que el frontend muestre un dato que devuelve la API.

- [x] `compose.yaml` con servicios `nginx` (1.30 stable), `php` (8.5-fpm), `node` (26 LTS, Vite dev server) y `postgres` (`postgres:18-bookworm`, igual que producción; solo dev, volumen persistente)
- [x] Proyecto Symfony 8.1 en `backend/` (skeleton + ORM pack + PHPUnit)
- [x] Proyecto Vue 3.5 + Vite 8 en `frontend/` con Vitest 5
- [x] Nginx en :8080: `/` → frontend, `/api` → Symfony
- [x] Endpoint `GET /api/health` que devuelve `{"status":"ok","db":true}` comprobando la conexión a PostgreSQL
- [x] Página Vue "Hola MVP Gastos" que llama a `/api/health` y muestra el estado
- [x] Test PHPUnit funcional de `/api/health` y test Vitest del componente
- [x] `.env.example` con las variables necesarias (sin valores secretos); `.gitignore` actualizado

**Terminado cuando:**
- `docker compose up -d --build` arranca los 4 servicios sin errores (`docker compose ps` todos `running`).
- En http://localhost:8080 se ve "Hola MVP Gastos" y "API: ok · BD: ok".
- `docker compose exec php bin/phpunit` y `docker compose exec node npm run test:unit -- --run` pasan en verde.

---

## Parte 2 — Modelo de datos

**Objetivo:** tener todas las entidades del PRD en Doctrine con su migración y restricciones.

- [x] Entidades `User`, `Account`, `Import`, `Movement`, `Category` según el PRD
- [x] `Movement.categorySource` como enum: `manual`, `ai`, `auto_import`
- [x] Restricciones únicas: `Category(user, name)`; `Movement(account, fechaContable, fechaValor, descripcion, importe, saldo)` para duplicados
- [x] Importes y saldos como decimal (nunca float)
- [x] `Account` relacionada con `User` como 1:N en BD (el MVP usa una sola)
- [x] Migración Doctrine generada y aplicada
- [x] Comando `app:user:create <usuario>` que pide la contraseña y la guarda cifrada
- [x] Tests: el comando crea el usuario; insertar un movimiento duplicado lanza violación de unicidad; nombre de categoría repetido por usuario falla

**Terminado cuando:**
- `doctrine:migrations:migrate` aplica sin errores y `doctrine:schema:validate` dice "OK" en mapping y base de datos.
- `bin/console app:user:create javivi` crea el usuario y se ve en la tabla con la contraseña cifrada.
- `bin/phpunit` pasa en verde.

---

## Parte 3 — Logging en el backend

**Objetivo:** que el backend registre lo que pasa con niveles DEBUG, INFO, WARNING, ERROR y CRITICAL, siguiendo las normas de logging de [AGENTS.md](../AGENTS.md).

- [x] Instalar `symfony/monolog-bundle` y configurarlo según su documentación oficial para la versión instalada
- [x] Dev: nivel DEBUG en `var/log/dev.log`
- [x] Prod: nivel INFO hacia `php://stderr` (visible con `docker compose logs php`)
- [x] Test: los logs no ensucian la salida de PHPUnit
- [x] Añadir logs al código existente: `/api/health` (CRITICAL si no hay conexión con la BD) y `app:user:create` (INFO usuario creado, WARNING usuario ya existente)
- [x] ~~Tests: `app:user:create` registra la línea INFO; `/api/health` sin BD registra CRITICAL (con un logger de test)~~ Descartado: las líneas de log no se testean

**Terminado cuando:**
- En dev, al llamar a `/api/health` y crear un usuario aparecen las líneas en `var/log/dev.log` con su nivel.
- Ninguna línea contiene contraseñas, claves ni IBAN completos.
- Tests en verde.

---

## Parte 4 — Acceso

**Objetivo:** que solo un usuario autenticado entre en la app y en la API, con el layout base ya montado.

- [x] Revisar `docs/design/` (layout general y pantalla de login)
- [x] Estilos base (colores, tipografía, espaciado) extraídos del diseño
- [x] Vue Router con rutas Login e Inicio (página vacía de momento)
- [x] Layout con navegación (solo con las secciones que existan) y botón "Cerrar sesión"
- [x] Cliente HTTP único (`api.js`) para llamar a `/api`; ante un 401 redirige al login
- [x] `json_login` en `POST /api/login`, `POST /api/logout`, `GET /api/me`
- [x] Todo `/api/*` (salvo login y health) exige sesión → 401 si no
- [x] Pantalla Login conectada; sin sesión, cualquier ruta redirige al login
- [x] Tests backend: login correcto e incorrecto, `/api/me` con y sin sesión, logout invalida la sesión
- [x] Tests Vitest: Login envía las credenciales; sin sesión el router redirige al login

**Terminado cuando:**
- Con un usuario creado por consola, en el navegador se entra, se recarga la página sin perder la sesión y al cerrar sesión se vuelve al login.
- Sin sesión, `curl http://localhost:8080/api/me` devuelve 401.
- Tests en verde.

---

## Parte 4b — Tests e2e con Playwright

**Objetivo:** probar los flujos del front en un navegador real, sin depender del backend: cada test simula la API que necesita.

- [x] Servicio `playwright` en `compose.yaml` (perfil `e2e`) con la imagen oficial `mcr.microsoft.com/playwright`, con el tag igual a la versión de `@playwright/test` del `package-lock.json` y con UID 1000
- [x] `playwright.config.ts`: Vite propio con `webServer`, solo Firefox, headless, traza al fallar e informe HTML sin abrirlo
- [x] `e2e/auth.spec.ts` en lugar del ejemplo de la plantilla, con la API simulada (`page.route`): sin sesión redirige al login, login correcto, credenciales incorrectas, fallo del servidor, recarga con sesión y logout
- [x] El Vite de dev no recarga la app cuando se escribe `playwright-report/`
- [x] `tsconfig` de Node alineado con Node 26
- [x] Comandos en AGENTS.md y cómo actualizar la imagen en docs/UPGRADE.md

**Terminado cuando:**
- `docker compose up -d` no arranca el servicio `playwright`.
- `docker compose run --rm playwright` pasa en verde sin backend ni BD, y el informe se puede ver en el navegador.
- `npm run lint` y `npm run type-check` pasan.

---

## Parte 5 — Importar el Excel (básico)

**Objetivo:** subir el Excel del banco y guardar sus movimientos, sin categorización automática.

- [x] ~~Pedir al propietario un Excel de ejemplo (anonimizado) y guardarlo como fixture de test~~ Con el ejemplo del propietario como modelo, fixtures propios con datos inventados en `backend/tests/fixtures/`
- [x] Servicio lector: IBAN de la celda A1 y tabla (fecha contable, fecha valor, descripción, importe, saldo, divisa); ignora los pendientes y los cuenta
- [x] La primera importación crea la `Account` con el IBAN; las siguientes rechazan un IBAN distinto con un mensaje
- [x] Descarta duplicados (criterio del PRD) aunque los periodos se solapen
- [x] Guarda la `Import` con periodo y contadores (autocategorizados = 0 de momento)
- [x] API `POST /api/imports` (multipart) que devuelve el resumen: nuevos, duplicados, pendientes ignorados
- [x] Pantalla Importar según el diseño, conectada, mostrando el resumen o el error (el diseño la define como modal «Cargar extracto», no como página)
- [x] Tests con el fixture: lectura correcta, IBAN distinto rechazado, reimportar el mismo fichero → 0 nuevos y N duplicados, pendientes ignorados, fichero no válido → error claro

**Terminado cuando:**
- Al subir el Excel real en el navegador aparece el resumen con números que cuadran con el fichero.
- Subirlo por segunda vez muestra 0 nuevos y todos duplicados.
- Tests en verde.

---

## Parte 6 — Ver movimientos

**Objetivo:** ver los movimientos importados en una tabla. Con esta parte la app ya es usable.

- [x] API `GET /api/movements` paginada, ordenada por fecha contable descendente, solo de las cuentas del usuario
- [x] Pantalla Movimientos según el diseño: fecha contable, fecha valor, descripción, importe, saldo, categoría (vacía de momento); paginación (lista agrupada por día del diseño: la fecha contable va en la cabecera del día y la fecha valor bajo la descripción, opción A de `docs/examples/fecha-valor.html`; Anterior/Siguiente con 50 por página y la página en la URL)
- [x] Movimientos como página de inicio tras el login
- [x] Tests: paginación y orden; un usuario no ve movimientos de otro

**Terminado cuando:**
- Tras importar, en el navegador se ven los movimientos del fichero y se puede pasar de página.
- Tests en verde.

---

## Parte 7 — Categorías y categorizar a mano

**Objetivo:** gestionar las categorías propias (nombre, color e icono) y asignarlas a los movimientos desde el panel de detalle, propagándolas por descripción si el usuario quiere.

- [x] API: `GET/POST /api/categories`, `PATCH/DELETE /api/categories/{id}`; cada categoría con nombre, color (paleta `cat-*` del diseño) e icono (lista corta de Lucide del diseño)
- [x] Nombre único por usuario (error claro si se repite)
- [x] Al borrar una categoría, sus movimientos quedan sin categoría (y sin origen)
- [x] Pantalla Categorías según el diseño: crear y editar (nombre, color e icono) y borrar con confirmación
- [x] API `PATCH /api/movements/{id}/category` (origen `manual`; permite quitar la categoría)
- [x] Propagación opcional (`applyToSame`, por defecto sí) a los demás movimientos del usuario con descripción idéntica; la respuesta indica cuántos se actualizaron
- [x] Panel de detalle en Movimientos según el diseño (DetailPanel): al elegir una fila muestra sus datos, el desplegable de categoría y la casilla «Aplicar también a N movimientos con la misma descripción» (marcada por defecto); al guardar muestra "N movimientos actualizados". La hoja móvil, la nota y «Sugerir» quedan para más adelante
- [x] Tests: CRUD de categorías, nombre duplicado → 422, borrar deja movimientos sin categoría, asignar, cambiar, quitar, propagación con y sin la casilla, aislamiento entre usuarios (404 al tocar datos de otro)

**Terminado cuando:**
- En el navegador se crea, edita y borra una categoría y la lista se actualiza.
- Categorizar un movimiento con la casilla marcada actualiza también las demás filas con la misma descripción y se muestra "N movimientos actualizados"; con la casilla desmarcada solo cambia ese movimiento.
- Tests en verde.

---

## Parte 8 — Filtros de movimientos

**Objetivo:** encontrar rápidamente movimientos concretos.

- [x] `GET /api/movements` acepta filtros: desde/hasta, texto en la descripción, importe mín/máx, categoría (incluido "sin categoría") (como en el diseño, también tipo Todos/Gastos/Ingresos, y el importe mín/máx se compara sin signo; un filtro no válido → 422)
- [x] Barra de filtros en Movimientos según el diseño; los filtros se reflejan en la URL (periodo por defecto «Todas las fechas», con los últimos 12 meses y rango personalizado; texto e importes se aplican con Intro o al salir del campo; la hoja móvil «Más filtros» queda para más adelante)
- [x] Tests: cada filtro por separado y combinados; "sin categoría"; aislamiento entre usuarios

**Terminado cuando:**
- En el navegador, filtrar por "sin categoría" y por un texto muestra solo los movimientos esperados.
- Tests en verde.

---

## Parte 9 — Autocategorización al importar e histórico

**Objetivo:** que las nuevas importaciones reutilicen las categorías ya asignadas, y poder consultar las importaciones realizadas.

- [x] Al importar, cada movimiento nuevo con descripción idéntica a uno ya categorizado recibe su categoría (la del más reciente), origen `auto_import`
- [x] El resumen de importación y la `Import` incluyen los categorizados automáticamente
- [x] API `GET /api/imports` (solo del usuario, más reciente primero)
- [x] Pantalla Histórico según el diseño: fecha, fichero, periodo, nuevos, autocategorizados, duplicados (sin la columna «Pendientes ignorados» del diseño, porque la `Import` no guarda ese contador; la tarjeta móvil queda para más adelante)
- [x] Tests: la autocategorización usa la categoría del más reciente; no usa movimientos de otro usuario; el histórico lista solo las importaciones del usuario

**Terminado cuando:**
- Tras categorizar movimientos e importar un fichero nuevo con descripciones repetidas, el resumen muestra autocategorizados > 0.
- En el Histórico se ven las importaciones con sus contadores.
- Tests en verde.

---

## Parte 10 — Totales por mes y categoría

**Objetivo:** ver los gastos e ingresos totales por mes y por categoría.

- [x] API `GET /api/summary?from&to` con totales de gastos e ingresos por mes y por categoría (contrato en [docs/api/summary.md](api/summary.md))
- [x] Pantalla Resumen según el diseño: tablas de totales con filtro de fechas
- [x] Tests: totales correctos con datos conocidos, rango de fechas, "sin categoría" como grupo, aislamiento entre usuarios
  - Nota: backend en `backend/tests/Controller/SummaryControllerTest.php`; pantalla en `frontend/src/views/__tests__/SummaryView.spec.ts` y `frontend/e2e/summary.spec.ts`

**Terminado cuando:**
- En el navegador, los totales de un mes coinciden con la suma de ese mes filtrada en Movimientos.
- Tests en verde.

---

## Parte 11 — Gráficos y Resumen por mes

**Objetivo:** que Resumen muestre un mes (por defecto, el último con movimientos) en las cifras y en el gasto por categoría, y que el gráfico de ingresos y gastos muestre siempre los últimos 12 meses.

- [x] Gráfico de barras de ingresos y gastos por mes (Chart.js), con la tabla como alternativa («Ver como tabla / Ver gráfico»)
- [x] Selector de Resumen solo con los últimos 12 meses, sin «Todas las fechas» ni rango personalizado. Movimientos mantiene su selector como está
- [x] Por defecto, el último mes con movimientos; el mes elegido se guarda en la vista, sin URL
- [x] Las cifras y «Por categoría» siguen al mes elegido. El gráfico y la tabla de meses muestran siempre los últimos 12 meses (no cambian con el selector), con el mes elegido resaltado; pulsar un mes lo elige
- [x] Gráfico de gasto por categoría (barras HTML, sin donut: ver el diseño)
- [x] Usan los datos de `/api/summary` (sin cambios en el backend)
- [x] Tests Vitest: los gráficos reciben los datos esperados

**Terminado cuando:**
- Al abrir Resumen se ve el último mes con movimientos.
- Al cambiar de mes cambian las cifras y el gasto por categoría, pero no el gráfico de 12 meses; al pulsar un mes en el gráfico, se elige ese mes.
- Movimientos sigue ofreciendo «Todas las fechas» y el rango personalizado.
- Tests en verde.

---

## Parte 12 — Sugerencias de categoría con IA

**Objetivo:** pedir a la IA una categoría para uno o varios movimientos y que el usuario la confirme.

- [ ] Servicio cliente de Ollama (`OLLAMA_URL` y `OLLAMA_MODEL` en `backend/.env`, modelo inicial `qwen3.5:4b`), detrás de una interfaz para poder simularlo en tests. Consultar la documentación de la API de Ollama para la versión instalada
- [ ] Solo envía descripciones y nombres de categorías (nunca importes, saldos, IBAN ni datos del usuario)
- [ ] API `POST /api/movements/suggestions` (uno o una selección) → propuesta por movimiento: categoría existente o nueva
- [ ] Al confirmar: crea la categoría si es nueva, guarda con origen `ai` y propaga como en la parte 7
- [ ] UI: botón por fila y para la selección; el usuario acepta o cambia cada sugerencia
- [ ] Tests con la IA simulada: el payload enviado no contiene importes ni IBAN; propuesta nueva frente a existente; error de la IA → mensaje claro
- [ ] Probar con `qwen3.5:4b` sobre movimientos reales y valorar si la calidad basta o hay que cambiar de modelo

**Terminado cuando:**
- En el navegador, pedir sugerencias para 3 movimientos muestra 3 propuestas y al aceptarlas quedan categorizados.
- Tests en verde.

---

## Parte 13 — Despliegue en producción (red local)

**Objetivo:** ejecutar la app en el servidor local contra el PostgreSQL existente.

- [ ] Pedir al propietario host, puerto, base de datos, usuario y contraseña de PostgreSQL
- [ ] `compose.prod.yaml`: sin servicio postgres, frontend compilado servido por nginx, Symfony en `prod`
- [ ] `.env.prod.local` (no versionado) con `DATABASE_URL`, `APP_SECRET`, `OLLAMA_URL` y `OLLAMA_MODEL`
- [ ] Migraciones aplicadas en la BD de producción y usuario creado con `app:user:create`
- [ ] Documentar en AGENTS.md cómo desplegar y actualizar producción (build, migraciones)

**Terminado cuando:**
- Desde otro equipo de la red local se abre la app, se inicia sesión, se importa un Excel y se ven los movimientos, el resumen y los gráficos.
- `/api/health` en producción devuelve `db: true`.
