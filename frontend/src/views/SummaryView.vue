<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChartColumn, CircleAlert, SearchX, Upload } from '@lucide/vue'
import { api } from '@/api/client'
import type { Summary } from '@/api/summary'
import { formatEuros, formatMonth, formatPercent, formatSignedEuros } from '@/utils/format'
import { filtersFromQuery, filtersToQuery, monthPeriod, NO_FILTERS } from '@/utils/movementFilters'
import { useImportsStore } from '@/stores/imports'
import CategoryIcon from '@/components/CategoryIcon.vue'
import PeriodFilter, { type Period } from '@/components/PeriodFilter.vue'
import SummaryMonthsChart from '@/components/SummaryMonthsChart.vue'

// Pantalla Resumen (Resumen.dc.html): ingresos y gastos del periodo, por mes
// (gráfico de barras o tabla) y por categoría. Sin la variación frente al mes anterior: está pendiente
// en docs/IDEAS.md (la calculará el backend).
const route = useRoute()
const router = useRouter()
const imports = useImportsStore()
const summary = ref<Summary | null>(null)
const loading = ref(false)
const loadFailed = ref(false)

// El periodo va en la URL (?from=…&to=…) con los nombres de la API y de
// Movimientos: el mismo mes da los mismos totales en las dos pantallas.
const period = computed({
  get: (): Period => {
    const { from, to } = filtersFromQuery(route.query)
    return { from, to }
  },
  set: (value: Period) => router.push({ query: filtersToQuery({ ...NO_FILTERS, ...value }) }),
})
// Pulsar un mes en el gráfico filtra la pantalla por ese mes.
function selectMonth(month: string) {
  const { from, to } = monthPeriod(month)
  period.value = { from, to }
}

// La tarjeta de meses alterna entre el gráfico y la tabla con los mismos datos.
const showMonthsTable = ref(false)

const filtered = computed(() => period.value.from !== '' || period.value.to !== '')

const noMovements = computed(() => summary.value?.months.length === 0)
const isEmpty = computed(() => noMovements.value && !filtered.value)
const noResults = computed(() => noMovements.value && filtered.value)

// Las proporciones se calculan en céntimos enteros, sin arrastrar decimales.
const cents = (amount: string) => Math.round(Number(amount) * 100)

function share(part: string, total: string): string {
  return cents(total) === 0 ? '—' : formatPercent(cents(part) / cents(total))
}

const kpis = computed(() => {
  const totals = summary.value?.totals
  if (!totals) return []
  return [
    { label: 'Ingresos', value: formatEuros(totals.income), key: 'var(--chart-in)' },
    { label: 'Gastos', value: formatEuros(totals.expense), key: 'var(--chart-out)' },
    { label: 'Ahorro', value: formatSignedEuros(totals.net), key: null },
    { label: 'Tasa de ahorro', value: share(totals.net, totals.income), key: null },
  ]
})

const monthRows = computed(() =>
  (summary.value?.months ?? []).map((m) => ({
    month: m.month,
    label: formatMonth(m.month),
    income: formatEuros(m.income),
    expense: formatEuros(m.expense),
    net: formatSignedEuros(m.net),
  })),
)

const categoryRows = computed(() => {
  const totalExpense = summary.value?.totals.expense ?? '0'
  return (summary.value?.categories ?? []).map((c) => ({
    key: c.category?.id ?? 'none',
    category: c.category,
    name: c.category?.name ?? 'Sin categoría',
    expense: formatEuros(c.expense),
    share: share(c.expense, totalExpense),
    income: formatEuros(c.income),
  }))
})

const totalRow = computed(() => {
  const totals = summary.value!.totals
  return {
    income: formatEuros(totals.income),
    expense: formatEuros(totals.expense),
    net: formatSignedEuros(totals.net),
  }
})

const SKELETON_ROWS = 4

// Recarga al cambiar el periodo y al terminar una importación.
watch([period, () => imports.lastImportId], load, { immediate: true })

