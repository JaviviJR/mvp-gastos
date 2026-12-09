import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockApi } from '@/__tests__/test-utils'

// Cada test carga módulos nuevos (router, api y Pinia) y una sesión vacía.
async function startAt(path: string) {
  const { createPinia, setActivePinia } = await import('pinia')
  setActivePinia(createPinia())
  const { default: router } = await import('@/router')
  router.push(path)
  await router.isReady()
  return router
}

describe('router', () => {
  beforeEach(() => {
    vi.resetModules()
    window.history.replaceState(null, '', '/')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('sin sesión redirige cualquier ruta al login', async () => {
    mockApi({ 'GET /me': jsonResponse(401) })

    const router = await startAt('/')

    expect(router.currentRoute.value.name).toBe('login')
  })

  it('con sesión entra en Movimientos', async () => {
    mockApi({ 'GET /me': jsonResponse(200, { id: 1, username: 'ana' }) })

    const router = await startAt('/')

    expect(router.currentRoute.value.name).toBe('movements')
  })

  it('con sesión, /resumen abre el Resumen', async () => {
    mockApi({ 'GET /me': jsonResponse(200, { id: 1, username: 'ana' }) })

    const router = await startAt('/resumen')

    expect(router.currentRoute.value.name).toBe('summary')
  })

  it('con sesión, el login lleva a Movimientos', async () => {
    mockApi({ 'GET /me': jsonResponse(200, { id: 1, username: 'ana' }) })

    const router = await startAt('/login')

    expect(router.currentRoute.value.name).toBe('movements')
  })

  it('si la sesión caduca, un 401 de la API lleva al login', async () => {
    const fetchMock = mockApi({ 'GET /me': jsonResponse(200, { id: 1, username: 'ana' }) })
    const router = await startAt('/')
    const { api } = await import('@/api/client')

    fetchMock.mockResolvedValue(jsonResponse(401))
    await expect(api.get('/me')).rejects.toMatchObject({ status: 401 })
    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('login'))
  })
})
