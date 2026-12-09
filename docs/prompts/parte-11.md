# Prompts — Parte 11: Gráficos y Resumen por mes

Cuatro bloques (sesiones limpias), en orden. Cada uno deja en el repo lo
necesario para que el siguiente no tenga que reconstruir el contexto. No hacer
commit entre bloques salvo que yo lo diga.

---

## Bloque 1 — Gráfico de barras por mes · Modelo: Opus (hecho)

Se hizo con el enfoque anterior (periodo con «Todas las fechas» y gráfico
que seguía al periodo). Lo que cambia está en «Cambio de enfoque», más abajo.

Motivo: integra una librería nueva (Chart.js + vue-chartjs), lee los colores
del tema desde CSS y tiene una decisión de diseño real (cómo enterarse del
cambio de tema).

```
Lee AGENTS.md, frontend/AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 11 —
Gráficos". En esta sesión haz SOLO el gráfico de barras de ingresos y gastos
por mes en la pantalla Resumen, con sus tests. NO toques la tarjeta «Por
categoría» (es el Bloque 2) ni el backend: la API ya da todo lo necesario.
NO añadas la variación frente al mes anterior: está en docs/IDEAS.md, fuera
del plan.

Contexto ya resuelto (partes 1–10 hechas), para no explorar de más:
- Todo en Docker: `docker compose exec node ...`.
- API: contrato de `GET /api/summary` en docs/api/summary.md y tipos en
  frontend/src/api/summary.ts. Importes en texto con 2 decimales; para hacer
  cuentas, en céntimos enteros (ver `cents()` en SummaryView.vue), nunca
  parseFloat para sumar.
- Vista: frontend/src/views/SummaryView.vue. La tarjeta «Ingresos y gastos
  por mes» tiene hoy una tabla (Mes, Ingresos, Gastos, Ahorro y fila Total) y
  un comentario que marca dónde va el gráfico. El periodo vive en la URL
  (`period` computed con get/set) y la vista recarga al cambiarlo, así que el
  gráfico solo tiene que derivar de `summary`.
- Selector de periodo: frontend/src/components/PeriodFilter.vue (tipo
  `Period`, fechas aaaa-mm-dd). Para el rango de un mes reutiliza lo que ya
  hay en frontend/src/utils/movementFilters.ts (`recentMonths`) si encaja; no
  dupliques el cálculo.
- Formatos: frontend/src/utils/format.ts (`formatEuros`, `formatSignedEuros`,
  `formatMonth`). Si falta el mes abreviado («Nov») o el formato del eje
  («1.000 €», sin decimales), añádelo ahí con su test.
- Tema: frontend/src/stores/theme.ts. Pone `data-theme` en <html> y, en modo
  Sistema, lo vuelve a aplicar con el evento `change` de
  `matchMedia('(prefers-color-scheme: dark)')`. Hoy no expone el tema
  efectivo (claro/oscuro).
- Diseño, la referencia que manda:
  - docs/design/Gastos/components/Charts/README.md, sección «Ingresos y gastos
    por mes (Chart.js)»: colores `--chart-in`/`--chart-out`; barras con
    `borderRadius: 4`, `borderSkipped: 'bottom'`, `categoryPercentage: 0.7`,
    `barPercentage: 0.9`, `maxBarThickness: 26`; eje y desde 0 con 3–4 líneas
    en `--border`, sin línea de eje, etiquetas `--text-muted` 12px «1.000 €»;
    eje x sin rejilla, meses abreviados; leyenda de Chart.js desactivada y
    pintada en HTML con `g-key`; tooltip con ingresos, gastos y ahorro del
    mes (`interaction.mode: 'index'`, `intersect: false`), fondo `--surface`,
    borde `--border`, texto `--text`, radio 10, padding 12; botón
    `g-btn g-btn--ghost g-btn--sm` «Ver como tabla / Ver gráfico»; canvas con
    `role="img"` y `aria-label` que resume los datos; al pulsar un mes se
    selecciona ese mes.
  - docs/design/Gastos — Pantallas/Resumen.dc.html, líneas 132–181 (cabecera
    de la tarjeta con leyenda y botón, gráfico de 260px de alto, tabla
    alternativa). ResumenOscuro.dc.html para el tema oscuro.
  - Tokens: frontend/src/assets/tokens.css (no se edita).
- Documentación oficial (las versiones que se instalen quedan en
  package-lock.json; en npm hoy: chart.js 4.6.3, vue-chartjs 5.3.7):
  - vue-chartjs, https://vue-chartjs.org/guide/ : se instala con
    `chart.js` como peer, se registran solo los componentes usados
    (`ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)`;
    Legend y Title no hacen falta porque la leyenda es HTML) y se usa
    `<Bar :data :options />`. Desde v4 el componente vigila `data` y
    `options`: si se le pasan objetos nuevos (computed), actualiza el
    gráfico, sin llamar a `chart.update()` a mano.
  - vue-chartjs, https://vue-chartjs.org/api/ : props `data`, `options`,
    `plugins`, `updateMode`, `ariaLabel`, `ariaDescribedby`; el resto de
    atributos pasan al canvas. La instancia, con template ref → `.chart`.
  - Chart.js: barras https://www.chartjs.org/docs/latest/charts/bar.html ,
    tooltip https://www.chartjs.org/docs/latest/configuration/tooltip.html
    (callbacks `title`, `label`, `footer`), interacciones y `onClick(event,
    elements, chart)`
    https://www.chartjs.org/docs/latest/configuration/interactions.html ,
    ejes https://www.chartjs.org/docs/latest/axes/styling.html y
    https://www.chartjs.org/docs/latest/axes/cartesian/linear.html
    (`beginAtZero`, `ticks.maxTicksLimit`), accesibilidad
    https://www.chartjs.org/docs/latest/general/accessibility.html .
    Comprueba que lo que uses vale para la versión instalada.
  - Chart.js no lee variables CSS: los colores se leen con
    `getComputedStyle(document.documentElement).getPropertyValue('--chart-in')`
    (y `--chart-out`, `--text-muted`, `--border`, `--surface`, `--text`) y se
    vuelven a leer cuando cambia el tema; como `options`/`data` son computed,
    basta con que dependan de algo reactivo que cambie con el tema.
  - Ni la guía de vue-chartjs ni la de Chart.js dicen cómo probar en jsdom
    (que no tiene canvas). Se decide: en Vitest, `Bar` se sustituye por un
    stub (`global.stubs` de Vue Test Utils) y se comprueban las props que
    recibe; la lógica de datos y opciones va en funciones puras con su test.
    El canvas de verdad lo prueba el e2e en Firefox.

Pasos:
1. Propón brevemente:
   - Estructura: un componente `SummaryMonthsChart.vue` en
     frontend/src/components (prop `months`, emite el mes pulsado) y funciones
     puras en frontend/src/utils/summaryCharts.ts que pasan de `months` a
     `data`/`options` de Chart.js y al texto del `aria-label`.
   - Cómo se entera el gráfico del cambio de tema. Propuesta: el store de tema
     expone el tema efectivo (`appliedTheme: 'light' | 'dark'`, un ref que
     actualiza `applyTheme`) y los computed de colores dependen de él.
     Alternativa: un MutationObserver sobre `data-theme`.
   - Qué hace el clic en un mes: poner el periodo a ese mes (from = día 1,
     to = último día), que cambia la URL y recarga.
   Espera mi OK.
2. Instala `chart.js` y `vue-chartjs` en dependencies (`docker compose exec
   node npm install chart.js vue-chartjs`) y registra solo los componentes
   que hagan falta, en el propio componente.
3. Implementa el componente y colócalo en la tarjeta de SummaryView.vue:
   leyenda HTML con `g-key`, botón «Ver como tabla / Ver gráfico» que alterna
   con la tabla que ya existe (no la borres), esqueleto mientras carga, tooltip
   con ahorro, `role="img"` + `aria-label`.
4. Tests Vitest:
   - frontend/src/utils/__tests__/summaryCharts.spec.ts: etiquetas de mes,
     importes de cada serie (en euros como número para Chart.js, calculados
     desde céntimos), meses a 0 incluidos, textos del tooltip y del
     aria-label.
   - Test del componente (Bar como stub): recibe los datos esperados, cambian
     al cambiar `months`, emite el mes al pulsar, el botón alterna con la
     tabla.
   - Si tocas el store de tema, su test (frontend/src/stores/__tests__/).
   - Ajusta frontend/src/views/__tests__/SummaryView.spec.ts si hace falta
     (el gráfico se ve por defecto; las tablas, tras «Ver como tabla»).
5. e2e: amplía frontend/e2e/summary.spec.ts (API simulada con `page.route`,
   como ya hace): el canvas del gráfico (`getByRole('img', …)`) se ve, su
   aria-label cambia al elegir otro periodo, y «Ver como tabla» muestra la
   tabla de meses.
6. Añade `src/utils/summaryCharts.ts` a la lista de `src/utils/` de
   frontend/AGENTS.md.
7. En verde: `docker compose exec node npm run test:unit -- --run`,
   `docker compose exec node npm run lint`, `docker compose exec node npm run
   type-check` y `docker compose run --rm playwright npx playwright test
   e2e/summary.spec.ts`.
8. Marca en docs/PLAN-v2.md «Gráfico de barras: gasto por mes» y «Usan los
   datos de `/api/summary` y el mismo filtro de fechas». La de «Test Vitest»
   déjala sin marcar con una nota: falta el gráfico por categoría. Apunta en
   «Notas entre bloques» de este fichero lo que el Bloque 2 deba saber (nombre
   del componente, cómo se leen los colores, cómo se alterna con la tabla).
   Resumen breve y detente.
```

