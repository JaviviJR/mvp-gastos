import { vi } from 'vitest'

// Respuesta mínima de fetch para los tests.
export const jsonResponse = (status: number, body: unknown = null) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
})

type FakeResponse = ReturnType<typeof jsonResponse>

// Simula /api: recibe un objeto { 'GET /me': respuesta, ... }.
export function mockApi(responses: Record<string, FakeResponse>) {
  const fetchMock = vi.fn<(url: string, options?: RequestInit) => Promise<FakeResponse>>(
    async (url, options) => {
      const key = `${options?.method ?? 'GET'} ${url.replace(/^\/api/, '')}`
      const response = responses[key]
      if (!response) throw new Error(`Petición no esperada: ${key}`)
      return response
    },
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

// jsdom no implementa showModal() ni close() de <dialog>; el comportamiento real
// (foco, Escape, fondo) lo prueban los tests e2e en Firefox.
export function stubDialog() {
  HTMLDialogElement.prototype.showModal = vi.fn<(this: HTMLDialogElement) => void>(function () {
    this.open = true
  })
  HTMLDialogElement.prototype.close = vi.fn<(this: HTMLDialogElement) => void>(function () {
    this.open = false
  })
}

// Cuerpo JSON enviado en la llamada n de fetch.
export function sentBody(fetchMock: ReturnType<typeof mockApi>, n = 0): unknown {
  return JSON.parse(fetchMock.mock.calls[n]![1]!.body as string)
}
