# Prompts — Parte 11: Gráficos

Tres bloques (sesiones limpias), en orden. Cada uno deja en el repo lo
necesario para que el siguiente no tenga que reconstruir el contexto. No hacer
commit entre bloques salvo que yo lo diga.

---

## Bloque 1 — Gráfico de barras por mes · Modelo: Opus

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

## Bloque 2 — Gasto por categoría con barras · Modelo: Sonnet

Motivo: marcado HTML con clases y tokens que ya existen, siguiendo el diseño y
el patrón que deja el Bloque 1. Sin librerías nuevas.

```
Lee AGENTS.md, frontend/AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 11 —
Gráficos". El gráfico de barras por mes ya está hecho (Bloque 1): lee las
«Notas entre bloques» al final de docs/prompts/parte-11.md. En esta sesión haz
SOLO el gráfico de gasto por categoría en la pantalla Resumen, con sus tests.
NO toques el gráfico por mes ni el backend. NO añadas la variación frente al
mes anterior (está en docs/IDEAS.md, fuera del plan).

Contexto ya resuelto, para no explorar de más:
- Todo en Docker: `docker compose exec node ...`.
- API: docs/api/summary.md y frontend/src/api/summary.ts. `categories` llega
  de mayor a menor `expense` y «sin categoría» (`category: null`) siempre la
  última. Importes en texto; cuentas en céntimos.
- Vista: frontend/src/views/SummaryView.vue, tarjeta «Por categoría» (hoy una
  tabla con Categoría, Gastos, % del gasto, Ingresos) y el computed
  `categoryRows` con `share()`, que ya calcula el % del gasto.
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
    categorías pueden compartir color). Por eso la Parte 11 cumple «barras o
    donut» con barras.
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
2. Implementa con el estado de carga (esqueleto) que ya usa la vista. Barras
   `aria-hidden`; el nombre, el importe y el % se leen como texto.
3. Tests Vitest: ancho de cada barra respecto a la de más gasto (en céntimos),
   orden con «sin categoría» la última y en `--sin-categoria`, % del gasto,
   categorías sin gasto según lo acordado, alternar con la tabla. Ajusta
   frontend/src/views/__tests__/SummaryView.spec.ts.
4. e2e: amplía frontend/e2e/summary.spec.ts: se ven las filas de categoría con
   su importe y cambian al elegir otro periodo.
5. En verde: `docker compose exec node npm run test:unit -- --run`,
   `docker compose exec node npm run lint`, `docker compose exec node npm run
   type-check` y `docker compose run --rm playwright npx playwright test
   e2e/summary.spec.ts`.
6. Marca en docs/PLAN-v2.md «Gráfico por categoría (barras o donut)» y «Test
   Vitest: los gráficos reciben los datos esperados» (quita la nota que dejó
   el Bloque 1). Apunta en «Notas entre bloques» lo que el Bloque 3 deba
   comprobar. Resumen breve y detente.
```

---

## Bloque 3 — Criterio de terminado · Modelo: Haiku

Motivo: solo ejecutar tests, comprobar en el navegador y marcar casillas. Sin
decisiones.

```
Lee AGENTS.md y, de docs/PLAN-v2.md, solo la "Parte 11 — Gráficos". Los dos
gráficos de Resumen ya están hechos (Bloques 1 y 2): lee las «Notas entre
bloques» al final de docs/prompts/parte-11.md. En esta sesión NO implementes
nada nuevo: solo comprueba el criterio de terminado.

1. Ejecuta todos los tests:
   - `docker compose exec php bin/phpunit`
   - `docker compose exec node npm run test:unit -- --run`
   - `docker compose exec node npm run lint`
   - `docker compose exec node npm run type-check`
   - `docker compose run --rm playwright`
2. Con la app en marcha (`docker compose up -d --build`, http://localhost:8080)
   y datos reales de dev, en Resumen:
   - Se ven los dos gráficos.
   - Al cambiar el periodo (todas las fechas, un mes, un rango personalizado)
     cambian los dos, y coinciden con las tablas de «Ver como tabla».
   - Al pulsar un mes en el gráfico, el periodo pasa a ese mes.
   - En tema Claro, Oscuro y Sistema los colores del gráfico por mes son los
     de `--chart-in`/`--chart-out` y cambian al cambiar el tema sin recargar.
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
- La vista alterna el gráfico y la tabla con `showMonthsTable` (botón «Ver como tabla / Ver gráfico»; la leyenda `g-key` solo se ve con el gráfico).
- Tests: `global.stubs: { Bar: true }` NO funciona (Bar de vue-chartjs no tiene nombre y Vue Test Utils no lo encuentra en `setupState`). Se usa `vi.mock('vue-chartjs')` con un stub `BarChartStub` (ver `SummaryMonthsChart.spec.ts`). En `SummaryView.spec.ts` se hace stub de `SummaryMonthsChart`, que sí funciona.
