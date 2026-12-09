# Cómo actualizar versiones

Regla general: una actualización por rama (`upgrade/<qué>-<versión>`), con los tests en verde antes y después.
Al terminar, actualizar la versión en [AGENTS.md](../AGENTS.md).

## Symfony (versión menor, p. ej. 8.1 → 8.2)

Symfony saca una versión menor cada 6 meses (mayo y noviembre). Las no LTS tienen poco soporte: ver fechas en https://symfony.com/releases.

1. **Quitar deprecaciones en la versión actual.** Con `docker compose exec php bin/phpunit`, revisar las deprecaciones que aparezcan y corregirlas. Si hay deprecaciones, la siguiente versión puede romper.
2. **Leer qué cambia:** `UPGRADE-8.2.md` en https://github.com/symfony/symfony.
3. **Cambiar las restricciones** en `backend/composer.json`:
   - todos los `"symfony/*": "8.1.*"` → `"8.2.*"`
   - `extra.symfony.require` → `"8.2.*"`
4. **Actualizar:** `docker compose exec php composer update "symfony/*" --with-all-dependencies`
5. **Actualizar recetas:** `docker compose exec php composer recipes:update` (revisar cada diff antes de aceptarlo).
6. **Comprobar:**
   - `docker compose exec php bin/console cache:clear`
   - `docker compose exec php bin/phpunit` en verde
   - En el navegador: login, importar un Excel, filtrar movimientos y ver el resumen.
7. Commit, revisión y merge.

Saltar a una versión mayor (p. ej. 8.x → 9.0): pasar antes por la última menor de la 8 y dejarla sin deprecaciones.

## PHP

1. Cambiar la etiqueta de la imagen (`php:8.5-fpm` → la nueva) en el Dockerfile del servicio `php`.
2. Cambiar `require.php` en `backend/composer.json` si hace falta.
3. `docker compose up -d --build php`, `composer update` y tests.

## Dependencias de Composer y npm (parches y menores)

- Backend: `docker compose exec php composer outdated` → `composer update` → tests.
- Frontend: `docker compose exec node npm outdated` → `npm update` → `npm run test:unit -- --run`.
- Si cambia la versión mayor de un paquete, leer su changelog y actualizarlo por separado.

## Symfony AI

`symfony/ai-bundle`, `symfony/ai-platform` y `symfony/ai-ollama-platform` están fijados en `^0.15` (versión 0.x: puede romper entre menores). No se suben sin revisar: leer el CHANGELOG de cada paquete, contrastar con la documentación (solo existe para `main`) y comprobar que `OllamaClient.php` sigue pasando `response_format` a `format` y reenviando `think`, porque `CategorySuggester` se apoya en ello. Después, `bin/phpunit` y `app:suggest-categories` contra el modelo real. Si en la nueva versión existe `PlatformOptions::HTTP_OPTIONS`, el timeout podría pasar del cliente `ollama.client` (framework.yaml) a cada llamada.

## Phpactor (solo dev, para VS Code)

Va como PHAR fijado en `docker/php/Dockerfile` (etapa `dev`). Para actualizarlo: mirar https://github.com/phpactor/phpactor/releases, cambiar la versión en la URL del `ADD`, `docker compose build php` y recargar VS Code. Comprobar con `backend/bin/phpactor-docker /usr/local/bin/phpactor status`.

## Playwright

El tag de la imagen del servicio `playwright` en `compose.yaml` (`mcr.microsoft.com/playwright:v1.65.2-noble`) debe ser la versión de `@playwright/test` de `frontend/package-lock.json`; si no, Playwright no encuentra los navegadores ([Docker › Image tags](https://playwright.dev/docs/docker#image-tags)). La sincronización es manual: no hay CI y Compose no puede leer la versión del lock ([Interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/#ways-to-set-variables-with-interpolation)).

`@playwright/test` va con `~` en `package.json` (`~1.65.2`): `npm update` solo trae parches (1.65.x), no versiones menores. Las menores casi siempre cambian los navegadores y obligan a cambiar la imagen, así que se actualizan a propósito.

**Parche (tras un `npm update`):**
1. Mirar la versión instalada: `docker compose exec node npm ls @playwright/test`.
2. Si ha cambiado, poner esa versión en el tag de la imagen de `compose.yaml` (también en la línea de arriba de este fichero).
3. `docker compose pull playwright` y `docker compose run --rm playwright`.

**Versión menor (p. ej. 1.65 → 1.66):**
1. Leer las notas de la versión: https://playwright.dev/docs/release-notes.
2. Cambiar el rango en `frontend/package.json` (`~1.66.0`) y ejecutar `docker compose exec node npm install`.
3. Seguir los pasos 2 y 3 del parche, y cambiar la versión de Playwright en AGENTS.md.

**Si se olvida cambiar la imagen.** Cuando la versión nueva trae otro navegador, los e2e fallan con un mensaje que dice el tag correcto (sale del código de `playwright-core`, la documentación no lo menciona):

```
Looks like Playwright was just updated to 1.66.0.
Please update docker image as well.
-  current: mcr.microsoft.com/playwright:v1.65.2-noble
- required: mcr.microsoft.com/playwright:v1.66.0-noble
```

Se arregla poniendo en `compose.yaml` el tag de `required`. Si el navegador no cambia (algunos parches), los tests pasan aunque no coincidan, así que el paso 1 del parche hay que hacerlo siempre.

## Node

Cambiar la etiqueta de la imagen del servicio `node` (usar siempre una LTS), `docker compose up -d --build node`, `npm ci` y tests.

## PostgreSQL

- **Desarrollo:** una versión mayor no puede leer el volumen de la anterior. Hacer `pg_dump`, cambiar la etiqueta de la imagen, borrar el volumen, levantar y restaurar (o recrear con migraciones si los datos no importan).
- **Producción:** el servidor es del propietario (imagen `postgres:18-bookworm`). Las menores (18.x) se actualizan con `docker pull` + recrear el contenedor, sin tocar datos. En una mayor, ajustar `serverVersion` en `DATABASE_URL` y mantener dev con la misma imagen que producción.
