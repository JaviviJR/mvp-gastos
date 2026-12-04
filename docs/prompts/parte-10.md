# Prompts — Parte 10: Totales por mes y categoría

Tres sesiones limpias, en orden. Cada una deja lo necesario en el repo para
que la siguiente no tenga que reconstruir el contexto. No hacer commit entre
sesiones salvo que yo lo diga.

---

## Sesión 1 — API `GET /api/summary`

```
Lee AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 10 — Totales por mes y
categoría". En esta sesión haz SOLO el backend: la API y sus tests. La
pantalla se hará en otra sesión.

Contexto (partes 1–9 hechas), para no explorar de más:
- Todo en Docker: `docker compose exec php ...`.
- Movimientos: backend/src/Entity/Movement.php, MovementRepository.php,
  backend/src/Movement/MovementFilter.php y MovementController.php (mira
  cómo se filtra por usuario y cómo se validan desde/hasta → 422; reutiliza
  ese criterio en lugar de inventar otro).
- Importes en decimal (nunca float). Gasto = importe negativo, ingreso =
  positivo.
- Diseño: docs/design/Gastos — Pantallas/Resumen.dc.html y
  MovilResumen.dc.html, y docs/design/Gastos/components/SummaryStrip/. Míralos
  solo para saber qué datos necesita la pantalla (no la implementes). El
  diseño es una propuesta inicial.

Pasos:
1. Propón el contrato de `GET /api/summary?from&to` (JSON de respuesta,
   formato de los importes, cómo va "sin categoría", meses sin movimientos,
   rango por defecto, errores) y cómo calcularlo (consulta Doctrine/DQL o
   SQL), enlazando la documentación oficial de Doctrine ORM 3.8 para lo que
   uses. Espera mi OK.
2. Implementa con controlador fino y la lógica en un servicio/repositorio.
   Logging según AGENTS.md (las líneas de log no se testean).
3. Tests funcionales: totales correctos con datos conocidos, rango de
   fechas, "sin categoría" como grupo, filtro no válido → 422, aislamiento
   entre usuarios, 401 sin sesión.
4. `docker compose exec php bin/phpunit` en verde.
5. Escribe el contrato final (ejemplo de petición y respuesta) en
   docs/api/summary.md, que es lo que leerá la sesión del frontend.
6. Marca en docs/PLAN-v2.md la casilla de la API (y la de tests solo en lo
   que toca al backend: añade una nota si queda parte para el front).
   Resumen breve con las decisiones tomadas por tu cuenta y detente.
```

---

## Sesión 2 — Pantalla Resumen

```
Lee AGENTS.md, frontend/AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 10".
La API `GET /api/summary` ya está hecha: su contrato está en
docs/api/summary.md (no leas el backend salvo que el contrato no baste). En
esta sesión haz SOLO la pantalla Resumen con sus tests. Los gráficos son la
Parte 11: no los adelantes, pero deja sitio para ellos.

Contexto, para no explorar de más:
- Todo en Docker: `docker compose exec node ...`.
- Cliente HTTP: frontend/src/api/client.ts; sigue el patrón de
  frontend/src/api/movements.ts e imports.ts.
- Vista de referencia con filtro de periodo y URL: MovementsView.vue y
  MovementFilters.vue (reutiliza su selector de periodo si encaja; no lo
  dupliques). Vista sencilla de referencia: HistoryView.vue.
- Rutas en frontend/src/router, navegación en components/AppLayout.vue.
- Diseño: docs/design/Gastos — Pantallas/Resumen.dc.html,
  ResumenOscuro.dc.html y MovilResumen.dc.html; tokens en
  frontend/src/assets/tokens.css. El diseño es una propuesta inicial: si
  algo no encaja con lo que da la API, dímelo.

Pasos:
1. Propón brevemente la estructura (vista, componentes, store o no, filtro
   en la URL) y qué partes del diseño quedan fuera (gráficos → Parte 11).
   Espera mi OK.
2. Implementa: ruta y entrada en la navegación, tablas de totales por mes y
   por categoría (incluido "sin categoría"), filtro de fechas, estados de
   carga, vacío y error.
3. Tests Vitest de la vista/componentes y un e2e
   frontend/e2e/summary.spec.ts con la API simulada (patrón de
   e2e/history.spec.ts).
4. En verde: `docker compose exec node npm run test:unit -- --run`,
   `npm run lint`, `npm run type-check` y `docker compose run --rm
   playwright npx playwright test e2e/summary.spec.ts`.
5. Marca en docs/PLAN-v2.md la casilla de la pantalla. Resumen breve y
   detente.
```

---

## Sesión 3 — Criterio de terminado

```
Lee AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 10". La API
(docs/api/summary.md) y la pantalla Resumen ya están hechas. En esta sesión
NO implementes nada nuevo: solo comprueba el criterio de terminado.

1. Ejecuta todos los tests: `docker compose exec php bin/phpunit`,
   `docker compose exec node npm run test:unit -- --run`, `npm run lint`,
   `npm run type-check` y `docker compose run --rm playwright`.
2. Con datos reales de dev, elige un mes y comprueba que los totales de
   gastos e ingresos del Resumen coinciden con la suma de ese mes filtrada
   en Movimientos (`/api/movements` con from/to y tipo). Compara también con
   una consulta SQL directa en el contenedor postgres. Hazlo también para una
   categoría y para "sin categoría".
3. Revisa que ninguna línea de log nueva en var/log/dev.log contenga datos
   sensibles.
4. Si algo falla, explícame la causa raíz y propón el arreglo antes de
   tocar código.
5. Si todo cuadra, marca las casillas pendientes de la Parte 10 en
   docs/PLAN-v2.md, dame un resumen breve y detente. No hagas commit.
```
