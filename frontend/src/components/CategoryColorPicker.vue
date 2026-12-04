<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'
import { Check } from '@lucide/vue'
import { COLORS, type CategoryColor } from '@/utils/categories'
import { nextIndex } from '@/utils/keyboard'

// Selector de color (docs/design/Gastos/components/ColorPicker): grupo de radio
// con foco itinerante; las flechas mueven el foco y eligen el color.
// https://www.w3.org/WAI/ARIA/apg/patterns/radio/
const color = defineModel<CategoryColor>({ required: true })

const legendId = useId()
const group = useTemplateRef<HTMLFieldSetElement>('group')
// Los refs dentro de v-for no garantizan el orden, así que se buscan en el DOM.
// https://vuejs.org/guide/essentials/template-refs.html#refs-inside-v-for
const buttons = () => [
  ...(group.value?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? []),
]

function onKeydown(event: KeyboardEvent, index: number) {
  const next = nextIndex(event.key, index, COLORS.length)
  if (next === null) return
  event.preventDefault()
  color.value = COLORS[next]!.key
  buttons()[next]?.focus()
}
</script>

<template>
  <fieldset ref="group" class="g-swatches" role="radiogroup" :aria-labelledby="legendId">
    <legend :id="legendId" class="color-picker__legend">Color</legend>
    <button
      v-for="(option, index) in COLORS"
      :key="option.key"
      class="g-swatch"
      type="button"
      role="radio"
      :aria-checked="color === option.key"
      :aria-label="option.label"
      :title="option.label"
      :tabindex="color === option.key ? 0 : -1"
      :style="{ '--c': `var(--cat-${option.key})` }"
      @click="color = option.key"
      @keydown="onKeydown($event, index)"
    >
      <Check aria-hidden="true" />
    </button>
  </fieldset>
</template>

<style scoped>
.color-picker__legend {
  width: 100%;
  margin-bottom: var(--space-2);
  padding: 0;
  font: var(--text-label);
  color: var(--text-muted);
}
</style>
