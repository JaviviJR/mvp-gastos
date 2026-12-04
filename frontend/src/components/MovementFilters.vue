<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Calendar, Search } from '@lucide/vue'
import { formatDate, parseAmount, parseDate } from '@/utils/format'
import { recentMonths, UNCATEGORIZED, type MovementFilters } from '@/utils/movementFilters'
import { useCategoriesStore } from '@/stores/categories'
import BaseDropdown from './BaseDropdown.vue'
import CategoryIcon from './CategoryIcon.vue'

// Barra de filtros de Movimientos (docs/design/Gastos/README.md, «Movimientos»;
// pantalla FiltroPeriodo): búsqueda, periodo, categoría, tipo e importe. Cada
// cambio emite los filtros completos. El texto y los importes se aplican al
// pulsar Intro o salir del campo (evento change).
const filters = defineModel<MovementFilters>({ required: true })

const categories = useCategoriesStore()

const ALL = ''
const CUSTOM = 'custom'
const months = recentMonths(new Date())

const KINDS = [
  { value: '', label: 'Todos' },
  { value: 'expense', label: 'Gastos' },
  { value: 'income', label: 'Ingresos' },
] as const

function update(changes: Partial<MovementFilters>) {
  filters.value = { ...filters.value, ...changes }
}

// Las categorías hacen falta para el desplegable y para la etiqueta de la elegida.
// Si fallan, el desplegable se queda con «Todas» y «Sin categoría».
onMounted(() => {
  if (!categories.loaded) categories.load().catch(() => {})
})

// --- Periodo: todas las fechas, un mes reciente o un rango personalizado.

const customLabel = computed(() => {
  const { from, to } = filters.value
  if (from && to) return `${formatDate(from)} – ${formatDate(to)}`
  if (from) return `Desde ${formatDate(from)}`
  if (to) return `Hasta ${formatDate(to)}`
  return ''
})

const period = computed({
  get() {
    const { from, to } = filters.value
    if (!from && !to) return ALL
    return months.find((m) => m.from === from && m.to === to)?.value ?? CUSTOM
  },
  set(value: string) {
    const month = months.find((m) => m.value === value)
    if (value === ALL) update({ from: '', to: '' })
    else if (month) update({ from: month.from, to: month.to })
  },
})

// El rango activo aparece como opción elegida al final de la lista.
const periodOptions = computed(() => [
  { value: ALL, label: 'Todas las fechas' },
  ...months.map((m) => ({ value: m.value, label: m.label })),
  ...(period.value === CUSTOM ? [{ value: CUSTOM, label: customLabel.value }] : []),
])

const fromText = ref('')
const toText = ref('')
const rangeInvalid = ref(false)

watch(
  () => [filters.value.from, filters.value.to],
  ([from, to]) => {
    fromText.value = from ? formatDate(from) : ''
    toText.value = to ? formatDate(to) : ''
    rangeInvalid.value = false
  },
  { immediate: true },
)

// Hace falta al menos una fecha; si van al revés, se intercambian.
function applyRange(close: () => void) {
  const from = fromText.value.trim() ? parseDate(fromText.value) : ''
  const to = toText.value.trim() ? parseDate(toText.value) : ''
  if (from === null || to === null || (!from && !to)) {
    rangeInvalid.value = true
    return
  }
  update(from && to && from > to ? { from: to, to: from } : { from, to })
  close()
}

// --- Categoría

const categoryOptions = computed(() => [
  { value: ALL, label: 'Todas las categorías' },
  ...categories.items.map((c) => ({ value: String(c.id), label: c.name })),
  { value: UNCATEGORIZED, label: 'Sin categoría' },
])

const category = computed({
  get: () => filters.value.category,
  set: (value: string) => update({ category: value }),
})

function categoryFor(value: string) {
  return categories.items.find((c) => String(c.id) === value) ?? null
}

// --- Texto e importes

function onSearch(event: Event) {
  update({ q: (event.target as HTMLInputElement).value.trim() })
}

const invalidAmount = ref({ min: false, max: false })

watch(
  () => [filters.value.min, filters.value.max],
  () => (invalidAmount.value = { min: false, max: false }),
)