---

## Cambio de enfoque (tras el Bloque 1)

Después del Bloque 1 se decidió que Resumen trabaje por meses, como en el
diseño (`Resumen.dc.html`):
- El selector de Resumen solo ofrece los últimos 12 meses. Ni «Todas las
  fechas» ni rango personalizado. Movimientos no cambia.
- Por defecto, el último mes con movimientos.
- Las cifras y «Por categoría» siguen al mes elegido.
- El gráfico y la tabla de meses muestran siempre los últimos 12 meses y no
  cambian con el selector. Pulsar un mes lo elige.

El Bloque 1 se aprovecha: componente, funciones, tema y formatos. El Bloque 2
adapta la vista a este enfoque, el 3 hace el gráfico por categoría y el 4
comprueba el criterio de terminado.

---

## Bloque 2 — Resumen por mes y gráfico de 12 meses · Modelo: Opus

Motivo: cambia cómo carga la vista (dos peticiones, mes por defecto derivado
de los datos, mes en la URL) y hay decisiones de diseño reales.

```
Lee AGENTS.md, frontend/AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 11 —
Gráficos y Resumen por mes". Lee también en docs/prompts/parte-11.md el
«Cambio de enfoque» y las «Notas entre bloques». En esta sesión haz SOLO el
cambio de Resumen a meses, con sus tests. NO hagas el gráfico por categoría
(Bloque 3), NO toques el backend (la API ya da todo) ni el selector de
Movimientos. NO añadas la variación frente al mes anterior (docs/IDEAS.md).

Decidido por el propietario:
- El selector de Resumen solo tiene los últimos 12 meses (`recentMonths` de
  frontend/src/utils/movementFilters.ts), sin «Todas las fechas» ni rango
  personalizado. `PeriodFilter.vue` se queda como está para Movimientos.
- Por defecto, el último mes con movimientos.
- Las cifras y «Por categoría» siguen al mes elegido.
- El gráfico y la tabla de meses muestran siempre los últimos 12 meses y no
  cambian con el selector. Pulsar un mes lo elige.

Contexto ya resuelto:
- Todo en Docker: `docker compose exec node ...`.
- API: docs/api/summary.md. `months` va del primer al último mes CON
  movimientos dentro del rango (los intermedios, a 0). Así, el último elemento
  de `months` de la petición de 12 meses es el último mes con movimientos.
  `months[].categories` sigue el orden del rango, no el del mes: por eso el mes
  elegido se pide aparte y no se deriva en el front.
- Vista: frontend/src/views/SummaryView.vue (hoy, un único `period` from/to en
  la URL compartido con Movimientos, `selectMonth` con `monthPeriod`, estados
  `isEmpty`/`noResults` y botón «Ver todas las fechas»).
- Gráfico: frontend/src/components/SummaryMonthsChart.vue y
  frontend/src/utils/summaryCharts.ts (ver «Notas entre bloques»).
- Desplegable: frontend/src/components/BaseDropdown.vue (el que usa
  PeriodFilter).
- Diseño: docs/design/Gastos — Pantallas/Resumen.dc.html. Selector de mes en
  la cabecera; cifras con `aria-label="Cifras del mes"`; en el gráfico, el mes
  elegido lleva la etiqueta en negrita y en `--text`, y el resto en
  `--text-muted`.
- Chart.js: las opciones de los ticks (`ticks.font`, `ticks.color`) son
  scriptables y reciben el `index` del tick
  (https://www.chartjs.org/docs/latest/axes/styling.html#tick-configuration y
  https://www.chartjs.org/docs/latest/general/options.html#scriptable-options).
  Compruébalo para la versión instalada antes de usarlo.

Pasos:
1. Propón brevemente y espera mi OK:
   - URL: propuesta `?month=aaaa-mm` en lugar de from/to (Resumen ya no
     comparte rango con Movimientos, y un mes no puede ser un rango inválido).
     Un mes que no es válido o no está entre los 12 del selector se ignora y se
     usa el mes por defecto.
   - Carga: dos peticiones. La de 12 meses (del día 1 de hace 11 meses al
     último día del mes actual, con una función en movementFilters.ts que
     reutilice `recentMonths`) carga al abrir y tras importar. La del mes
     elegido carga al cambiar de mes y tras importar. Sin `month` en la URL:
     al llegar la de 12 meses, `router.replace` al último mes de `months`.
   - Selector: `BaseDropdown` directamente en la vista, con los meses de
     `recentMonths` y la etiqueta «Mes». Sin componente nuevo (frontend/
     AGENTS.md: componente solo si tiene lógica propia).
   - Estados: sin movimientos en los últimos 12 meses → estado vacío con
     «Cargar extracto» y un texto que lo diga, sin selector. Un mes elegido
     sin movimientos → cifras a 0 y, en «Por categoría», «No hay movimientos
     este mes». Desaparecen `noResults` y «Ver todas las fechas».
   - Gráfico: prop nueva con el mes elegido para resaltarlo con ticks
     scriptables. Título de la tarjeta «Ingresos y gastos · últimos 12 meses»,
     aria-label coherente y pista «Pulsa un mes para ver sus cifras». La fila
     Total de la tabla es la de los 12 meses.
2. Implementa lo acordado. Esqueletos separados: cambiar de mes no vuelve a
   poner el esqueleto en el gráfico.
3. Tests Vitest:
   - Función del rango de 12 meses (incluido el cambio de año).
   - Resaltado del mes en summaryCharts.ts.
   - SummaryView.spec.ts: mes por defecto = último con movimientos y va a la
     URL; mes de la URL respetado; mes no válido → por defecto; cambiar de mes
     solo repite la petición del mes; pulsar un mes del gráfico lo elige; tras
     importar se recargan las dos; estados vacíos acordados; sin «Todas las
     fechas».
   - SummaryMonthsChart.spec.ts: recibe y resalta el mes elegido.
4. e2e: adapta frontend/e2e/summary.spec.ts. Al abrir sale el último mes con
   movimientos. Al elegir otro mes, las cifras cambian y el aria-label del
   gráfico NO cambia. Pulsar un mes del gráfico lo elige. «Ver como tabla»
   muestra los 12 meses. Comprueba que e2e/movements*.spec.ts siguen en verde
   (selector de Movimientos intacto).
5. En verde: `docker compose exec node npm run test:unit -- --run`,
   `docker compose exec node npm run lint`, `docker compose exec node npm run
   type-check` y `docker compose run --rm playwright`.
6. Marca en docs/PLAN-v2.md las casillas del selector, el mes por defecto y
   «cifras y por categoría siguen al mes…», y «Usan los datos de
   `/api/summary`». En la de «Tests Vitest», deja solo la nota de que falta el
   gráfico por categoría. Actualiza en frontend/AGENTS.md la descripción de
   movementFilters.ts si cambia. Apunta en «Notas entre bloques» lo que el
   Bloque 3 deba saber (de dónde salen las categorías del mes, el estado del
   mes vacío, nombres). Resumen breve y detente.
```

