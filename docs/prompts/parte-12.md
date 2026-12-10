# Prompts — Parte 12: Sugerencias de categoría con IA

Cinco bloques (sesiones limpias), en orden y pequeños a propósito: es la
primera integración con IA del proyecto. Cada uno deja en el repo lo necesario
para que el siguiente no tenga que reconstruir el contexto. No hacer commit
entre bloques salvo que yo lo diga.

Decisiones ya tomadas en la planificación (no se vuelven a discutir):
- **Librería: Symfony AI** (`symfony/ai-bundle` + `symfony/ai-ollama-platform`),
  versión estable **0.15.x** (la 1.0 está en beta y el proyecto usa
  `minimum-stability: stable`). Es 0.x: puede romper entre versiones menores,
  así que se fija `^0.15` y no se sube sin revisar.
- La salida estructurada con Ollama **no aparece en la documentación**, pero
  se ha visto en el código del bridge 0.15.0: `OllamaClient.php` pasa
  `response_format` (tipo `json_schema`) al campo `format` de Ollama y también
  reenvía `think`. La solución se basa en eso y debe decirlo en un comentario.
- Confirmación: **endpoint nuevo** `POST /api/movements/suggestions/accept`,
  en lote y en una transacción. El `PATCH /api/movements/{id}/category` de la
  Parte 7 no cambia.
- Origen según `accepted`: `ai` si el usuario acepta la propuesta tal cual,
  `manual` si la cambia. El backend no guarda las propuestas.
- Una sola llamada a Ollama por petición, con las descripciones **únicas**
  (sin repetir). Tope de 10 movimientos por petición: se revisa de 10 en
  10, que es más llevadero en el diálogo y más rápido para un modelo 4B.
  Debe ser una constante fácil de cambiar en un solo sitio por capa.
- Categoría nueva: la IA elige el icono de `CategoryIcon` y el backend le da
  el primer color libre de `CategoryColor`.
- Hay un comando de consola para probar el modelo real.

Documentación oficial de Symfony AI: https://symfony.com/doc/current/ai/index.html
(solo existe para `main`; contrastarla con el código instalado en
`backend/vendor/symfony/ai-*` y avisar si no coinciden).
- Platform (MessageBag, `invoke()`, `response_format`/`asObject()`, opciones
  HTTP, tests): https://symfony.com/doc/current/ai/components/platform.html
- AI Bundle (config `ai.platform.ollama.endpoint`):
  https://symfony.com/doc/current/ai/bundles/ai-bundle.html
- API de Ollama: https://docs.ollama.com/api/chat y
  https://docs.ollama.com/capabilities/structured-outputs

---

## Bloque 1 — Servicio de sugerencias con Symfony AI · Modelo: Opus

Motivo: integra una librería nueva y experimental, hay decisiones de diseño
reales (prompt, esquema de salida, cómo simularla en tests) y un requisito de
privacidad (qué se envía a la IA).

