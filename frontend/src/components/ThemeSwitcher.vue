<script setup lang="ts">
import { Monitor, Moon, Sun } from '@lucide/vue'
import { useThemeStore, type ThemeChoice } from '@/stores/theme'

const theme = useThemeStore()

const options: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Oscuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
]
</script>

<template>
  <div class="g-seg g-seg--icons" role="group" aria-label="Tema">
    <button
      v-for="option in options"
      :key="option.value"
      class="g-seg__opt"
      type="button"
      :aria-pressed="theme.themeChoice === option.value"
      :aria-label="option.label"
      :title="option.label"
      @click="theme.setTheme(option.value)"
    >
      <component :is="option.icon" :size="18" />
    </button>
  </div>
</template>