---

## Bloque 3 — Gasto por categoría con barras · Modelo: Sonnet

Motivo: marcado HTML con clases y tokens que ya existen, siguiendo el diseño y
el patrón que dejan los Bloques 1 y 2. Sin librerías nuevas.

```
Lee AGENTS.md, frontend/AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 11 —
Gráficos y Resumen por mes". Lee en docs/prompts/parte-11.md el «Cambio de
enfoque» y las «Notas entre bloques». En esta sesión haz SOLO el gráfico de
gasto por categoría del mes elegido en la pantalla Resumen, con sus tests. NO
toques el gráfico de meses, el selector ni el backend. NO añadas la variación
frente al mes anterior (docs/IDEAS.md).

Contexto ya resuelto, para no explorar de más:
- Todo en Docker: `docker compose exec node ...`.
- API: docs/api/summary.md y frontend/src/api/summary.ts. `categories` llega
  de mayor a menor `expense` y «sin categoría» (`category: null`) siempre la
  última. Importes en texto; cuentas en céntimos.
- Vista: frontend/src/views/SummaryView.vue, tarjeta «Por categoría» (hoy una
  tabla con Categoría, Gastos, % del gasto, Ingresos) y el computed
  `categoryRows` con `share()`, que ya calcula el % del gasto. Usa los datos
  del mes elegido (ver «Notas entre bloques» del Bloque 2).
- Círculo con icono y color de la categoría: frontend/src/components/
  CategoryIcon.vue (ya lo usa la tabla). Colores de categoría:
  frontend/src/utils/categories.ts y los tokens `--cat-*` y
  `--sin-categoria` de frontend/src/assets/tokens.css.
- Diseño, la referencia que manda:
  - docs/design/Gastos/components/Charts/README.md, sección «Gasto por
    categoría (HTML)»: filas con círculo de icono, nombre, barra en el color
    de la categoría, importe y porcentaje; «Sin categoría» al final en
    `--sin-categoria`. Nada de donut ni tarta: los colores de categoría solo
    van con su nombre al lado (varios se parecen con daltonismo y dos
    categorías pueden compartir color).
  - docs/design/Gastos — Pantallas/Resumen.dc.html, líneas 184–202: título
    «Gasto por categoría», rejilla `32px | nombre + % + barra de 8px sobre
    --surface-muted | importe`, ancho de la barra relativo a la categoría de
    más gasto (`c.v / cmax`). La columna de variación del diseño queda fuera.
  - Es HTML con clases y tokens: no uses Chart.js aquí.

Pasos:
1. Propón brevemente y espera mi OK:
   - Si la lista se queda en SummaryView.vue o va a un componente
     `SummaryCategoryBars.vue` (frontend/AGENTS.md: componente solo si tiene
     lógica propia; los anchos y el % pueden ir en una función pura en
     frontend/src/utils/summaryCharts.ts).
   - Qué pasa con las categorías sin gasto (por ejemplo, Nómina, solo
     ingresos): propuesta, fuera de la lista de gasto.
   - Si se mantiene la tabla actual tras «Ver como tabla / Ver gráfico», como
     en la tarjeta de meses (propuesta: sí, porque es la que da los ingresos
     por categoría).
2. Implementa con el estado de carga (esqueleto) y el estado de mes vacío que
   ya usa la vista. Barras `aria-hidden`; el nombre, el importe y el % se leen
   como texto.
3. Tests Vitest: ancho de cada barra respecto a la de más gasto (en céntimos),
   orden con «sin categoría» la última y en `--sin-categoria`, % del gasto,
   categorías sin gasto según lo acordado, alternar con la tabla. Ajusta
   frontend/src/views/__tests__/SummaryView.spec.ts.
4. e2e: amplía frontend/e2e/summary.spec.ts: se ven las filas de categoría con
   su importe y cambian al elegir otro mes.
5. En verde: `docker compose exec node npm run test:unit -- --run`,
   `docker compose exec node npm run lint`, `docker compose exec node npm run
   type-check` y `docker compose run --rm playwright npx playwright test
   e2e/summary.spec.ts`.
6. Marca en docs/PLAN-v2.md «Gráfico de gasto por categoría» y «Tests Vitest:
   los gráficos reciben los datos esperados» (quita la nota). Apunta en «Notas
   entre bloques» lo que el Bloque 4 deba comprobar. Resumen breve y detente.
```