async function load() {
  loading.value = true
  loadFailed.value = false
  const params = new URLSearchParams(filtersToQuery({ ...NO_FILTERS, ...period.value })).toString()
  try {
    summary.value = await api.get<Summary>(params ? `/summary?${params}` : '/summary')
  } catch {
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="summary-view">
    <div class="summary-view__head">
      <h1 class="summary-view__title">Resumen</h1>
      <PeriodFilter v-if="!isEmpty" v-model="period" class="summary-view__period" />
    </div>

    <div v-if="loadFailed" class="g-banner g-banner--error" role="alert">
      <CircleAlert :size="18" aria-hidden="true" />
      <span>No hemos podido cargar el resumen. Inténtalo de nuevo en un momento.</span>
    </div>

    <section v-else-if="isEmpty" class="g-empty" aria-labelledby="summary-empty-title">
      <span class="g-empty__icon" aria-hidden="true"><ChartColumn :size="32" /></span>
      <h2 id="summary-empty-title" class="summary-view__empty-title">
        Aún no hay nada que resumir
      </h2>
      <p class="summary-view__empty-text">
        Carga el Excel de tu banco y aquí verás cuánto entra y cuánto sale cada mes, y en qué.
      </p>
      <button class="g-btn g-btn--primary" type="button" @click="imports.openDialog()">
        <Upload :size="18" />Cargar extracto
      </button>
    </section>

    <section v-else-if="noResults" class="g-empty" aria-labelledby="summary-none-title">
      <span class="g-empty__icon" aria-hidden="true"><SearchX :size="32" /></span>
      <h2 id="summary-none-title" class="summary-view__none-title">
        No hay movimientos en este periodo
      </h2>
      <p class="summary-view__empty-text">Prueba con otro periodo.</p>
      <button class="g-btn g-btn--ghost" type="button" @click="period = { from: '', to: '' }">
        Ver todas las fechas
      </button>
    </section>

    <template v-else>
      <section class="summary-view__kpis" aria-label="Cifras del periodo" :aria-busy="loading">
        <template v-if="loading">
          <div v-for="n in 4" :key="n" class="g-kpi">
            <span class="g-skel summary-view__skel-label"></span>
            <span class="g-skel summary-view__skel-value"></span>
          </div>
        </template>
        <template v-else>
          <div v-for="kpi in kpis" :key="kpi.label" class="g-kpi">
            <span class="g-kpi__label">
              <span
                class="g-key"
                :style="{ background: kpi.key ?? 'transparent' }"
                aria-hidden="true"
              ></span>
              {{ kpi.label }}
            </span>
            <span class="g-kpi__value">{{ kpi.value }}</span>
          </div>
        </template>
      </section>

      <div class="summary-view__cards">
        <section
          class="g-card summary-view__months"
          aria-labelledby="summary-months-title"
          :aria-busy="loading"
        >
          <div class="g-card__head summary-view__months-head">
            <h2 id="summary-months-title" class="g-card__title">Ingresos y gastos por mes</h2>
            <div class="summary-view__months-tools">
              <template v-if="!showMonthsTable">
                <span class="summary-view__legend">
                  <span class="g-key" style="background: var(--chart-in)" aria-hidden="true"></span>
                  Ingresos
                </span>
                <span class="summary-view__legend">
                  <span class="g-key" style="background: var(--chart-out)" aria-hidden="true"></span>
                  Gastos
                </span>
              </template>
              <button
                class="g-btn g-btn--ghost g-btn--sm"
                type="button"
                @click="showMonthsTable = !showMonthsTable"
              >
                {{ showMonthsTable ? 'Ver gráfico' : 'Ver como tabla' }}
              </button>
            </div>
          </div>
          <span v-if="loading && !showMonthsTable" class="g-skel summary-view__skel-chart"></span>
          <div v-else-if="loading" class="summary-view__skel">
            <span v-for="n in SKELETON_ROWS" :key="n" class="g-skel"></span>
          </div>
          <template v-else-if="!showMonthsTable">
            <SummaryMonthsChart :months="summary!.months" @select-month="selectMonth" />
            <p class="summary-view__hint">Pulsa un mes para ver solo ese mes.</p>
          </template>
          <div v-else class="summary-view__scroll">
            <table class="summary-view__table" aria-labelledby="summary-months-title">
              <thead>
                <tr>
                  <th scope="col">Mes</th>
                  <th scope="col" class="summary-view__num">Ingresos</th>
                  <th scope="col" class="summary-view__num">Gastos</th>
                  <th scope="col" class="summary-view__num">Ahorro</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in monthRows" :key="row.month">
                  <th scope="row">{{ row.label }}</th>
                  <td class="g-num summary-view__num">{{ row.income }}</td>
                  <td class="g-num summary-view__num">{{ row.expense }}</td>
                  <td class="g-num summary-view__num summary-view__strong">{{ row.net }}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td class="g-num summary-view__num">{{ totalRow.income }}</td>
                  <td class="g-num summary-view__num">{{ totalRow.expense }}</td>
                  <td class="g-num summary-view__num">{{ totalRow.net }}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section
          class="g-card summary-view__categories"
          aria-labelledby="summary-categories-title"
          :aria-busy="loading"
        >
          <!-- La Parte 11 añade aquí el gráfico por categoría. -->
          <div class="g-card__head">
            <h2 id="summary-categories-title" class="g-card__title">Por categoría</h2>
          </div>
          <div v-if="loading" class="summary-view__skel">
            <span v-for="n in SKELETON_ROWS" :key="n" class="g-skel"></span>
          </div>
          <div v-else class="summary-view__scroll">
            <table class="summary-view__table" aria-labelledby="summary-categories-title">
              <thead>
                <tr>
                  <th scope="col">Categoría</th>
                  <th scope="col" class="summary-view__num">Gastos</th>
                  <th scope="col" class="summary-view__num">% del gasto</th>
                  <th scope="col" class="summary-view__num">Ingresos</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in categoryRows" :key="row.key">
                  <th scope="row">
                    <span class="summary-view__category">
                      <CategoryIcon :category="row.category" :size="28" />{{ row.name }}
                    </span>
                  </th>
                  <td class="g-num summary-view__num summary-view__strong">{{ row.expense }}</td>
                  <td class="g-num summary-view__num summary-view__muted">{{ row.share }}</td>
                  <td class="g-num summary-view__num">{{ row.income }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.summary-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.summary-view__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.summary-view__title {
  margin: 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
}

.summary-view__period {
  flex: 0 1 280px;
}

.summary-view__empty-title,
.summary-view__none-title {
  margin: var(--space-2) 0 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
}

.summary-view__none-title {
  font: var(--text-title);
}

.summary-view__empty-text {
  margin: 0;
  max-width: 480px;
  color: var(--text-muted);
}

/* Rejilla de cifras y tarjetas del diseño (Resumen.dc.html). */
.summary-view__kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-4);
}

.summary-view__cards {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-6);
}

