import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { jsonResponse, mockApi, sentBody } from '@/__tests__/test-utils'
import { useImportsStore } from '@/stores/imports'
import MovementsView from '../MovementsView.vue'

const movement = (id: number, bookingDate: string, amount: string, valueDate = bookingDate) => ({
  id,
  bookingDate,
  valueDate,
  description: `MOVIMIENTO ${id}`,
  amount,
  balance: '1830.25',
  currency: 'EUR',
  category: null as null | Record<string, unknown>,
  sameDescriptionCount: 0,
})

const pageOf = (items: unknown[], page = 1, total = items.length) => ({
  items,
  page,
  perPage: 50,
  total,
})

async function mountAt(path: string) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'movements', component: MovementsView }],
  })
  router.push(path)
  await router.isReady()
  const wrapper = mount(MovementsView, { global: { plugins: [router, pinia] } })
  await flushPromises()
  return { wrapper, router }
}

// URLs pedidas a /api/movements, sin las de otras rutas (la barra pide /categories).
const movementRequests = (fetchMock: ReturnType<typeof mockApi>) =>
  fetchMock.mock.calls.map(([url]) => url).filter((url) => url.startsWith('/api/movements'))

const button = (wrapper: Awaited<ReturnType<typeof mountAt>>['wrapper'], text: string) =>
  wrapper.findAll('button').find((b) => b.text() === text)!