---

## Bloque 4 — Criterio de terminado · Modelo: Haiku

Motivo: solo ejecutar tests, comprobar en el navegador y marcar casillas. Sin
decisiones.

```
Lee AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 11 — Gráficos y Resumen
por mes". Lee en docs/prompts/parte-11.md el «Cambio de enfoque» y las «Notas
entre bloques». En esta sesión NO implementes nada nuevo: solo comprueba el
criterio de terminado.

1. Ejecuta todos los tests:
   - `docker compose exec php bin/phpunit`
   - `docker compose exec node npm run test:unit -- --run`
   - `docker compose exec node npm run lint`
   - `docker compose exec node npm run type-check`
   - `docker compose run --rm playwright`
2. Con la app en marcha (`docker compose up -d --build`, http://localhost:8080)
   y datos reales de dev, en Resumen:
   - Al abrir, el selector muestra el último mes con movimientos, y solo
     ofrece los últimos 12 meses (ni «Todas las fechas» ni rango).
   - Al cambiar de mes cambian las cifras y el gasto por categoría, y coinciden
     con la tabla de «Ver como tabla» de categorías y con Movimientos
     filtrado por ese mes. El gráfico de 12 meses no cambia.
   - Al pulsar un mes en el gráfico, se elige ese mes y queda resaltado.
   - La tabla de meses tiene los mismos datos que el gráfico.
   - En tema Claro, Oscuro y Sistema los colores del gráfico por mes son los
     de `--chart-in`/`--chart-out` y cambian al cambiar el tema sin recargar.
   - En Movimientos, el selector de periodo sigue teniendo «Todas las fechas»
     y el rango personalizado.
   Si no puedes abrir un navegador, dímelo y dame la lista para que lo
   compruebe yo.
3. Si algo falla, explícame la causa raíz y propón el arreglo antes de tocar
   código.
4. Si todo cuadra, marca las casillas pendientes de la Parte 11 en
   docs/PLAN-v2.md, dame un resumen breve y detente. No hagas commit.
```

