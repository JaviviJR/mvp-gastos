<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'
import { ICONS, type CategoryColor, type CategoryIconName } from '@/utils/categories'
import { nextIndex } from '@/utils/keyboard'

// Selector de icono (docs/design/Gastos/components/IconPicker): grupo de radio en
// rejilla; el elegido se pinta con el color de la categoría para ver el resultado.
// https://www.w3.org/WAI/ARIA/apg/patterns/radio/
const icon = defineModel<CategoryIconName>({ required: true })
defineProps<{ color: CategoryColor }>()

const legendId = useId()
const group = useTemplateRef<HTMLFieldSetElement>('group')
// Los refs dentro de v-for no garantizan el orden, así que se buscan en el DOM.
// https://vuejs.org/guide/essentials/template-refs.html#refs-inside-v-for
const buttons = () => [
  ...(group.value?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? []),
]

// La rejilla se adapta al ancho (auto-fill): las columnas son los botones de la primera fila.
function columns(): number {
  const all = buttons()
  const firstTop = all[0]?.offsetTop
  const count = all.filter((b) => b.offsetTop === firstTop).length
  return count || 1
}

function onKeydown(event: KeyboardEvent, index: number) {
  const next = nextIndex(event.key, index, ICONS.length, columns())
  if (next === null) return
  event.preventDefault()
  icon.value = ICONS[next]!.key
  buttons()[next]?.focus()
}
</script>

<template>
  <fieldset
    ref="group"
    class="g-icons"
    role="radiogroup"
    :aria-labelledby="legendId"
    :style="{ '--c': `var(--cat-${color})` }"
  >
    <legend :id="legendId" class="icon-picker__legend">Icono</legend>
    <button
      v-for="(option, index) in ICONS"
      :key="option.key"
      class="g-icon-opt"
      type="button"
      role="radio"
      :aria-checked="icon === option.key"
      :aria-label="option.label"
      :title="option.label"
      :tabindex="icon === option.key ? 0 : -1"
      @click="icon = option.key"
      @keydown="onKeydown($event, index)"
    >
      <component :is="option.component" aria-hidden="true" />
    </button>
  </fieldset>
</template>

<style scoped>
.icon-picker__legend {
  margin-bottom: var(--space-2);
  padding: 0;
  font: var(--text-label);
  color: var(--text-muted);
}
</style>
