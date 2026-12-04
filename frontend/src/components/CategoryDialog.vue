<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CircleAlert, X } from '@lucide/vue'
import { ApiError } from '@/api/client'
import {
  DEFAULT_ICON,
  type Category,
  type CategoryColor,
  type CategoryIconName,
} from '@/utils/categories'
import { useCategoriesStore } from '@/stores/categories'
import BaseDialog from './BaseDialog.vue'
import CategoryColorPicker from './CategoryColorPicker.vue'
import CategoryIcon from './CategoryIcon.vue'
import CategoryIconPicker from './CategoryIconPicker.vue'

// Modal «Nueva categoría» / «Editar categoría» (Categorias.dc.html): nombre, color e icono.
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{
  // La categoría que se edita; null para crear una.
  category: Category | null
  // Color propuesto al crear (el primero libre de la paleta).
  suggestedColor: CategoryColor
}>()

const categories = useCategoriesStore()
const name = ref('')
const color = ref<CategoryColor>(props.suggestedColor)
const icon = ref<CategoryIconName>(DEFAULT_ICON)
const nameError = ref('')
const saveFailed = ref(false)
const saving = ref(false)

const editing = computed(() => props.category !== null)

// Cada vez que se abre, parte de la categoría que se edita o de una nueva.
watch(open, (isOpen) => {
  if (!isOpen) return
  name.value = props.category?.name ?? ''
  color.value = props.category?.color ?? props.suggestedColor
  icon.value = props.category?.icon ?? DEFAULT_ICON
  nameError.value = ''
  saveFailed.value = false
})

async function submit() {
  const input = { name: name.value.trim(), color: color.value, icon: icon.value }
  nameError.value = input.name === '' ? 'Escribe un nombre.' : ''
  saveFailed.value = false
  if (nameError.value) return

  saving.value = true
  try {
    if (props.category) await categories.update(props.category.id, input)
    else await categories.create(input)
    open.value = false
  } catch (e) {
    // 422: nombre repetido (con su mensaje) o datos que la API no acepta.
    if (e instanceof ApiError && e.status === 422 && e.message) nameError.value = e.message
    else saveFailed.value = true
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseDialog v-model:open="open" labelledby="category-dialog-title" class="category-dialog">
    <div class="g-modal__head">
      <div>
        <h2 id="category-dialog-title" class="category-dialog__title">
          {{ editing ? 'Editar categoría' : 'Nueva categoría' }}
        </h2>
        <p class="category-dialog__hint">
          {{
            editing
              ? 'Cambia el nombre, el color o el icono. Se aplica a todos sus movimientos.'
              : 'Elige un nombre, un color y un icono.'
          }}
        </p>
      </div>
      <button
        class="g-btn g-btn--icon category-dialog__close"
        type="button"
        aria-label="Cerrar"
        @click="open = false"
      >
        <X :size="18" />
      </button>
    </div>
    <form class="g-modal__body" novalidate @submit.prevent="submit">
      <div v-if="saveFailed" class="g-banner g-banner--error" role="alert">
        <CircleAlert :size="18" />
        <span>No hemos podido guardar la categoría. Inténtalo de nuevo en un momento.</span>
      </div>
      <div class="category-dialog__preview">
        <CategoryIcon :category="{ color, icon }" />
        <span class="category-dialog__preview-name">{{
          name.trim() || 'Nombre de la categoría'
        }}</span>
        <span class="category-dialog__preview-label">Vista previa</span>
      </div>
      <label class="g-field" :class="{ 'g-field--error': nameError }">
        <span class="g-field__label">Nombre</span>
        <input
          v-model="name"
          class="g-input"
          type="text"
          maxlength="100"
          placeholder="Por ejemplo: Restaurantes"
          :aria-invalid="nameError ? true : undefined"
          :aria-describedby="nameError ? 'category-name-error' : undefined"
        />
        <span v-if="nameError" id="category-name-error" class="g-field__hint">{{ nameError }}</span>
      </label>
      <CategoryColorPicker v-model="color" />
      <CategoryIconPicker v-model="icon" :color="color" />
      <div class="category-dialog__actions">
        <button class="g-btn g-btn--secondary" type="button" @click="open = false">Cancelar</button>
        <button class="g-btn g-btn--primary" type="submit" :disabled="saving">
          {{ editing ? 'Guardar cambios' : 'Crear categoría' }}
        </button>
      </div>
    </form>
  </BaseDialog>
</template>

<style scoped>
.category-dialog {
  width: min(640px, calc(100% - 32px));
}

.category-dialog__title {
  margin: 0;
  font: var(--text-title);
}

.category-dialog__hint {
  margin: 2px 0 0;
  font: var(--text-small);
  color: var(--text-muted);
}

.category-dialog__close {
  flex: none;
  width: 40px;
  min-height: 40px;
  background: var(--surface-muted);
  color: var(--text);
}

.category-dialog__preview {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--surface);
}

.category-dialog__preview-name {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.category-dialog__preview-label {
  margin-left: auto;
  font: var(--text-small);
  color: var(--text-muted);
}

.category-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
}
</style>