---

## Notas entre bloques

**Bloque 1 (hecho):**
- Gráfico en `components/SummaryMonthsChart.vue` (prop `months`, emite `select-month`; la vista llama a `monthPeriod(mes)` de `utils/movementFilters.ts`). Datos y opciones en `utils/summaryCharts.ts`; ahí está `readChartTheme()`, que lee `--chart-in`, `--chart-out`, `--text`, `--text-muted`, `--border`, `--surface` y `--font-sans`. Úsalo también para categorías. Formatos nuevos: `formatShortMonth` y `formatAxisEuros`.
- Tema: el store expone `appliedTheme` ('light' | 'dark'). El componente tiene `computed(() => { void theme.appliedTheme; return readChartTheme() })` y `data`/`options` son computed que dependen de él, así que vue-chartjs repinta solo.
- Con el cambio de enfoque, el Bloque 2 sustituye `selectMonth`/`monthPeriod` y el `period` from/to de la vista; el resto de esta nota sigue valiendo.
- La vista alterna el gráfico y la tabla con `showMonthsTable` (botón «Ver como tabla / Ver gráfico»; la leyenda `g-key` solo se ve con el gráfico).
- Tests: `global.stubs: { Bar: true }` NO funciona (Bar de vue-chartjs no tiene nombre y Vue Test Utils no lo encuentra en `setupState`). Se usa `vi.mock('vue-chartjs')` con un stub `BarChartStub` (ver `SummaryMonthsChart.spec.ts`). En `SummaryView.spec.ts` se hace stub de `SummaryMonthsChart`, que sí funciona.

