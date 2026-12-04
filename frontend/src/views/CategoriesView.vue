<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CircleAlert, Pencil, Plus, Tag, Trash2 } from '@lucide/vue'
import { suggestColor } from '@/utils/categories'
import { useCategoriesStore, type CategoryWithCount } from '@/stores/categories'
import BaseDialog from '@/components/BaseDialog.vue'
import CategoryDialog from '@/components/CategoryDialog.vue'
import CategoryIcon from '@/components/CategoryIcon.vue'

// Pantalla Categorías (Categorias.dc.html): lista con su número de movimientos,
// crear y editar en un modal, y borrar tras confirmar.
const categories = useCategoriesStore()
const loadFailed = ref(false)
const deleteFailed = ref(false)
const formOpen = ref(false)
const editing = ref<CategoryWithCount | null>(null)
const deleteOpen = ref(false)
const deleting = ref<CategoryWithCount | null>(null)

const countLabel = computed(() =>
  categories.items.length === 1 ? '1 categoría' : `${categories.items.length} categorías`,
)
const suggestedColor = computed(() => suggestColor(categories.items))
const deleteText = computed(() => {
  const n = deleting.value?.movementCount ?? 0
  const movements =
    n === 1
      ? 'Su movimiento quedará sin categoría.'
      : `Sus ${n} movimientos quedarán sin categoría.`
  return `${movements} No se borra ningún movimiento.`
})

onMounted(async () => {
  try {
    await categories.load()
  } catch {
    loadFailed.value = true
  }
})

function movementsLabel(n: number) {
  return n === 1 ? '1 movimiento' : `${n} movimientos`
}

function openCreate() {
  editing.value = null
  formOpen.value = true
}

function openEdit(category: CategoryWithCount) {
  editing.value = category
  formOpen.value = true
}

function askDelete(category: CategoryWithCount) {
  deleting.value = category
  deleteFailed.value = false
  deleteOpen.value = true
}

async function confirmDelete() {
  try {
    await categories.remove(deleting.value!.id)
    deleteOpen.value = false
  } catch {
    deleteFailed.value = true
  }
}
</script>

<template>
  <div class="categories-view">
    <div class="categories-view__header">
      <div>
        <h1 class="categories-view__title">Categorías</h1>
        <p class="categories-view__subtitle">
          Crea las tuyas, con el color y el icono que quieras.
        </p>
      </div>
      <button
        v-if="categories.items.length > 0"
        class="g-btn g-btn--secondary"
        type="button"
        @click="openCreate"
      >
        <Plus :size="18" />Nueva categoría
      </button>
    </div>

    <div v-if="loadFailed" class="g-banner g-banner--error" role="alert">
      <CircleAlert :size="18" />
      <span>No hemos podido cargar tus categorías. Inténtalo de nuevo en un momento.</span>
    </div>

    <section
      v-else-if="categories.loaded && categories.items.length === 0"
      class="g-empty"
      aria-labelledby="categories-empty-title"
    >
      <span class="g-empty__icon" aria-hidden="true"><Tag :size="32" /></span>
      <h2 id="categories-empty-title" class="categories-view__empty-title">
        Crea tu primera categoría
      </h2>
      <p class="categories-view__empty-text">
        Las categorías te ayudan a ver en qué se va tu dinero. Elige un nombre, un color y un icono.
      </p>
      <button class="g-btn g-btn--primary" type="button" @click="openCreate">
        <Plus :size="18" />Nueva categoría
      </button>
    </section>

    <section
      v-else-if="categories.loaded"
      class="g-card g-card--flush"
      aria-label="Lista de categorías"
    >
      <div class="g-listbar">
        <span>{{ countLabel }}</span>
      </div>
      <ul class="g-list">
        <li
          v-for="category in categories.items"
          :key="category.id"
          class="g-row categories-view__row"
        >
          <CategoryIcon :category="category" />
          <span class="g-row__main">
            <span class="g-row__concept categories-view__name">{{ category.name }}</span>
            <span class="g-row__meta categories-view__block">
              {{ movementsLabel(category.movementCount) }}
            </span>
          </span>
          <span class="categories-view__actions">
            <button
              class="g-btn g-btn--ghost g-btn--sm"
              type="button"
              :aria-label="`Editar ${category.name}`"
              @click="openEdit(category)"
            >
              <Pencil :size="18" />Editar
            </button>
            <button
              class="g-btn g-btn--ghost g-btn--sm"
              type="button"
              :aria-label="`Borrar ${category.name}`"
              @click="askDelete(category)"
            >
              <Trash2 :size="18" />Borrar
            </button>
          </span>
        </li>
        <li class="g-row categories-view__row categories-view__row--none">
          <CategoryIcon :category="null" />
          <span class="g-row__main">
            <span class="g-row__concept categories-view__name">Sin categoría</span>
            <span class="g-row__meta categories-view__block">
              {{ movementsLabel(categories.uncategorizedCount) }}
            </span>
          </span>
          <span></span>
        </li>
      </ul>
    </section>

    <CategoryDialog v-model:open="formOpen" :category="editing" :suggested-color="suggestedColor" />

    <BaseDialog
      v-model:open="deleteOpen"
      labelledby="category-delete-title"
      size="sm"
      role="alertdialog"
    >
      <div class="g-modal__head categories-view__delete-head">
        <div>
          <h2 id="category-delete-title" class="categories-view__delete-title">
            ¿Borrar «{{ deleting?.name }}»?
          </h2>
          <p class="categories-view__delete-text">{{ deleteText }}</p>
        </div>
      </div>
      <div
        v-if="deleteFailed"
        class="g-banner g-banner--error categories-view__delete-error"
        role="alert"
      >
        <CircleAlert :size="18" />
        <span>No hemos podido borrar la categoría. Inténtalo de nuevo en un momento.</span>
      </div>
      <div class="categories-view__delete-actions">
        <button class="g-btn g-btn--secondary" type="button" @click="deleteOpen = false">
          Cancelar
        </button>
        <button class="g-btn g-btn--primary" type="button" @click="confirmDelete">
          <Trash2 :size="18" />Borrar categoría
        </button>
      </div>
    </BaseDialog>
  </div>
</template>

<style scoped>
.categories-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  max-width: 960px;
  margin: 0 auto;
}

.categories-view__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  flex-wrap: wrap;
}

.categories-view__title {
  margin: 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
}

.categories-view__subtitle {
  margin: var(--space-1) 0 0;
  color: var(--text-muted);
}

.categories-view__row {
  padding: var(--space-3) var(--space-4) var(--space-3) var(--space-6);
}

.categories-view__row--none {
  background: var(--surface-muted);
}

.categories-view__name {
  display: block;
  font-weight: 500;
}

.categories-view__block {
  display: block;
}

.categories-view__actions {
  display: flex;
  gap: var(--space-1);
}

.categories-view__empty-title {
  margin: var(--space-2) 0 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
}

.categories-view__empty-text {
  margin: 0;
  max-width: 480px;
  color: var(--text-muted);
}

.categories-view__delete-head {
  border-bottom: 0;
  padding-bottom: var(--space-2);
}

.categories-view__delete-title {
  margin: 0;
  font: var(--text-title);
}

.categories-view__delete-text {
  margin: var(--space-1) 0 0;
  color: var(--text-muted);
}

.categories-view__delete-error {
  margin: 0 var(--space-6) var(--space-4);
}

.categories-view__delete-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-6) var(--space-6);
  background: var(--surface);
}
</style>