```
Lee AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 12 — Sugerencias de
categoría con IA". Lee también la cabecera "Decisiones ya tomadas" de
docs/prompts/parte-12.md. En esta sesión haz SOLO el servicio que pide
sugerencias a Ollama, el comando de consola y sus tests. NO hagas la API HTTP
ni la confirmación (Bloque 2) ni nada del frontend.

Contexto ya resuelto (partes 1–11 hechas), para no explorar de más:
- Todo en Docker: `docker compose exec php ...`.
- `backend/.env` ya tiene OLLAMA_URL y OLLAMA_MODEL (modelo `qwen3.5:4b`).
  No inventes la IP: el valor real lo pone el propietario en
  `backend/.env.local`. En test no debe haber llamadas reales.
- Paquetes: `symfony/ai-bundle` y `symfony/ai-ollama-platform` en `^0.15`.
  Compatibles con PHP 8.5 y Symfony 8.1 según su composer.json. El bridge
  necesita `symfony/http-client`, que aún no está en el proyecto.
- Configuración del bundle (opciones de 0.15 vistas en
  vendor/symfony/ai-bundle/config/platform/ollama.php): `ai.platform.ollama`
  con `endpoint: '%env(OLLAMA_URL)%'` y opcionalmente `http_client`. Para
  esto no hace falta definir ningún `agent`: basta la plataforma
  (`PlatformInterface`) y llamar a `invoke($model, MessageBag, $options)`.
- El bridge consulta el modelo a Ollama (`/api/show`) a través de su
  ModelCatalog; en tests eso no debe pasar.
- Simular la IA: `Symfony\AI\Platform\Test\MockPlatformFactory`
  (createPlatform admite un Closure como respuesta) o un http client
  simulado. Hay que poder comprobar el texto exacto que se envía.
- Excepciones de la plataforma: `Symfony\AI\Platform\Exception\*`, todas
  implementan `ExceptionInterface`. Los errores de red llegan además como
  excepciones de HttpClient.
- Datos: backend/src/Entity/Movement.php, Category.php, CategoryIcon.php
  (lista cerrada de iconos Lucide), CategoryColor.php.
  backend/src/Repository/CategoryRepository.php y MovementRepository.php.
  Patrón de servicio pequeño con logger: backend/src/Category/MovementCategorizer.php.
  Comando de referencia: backend/src/Command/CreateUserCommand.php.
- Privacidad (AGENTS.md): a la IA solo van las descripciones y los nombres
  de categoría (más la lista de iconos). Nunca importes, saldos, fechas,
  IBAN ni datos del usuario. En los logs, solo ids y contadores; las
  descripciones, como mucho en DEBUG.

Pasos:
1. Instala los paquetes (`composer require`), revisa la receta de Flex que
   se aplique y deja la configuración en config/packages/ai.yaml. Comprueba
   que en vendor está la 0.15.x y que `bin/phpunit` sigue en verde.
2. Propón, con enlaces a la documentación (y avisando donde solo lo
   respalda el código del vendor):
   - La firma del servicio (p. ej. `CategorySuggester::suggest(list<string>
     $descriptions, list<Category> $categories): array<string, ?Suggestion>`)
     y el objeto de resultado: existente (categoría), nueva (nombre + icono)
     o null (sin sugerencia clara).
   - Si basta con depender de `PlatformInterface` (que ya es una interfaz y
     tiene un mock oficial) o si hace falta una interfaz propia. Elige lo más
     simple que cumpla la casilla «detrás de una interfaz para poder
     simularlo en tests».
   - El prompt (system + user) y el esquema de salida (`response_format` con
     una clase PHP o un array json_schema), cómo se emparejan las respuestas
     con las descripciones (índice o texto) y las categorías existentes
     (por nombre, sin distinguir mayúsculas, o por id), y qué hacer con una
     categoría o un icono inventados.
   - Opciones: `think: false`, temperatura baja y timeout (HTTP_OPTIONS).
   - Cómo se cambia la plataforma por la simulada en el entorno test.
   Espera mi OK.
3. Implementa el servicio. Si la IA falla (red, timeout, error de la
   plataforma o respuesta que no encaja con el esquema), lanza una excepción
   propia (p. ej. `SuggestionFailedException`) y registra un ERROR con el
   contexto (sin descripciones). Registra un INFO con los contadores al
   terminar.
4. Comando `app:suggest-categories <username> [--limit=10]`: toma
   descripciones únicas de movimientos sin categoría de ese usuario, llama
   al servicio con sus categorías e imprime una tabla (descripción →
   propuesta). Solo lee; no guarda nada. Sirve para valorar el modelo real.
5. Tests con la IA simulada:
   - Lo enviado contiene las descripciones y los nombres de categoría, y no
     contiene importes, saldo, IBAN ni nombre de usuario (crea datos con esos
     valores y compruébalo sobre el texto real de la petición).
   - Las descripciones repetidas se envían una sola vez.
   - Propuesta existente, nueva y sin sugerencia; categoría o icono
     inventados según lo acordado.
   - Error de la plataforma y respuesta inválida → SuggestionFailedException.
   - Un test sencillo del comando con la IA simulada.
6. En verde: `docker compose exec php bin/phpunit` y
   `vendor/bin/php-cs-fixer fix --dry-run --diff`.
7. Actualiza AGENTS.md (línea de IA en el Stack: Symfony AI 0.15 con el
   bridge de Ollama; comando nuevo en Comandos) y añade a docs/UPGRADE.md
   que Symfony AI está fijado en 0.x y no se sube sin revisar.
8. Si el propietario ya puso OLLAMA_URL en backend/.env.local, prueba el
   comando contra el modelo real y apunta lo visto en «Notas entre bloques».
   Si no, díselo.
9. Marca en docs/PLAN-v2.md las casillas «Servicio cliente de Ollama…» y
   «Solo envía descripciones…». Resumen breve con las decisiones tomadas y
   detente.
```