**Bloque 2 (hecho):**
- `SummaryView.vue` hace dos peticiones: `year` (rango `recentMonthsRange(today)` de `movementFilters.ts`; gráfico, tabla de meses y su Total) y `month` (`monthPeriod(mes)`; cifras y «Por categoría»), con `yearLoading`/`monthLoading` separados. El mes elegido es `selectedMonth` (`ref<string | null>` de la vista, sin URL: la ruta se queda en `/resumen` y el mes se pierde al recargar o al salir); al llegar `year` sin mes elegido toma `defaultMonth` (el último de `year.months`), un `watch(selectedMonth)` llama a `loadMonth`, y tras importar se recargan los dos conservando el mes. El selector (`v-model`) y `@select-month` del gráfico escriben en `selectedMonth`. Para el Bloque 3, las categorías del mes son `month.value.categories` (ya ordenadas por la API, «sin categoría» la última) y `categoryRows` ya calcula nombre, gasto y `share`.
- Mes sin movimientos: `monthIsEmpty` (`month.months.length === 0`) pinta «No hay movimientos este mes.» en vez de la tabla de «Por categoría»; el gráfico por categoría debe respetar ese mismo estado. Sin movimientos en 12 meses: `isEmpty`, estado vacío sin selector.
- `SummaryMonthsChart` tiene la prop `selected: string | null`; `monthsChartOptions(months, selected, theme, onSelect)` resalta el tick con `ticks.color`/`ticks.font` scriptables (700 y `--text`; resto 500 y `--text-muted`). `monthsChartLabel` empieza ahora por «Ingresos y gastos de los últimos 12 meses». Tests de la vista con `vi.useFakeTimers({ toFake: ['Date'] })` (hoy 24/11/2026) y el e2e con `page.clock.setFixedTime`. Los tests de la vista se montan sin router (`mountSummary()`) y eligen el mes con `chooseMonth(wrapper, 'Septiembre 2026')`; el e2e comprueba que la URL se queda en `/resumen`.
- Barras juntas: Chart.js centra cada barra en su hueco (ancho del mes × `categoryPercentage` / nº de series) y `maxBarThickness` la estrecha sin moverla, así que con pocos meses quedaban separadas. `BAR_STYLE` ya no lleva `categoryPercentage`: lo calcula `categoryPercentage(nºMeses, ancho)` en `summaryCharts.ts` (0,7, o menos cuando las barras llegan a 26 px, para que el par mida 2 × 26 / 0,9 px y queden a ~3 px). `monthsChartData(months, theme, width)` recibe el ancho, que `SummaryMonthsChart` guarda en un ref desde `onResize` de Chart.js. Si el Bloque 3 usa barras agrupadas de Chart.js, puede reutilizar `BAR_STYLE` y `categoryPercentage` igual; si son filas HTML (como dice el README del diseño), no le afecta.
- Visto al probar (sin arreglar, ya pasaba antes): al cargar directamente `/resumen` en el Vite de dev, las barras salen en negro y los ejes sin estilo, como si `readChartTheme()` leyera antes de aplicarse el CSS; entrando desde el menú se ve bien. El e2e no lo detecta.

