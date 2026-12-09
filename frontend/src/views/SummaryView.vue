<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChartColumn, CircleAlert, Upload } from '@lucide/vue'
import { api } from '@/api/client'
import type { Summary } from '@/api/summary'
import { formatEuros, formatMonth, formatSignedEuros } from '@/utils/format'
import { categoryBars, share } from '@/utils/summaryCharts'
import { monthPeriod, recentMonths, recentMonthsRange } from '@/utils/movementFilters'
import { useImportsStore } from '@/stores/imports'
import BaseDropdown from '@/components/BaseDropdown.vue'
import CategoryIcon from '@/components/CategoryIcon.vue'
import SummaryCategoryBars from '@/components/SummaryCategoryBars.vue'
import SummaryMonthsChart from '@/components/SummaryMonthsChart.vue'

// Pantalla Resumen (Resumen.dc.html), por meses. Las cifras y «Por categoría»
// son del mes elegido; el gráfico (o la tabla) de meses, siempre de los últimos
// 12 meses. Por eso hay dos peticiones a /api/summary: la del mes no se deriva
// de la de 12 meses porque allí las categorías siguen el orden del rango.
// Sin la variación frente al mes anterior: está pendiente en docs/IDEAS.md.
const imports = useImportsStore()

const today = new Date()
const monthOptions = recentMonths(today).map(({ value, label }) => ({ value, label }))

// Mes elegido. No va en la URL: se pierde al recargar o al salir de Resumen, y
// al entrar se elige el mes por defecto.
const selectedMonth = ref<string | null>(null)

const year = ref<Summary | null>(null)
const yearLoading = ref(true)
const yearFailed = ref(false)
const month = ref<Summary | null>(null)
const monthLoading = ref(true)
const monthFailed = ref(false)
const loadFailed = computed(() => yearFailed.value || monthFailed.value)

// Por defecto, el último mes con movimientos: la API da los meses del primero
// al último con movimientos del rango.
const defaultMonth = computed(() => {
  const months = year.value?.months ?? []
  return months[months.length - 1]?.month ?? null
})

// La tarjeta de meses alterna entre el gráfico y la tabla con los mismos datos.
const showMonthsTable = ref(false)

const isEmpty = computed(() => year.value?.months.length === 0)
const monthIsEmpty = computed(() => month.value?.months.length === 0)

const kpis = computed(() => {
  const totals = month.value?.totals
  if (!totals) return []
  return [
    { label: 'Ingresos', value: formatEuros(totals.income), key: 'var(--chart-in)' },
    { label: 'Gastos', value: formatEuros(totals.expense), key: 'var(--chart-out)' },
    { label: 'Ahorro', value: formatSignedEuros(totals.net), key: null },
    { label: 'Tasa de ahorro', value: share(totals.net, totals.income), key: null },
  ]
})

const monthRows = computed(() =>
  (year.value?.months ?? []).map((m) => ({
    month: m.month,
    label: formatMonth(m.month),
    income: formatEuros(m.income),
    expense: formatEuros(m.expense),
    net: formatSignedEuros(m.net),
  })),
)

const categoryBarRows = computed(() =>
  categoryBars(month.value?.categories ?? [], month.value?.totals.expense ?? '0'),
)

// La tarjeta «Por categoría» alterna entre las barras (solo gasto) y la tabla
// (gasto e ingresos).
const showCategoriesTable = ref(false)

const categoryRows = computed(() => {
  const totalExpense = month.value?.totals.expense ?? '0'
  return (month.value?.categories ?? []).map((c) => ({
    key: c.category?.id ?? 'none',
    category: c.category,
    name: c.category?.name ?? 'Sin categoría',
    expense: formatEuros(c.expense),
    share: share(c.expense, totalExpense),
    income: formatEuros(c.income),
  }))
})

// Total de los 12 meses, para la tabla de meses.
const totalRow = computed(() => {
  const totals = year.value!.totals
  return {
    income: formatEuros(totals.income),
    expense: formatEuros(totals.expense),
    net: formatSignedEuros(totals.net),
  }
})

const SKELETON_ROWS = 4

