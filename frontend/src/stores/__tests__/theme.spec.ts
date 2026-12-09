import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useThemeStore } from '../theme'

function mockSystemDark(matches: boolean) {
  const query = { matches, addEventListener: vi.fn<(type: string, listener: () => void) => void>() }
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => query),
  )
  return query
}

// Una Pinia nueva equivale a recargar la página: el store se crea de cero.
function freshThemeStore() {
  setActivePinia(createPinia())
  return useThemeStore()
}

describe('theme store', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })
  afterEach(() => vi.unstubAllGlobals())

  it('por defecto sigue al sistema', () => {
    mockSystemDark(true)
    const theme = freshThemeStore()

    theme.initTheme()

    expect(theme.themeChoice).toBe('system')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('en modo Sistema se repinta cuando cambia el sistema', () => {
    const query = mockSystemDark(false)
    const theme = freshThemeStore()
    theme.initTheme()
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(theme.appliedTheme).toBe('light')

    query.matches = true
    query.addEventListener.mock.calls[0]![1]()

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(theme.appliedTheme).toBe('dark')
  })

  it('expone el tema que se ve al elegirlo', () => {
    mockSystemDark(false)
    const theme = freshThemeStore()

    theme.setTheme('dark')

    expect(theme.appliedTheme).toBe('dark')
  })

  it('guarda la elección y la recupera al volver', () => {
    mockSystemDark(true)
    freshThemeStore().setTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')

    const theme = freshThemeStore()
    theme.initTheme()
    expect(theme.themeChoice).toBe('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })
})
