<script setup lang="ts">
import { computed } from 'vue'
import { iconComponent, type Category } from '@/utils/categories'

// Círculo de categoría: su color con su icono en on-cat. Sin categoría, el gris
// reservado con el «?» de circle-help sin el aro, como pide el diseño.
const props = withDefaults(
  defineProps<{
    category: Pick<Category, 'color' | 'icon'> | null
    size?: number
  }>(),
  { size: 40 },
)

const icon = computed(() => (props.category ? iconComponent(props.category.icon) : null))
const style = computed(() => ({
  '--c': props.category ? `var(--cat-${props.category.color})` : undefined,
  width: `${props.size}px`,
  height: `${props.size}px`,
}))
const iconSize = computed(() => Math.round(props.size / 2))
</script>

<template>
  <span class="g-row__icon category-icon" :style="style" aria-hidden="true">
    <component :is="icon" v-if="icon" :size="iconSize" />
    <svg
      v-else
      :width="iconSize"
      :height="iconSize"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M9 9.5a3 2.5 0 016 0c0 2-2 2-3 3.5M12 17h.01" />
    </svg>
  </span>
</template>

<style scoped>
.category-icon {
  flex: none;
}

/* g-row__icon fija el icono a 20px; aquí manda el tamaño del círculo. */
.category-icon svg {
  width: auto;
  height: auto;
}
</style>