---

## Bloque 2 — API de sugerencias y confirmación · Modelo: Opus

Motivo: aislamiento entre usuarios, una transacción con categorías nuevas y
propagación, y el contrato que usará el front.

```
Lee AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 12". Lee también la
cabecera "Decisiones ya tomadas" y las «Notas entre bloques» de
docs/prompts/parte-12.md. El servicio de sugerencias ya existe (Bloque 1);
léelo, no lo rehagas. En esta sesión haz SOLO las dos rutas de la API, sus
tests y el contrato. Nada de frontend.

Contexto ya resuelto, para no explorar de más:
- Todo en Docker: `docker compose exec php ...`.
- Servicio del Bloque 1: busca `CategorySuggester` (o el nombre acordado) y
  su excepción en backend/src/.
- Controlador: backend/src/Controller/MovementController.php. Sigue su
  patrón: `#[CurrentUser]`, `#[MapRequestPayload]` con un DTO readonly (ver
  backend/src/Category/MovementCategoryData.php), `findOneForUser` y 404 con
  WARNING si un id es de otro usuario, y `item()` para serializar.
- Categorizar y propagar: backend/src/Category/MovementCategorizer.php
  (hoy siempre con origen Manual) y
  MovementRepository::categorizeByDescription. Origen:
  backend/src/Entity/CategorySource.php (`ai` ya existe).
- Crear categorías: backend/src/Category/CategoryManager.php (nombre único
  por usuario → DuplicateCategoryNameException). Transacción con
  `wrapInTransaction`, como en CategoryManager::delete.
- Tests funcionales: backend/tests/Controller/MovementControllerTest.php y
  ApiTestHelpers.php (loginAs, addMovement, addCategory, sendJson,
  responseJson). La IA, la simulada del Bloque 1.

Contrato acordado (ajústalo solo en detalles y dímelo):
- `POST /api/movements/suggestions` con `{ "movementIds": [1, 2, 3] }`
  (entre 1 y 10, sin repetir) → 200
  `{ "items": [ { "movementId": 1, "suggestion": { "type": "existing",
  "category": {id,name,color,icon} } }, { "movementId": 2, "suggestion":
  { "type": "new", "name": "Mascotas", "icon": "paw-print" } },
  { "movementId": 3, "suggestion": null } ] }`. No guarda nada. Una sola
  llamada a la IA con las descripciones únicas.
- `POST /api/movements/suggestions/accept` con `{ "items": [ { "movementId":
  1, "categoryId": 4, "accepted": true, "applyToSame": true },
  { "movementId": 2, "newCategory": { "name": "Mascotas", "icon":
  "paw-print" }, "accepted": true, "applyToSame": true } ] }` (cada elemento
  lleva categoryId o newCategory, no los dos) → 200 con los movimientos
  actualizados, el total de actualizados y las categorías creadas.
  - Todo en una transacción.
  - Origen `ai` si `accepted`, `manual` si no.
  - `applyToSame` propaga como en la Parte 7.
  - Una categoría nueva repetida en varios elementos se crea una vez; si ya
    existe una del usuario con ese nombre (sin distinguir mayúsculas), se
    reutiliza.
  - Color: el primer valor de CategoryColor que no use ninguna categoría del
    usuario (si están todos usados, el primero).
- Errores: id de otro usuario → 404; cuerpo no válido o más de 10 → 422;
  sin sesión → 401; fallo de la IA → 503 con un mensaje claro en español
  (`{ "error": "..." }`) y log ERROR.

Pasos:
1. Propón los DTO, dónde va la lógica de aceptar (un servicio pequeño
   aparte o MovementCategorizer con el origen como parámetro) y cómo
   devuelves el 503. Espera mi OK.
2. Implementa con controladores finos. Logging según AGENTS.md (INFO con
   contadores al aceptar y al categorizar con IA; WARNING en 404/422).
3. Tests funcionales:
   - Sugerencias: existente, nueva y null; descripciones repetidas → una
     sola llamada; más de 10 → 422; id de otro usuario → 404; IA caída →
     503 con mensaje; 401.
   - Aceptar: origen ai/manual según accepted; categoría nueva creada una
     vez y con color libre; reutiliza una existente con el mismo nombre;
     propaga con applyToSame; categoría o movimiento de otro usuario → 404
     sin guardar nada (transacción); 422 con categoryId y newCategory a la
     vez.
