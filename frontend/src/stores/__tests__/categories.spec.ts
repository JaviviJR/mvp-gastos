import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { jsonResponse, mockApi, sentBody } from '@/__tests__/test-utils'
import { useCategoriesStore } from '../categories'

const ocio = { id: 1, name: 'Ocio', color: 'azul', icon: 'gift', movementCount: 3 }
const list = (items: unknown[] = [ocio]) => jsonResponse(200, { items, uncategorizedCount: 7 })

describe('categories store', () => {
  beforeEach(() => setActivePinia(createPinia()))
  afterEach(() => vi.unstubAllGlobals())

  it('carga las categorías y los movimientos sin categoría', async () => {
    mockApi({ 'GET /categories': list() })
    const store = useCategoriesStore()

    await store.load()

    expect(store.items).toEqual([ocio])
    expect(store.uncategorizedCount).toBe(7)
    expect(store.loaded).toBe(true)
  })

  it('crea una categoría y vuelve a pedir la lista', async () => {
    const fetchMock = mockApi({
      'POST /categories': jsonResponse(201, ocio),
      'GET /categories': list(),
    })
    const store = useCategoriesStore()

    await store.create({ name: 'Ocio', color: 'azul', icon: 'gift' })

    expect(sentBody(fetchMock)).toEqual({ name: 'Ocio', color: 'azul', icon: 'gift' })
    expect(store.items).toEqual([ocio])
  })

  it('edita y borra por id', async () => {
    const fetchMock = mockApi({
      'PATCH /categories/1': jsonResponse(200, ocio),
      'DELETE /categories/1': jsonResponse(204),
      'GET /categories': list([]),
    })
    const store = useCategoriesStore()

    await store.update(1, { name: 'Cine', color: 'rojo', icon: 'clapperboard' })
    await store.remove(1)

    expect(sentBody(fetchMock)).toEqual({ name: 'Cine', color: 'rojo', icon: 'clapperboard' })
    expect(fetchMock.mock.calls.map(([url, options]) => `${options?.method} ${url}`)).toEqual([
      'PATCH /api/categories/1',
      'GET /api/categories',
      'DELETE /api/categories/1',
      'GET /api/categories',
    ])
    expect(store.items).toEqual([])
  })
})
