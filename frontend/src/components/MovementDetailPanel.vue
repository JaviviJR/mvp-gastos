<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CircleAlert, MousePointerClick, X } from '@lucide/vue'
import { api } from '@/api/client'
import { formatDate, formatDayHeader, formatEuros, formatSignedEuros } from '@/utils/format'
import type { CategorizeResult, Movement } from '@/api/movements'
import { useCategoriesStore } from '@/stores/categories'
import BaseDropdown from './BaseDropdown.vue'
import CategoryIcon from './CategoryIcon.vue'

// Panel de detalle de Movimientos (docs/design/Gastos/components/DetailPanel):
// datos del movimiento elegido y su categoría, que se guarda con «Guardar».
// Al guardar se queda abierto con el cambio aplicado.
const props = defineProps<{ movement: Movement | null }>()
const emit = defineEmits<{ close: []; saved: [result: CategorizeResult] }>()

const categories = useCategoriesStore()
const categoryId = ref<number | null>(null)
const applyToSame = ref(true)
const saving = ref(false)
const saveFailed = ref(false)
const loadFailed = ref(false)
const savedMessage = ref('')

const options = computed(() => [
  ...categories.items.map((c) => ({ value: c.id, label: c.name })),
  { value: null, label: 'Sin categoría' },
])

const sameLabel = computed(() => {
  const n = props.movement!.sameDescriptionCount
  return n === 1
    ? 'Aplicar también a 1 movimiento con la misma descripción'
    : `Aplicar también a ${n} movimientos con la misma descripción`
})

// Al elegir otro movimiento se parte de su categoría actual. Las categorías se
// piden la primera vez que se abre un movimiento.
watch(
  () => props.movement?.id,
  () => {
    categoryId.value = props.movement?.category?.id ?? null
    applyToSame.value = true
    saveFailed.value = false
    savedMessage.value = ''
    if (props.movement && !categories.loaded) loadCategories()
  },
  { immediate: true },
)

async function loadCategories() {
  loadFailed.value = false
  try {
    await categories.load()
  } catch {
    loadFailed.value = true
  }
}

function categoryById(id: number | null) {
  return categories.items.find((c) => c.id === id) ?? null
}

async function save() {
  saving.value = true
  saveFailed.value = false
  savedMessage.value = ''
  try {
    const result = await api.patch<CategorizeResult>(`/movements/${props.movement!.id}/category`, {
      categoryId: categoryId.value,
      applyToSame: applyToSame.value && props.movement!.sameDescriptionCount > 0,
    })
    savedMessage.value =
      result.updated === 1
        ? '1 movimiento actualizado'
        : `${result.updated} movimientos actualizados`
    emit('saved', result)
  } catch {
    saveFailed.value = true
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <aside class="g-panel" aria-label="Panel de detalle">
    <template v-if="movement">
      <div class="g-panel__head">
        <span>Detalle del movimiento</span>
        <button
          class="g-btn g-btn--icon detail-panel__close"
          type="button"
          aria-label="Cerrar"
          @click="emit('close')"
        >
          <X :size="18" />
        </button>
      </div>
      <div class="g-panel__body">
        <div class="detail-panel__summary">
          <CategoryIcon :category="movement.category" :size="48" />
          <div>
            <h2 class="detail-panel__concept">{{ movement.description }}</h2>
            <div class="detail-panel__muted">{{ formatDayHeader(movement.bookingDate) }}</div>
          </div>
          <div class="g-amount-lg" :class="{ 'detail-panel__income': Number(movement.amount) > 0 }">
            {{ formatSignedEuros(movement.amount) }}
          </div>
          <div class="detail-panel__muted">
            Saldo después: <span class="num">{{ formatEuros(movement.balance) }}</span>
          </div>
        </div>

        <section class="detail-panel__section" aria-labelledby="detail-category-title">
          <h3 id="detail-category-title" class="detail-panel__heading">Categoría</h3>
          <div v-if="loadFailed" class="g-banner g-banner--error" role="alert">
            <CircleAlert :size="18" />
            <span>No hemos podido cargar tus categorías. Inténtalo de nuevo en un momento.</span>
          </div>
          <BaseDropdown
            v-model="categoryId"
            class="detail-panel__dropdown"
            :options="options"
            label="Categoría del movimiento"
          >
            <template #icon="{ value }">
              <CategoryIcon :category="categoryById(value)" :size="28" />
            </template>
          </BaseDropdown>
          <label v-if="movement.sameDescriptionCount > 0" class="g-check g-check--box">
            <input v-model="applyToSame" type="checkbox" />
            <span class="g-check__text"
              ><strong>{{ sameLabel }}</strong></span
            >
          </label>
        </section>

        <section class="detail-panel__section" aria-labelledby="detail-bank-title">
          <h3 id="detail-bank-title" class="detail-panel__heading">Datos del banco</h3>
          <dl class="detail-panel__kv">
            <div class="g-kv">
              <dt>Fecha contable</dt>
              <dd>{{ formatDate(movement.bookingDate) }}</dd>
            </div>
            <div class="g-kv">
              <dt>Fecha valor</dt>
              <dd>{{ formatDate(movement.valueDate) }}</dd>
            </div>
            <div class="g-kv">
              <dt>Descripción</dt>
              <dd>{{ movement.description }}</dd>
            </div>
            <div class="g-kv">
              <dt>Divisa</dt>
              <dd>{{ movement.currency }}</dd>
            </div>
          </dl>
        </section>

        <div v-if="saveFailed" class="g-banner g-banner--error" role="alert">
          <CircleAlert :size="18" />
          <span>No hemos podido guardar la categoría. Inténtalo de nuevo en un momento.</span>
        </div>
        <div class="detail-panel__actions">
          <p class="detail-panel__saved" role="status">{{ savedMessage }}</p>
          <button class="g-btn g-btn--secondary" type="button" @click="emit('close')">
            Cerrar
          </button>
          <button class="g-btn g-btn--primary" type="button" :disabled="saving" @click="save">
            Guardar
          </button>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="g-panel__head"><span>Detalle</span></div>
      <div class="g-panel__body">
        <p class="detail-panel__empty">
          <MousePointerClick :size="20" aria-hidden="true" />
          <span
            >Selecciona un movimiento de la lista para ver su detalle y cambiar su categoría.</span
          >
        </p>
      </div>
    </template>
  </aside>
</template>

<style scoped>
.detail-panel__close {
  width: 40px;
  min-height: 40px;
  background: var(--surface-muted);
  color: var(--text);
}

.detail-panel__summary {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.detail-panel__concept {
  margin: 0;
  font: var(--text-title);
  overflow-wrap: anywhere;
}

.detail-panel__muted {
  font: var(--text-small);
  color: var(--text-muted);
}

.detail-panel__income {
  color: var(--income);
}

.detail-panel__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.detail-panel__heading {
  margin: 0;
  font: var(--text-subtitle);
}

/* Botón grande del diseño, con el círculo de la categoría a la izquierda. */
.detail-panel__dropdown :deep(.g-dd__btn) {
  height: 48px;
  padding-left: 9px;
  font-weight: 500;
}

.detail-panel__kv {
  margin: 0;
}

.detail-panel__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
}

.detail-panel__saved {
  margin: 0 auto 0 0;
  font: var(--text-small);
  color: var(--income);
}

.detail-panel__empty {
  display: flex;
  gap: var(--space-3);
  align-items: flex-start;
  margin: 0;
  color: var(--text-muted);
}
</style>
