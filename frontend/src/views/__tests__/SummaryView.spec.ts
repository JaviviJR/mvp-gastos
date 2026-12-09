import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { jsonResponse, mockApi } from '@/__tests__/test-utils'
import { useImportsStore } from '@/stores/imports'
import SummaryMonthsChart from '@/components/SummaryMonthsChart.vue'
import SummaryView from '../SummaryView.vue'

const hogar = { id: 2, name: 'Hogar', color: 'morado', icon: 'house' }
const super_ = { id: 1, name: 'Supermercado', color: 'naranja', icon: 'shopping-cart' }
const nomina = { id: 3, name: 'Nómina', color: 'verde', icon: 'banknote' }

// Tres meses, el de en medio sin movimientos. Las categorías llegan en el orden
// de la API: de más a menos gasto y «sin categoría» la última.
const summary = {
  from: '2026-09-01',
  to: '2026-11-30',
  totals: { income: '2150.20', expense: '892.55', net: '1257.65' },
  months: [
    {
      month: '2026-09',
      income: '2150.00',
      expense: '892.45',
      net: '1257.55',
      categories: [
        { categoryId: 2, income: '0.00', expense: '850.00', net: '-850.00' },
        { categoryId: 1, income: '0.00', expense: '39.90', net: '-39.90' },
        { categoryId: 3, income: '2150.00', expense: '0.00', net: '2150.00' },
        { categoryId: null, income: '0.00', expense: '2.55', net: '-2.55' },
      ],
    },
    { month: '2026-10', income: '0.00', expense: '0.00', net: '0.00', categories: [] },
    {
      month: '2026-11',
      income: '0.20',
      expense: '0.10',
      net: '0.10',
      categories: [{ categoryId: 1, income: '0.20', expense: '0.10', net: '0.10' }],
    },
  ],
  categories: [
    { category: hogar, income: '0.00', expense: '850.00', net: '-850.00' },
    { category: super_, income: '0.20', expense: '40.00', net: '-39.80' },
    { category: nomina, income: '2150.00', expense: '0.00', net: '2150.00' },
    { category: null, income: '0.00', expense: '2.55', net: '-2.55' },
  ],
}

const empty = {
  from: null,
  to: null,
  totals: { income: '0.00', expense: '0.00', net: '0.00' },
  months: [],
  categories: [],
}

let wrapper: VueWrapper | null = null

async function mountAt(path: string, { flush = true } = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/resumen', name: 'summary', component: SummaryView }],
  })
  router.push(path)
  await router.isReady()
  // El gráfico (canvas) se sustituye por un stub: aquí se prueba lo que recibe
  // y lo que emite; su contenido, en SummaryMonthsChart.spec.ts.
  wrapper = mount(SummaryView, {
    global: { plugins: [router, pinia], stubs: { SummaryMonthsChart: true } },
    attachTo: document.body,
  })
  if (flush) await flushPromises()
  return { wrapper, router }
}

const table = (w: VueWrapper, name: string) =>
  w.findAll('table').find((t) => {
    const id = t.attributes('aria-labelledby')
    return w.find(`#${id}`).text() === name
  })!

const button = (w: VueWrapper, text: string) =>
  w.findAll('button').find((b) => b.text() === text)!

const rowTexts = (t: ReturnType<typeof table>, part: 'tbody' | 'tfoot') =>
  t.findAll(`${part} tr`).map((tr) => tr.findAll('th, td').map((c) => c.text()))

