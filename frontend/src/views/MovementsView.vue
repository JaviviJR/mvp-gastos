<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronLeft, ChevronRight, CircleAlert, FileUp, SearchX, Upload } from '@lucide/vue'
import { api } from '@/api/client'
import { formatDate, formatDayHeader, formatEuros, formatSignedEuros } from '@/utils/format'
import type { Movement } from '@/api/movements'
import {
  filtersFromQuery,
  filtersToQuery,
  hasFilters,
  NO_FILTERS,
  type MovementFilters as Filters,
} from '@/utils/movementFilters'
import { useImportsStore } from '@/stores/imports'
import CategoryIcon from '@/components/CategoryIcon.vue'
import MovementDetailPanel from '@/components/MovementDetailPanel.vue'
import MovementFilters from '@/components/MovementFilters.vue'

// Respuesta de GET /api/movements.
interface MovementPage {
  items: Movement[]
  page: number
  perPage: number
  total: number
}

const FIRST_STEPS = [
  {
    n: 1,
    title: 'Descarga el Excel',
    text: 'En tu banca online, entra en «Movimientos» y pulsa «Descargar».',
  },
  {
    n: 2,
    title: 'Súbelo a Gastos',
    text: 'Leemos el Excel de tu banco y descartamos los duplicados.',
  },
  {
    n: 3,
    title: 'Revisa y categoriza',
    text: 'Cambia la categoría de lo que no cuadre o pide una sugerencia.',
  },
]

const route = useRoute()
const router = useRouter()
const imports = useImportsStore()
const data = ref<MovementPage | null>(null)
const loadFailed = ref(false)
// Movimiento abierto en el panel de detalle.
const selectedId = ref<number | null>(null)
const selected = computed(() => data.value?.items.find((m) => m.id === selectedId.value) ?? null)

// La página va en la URL (?page=2). Cualquier valor raro cuenta como la primera.
const page = computed(() => {
  const n = Number(route.query.page)
  return Number.isInteger(n) && n > 0 ? n : 1
})

// Los filtros también van en la URL (?q=…&category=none), con los nombres de la API.
const filters = computed({
  get: () => filtersFromQuery(route.query),
  // Al cambiar un filtro se vuelve a la primera página.
  set: (value: Filters) => router.push({ query: filtersToQuery(value) }),
})
const filtered = computed(() => hasFilters(filters.value))

// Sin movimientos y sin filtros: primer uso. Con filtros, solo no hay resultados.
const isEmpty = computed(() => data.value?.total === 0 && !filtered.value)
const noResults = computed(() => data.value?.total === 0 && filtered.value)
const pageCount = computed(() =>
  data.value ? Math.max(1, Math.ceil(data.value.total / data.value.perPage)) : 1,
)
const countLabel = computed(() => {
  const total = data.value!.total
  return total === 1 ? '1 movimiento' : `${total} movimientos`
})

// Agrupa por fecha contable, con el neto del día (de los movimientos de esta página).
// Los importes se suman en céntimos para no arrastrar errores de coma flotante.
const days = computed(() => {
  const groups: { date: string; cents: number; movements: Movement[] }[] = []
  for (const movement of data.value?.items ?? []) {
    let day = groups[groups.length - 1]
    if (day?.date !== movement.bookingDate) {
      day = { date: movement.bookingDate, cents: 0, movements: [] }
      groups.push(day)
    }
    day.cents += Math.round(Number(movement.amount) * 100)
    day.movements.push(movement)
  }
  return groups.map((day) => ({
    date: day.date,
    label: formatDayHeader(day.date),
    net: formatSignedEuros((day.cents / 100).toFixed(2)),
    movements: day.movements,
  }))
})

// Recarga al cambiar de página o de filtros y al terminar una importación.
// https://router.vuejs.org/guide/essentials/dynamic-matching.html#Reacting-to-Params-Changes
watch([page, filters, () => imports.lastImportId], load, { immediate: true })

