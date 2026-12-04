// Cliente HTTP único para /api. Misma URL que el front: la cookie de sesión
// viaja sola y no hace falta CORS ni tokens.

// message: el texto de { error } que manda el backend, si lo hay.
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message?: string,
  ) {
    super(message ?? `HTTP ${status}`)
  }
}

let unauthorizedHandler = () => {}

// Quien gestiona la sesión decide qué hacer ante un 401 (ver router/index.ts).
export function onUnauthorized(handler: () => void) {
  unauthorizedHandler = handler
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const options: RequestInit = { method, headers }
  if (body instanceof FormData) {
    // Ficheros: el navegador pone el Content-Type multipart con su boundary.
    options.body = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  const response = await fetch(`/api${path}`, options)
  if (response.status === 401) unauthorizedHandler()
  if (!response.ok) throw new ApiError(response.status, await errorMessage(response))

  return response.status === 204 ? (null as T) : response.json()
}

// El cuerpo de un error puede no ser JSON (por ejemplo, un 413 de nginx).
async function errorMessage(response: Response): Promise<string | undefined> {
  const data: unknown = await response.json().catch(() => null)
  const error = (data as { error?: unknown } | null)?.error
  return typeof error === 'string' ? error : undefined
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: (path: string) => request<null>('DELETE', path),
}