// Un importe no válido se marca y no se aplica.
function onAmount(key: 'min' | 'max', event: Event) {
  const text = (event.target as HTMLInputElement).value.trim()
  const amount = text === '' ? '' : parseAmount(text)
  invalidAmount.value[key] = amount === null
  if (amount !== null) update({ [key]: amount })
}

// '20.50' → '20,50', como se escribe.
function amountText(amount: string) {
  return amount.replace('.', ',')
}
</script>

<template>
  <section class="g-filters" aria-label="Filtros">
    <label class="g-field__control movement-filters__search">
      <span class="g-sr">Buscar</span>
      <Search aria-hidden="true" />
      <input
        class="g-input"
        type="search"
        placeholder="Buscar concepto o comercio"
        :value="filters.q"
        @change="onSearch"
      />
    </label>

    <BaseDropdown
      v-model="period"
      class="movement-filters__period"
      :options="periodOptions"
      label="Periodo"
    >
      <template #icon="{ place }">
        <Calendar v-if="place === 'button'" class="movement-filters__muted" :size="18" />
      </template>
      <template #footer="{ close }">
        <div class="g-dd__range">
          <label>
            Desde
            <input
              v-model="fromText"
              class="g-input g-input--sm"
              type="text"
              inputmode="numeric"
              placeholder="dd/mm/aaaa"
              :aria-invalid="rangeInvalid"
              @keydown.enter="applyRange(close)"
            />
          </label>
          <label>
            Hasta
            <input
              v-model="toText"
              class="g-input g-input--sm"
              type="text"
              inputmode="numeric"
              placeholder="dd/mm/aaaa"
              :aria-invalid="rangeInvalid"
              @keydown.enter="applyRange(close)"
            />
          </label>
          <p v-if="rangeInvalid" class="movement-filters__error" role="alert">
            Escribe al menos una fecha como dd/mm/aaaa.
          </p>
          <button class="g-btn g-btn--primary g-btn--sm" type="button" @click="applyRange(close)">
            Aplicar
          </button>
        </div>
      </template>
    </BaseDropdown>

    <BaseDropdown
      v-model="category"
      class="movement-filters__category"
      :options="categoryOptions"
      label="Categoría"
    >
      <template #icon="{ value, place }">
        <span
          v-if="place === 'button' && value !== ''"
          class="movement-filters__dot"
          :style="{
            background: categoryFor(value)
              ? `var(--cat-${categoryFor(value)!.color})`
              : 'var(--sin-categoria)',
          }"
          aria-hidden="true"
        ></span>
        <CategoryIcon
          v-else-if="place === 'option' && value !== ''"
          :category="categoryFor(value)"
          :size="28"
        />
      </template>
    </BaseDropdown>

    <div class="g-seg" role="group" aria-label="Tipo de movimiento">
      <button
        v-for="kind in KINDS"
        :key="kind.value"
        class="g-seg__opt"
        type="button"
        :aria-pressed="filters.type === kind.value"
        @click="update({ type: kind.value })"
      >
        {{ kind.label }}
      </button>
    </div>

    <div class="g-range" role="group" aria-label="Importe">
      <input
        class="g-input g-input--num"
        type="text"
        inputmode="decimal"
        placeholder="Mín. €"
        aria-label="Importe mínimo"
        :value="amountText(filters.min)"
        :aria-invalid="invalidAmount.min"
        @change="onAmount('min', $event)"
      />
      <span class="g-range__sep" aria-hidden="true">–</span>
      <input
        class="g-input g-input--num"
        type="text"
        inputmode="decimal"
        placeholder="Máx. €"
        aria-label="Importe máximo"
        :value="amountText(filters.max)"
        :aria-invalid="invalidAmount.max"
        @change="onAmount('max', $event)"
      />
    </div>
  </section>
</template>

<style scoped>
/* Anchos de la barra del diseño (FiltroPeriodo.dc.html). */
.movement-filters__search {
  flex: 1 1 220px;
  min-width: 200px;
}

.movement-filters__period {
  flex: 0 0 250px;
}

.movement-filters__category {
  flex: 0 0 220px;
}

.movement-filters__muted {
  flex: none;
  color: var(--text-muted);
}

.movement-filters__dot {
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: var(--radius-full);
}

.movement-filters__error {
  grid-column: 1 / -1;
  margin: 0;
  font: var(--text-small);
  color: var(--expense);
}

.g-filters [aria-invalid='true'] {
  border-color: var(--expense);
}
</style>