4. En verde: `docker compose exec php bin/phpunit` y php-cs-fixer.
5. Escribe el contrato final con ejemplos en docs/api/suggestions.md (es lo
   que leerán los bloques del front).
6. Marca en docs/PLAN-v2.md «API POST /api/movements/suggestions…» y «Al
   confirmar…». En la de tests, añade una nota con lo hecho en el backend
   (falta el mensaje de error en la UI). Resumen breve y detente.
```

---

## Bloque 3 — «Sugerir» en el panel de detalle · Modelo: Sonnet

Motivo: el contrato ya está escrito y la UI sigue patrones que ya existen en
el panel; son pocas decisiones.

```
Lee AGENTS.md, frontend/AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 12".
La API está hecha: su contrato está en docs/api/suggestions.md (no leas el
backend salvo que el contrato no baste). En esta sesión haz SOLO el botón
«Sugerir» del panel de detalle de un movimiento, con sus tests. NO hagas el
modo selección ni el diálogo de revisión (Bloque 4).

Contexto ya resuelto, para no explorar de más:
- Todo en Docker: `docker compose exec node ...`.
- API: añade los tipos y las dos llamadas en frontend/src/api/movements.ts
  (patrón de las existentes y de client.ts). El Bloque 4 las reutilizará.
- Panel: frontend/src/components/MovementDetailPanel.vue (desplegable de
  categoría, casilla applyToSame, emite `saved`) y su test en
  components/__tests__/MovementDetailPanel.spec.ts. MovementsView.vue
  recarga la lista con `@saved`.
- Store de categorías: frontend/src/stores/categories.ts. Si se crea una
  categoría nueva, el store debe enterarse (recargar o añadirla).
- Iconos: frontend/src/components/CategoryIcon.vue.
- Diseño: docs/design/Gastos — Pantallas/DetalleSugerencia.dc.html,
  DetalleSugerenciaCargando.dc.html, DetalleSugerenciaError.dc.html y
  MovilDetalleSugerencia.dc.html; componente
  docs/design/Gastos/components/DetailPanel/README.md; tokens en
  frontend/src/assets/tokens.css. Textos del diseño: «Sugerir», «Buscando
  categoría…», «Sugerencia», chip «Nueva», «Se creará la categoría «X» con
  este icono y un color libre de la paleta.», «Cambiar», «Aceptar», «No
  hemos podido sugerir una categoría», «Inténtalo de nuevo o elígela tú en
  la lista.», «Reintentar». Si no hay sugerencia, usa el texto de
  Sugerencias.dc.html: «Sin sugerencia: no hemos encontrado una categoría
  clara. Elígela en la lista.».
- Comportamiento: «Aceptar» → accept con `accepted: true` y el applyToSame
  de la casilla. «Cambiar» → cierra la sugerencia y el usuario usa el
  desplegable normal (guarda con el PATCH de siempre, origen manual).

Pasos:
1. Implementa con estados de carga, sugerencia (existente o nueva), sin
   sugerencia y error con reintento. Accesible: botón con texto, estado de
   carga anunciado (aria-live) y foco razonable.
2. Tests Vitest del panel con la API simulada: pide sugerencia y muestra la
   existente, la nueva con su aviso, sin sugerencia, error con reintento;
   «Aceptar» llama a accept con lo esperado y emite `saved`.
3. En verde: `docker compose exec node npm run test:unit -- --run`,
   `npm run lint` y `npm run type-check`.
4. No marques casillas (la de UI se marca en el Bloque 4). Apunta en «Notas
   entre bloques» lo que el Bloque 4 deba reutilizar. Resumen breve y
   detente.
```

---

## Bloque 4 — Modo selección y «Revisar sugerencias» · Modelo: Sonnet

Motivo: implementación de UI con el contrato y las piezas del Bloque 3 ya
hechas; las decisiones de diseño están en las pantallas.

```
Lee AGENTS.md, frontend/AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 12".
Lee las «Notas entre bloques» de docs/prompts/parte-12.md. El contrato está
en docs/api/suggestions.md y las llamadas y tipos ya están en
frontend/src/api/movements.ts (Bloque 3). En esta sesión haz SOLO el modo
selección en la lista de Movimientos, el botón «Sugerir para N sin
categoría» de la barra de la lista y el diálogo «Revisar sugerencias», con
sus tests y un e2e. NO toques el panel de detalle salvo para reutilizar
piezas. NO hagas la tarjeta «N movimientos sin categoría · Sugerir para N ·
Revisar» del panel vacío ni la hoja móvil (fuera del plan; ver
docs/IDEAS.md).