**Bloque 3 (hecho):**
- «Por categoría» muestra por defecto barras HTML (`components/SummaryCategoryBars.vue`, prop `bars`) y, tras «Ver como tabla / Ver gráfico» (`showCategoriesTable` en la vista, botón oculto con el mes cargando o vacío), la tabla de antes, que da los ingresos por categoría. Las filas salen de `categoryBars(categories, totalExpense)` en `summaryCharts.ts`, que también exporta `share()` (antes local de la vista, la usa también la tasa de ahorro).
- Decisiones: las categorías sin gasto (Nómina) no salen en las barras; sin ninguna con gasto, «Sin gastos este mes.». Ancho de barra en % del gasto total del mes (céntimos; decisión del propietario, el diseño usaba la categoría de más gasto), igual que el % mostrado; «sin categoría» en `--sin-categoria`; barras `aria-hidden`.
- Bloque 4: probar a mano que barras y tabla de categorías coinciden en gasto y %, y que el botón «Ver como tabla» de cada tarjeta es independiente. Los tests con importes usan NBSP (`formatEuros`), no espacio normal.

**Bloque 4 (hecho, verificación):**
- Verde: phpunit (87), Vitest (157), lint, type-check y Playwright (23, Firefox). No hay casillas pendientes en la Parte 11 de docs/PLAN-v2.md.
- Pendiente: la comprobación manual en el navegador (lista del bloque 4). El mes elegido se queda en un ref de la vista, sin URL (decidido en el bloque 2).
