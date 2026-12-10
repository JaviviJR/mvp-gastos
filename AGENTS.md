# AGENTS.md

App web personal para importar extractos bancarios (Excel), categorizarlos y ver gastos por mes y categoría. Requisitos: [docs/PRD.md](docs/PRD.md).

## Stack (versiones verificadas 2026-11-25; la exacta queda fijada en composer.lock / package-lock.json)

- Backend: PHP 8.5 (php-fpm) + Symfony 8.1, Doctrine ORM 3.8 + Migrations, Monolog 3 (MonologBundle 4.1), Serializer, PhpSpreadsheet 5.x, PHPUnit 13
- Frontend: Node 26 LTS, TypeScript, Vue 3.5 + Vite 8 + Vue Router 5 + Pinia 4, Lucide (`@lucide/vue` 1.x), Chart.js 4.6 + vue-chartjs 5.3, Vitest 5, ESLint + Oxlint + Prettier, Playwright 1.65 (e2e, solo Firefox, en el servicio `playwright` con la imagen oficial). Normas propias en [frontend/AGENTS.md](frontend/AGENTS.md)
- Base de datos: PostgreSQL 18 (imagen `postgres:18-bookworm`, igual que producción; `serverVersion=18` en `DATABASE_URL`). En dev, contenedor propio; en producción, el PostgreSQL ya existente en la red local con un usuario propio (pedir credenciales al propietario cuando haga falta; nunca inventarlas ni commitearlas)
- Infra: Docker Compose (nginx 1.30 stable + php + node/vite + postgres en dev). Nginx sirve el frontend y pasa `/api` al backend en el mismo dominio
- Auth: `json_login` de Symfony con cookie de sesión (sin JWT ni CORS)
- IA: Ollama en la red local (modelo inicial `qwen3.5:4b`, a revisar) mediante Symfony AI 0.15 (`symfony/ai-bundle` + `symfony/ai-ollama-platform`, fijado en `^0.15`; ver docs/UPGRADE.md). `OLLAMA_URL` (con la IP del servidor Ollama), `OLLAMA_MODEL` y `OLLAMA_TIMEOUT` (segundos, 300 por defecto) en `backend/.env`; la IP real, en `backend/.env.local`. Solo se le envían descripciones y nombres de categorías. En test, la IA está simulada (`tests/Support/FakeAiPlatform.php`)
- Cómo actualizar versiones: [docs/UPGRADE.md](docs/UPGRADE.md)

## Comandos

- Arrancar (dev): `docker compose up -d --build` → http://localhost:8080
- Dependencias backend (tras clonar o si cambia composer.lock): `docker compose exec php composer install`
- Parar: `docker compose down`
- Tests backend: `docker compose exec php bin/phpunit`
- Estilo backend (php-cs-fixer, reglas en backend/.php-cs-fixer.dist.php): `docker compose exec php vendor/bin/php-cs-fixer fix` (`--dry-run --diff` para solo ver los cambios)
- Tests frontend: `docker compose exec node npm run test:unit -- --run` (sin `--run` se queda vigilando cambios)
- Tests e2e: `docker compose run --rm playwright` (arranca su propio Vite y simula la API; no necesita backend ni BD). Uno solo: `docker compose run --rm playwright npx playwright test e2e/auth.spec.ts`. Informe: `docker compose run --rm -p 9323:9323 playwright npx playwright show-report --host 0.0.0.0` → http://localhost:9323
- Migraciones: `docker compose exec php bin/console doctrine:migrations:migrate -n`
- Probar la IA con movimientos reales (solo lee): `docker compose exec php bin/console app:suggest-categories <usuario> [--limit=10]`
- Producción: `docker compose -f compose.yaml -f compose.prod.yaml up -d` (sin postgres; `DATABASE_URL` en `.env.prod.local`)

## Normas de código

- Simple y legible. Sin sobreingeniería: nada de capas, abstracciones o dependencias "por si acaso".
- Ante un error, buscar y entender la causa raíz antes de tocar código. Nada de parches a ciegas.
- SOLID con sentido común: controladores finos, lógica en servicios pequeños con una responsabilidad.
- Buenas prácticas: nombres claros, funciones cortas, tipos declarados en parámetros, propiedades y retornos, sin código muerto.
- Cada dato se filtra siempre por el usuario autenticado. Nunca exponer datos de otro usuario.
- Toda lógica de negocio nueva lleva su test.
- Librerías de terceros (front y back): leer el código de la librería ayuda a entenderla, pero no basta para diseñar la solución. Hay que consultar también su documentación oficial para la versión instalada (ver composer.lock / package-lock.json), y la solución debe usar la librería como indica esa documentación. Si la documentación no cubre el caso, no existe o contradice el código, decirlo explícitamente y explicar en qué se basa la solución antes de implementarla.
- Soluciones inferidas unicamente leyendo el codigo, sin documentar, necesitan aprobacion expresa.

## Logging (backend)

Con Monolog, inyectando `Psr\Log\LoggerInterface`. Mensaje corto en inglés y los datos en el contexto (`['userId' => 1, 'new' => 12]`), no concatenados.

- **DEBUG**: detalle útil para depurar en dev (pasos internos, contadores intermedios, filas leídas del Excel).
- **INFO**: hechos de negocio normales (login correcto, logout, importación terminada con sus contadores, categoría creada/renombrada/borrada, categorización y movimientos propagados, usuario creado).
- **WARNING**: situaciones anómalas previstas que la app gestiona (login fallido, IBAN que no coincide, fichero no válido, acceso a un recurso de otro usuario, validación rechazada).
- **ERROR**: fallos inesperados que hacen fallar una petición pero la app sigue funcionando (error o respuesta inválida de la IA, excepción no controlada).
- **CRITICAL**: la app no puede funcionar (sin conexión a la BD, falta configuración obligatoria como `APP_SECRET` o `OLLAMA_URL`).
- Nunca registrar contraseñas, cookies de sesión, secretos ni el IBAN completo (como mucho los 4 últimos dígitos). De los movimientos, solo ids y contadores; las descripciones e importes, como mucho en DEBUG.

## Flujo de trabajo

1. Leer [docs/PLAN-v2.md](docs/PLAN-v2.md) y hacer SOLO la parte indicada.
2. Marcar `[x]` las casillas completadas en docs/PLAN-v2.md.
3. Comprobar el criterio de terminado de la parte.
4. Detenerse al terminar y esperar revisión antes de seguir.

Ideas para más adelante, fuera del plan actual: [docs/IDEAS.md](docs/IDEAS.md). Tenerlas en cuenta al diseñar, pero no implementarlas sin pasarlas antes al plan.

## Diseño

La referencia visual está en docs/design/.