Contexto ya resuelto, para no explorar de más:
- Todo en Docker: `docker compose exec node ...`.
- Vista: frontend/src/views/MovementsView.vue (lista, `selectedId` para el
  panel, recarga con `load`) y su test views/__tests__/MovementsView.spec.ts.
- Diálogo base: frontend/src/components/BaseDialog.vue (ver cómo lo usan
  CategoryDialog.vue e ImportDialog.vue). Desplegable: BaseDropdown.vue.
  Casilla: componente Checkbox del diseño
  (docs/design/Gastos/api/components/Checkbox.md).
- Diseño: docs/design/Gastos — Pantallas/Seleccion.dc.html (modo selección:
  «Seleccionar», «Marca los movimientos para los que quieres una sugerencia
  de categoría.», barra con el contador, «Cancelar», «Sugerir categoría»),
  Sugerencias.dc.html, SugerenciasCargando.dc.html, SugerenciasError.dc.html,
  SugerenciasOscuro.dc.html, MovilSeleccion.dc.html y
  MovilSugerencias.dc.html. En el diálogo: «Revisar sugerencias», «Acepta o
  cambia cada propuesta. Nada se guarda hasta que pulses Guardar.»; por
  fila: desplegable, Descartar, Aceptar, «Aceptada · Deshacer», «Descartada
  · Deshacer», sin sugerencia, casilla de aplicar a los iguales; pie:
  «Cancelar», «Aceptar todas», Guardar. Error: «No hemos podido obtener
  sugerencias», «Puede ser un fallo de conexión. Inténtalo de nuevo en unos
  segundos.», «Reintentar».
- Botón «Sugerir para N sin categoría» (docs/design/Gastos — Pantallas/
  Main.dc.html, barra `g-listbar` junto a «Seleccionar», ~línea 164): solo
  se ve fuera del modo selección y si la página cargada tiene movimientos
  sin categoría. Toma los primeros 10 pendientes de esa página (N = cuántos
  toma, como mucho 10) y abre el mismo diálogo con esos ids, sin pasar por
  la selección. Al guardar se recarga la lista y el botón ofrece la
  siguiente tanda.
- Reglas: como mucho 10 seleccionados (al llegar, las demás casillas se
  deshabilitan y se avisa).
  Guardar envía en una sola llamada a accept las filas aceptadas o con una
  categoría elegida: `accepted: true` si es la propuesta tal cual, `false`
  si el usuario la cambió. Las descartadas no se envían. Tras guardar, sale
  del modo selección, recarga la lista y el store de categorías.

Pasos:
1. Propón brevemente la estructura (componentes nuevos, estado en la vista
   o en el diálogo). Espera mi OK solo si te apartas de un componente
   `SuggestionsDialog.vue` más el estado de selección en MovementsView.
2. Implementa con estados de carga, error con reintento y vacío.
   Accesible: casillas con etiqueta, contador anunciado y foco al abrir y
   cerrar el diálogo.
3. Tests Vitest: seleccionar y pedir sugerencias envía los ids; aceptar,
   cambiar, descartar y deshacer; «Aceptar todas»; Guardar envía solo lo
   que toca, con el accepted correcto; error → mensaje y reintento; tope
   de 10; «Sugerir para N sin categoría» aparece solo si hay pendientes en
   la página y pide sugerencias para los primeros 10 (como mucho).
4. e2e frontend/e2e/suggestions.spec.ts con la API simulada (patrón de
   e2e/movements.spec.ts): seleccionar 3, pedir sugerencias, ver 3
   propuestas, aceptarlas, guardar y ver los 3 categorizados.
5. En verde: test:unit, lint, type-check y `docker compose run --rm
   playwright npx playwright test e2e/suggestions.spec.ts`.
6. Marca en docs/PLAN-v2.md «UI: botón por fila y para la selección…» y
   completa la casilla de tests si ya está todo. Resumen breve y detente.
