<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Calendar } from '@lucide/vue'
import { formatDate, parseDate } from '@/utils/format'
import { recentMonths } from '@/utils/movementFilters'
import BaseDropdown from './BaseDropdown.vue'

// Selector de periodo (pantalla FiltroPeriodo del diseño): todas las fechas, uno
// de los últimos 12 meses o un rango personalizado en dd/mm/aaaa. Lo usan
// Movimientos y Resumen. Fechas en aaaa-mm-dd, incluidas; '' es sin límite.
export interface Period {
  from: string
  to: string
}

const period = defineModel<Period>({ required: true })

const ALL = ''
const CUSTOM = 'custom'
const months = recentMonths(new Date())

const customLabel = computed(() => {
  const { from, to } = period.value
  if (from && to) return `${formatDate(from)} – ${formatDate(to)}`
  if (from) return `Desde ${formatDate(from)}`
  if (to) return `Hasta ${formatDate(to)}`
  return ''
})

const selected = computed({
  get() {
    const { from, to } = period.value
    if (!from && !to) return ALL
    return months.find((m) => m.from === from && m.to === to)?.value ?? CUSTOM
  },
  set(value: string) {
    const month = months.find((m) => m.value === value)
    if (value === ALL) period.value = { from: '', to: '' }
    else if (month) period.value = { from: month.from, to: month.to }
  },
})

// El rango activo aparece como opción elegida al final de la lista.
const options = computed(() => [
  { value: ALL, label: 'Todas las fechas' },
  ...months.map((m) => ({ value: m.value, label: m.label })),
  ...(selected.value === CUSTOM ? [{ value: CUSTOM, label: customLabel.value }] : []),
])

const fromText = ref('')
const toText = ref('')
const rangeInvalid = ref(false)

watch(
  () => [period.value.from, period.value.to],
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
  period.value = from && to && from > to ? { from: to, to: from } : { from, to }
  close()
}
</script>

<template>
  <BaseDropdown v-model="selected" :options="options" label="Periodo">
    <template #icon="{ place }">
      <Calendar v-if="place === 'button'" class="period-filter__muted" :size="18" />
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
        <p v-if="rangeInvalid" class="period-filter__error" role="alert">
          Escribe al menos una fecha como dd/mm/aaaa.
        </p>
        <button class="g-btn g-btn--primary g-btn--sm" type="button" @click="applyRange(close)">
          Aplicar
        </button>
      </div>
    </template>
  </BaseDropdown>
</template>

<style scoped>
.period-filter__muted {
  flex: none;
  color: var(--text-muted);
}

.period-filter__error {
  grid-column: 1 / -1;
  margin: 0;
  font: var(--text-small);
  color: var(--expense);
}

[aria-invalid='true'] {
  border-color: var(--expense);
}
</style>