async function load() {
  loadFailed.value = false
  const params = new URLSearchParams({ ...filtersToQuery(filters.value), page: String(page.value) })
  try {
    data.value = await api.get<MovementPage>(`/movements?${params}`)
  } catch {
    loadFailed.value = true
  }
}

function goToPage(n: number) {
  const query = filtersToQuery(filters.value)
  router.push({ query: n === 1 ? query : { ...query, page: String(n) } })
}

function toggle(movement: Movement) {
  selectedId.value = selectedId.value === movement.id ? null : movement.id
}

function isIncome(movement: Movement) {
  return Number(movement.amount) > 0
}
</script>

<template>
  <div class="movements-view">
    <div>
      <h1 class="movements-view__title">Movimientos</h1>
      <p v-if="isEmpty" class="movements-view__subtitle">Aún no has cargado ningún extracto</p>
    </div>

    <div v-if="loadFailed" class="g-banner g-banner--error" role="alert">
      <CircleAlert :size="18" aria-hidden="true" />
      <span>No hemos podido cargar los movimientos. Inténtalo de nuevo en un momento.</span>
    </div>

    <section v-if="isEmpty" class="g-empty" aria-labelledby="movements-empty-title">
      <span class="g-empty__icon" aria-hidden="true"><FileUp :size="32" /></span>
      <h2 id="movements-empty-title" class="movements-view__empty-title">
        Carga tu primer extracto
      </h2>
      <p class="movements-view__empty-text">
        Descarga los movimientos de tu cuenta en Excel desde la web de tu banco y súbelos aquí. Los
        ordenamos por día y les ponemos categoría para que veas en qué se va tu dinero.
      </p>
      <button class="g-btn g-btn--primary" type="button" @click="imports.openDialog()">
        <Upload :size="18" />Cargar extracto
      </button>
      <p class="movements-view__empty-hint">Excel (.xlsx) de tu banco · hasta 10 MB</p>
      <ol class="movements-view__steps">
        <li v-for="step in FIRST_STEPS" :key="step.n" class="movements-view__step">
          <span class="movements-view__step-n" aria-hidden="true">{{ step.n }}</span>
          <span>
            <strong class="movements-view__step-title">{{ step.title }}</strong>
            <span class="movements-view__step-text">{{ step.text }}</span>
          </span>
        </li>
      </ol>
    </section>

    <MovementFilters v-if="data && !isEmpty" v-model="filters" />

    <section v-if="noResults" class="g-empty" aria-labelledby="movements-none-title">
      <span class="g-empty__icon" aria-hidden="true"><SearchX :size="32" /></span>
      <h2 id="movements-none-title" class="movements-view__none-title">
        No hay movimientos con estos filtros
      </h2>
      <p class="movements-view__empty-text">
        Prueba con otro periodo, otra categoría u otro texto.
      </p>
      <button class="g-btn g-btn--ghost" type="button" @click="filters = { ...NO_FILTERS }">
        Limpiar filtros
      </button>
    </section>

    <div v-else-if="data && !isEmpty" class="g-layout">
      <section class="g-card g-card--flush g-layout__main" aria-label="Lista de movimientos">
        <div class="g-listbar">
          <span>{{ countLabel }}</span>
        </div>
        <div class="movements-view__cols movements-view__head" aria-hidden="true">
          <span></span>
          <span>Concepto</span>
          <span class="movements-view__category">Categoría</span>
          <span class="movements-view__right">Importe</span>
          <span class="movements-view__right movements-view__balance">Saldo</span>
        </div>
        <ul class="g-list">
          <template v-for="day in days" :key="day.date">
            <li class="g-list__day movements-view__day">
              <span>{{ day.label }}</span>
              <span class="g-num">{{ day.net }}</span>
            </li>
            <li v-for="movement in day.movements" :key="movement.id">
              <button
                class="g-row movements-view__cols movements-view__row"
                :class="{ 'is-sel': movement.id === selectedId }"
                type="button"
                :aria-pressed="movement.id === selectedId"
                @click="toggle(movement)"
              >
                <CategoryIcon :category="movement.category" />
                <span class="g-row__main">
                  <span class="g-row__concept movements-view__block">{{
                    movement.description
                  }}</span>
                  <span class="g-row__meta movements-view__block">
                    Valor {{ formatDate(movement.valueDate) }}
                  </span>
                </span>
                <span class="movements-view__category">
                  <span
                    class="g-chip"
                    :style="movement.category && { '--c': `var(--cat-${movement.category.color})` }"
                  >
                    <span class="g-chip__dot"></span
                    >{{ movement.category?.name ?? 'Sin categoría' }}
                  </span>
                </span>
                <span
                  class="g-row__amount"
                  :class="{ 'movements-view__income': isIncome(movement) }"
                >
                  {{ formatSignedEuros(movement.amount) }}
                </span>
                <span class="g-row__balance movements-view__right movements-view__balance">
                  {{ formatEuros(movement.balance) }}
                </span>
              </button>
            </li>
          </template>
        </ul>
        <nav v-if="pageCount > 1" class="movements-view__pager" aria-label="Páginas">
          <button
            class="g-btn g-btn--secondary g-btn--sm"
            type="button"
            :disabled="page <= 1"
            @click="goToPage(page - 1)"
          >
            <ChevronLeft :size="16" />Anterior
          </button>
          <span>Página {{ page }} de {{ pageCount }}</span>
          <button
            class="g-btn g-btn--secondary g-btn--sm"
            type="button"
            :disabled="page >= pageCount"
            @click="goToPage(page + 1)"
          >
            Siguiente<ChevronRight :size="16" />
          </button>
        </nav>
      </section>
      <MovementDetailPanel :movement="selected" @close="selectedId = null" @saved="load" />
    </div>
  </div>
