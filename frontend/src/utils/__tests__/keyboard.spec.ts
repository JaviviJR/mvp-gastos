import { describe, expect, it } from 'vitest'
import { nextIndex } from '../keyboard'

describe('nextIndex', () => {
  it('las flechas avanzan y retroceden dando la vuelta', () => {
    expect(nextIndex('ArrowRight', 0, 3)).toBe(1)
    expect(nextIndex('ArrowDown', 2, 3)).toBe(0)
    expect(nextIndex('ArrowLeft', 0, 3)).toBe(2)
    expect(nextIndex('ArrowUp', 1, 3)).toBe(0)
  })

  it('Inicio y Fin van al primero y al último', () => {
    expect(nextIndex('Home', 2, 5)).toBe(0)
    expect(nextIndex('End', 0, 5)).toBe(4)
  })

  it('en una rejilla, arriba y abajo saltan una fila sin salirse', () => {
    expect(nextIndex('ArrowDown', 1, 10, 4)).toBe(5)
    expect(nextIndex('ArrowUp', 5, 10, 4)).toBe(1)
    expect(nextIndex('ArrowDown', 8, 10, 4)).toBe(8)
    expect(nextIndex('ArrowUp', 2, 10, 4)).toBe(2)
  })

  it('las demás teclas no mueven nada', () => {
    expect(nextIndex('a', 0, 3)).toBeNull()
  })
})