describe('SummaryView', () => {
  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    vi.unstubAllGlobals()
  })

  it('muestra por defecto el gráfico de meses con los meses de la API', async () => {
    mockApi({ 'GET /summary': jsonResponse(200, summary) })

    const { wrapper } = await mountAt('/resumen')

    const chart = wrapper.findComponent(SummaryMonthsChart)
    expect(chart.props('months')).toEqual(summary.months)
    expect(wrapper.findAll('.summary-view__legend').map((l) => l.text())).toEqual([
      'Ingresos',
      'Gastos',
    ])
    expect(wrapper.findAll('table')).toHaveLength(1)
  })

  it('al pulsar un mes del gráfico filtra por ese mes y recarga', async () => {
    const fetchMock = mockApi({
      'GET /summary': jsonResponse(200, summary),
      'GET /summary?from=2026-09-01&to=2026-09-30': jsonResponse(200, summary),
    })
    const { wrapper, router } = await mountAt('/resumen')

    wrapper.findComponent(SummaryMonthsChart).vm.$emit('select-month', '2026-09')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ from: '2026-09-01', to: '2026-09-30' })
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/summary?from=2026-09-01&to=2026-09-30',
      expect.anything(),
    )
  })

  it('«Ver como tabla» alterna el gráfico con la tabla de meses', async () => {
    mockApi({ 'GET /summary': jsonResponse(200, summary) })
    const { wrapper } = await mountAt('/resumen')

    await button(wrapper, 'Ver como tabla').trigger('click')
    expect(wrapper.findComponent(SummaryMonthsChart).exists()).toBe(false)
    expect(table(wrapper, 'Ingresos y gastos por mes').exists()).toBe(true)

    await button(wrapper, 'Ver gráfico').trigger('click')
    expect(wrapper.findComponent(SummaryMonthsChart).exists()).toBe(true)
    expect(wrapper.findAll('table')).toHaveLength(1)
  })

  it('muestra los totales de cada mes, incluidos los meses a cero, y el total', async () => {
    mockApi({ 'GET /summary': jsonResponse(200, summary) })

    const { wrapper } = await mountAt('/resumen')
    await button(wrapper, 'Ver como tabla').trigger('click')

    const months = table(wrapper, 'Ingresos y gastos por mes')
    expect(months.findAll('thead th').map((th) => th.text())).toEqual([
      'Mes',
      'Ingresos',
      'Gastos',
      'Ahorro',
    ])
    expect(rowTexts(months, 'tbody')).toEqual([
      ['septiembre de 2026', '2.150,00 €', '892,45 €', '+1.257,55 €'],
      ['octubre de 2026', '0,00 €', '0,00 €', '0,00 €'],
      ['noviembre de 2026', '0,20 €', '0,10 €', '+0,10 €'],
    ])
    expect(rowTexts(months, 'tfoot')).toEqual([['Total', '2.150,20 €', '892,55 €', '+1.257,65 €']])
  })

  it('muestra cada categoría con su gasto, su parte del gasto y sus ingresos, con «Sin categoría» la última', async () => {
    mockApi({ 'GET /summary': jsonResponse(200, summary) })

    const { wrapper } = await mountAt('/resumen')

    expect(rowTexts(table(wrapper, 'Por categoría'), 'tbody')).toEqual([
      ['Hogar', '850,00 €', '95,2 %', '0,00 €'],
      ['Supermercado', '40,00 €', '4,5 %', '0,20 €'],
      ['Nómina', '0,00 €', '0 %', '2.150,00 €'],
      ['Sin categoría', '2,55 €', '0,3 %', '0,00 €'],
    ])
  })

  it('resume el periodo en cuatro cifras, con la tasa de ahorro sobre los ingresos', async () => {
    mockApi({ 'GET /summary': jsonResponse(200, summary) })

    const { wrapper } = await mountAt('/resumen')

    const kpis = wrapper
      .findAll('.g-kpi')
      .map((k) => [k.find('.g-kpi__label').text(), k.find('.g-kpi__value').text()])
    expect(kpis).toEqual([
      ['Ingresos', '2.150,20 €'],
      ['Gastos', '892,55 €'],
      ['Ahorro', '+1.257,65 €'],
      ['Tasa de ahorro', '58,5 %'],
    ])
  })

  it('sin ingresos, la tasa de ahorro y los porcentajes sin gasto no se calculan', async () => {
    mockApi({
      'GET /summary': jsonResponse(200, {
        ...summary,
        totals: { income: '0.00', expense: '0.00', net: '0.00' },
        categories: [{ category: hogar, income: '0.00', expense: '0.00', net: '0.00' }],
      }),
    })

    const { wrapper } = await mountAt('/resumen')

    expect(wrapper.findAll('.g-kpi__value')[3]!.text()).toBe('—')
    expect(rowTexts(table(wrapper, 'Por categoría'), 'tbody')[0]![2]).toBe('—')
  })

  it('pide a la API el periodo de la URL y lo muestra en el selector', async () => {
    const fetchMock = mockApi({
      'GET /summary?from=2026-11-01&to=2026-11-15': jsonResponse(200, summary),
    })

    const { wrapper } = await mountAt('/resumen?from=2026-11-01&to=2026-11-15&page=3')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.g-dd__btn').text()).toBe('01/11/2026 – 15/11/2026')
  })

  it('al cambiar el periodo lo pone en la URL y recarga', async () => {
    const fetchMock = mockApi({
      'GET /summary?from=2026-11-01&to=2026-11-15': jsonResponse(200, summary),
      'GET /summary': jsonResponse(200, summary),
    })
    const { wrapper, router } = await mountAt('/resumen?from=2026-11-01&to=2026-11-15')

    await wrapper.find('.g-dd__btn').trigger('click')
    await wrapper
      .findAll('[role="option"]')
      .find((o) => o.text() === 'Todas las fechas')!
      .trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({})
    expect(fetchMock.mock.calls.map((c) => c[0])).toEqual([
      '/api/summary?from=2026-11-01&to=2026-11-15',
      '/api/summary',
    ])
  })

  it('mientras carga muestra filas esqueleto', async () => {
    mockApi({ 'GET /summary': jsonResponse(200, summary) })

    const { wrapper } = await mountAt('/resumen', { flush: false })

    expect(wrapper.findAll('[aria-busy="true"]')).toHaveLength(3)
    expect(wrapper.findAll('.g-skel').length).toBeGreaterThan(0)
    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.findComponent(SummaryMonthsChart).exists()).toBe(false)

    await flushPromises()
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
    expect(wrapper.find('.g-skel').exists()).toBe(false)
  })

  it('sin movimientos muestra el estado vacío, que abre el modal de carga', async () => {
    mockApi({ 'GET /summary': jsonResponse(200, empty) })

    const { wrapper } = await mountAt('/resumen')

    expect(wrapper.find('.g-empty h2').text()).toBe('Aún no hay nada que resumir')
    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.find('.g-dd').exists()).toBe(false)
    await wrapper.find('.g-empty button').trigger('click')

    expect(useImportsStore().dialogOpen).toBe(true)
  })

  it('sin movimientos en el periodo lo dice y permite volver a todas las fechas', async () => {
    mockApi({
      'GET /summary?from=2025-01-01&to=2025-01-31': jsonResponse(200, empty),
      'GET /summary': jsonResponse(200, summary),
    })
    const { wrapper, router } = await mountAt('/resumen?from=2025-01-01&to=2025-01-31')

    expect(wrapper.find('.g-empty h2').text()).toBe('No hay movimientos en este periodo')
    expect(wrapper.find('.g-dd').exists()).toBe(true)
    await wrapper.find('.g-empty button').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({})
    expect(wrapper.findAll('tbody tr').length).toBeGreaterThan(0)
  })

  it('si falla la carga muestra el aviso', async () => {
    mockApi({ 'GET /summary': jsonResponse(500) })

    const { wrapper } = await mountAt('/resumen')

    expect(wrapper.find('[role="alert"]').text()).toContain('No hemos podido cargar el resumen')
    expect(wrapper.find('table').exists()).toBe(false)
  })

  it('se recarga al terminar una importación', async () => {
    mockApi({ 'GET /summary': jsonResponse(200, empty) })
    const { wrapper } = await mountAt('/resumen')
    mockApi({ 'GET /summary': jsonResponse(200, summary) })

    useImportsStore().imported(7)
    await flushPromises()

    expect(wrapper.find('.g-empty').exists()).toBe(false)
    expect(wrapper.findComponent(SummaryMonthsChart).exists()).toBe(true)
  })
})
