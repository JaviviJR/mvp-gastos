import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { jsonResponse, mockApi } from '@/__tests__/test-utils'

// Pinia real (no createTestingPinia) para probar el login de verdad contra la API simulada.
async function mountLogin() {
  const { createPinia, setActivePinia } = await import('pinia')
  const pinia = createPinia()
  setActivePinia(pinia)
  const { default: router } = await import('@/router')
  const { default: LoginView } = await import('../LoginView.vue')
  router.push('/login')
  await router.isReady()
  const wrapper = mount(LoginView, { global: { plugins: [pinia, router] } })
  await wrapper.find('input[name="username"]').setValue('ana')
  await wrapper.find('input[name="password"]').setValue('s3creta')
  return { router, wrapper }
}

describe('LoginView', () => {
  beforeEach(() => {
    vi.resetModules()
    window.history.replaceState(null, '', '/')
  })
  afterEach(() => vi.unstubAllGlobals())

  it('envía las credenciales y entra en Movimientos', async () => {
    const fetchMock = mockApi({
      'GET /me': jsonResponse(401),
      'POST /login': jsonResponse(200, { id: 1, username: 'ana' }),
    })
    const { router, wrapper } = await mountLogin()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const [, options] = fetchMock.mock.calls.find(([url]) => url === '/api/login')!
    expect(JSON.parse(options?.body as string)).toEqual({ username: 'ana', password: 's3creta' })
    expect(router.currentRoute.value.name).toBe('movements')
  })

  it('con credenciales incorrectas muestra el aviso y marca los campos', async () => {
    mockApi({
      'GET /me': jsonResponse(401),
      'POST /login': jsonResponse(401, { error: 'Invalid credentials.' }),
    })
    const { router, wrapper } = await mountLogin()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Usuario o contraseña incorrectos')
    expect(wrapper.findAll('.g-field--error')).toHaveLength(2)
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('si el servidor falla muestra que no se ha podido conectar', async () => {
    mockApi({ 'GET /me': jsonResponse(401), 'POST /login': jsonResponse(502) })
    const { wrapper } = await mountLogin()

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('No hemos podido conectar')
    expect(wrapper.findAll('.g-field--error')).toHaveLength(0)
  })
})