```

---

## Bloque 5 — Criterio de terminado y prueba con el modelo real · Modelo: Sonnet

Motivo: además de pasar los tests hay que valorar la calidad de `qwen3.5:4b`
con datos reales, y eso pide criterio (no es solo mecánico).

```
Lee AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 12". Lee las «Notas
entre bloques» de docs/prompts/parte-12.md. Todo está hecho: en esta sesión
NO implementes nada nuevo, solo comprueba.

1. Ejecuta todos los tests: `docker compose exec php bin/phpunit`,
   php-cs-fixer en modo dry-run, `docker compose exec node npm run
   test:unit -- --run`, `npm run lint`, `npm run type-check` y `docker
   compose run --rm playwright`.
2. Con OLLAMA_URL real en backend/.env.local (si no está, pídemelo; nunca
   la inventes), ejecuta `app:suggest-categories` en varias tandas de 10
   movimientos reales sin categoría (unos 30 en total). Valora los aciertos,
   las categorías nuevas razonables o no, cuánto tarda cada tanda y si
   respeta el esquema. Prueba también una tanda de 20 (`--limit=20`), para
   ver si habría margen para subir el tope o si conviene bajarlo.
3. En el navegador: selecciona 3 movimientos, pide sugerencias, comprueba
   que salen 3 propuestas y que al aceptarlas y guardar quedan
   categorizados (origen `ai` en la BD, consulta SQL en el contenedor
   postgres). Prueba también «Sugerir» en el panel de detalle y el mensaje
   de error con Ollama apagado o con una URL errónea.
4. Revisa que ninguna línea nueva de var/log/dev.log contenga importes,
   IBAN ni descripciones fuera de DEBUG.
5. Si algo falla, explícame la causa raíz y propón el arreglo antes de
   tocar código.
6. Escribe en «Notas entre bloques» tu valoración del modelo, con una
   recomendación: quedarse con qwen3.5:4b, probar otro, y si conviene
   subir o bajar el tope de 10. Si todo cuadra, marca las casillas pendientes de la Parte
   12 en docs/PLAN-v2.md, dame un resumen breve y detente. No hagas commit.
```

---

## Notas entre bloques

**Bloque 1 (hecho):**
- `App\Category\CategorySuggester::suggest(list<string>, list<Category>): array<string, ?CategorySuggestion>` (clave = descripción; quita repetidas; NO aplica el tope: `CategorySuggester::MAX_DESCRIPTIONS = 10` lo valida quien llama, y el comando permite `--limit=20`). `CategorySuggestion::existing()/new()`, `isNew()`, props `category`, `newName`, `newIcon`. Fallo → `SuggestionFailedException` (el servicio ya registra el ERROR; el controlador solo responde 503). Depende de `PlatformInterface` directamente; esquema json_schema en array, emparejado por índice, categoría existente por nombre sin mayúsculas, icono inventado → `receipt`.
- Test: `when@test` en services.yaml sustituye `PlatformInterface` por `tests/Support/FakeAiPlatform` (estático: `reset()` en setUp, `respondWith(json|Throwable)`, `requestCount()`, `lastRequestText()`); sirve para los funcionales del Bloque 2. Timeout: cliente `ollama.client` en framework.yaml con `OLLAMA_TIMEOUT=300` (`HTTP_OPTIONS` de la doc no existe en 0.15).
- Para el Bloque 2 (acordado con el propietario): la petición puede durar minutos → en la acción de sugerencias liberar la sesión (`$request->getSession()->save()`) antes de llamar a la IA para no bloquear otras peticiones del usuario (verificar en la doc de Symfony 8.1), y subir `fastcgi_read_timeout` (nginx) y `max_execution_time` (php-fpm) a la par de `OLLAMA_TIMEOUT`. Bloques 3–4: carga no bloqueante con «Cancelar» (AbortController) e ignorar respuestas tardías. Prueba real (qwen3.5:4b, 10 descripciones, 2 categorías: Supermercado y Tabaco): 9,2 s y respeta el esquema; 6 existentes, 0 nuevas, 4 sin sugerencia. Acierta los supermercados y el estanco, pero mete «OCTOPUS ENERGY» en Tabaco y no propone categorías nuevas (Luz, Teléfono…) aunque haría falta: revisar el prompt en el Bloque 5 (empujar más a crear una nueva si ninguna encaja de verdad). Logs correctos (DEBUG y luego INFO solo con contadores). php-cs-fixer marca SummaryController, MovementController e ImportController desde antes (no tocados).