</template>

<style scoped>
.movements-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.movements-view__title {
  margin: 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
}

.movements-view__subtitle {
  margin: var(--space-1) 0 0;
  color: var(--text-muted);
}

/* Columnas del diseño (Main.dc.html): icono, concepto, categoría, importe y saldo. */
.movements-view__cols {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) 170px 130px 120px;
  gap: var(--space-4);
  align-items: center;
}

.movements-view__head {
  padding: 10px var(--space-6);
  font: 600 12px/16px var(--font-sans);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border);
}

.movements-view__day,
.movements-view__row {
  padding-left: var(--space-6);
  padding-right: var(--space-6);
}

.movements-view__block {
  display: block;
}

.movements-view__right {
  text-align: right;
}

.movements-view__income {
  color: var(--income);
}

.movements-view__pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-6);
  border-top: 1px solid var(--border);
  font: var(--text-small);
  color: var(--text-muted);
}

.movements-view__empty-title {
  margin: var(--space-2) 0 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
}

.movements-view__none-title {
  margin: 0;
  font: var(--text-title);
}

.movements-view__empty-text {
  margin: 0;
  max-width: 520px;
  color: var(--text-muted);
}

.movements-view__empty-hint {
  margin: 0;
  font: var(--text-small);
  color: var(--text-muted);
}

.movements-view__steps {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-3);
  width: 100%;
  max-width: 820px;
  margin: var(--space-4) 0 0;
  padding: 0;
  list-style: none;
}

.movements-view__step {
  display: flex;
  gap: var(--space-3);
  align-items: flex-start;
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--surface-muted);
  text-align: left;
}

.movements-view__step-n {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  background: var(--primary);
  color: var(--on-primary);
  font: 700 13px/1 var(--font-sans);
}

.movements-view__step-title {
  display: block;
  font-weight: 600;
}

.movements-view__step-text {
  display: block;
  font: var(--text-small);
  color: var(--text-muted);
}

/* Pantallas estrechas: solo caben el icono, el concepto y el importe. */
@media (max-width: 720px) {
  .movements-view__cols {
    grid-template-columns: 40px minmax(0, 1fr) auto;
  }

  .movements-view__head,
  .movements-view__category,
  .movements-view__balance {
    display: none;
  }
}
</style>
