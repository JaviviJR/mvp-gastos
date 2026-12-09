<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Search } from '@lucide/vue'
import { parseAmount } from '@/utils/format'
import { UNCATEGORIZED, type MovementFilters } from '@/utils/movementFilters'
import { useCategoriesStore } from '@/stores/categories'
import BaseDropdown from './BaseDropdown.vue'
import CategoryIcon from './CategoryIcon.vue'
import PeriodFilter, { type Period } from './PeriodFilter.vue'

// Barra de filtros de Movimientos (docs/design/Gastos/README.md, «Movimientos»;
// pantalla FiltroPeriodo): búsqueda, periodo, categoría, tipo e importe. Cada
// cambio emite los filtros completos. El texto y los importes se aplican al
// pulsar Intro o salir del campo (evento change).
const filters = defineModel<MovementFilters>({ required: true })

const categories = useCategoriesStore()

const ALL = ''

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

// --- Periodo (componente PeriodFilter)

const period = computed({
  get: () => ({ from: filters.value.from, to: filters.value.to }),
  set: (value: Period) => update(value),
})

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

    <PeriodFilter v-model="period" class="movement-filters__period" />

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

.movement-filters__dot {
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: var(--radius-full);
}

.g-filters [aria-invalid='true'] {
  border-color: var(--expense);
}
</style>
