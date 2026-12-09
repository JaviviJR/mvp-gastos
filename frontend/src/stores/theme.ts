import { ref } from 'vue'
import { defineStore } from 'pinia'

// Tema elegido en la navegación: Claro, Oscuro o Sistema (por defecto).
// tokens.css solo reacciona a data-theme, así que «Sistema» se resuelve aquí
// con prefers-color-scheme y se vuelve a aplicar cuando el sistema cambia.
const STORAGE_KEY = 'gastos-theme'
const CHOICES = ['light', 'dark', 'system'] as const
export type ThemeChoice = (typeof CHOICES)[number]

function storedChoice(): ThemeChoice {
  const value = localStorage.getItem(STORAGE_KEY)
  return CHOICES.find((choice) => choice === value) ?? 'system'
}

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

export const useThemeStore = defineStore('theme', () => {
  const themeChoice = ref<ThemeChoice>(storedChoice())
  // Tema que se ve de verdad. Los gráficos (Chart.js no lee variables CSS)
  // vuelven a leer sus colores cuando cambia.
  const appliedTheme = ref<'light' | 'dark'>('light')

  function applyTheme() {
    const isDark =
      themeChoice.value === 'dark' || (themeChoice.value === 'system' && darkQuery().matches)
    appliedTheme.value = isDark ? 'dark' : 'light'
    document.documentElement.dataset.theme = appliedTheme.value
  }

  function setTheme(choice: ThemeChoice) {
    themeChoice.value = choice
    localStorage.setItem(STORAGE_KEY, choice)
    applyTheme()
  }

  function initTheme() {
    applyTheme()
    darkQuery().addEventListener('change', applyTheme)
  }

  return { themeChoice, appliedTheme, setTheme, initTheme }
})