describe('MovementsView', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('agrupa los movimientos por día con el neto del día', async () => {
    mockApi({
      'GET /movements?page=1': jsonResponse(
        200,
        pageOf([
          movement(1, '2026-11-24', '2150.00'),
          movement(2, '2026-11-24', '-32.30', '2026-11-22'),
          movement(3, '2026-11-23', '-0.10'),
          movement(4, '2026-11-23', '-0.20'),
        ]),
      ),
    })

    const { wrapper } = await mountAt('/')

    const days = wrapper.findAll('.g-list__day').map((d) => d.text())
    expect(days).toEqual(['Martes, 24/11/2026+2.117,70\u00a0€', 'Lunes, 23/11/2026−0,30\u00a0€'])
    expect(wrapper.find('.g-listbar').text()).toBe('4 movimientos')
  })

  it('muestra fecha valor, categoría, importe con signo y saldo de cada fila', async () => {
    mockApi({
      'GET /movements?page=1': jsonResponse(
        200,
        pageOf([
          movement(1, '2026-11-24', '2150.00'),
          movement(2, '2026-11-24', '-32.30', '2026-11-22'),
        ]),
      ),
    })

    const { wrapper } = await mountAt('/')

    const [income, expense] = wrapper.findAll('.g-row')
    expect(expense!.find('.g-row__concept').text()).toBe('MOVIMIENTO 2')
    expect(expense!.find('.g-row__meta').text()).toBe('Valor 22/11/2026')
    expect(expense!.find('.g-chip').text()).toBe('Sin categoría')
    expect(expense!.find('.g-row__amount').text()).toBe('−32,30\u00a0€')
    expect(expense!.find('.g-row__balance').text()).toBe('1.830,25\u00a0€')
    expect(income!.find('.g-row__amount').text()).toBe('+2.150,00\u00a0€')
  })

  it('pasa a la página siguiente por la URL y la pide a la API', async () => {
    const fetchMock = mockApi({
      'GET /movements?page=1': jsonResponse(
        200,
        pageOf([movement(1, '2026-11-24', '-1.00')], 1, 51),
      ),
      'GET /movements?page=2': jsonResponse(
        200,
        pageOf([movement(2, '2026-11-23', '-1.00')], 2, 51),
      ),
    })
    const { wrapper, router } = await mountAt('/')
    expect(wrapper.text()).toContain('Página 1 de 2')
    expect(button(wrapper, 'Anterior').attributes('disabled')).toBeDefined()

    await button(wrapper, 'Siguiente').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ page: '2' })
    expect(fetchMock).toHaveBeenLastCalledWith('/api/movements?page=2', expect.anything())
    expect(wrapper.text()).toContain('Página 2 de 2')
    expect(button(wrapper, 'Siguiente').attributes('disabled')).toBeDefined()
  })

  it('no muestra la paginación si todo cabe en una página', async () => {
    mockApi({
      'GET /movements?page=1': jsonResponse(200, pageOf([movement(1, '2026-11-24', '-1.00')])),
    })

    const { wrapper } = await mountAt('/')

    expect(wrapper.find('nav[aria-label="Páginas"]').exists()).toBe(false)
  })

  it('sin movimientos muestra el estado vacío, que abre el modal de carga', async () => {
    mockApi({ 'GET /movements?page=1': jsonResponse(200, pageOf([])) })
    const { wrapper } = await mountAt('/')

    expect(wrapper.find('.g-empty').text()).toContain('Carga tu primer extracto')
    expect(wrapper.text()).toContain('Aún no has cargado ningún extracto')
    await button(wrapper, 'Cargar extracto').trigger('click')

    expect(useImportsStore().dialogOpen).toBe(true)
  })

  it('recarga la lista al terminar una importación', async () => {
    const fetchMock = mockApi({ 'GET /movements?page=1': jsonResponse(200, pageOf([])) })
    const { wrapper } = await mountAt('/')

    fetchMock.mockResolvedValue(jsonResponse(200, pageOf([movement(1, '2026-11-24', '-1.00')])))
    useImportsStore().imported(7)
    await flushPromises()

    expect(movementRequests(fetchMock)).toEqual(['/api/movements?page=1', '/api/movements?page=1'])
    expect(wrapper.findAll('.g-row')).toHaveLength(1)
  })

  it('avisa si no se pueden cargar los movimientos', async () => {
    mockApi({ 'GET /movements?page=1': jsonResponse(500) })

    const { wrapper } = await mountAt('/')

    expect(wrapper.find('[role="alert"]').text()).toContain(
      'No hemos podido cargar los movimientos',
    )
  })

  it('muestra la categoría de cada fila con su color', async () => {
    const categorized = { ...movement(1, '2026-11-24', '-12.99'), category: ocio }
    mockApi({ 'GET /movements?page=1': jsonResponse(200, pageOf([categorized])) })

    const { wrapper } = await mountAt('/')

    const chip = wrapper.find('.g-row .g-chip')
    expect(chip.text()).toBe('Ocio')
    expect(chip.attributes('style')).toContain('--c: var(--cat-azul)')
  })

  it('al elegir una fila la abre en el panel y, al guardar, recarga la lista', async () => {
    const first = movement(1, '2026-11-24', '-12.99')
    const fetchMock = mockApi({
      'GET /movements?page=1': jsonResponse(200, pageOf([first])),
      'GET /categories': jsonResponse(200, { items: [ocio], uncategorizedCount: 1 }),
      'PATCH /movements/1/category': jsonResponse(200, { movement: first, updated: 1 }),
    })
    const { wrapper } = await mountAt('/')
    expect(wrapper.find('.g-panel').text()).toContain('Selecciona un movimiento')

    await wrapper.find('button.g-row').trigger('click')
    await flushPromises()
    expect(wrapper.find('button.g-row').attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('.g-panel h2').text()).toBe('MOVIMIENTO 1')

    await button(wrapper, 'Guardar').trigger('click')
    await flushPromises()

    expect(sentBody(fetchMock, 2)).toEqual({ categoryId: null, applyToSame: false })
    expect(fetchMock.mock.lastCall![0]).toBe('/api/movements?page=1')
    expect(wrapper.find('.g-panel h2').text()).toBe('MOVIMIENTO 1')
  })

  describe('filtros', () => {
    const NO_CATEGORIES = jsonResponse(200, { items: [], uncategorizedCount: 0 })

    it('lee los filtros de la URL y los manda a la API', async () => {
      const fetchMock = mockApi({
        'GET /movements?q=bizum&category=none&page=2': jsonResponse(
          200,
          pageOf([movement(51, '2026-11-24', '-5.00')], 2, 51),
        ),
        'GET /categories': NO_CATEGORIES,
      })

      const { wrapper } = await mountAt('/?category=none&q=bizum&page=2')

      expect(movementRequests(fetchMock)).toEqual(['/api/movements?q=bizum&category=none&page=2'])
      expect(wrapper.find<HTMLInputElement>('input[type="search"]').element.value).toBe('bizum')
      expect(wrapper.text()).toContain('Página 2 de 2')
    })

    it('al cambiar un filtro lo pone en la URL y vuelve a la primera página', async () => {
      const fetchMock = mockApi({
        'GET /movements?page=2': jsonResponse(
          200,
          pageOf([movement(51, '2026-11-24', '-5.00')], 2, 51),
        ),
        'GET /movements?type=expense&page=1': jsonResponse(
          200,
          pageOf([movement(1, '2026-11-24', '-5.00')]),
        ),
        'GET /categories': NO_CATEGORIES,
      })
      const { wrapper, router } = await mountAt('/?page=2')

      await button(wrapper, 'Gastos').trigger('click')
      await flushPromises()

      expect(router.currentRoute.value.query).toEqual({ type: 'expense' })
      expect(movementRequests(fetchMock).slice(-1)[0]).toBe('/api/movements?type=expense&page=1')
      expect(button(wrapper, 'Gastos').attributes('aria-pressed')).toBe('true')
    })

    it('al pasar de página conserva los filtros', async () => {
      mockApi({
        'GET /movements?type=income&page=1': jsonResponse(
          200,
          pageOf([movement(1, '2026-11-24', '2150.00')], 1, 51),
        ),
        'GET /movements?type=income&page=2': jsonResponse(
          200,
          pageOf([movement(51, '2026-10-01', '10.00')], 2, 51),
        ),
        'GET /categories': NO_CATEGORIES,
      })
      const { wrapper, router } = await mountAt('/?type=income')

      await button(wrapper, 'Siguiente').trigger('click')
      await flushPromises()

      expect(router.currentRoute.value.query).toEqual({ type: 'income', page: '2' })
    })

    it('sin resultados por los filtros no muestra el primer uso y permite limpiarlos', async () => {
      mockApi({
        'GET /movements?q=nada&page=1': jsonResponse(200, pageOf([])),
        'GET /movements?page=1': jsonResponse(200, pageOf([movement(1, '2026-11-24', '-1.00')])),
        'GET /categories': NO_CATEGORIES,
      })
      const { wrapper, router } = await mountAt('/?q=nada')

      expect(wrapper.text()).toContain('No hay movimientos con estos filtros')
      expect(wrapper.text()).not.toContain('Carga tu primer extracto')
      expect(wrapper.find('[aria-label="Filtros"]').exists()).toBe(true)

      await button(wrapper, 'Limpiar filtros').trigger('click')
      await flushPromises()

      expect(router.currentRoute.value.query).toEqual({})
      expect(wrapper.findAll('.g-row')).toHaveLength(1)
    })
  })
})

const ocio = { id: 3, name: 'Ocio', color: 'azul', icon: 'gift' }
