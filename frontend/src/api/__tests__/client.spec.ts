import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, api, onUnauthorized } from '../client'
import { jsonResponse, mockApi } from '@/__tests__/test-utils'

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    onUnauthorized(() => {})
  })

  it('envía el cuerpo en JSON y devuelve la respuesta', async () => {
    const fetchMock = mockApi({ 'POST /login': jsonResponse(200, { id: 1 }) })

    const data = await api.post('/login', { username: 'ana' })

    expect(data).toEqual({ id: 1 })
    const [url, options] = fetchMock.mock.calls[0]!
    expect(url).toBe('/api/login')
    expect(options?.headers).toMatchObject({ 'Content-Type': 'application/json' })
    expect(JSON.parse(options?.body as string)).toEqual({ username: 'ana' })
  })

  it('envía un FormData tal cual, sin Content-Type JSON', async () => {
    const fetchMock = mockApi({ 'POST /imports': jsonResponse(201, { newCount: 6 }) })
    const form = new FormData()
    form.append('file', new File(['x'], 'movimientos.xlsx'))

    await api.post('/imports', form)

    const [, options] = fetchMock.mock.calls[0]!
    expect(options?.body).toBe(form)
    expect(options?.headers).not.toHaveProperty('Content-Type')
  })

  it('lleva en el ApiError el mensaje de error del backend', async () => {
    mockApi({ 'POST /imports': jsonResponse(422, { error: 'El fichero es de otra cuenta.' }) })

    await expect(api.post('/imports', new FormData())).rejects.toMatchObject({
      status: 422,
      message: 'El fichero es de otra cuenta.',
    })
  })

  it('devuelve null en un 204', async () => {
    mockApi({ 'POST /logout': jsonResponse(204) })

    expect(await api.post('/logout')).toBeNull()
  })

  it('ante un 401 avisa al manejador y lanza ApiError', async () => {
    mockApi({ 'GET /me': jsonResponse(401) })
    const handler = vi.fn<() => void>()
    onUnauthorized(handler)

    await expect(api.get('/me')).rejects.toEqual(new ApiError(401))
    expect(handler).toHaveBeenCalledOnce()
  })

  it('lanza ApiError con el código en otros errores sin avisar de 401', async () => {
    mockApi({ 'GET /me': jsonResponse(500) })
    const handler = vi.fn<() => void>()
    onUnauthorized(handler)

    await expect(api.get('/me')).rejects.toMatchObject({ status: 500 })
    expect(handler).not.toHaveBeenCalled()
  })
})