// Sin mes elegido, se pone el mes por defecto en cuanto se conoce.
watch(defaultMonth, (fallback) => {
  if (!selectedMonth.value && fallback) selectedMonth.value = fallback
})
watch(selectedMonth, (selected) => selected && loadMonth(selected))
// Tras importar cambian los dos; se conserva el mes elegido.
watch(
  () => imports.lastImportId,
  () => {
    loadYear()
    if (selectedMonth.value) loadMonth(selectedMonth.value)
  },
)
loadYear()

async function loadYear() {
  yearLoading.value = true
  yearFailed.value = false
  const params = new URLSearchParams(recentMonthsRange(today)).toString()
  try {
    year.value = await api.get<Summary>(`/summary?${params}`)
  } catch {
    yearFailed.value = true
  } finally {
    yearLoading.value = false
  }
}

async function loadMonth(selected: string) {
  monthLoading.value = true
  monthFailed.value = false
  const { from, to } = monthPeriod(selected)
  try {
    const summary = await api.get<Summary>(`/summary?${new URLSearchParams({ from, to })}`)
    // Si entretanto se ha elegido otro mes, esta respuesta ya no vale.
    if (selected === selectedMonth.value) month.value = summary
  } catch {
    monthFailed.value = true
  } finally {
    if (selected === selectedMonth.value) monthLoading.value = false
  }
}
</script>

<template>
  <div class="summary-view">
    <div class="summary-view__head">
      <h1 class="summary-view__title">Resumen</h1>
      <BaseDropdown
        v-if="!isEmpty"
        v-model="selectedMonth"
        :options="monthOptions"
        label="Mes"
        class="summary-view__period"
      />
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
        No hay movimientos en los últimos 12 meses. Carga el Excel de tu banco y aquí verás cuánto
        entra y cuánto sale cada mes, y en qué.
      </p>
      <button class="g-btn g-btn--primary" type="button" @click="imports.openDialog()">
        <Upload :size="18" />Cargar extracto
      </button>
    </section>

    <template v-else>
      <section class="summary-view__kpis" aria-label="Cifras del mes" :aria-busy="monthLoading">
        <template v-if="monthLoading">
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
          :aria-busy="yearLoading"
        >
          <div class="g-card__head summary-view__months-head">
            <h2 id="summary-months-title" class="g-card__title">
              Ingresos y gastos · últimos 12 meses
            </h2>
            <div class="summary-view__months-tools">
              <template v-if="!showMonthsTable">
                <span class="summary-view__legend">
                  <span class="g-key" style="background: var(--chart-in)" aria-hidden="true"></span>
                  Ingresos
                </span>
                <span class="summary-view__legend">
                  <span
                    class="g-key"
                    style="background: var(--chart-out)"
                    aria-hidden="true"
                  ></span>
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
          <span
            v-if="yearLoading && !showMonthsTable"
            class="g-skel summary-view__skel-chart"
          ></span>
          <div v-else-if="yearLoading" class="summary-view__skel">
            <span v-for="n in SKELETON_ROWS" :key="n" class="g-skel"></span>
          </div>
          <template v-else-if="!showMonthsTable">
            <SummaryMonthsChart
              :months="year!.months"
              :selected="selectedMonth"
              @select-month="selectedMonth = $event"
            />
            <p class="summary-view__hint">Pulsa un mes para ver sus cifras.</p>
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
          :aria-busy="monthLoading"
        >
          <div class="g-card__head">
            <h2 id="summary-categories-title" class="g-card__title">Por categoría</h2>
            <button
              v-if="!monthLoading && !monthIsEmpty"
              class="g-btn g-btn--ghost g-btn--sm"
              type="button"
              @click="showCategoriesTable = !showCategoriesTable"
            >
              {{ showCategoriesTable ? 'Ver gráfico' : 'Ver como tabla' }}
            </button>
          </div>
          <div v-if="monthLoading" class="summary-view__skel">
            <span v-for="n in SKELETON_ROWS" :key="n" class="g-skel"></span>
          </div>
          <p v-else-if="monthIsEmpty" class="summary-view__month-empty">
            No hay movimientos este mes.
          </p>
          <SummaryCategoryBars v-else-if="!showCategoriesTable" :bars="categoryBarRows" />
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

.summary-view__empty-title {
  margin: var(--space-2) 0 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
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

.summary-view__month-empty {
  margin: 0;
  padding-block: var(--space-2);
  color: var(--text-muted);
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
