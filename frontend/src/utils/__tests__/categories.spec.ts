import { describe, expect, it } from 'vitest'
import { COLORS, suggestColor, type CategoryColor } from '../categories'

const withColors = (...colors: CategoryColor[]) => colors.map((color) => ({ color }))

describe('suggestColor', () => {
  it('sin categorías propone el primero de la paleta', () => {
    expect(suggestColor([])).toBe('naranja')
  })

  it('propone el primer color que no usa ninguna categoría', () => {
    expect(suggestColor(withColors('naranja', 'rojo'))).toBe('ambar')
  })

  it('si se usan todos, propone el menos usado', () => {
    const all = COLORS.map((c) => c.key)
    expect(suggestColor(withColors(...all, ...all, 'azul'))).toBe('naranja')
    expect(suggestColor(withColors(...all, 'naranja'))).toBe('ambar')
  })
})