.summary-view__months {
  flex: 3 1 560px;
  min-width: 0;
}

.summary-view__categories {
  flex: 2 1 420px;
  min-width: 0;
}

.summary-view__skel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding-block: var(--space-2);
}

.summary-view__months-head {
  flex-wrap: wrap;
  gap: var(--space-3);
}

.summary-view__months-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-4);
  font: var(--text-small);
}

.summary-view__legend {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.summary-view__skel-chart {
  display: block;
  height: 260px;
}

.summary-view__hint {
  margin: var(--space-3) 0 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--text-muted);
}

.summary-view__skel-label {
  width: 40%;
}

.summary-view__skel-value {
  width: 70%;
  height: 24px;
  margin-top: var(--space-2);
}

.summary-view__scroll {
  overflow-x: auto;
}

.summary-view__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 20px;
}

.summary-view__table th,
.summary-view__table td {
  padding: 10px 0 10px var(--space-4);
  border-top: 1px solid var(--border);
  text-align: left;
  white-space: nowrap;
}

.summary-view__table th:first-child {
  padding-left: 0;
}

.summary-view__table th[scope='row'] {
  font-weight: 400;
}

.summary-view__table thead th {
  padding-block: var(--space-2);
  border-top: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
}

.summary-view__table tfoot th[scope='row'],
.summary-view__table tfoot td {
  border-top: 2px solid var(--border-strong);
  font-weight: 700;
}

.summary-view__table .summary-view__num {
  text-align: right;
}

.summary-view__strong {
  font-weight: 600;
}

.summary-view__muted {
  color: var(--text-muted);
}

.summary-view__category {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
}
</style>
