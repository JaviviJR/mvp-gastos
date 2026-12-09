import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

// Hoy es el 24/11/2026: los 12 meses van de diciembre de 2025 a noviembre de 2026.
const YEAR = 'GET /summary?from=2025-12-01&to=2026-11-30'
const SEP = 'GET /summary?from=2026-09-01&to=2026-09-30'
const OCT = 'GET /summary?from=2026-10-01&to=2026-10-31'
const NOV = 'GET /summary?from=2026-11-01&to=2026-11-30'

// Últimos 12 meses: de septiembre (el primero con movimientos) a noviembre (el
// último), con octubre sin movimientos.
const year = {
  from: '2025-12-01',
  to: '2026-11-30',
  totals: { income: '2150.20', expense: '892.55', net: '1257.65' },
  months: [
    { month: '2026-09', income: '2150.00', expense: '892.45', net: '1257.55', categories: [] },
    { month: '2026-10', income: '0.00', expense: '0.00', net: '0.00', categories: [] },
    { month: '2026-11', income: '0.20', expense: '0.10', net: '0.10', categories: [] },
  ],
  categories: [],
}

// Septiembre. Las categorías llegan en el orden de la API: de más a menos gasto
// y «sin categoría» la última.
const september = {
  from: '2026-09-01',
  to: '2026-09-30',
  totals: { income: '2150.00', expense: '892.45', net: '1257.55' },
  months: [year.months[0]],
  categories: [
    { category: hogar, income: '0.00', expense: '850.00', net: '-850.00' },
    { category: super_, income: '0.00', expense: '39.90', net: '-39.90' },
    { category: nomina, income: '2150.00', expense: '0.00', net: '2150.00' },
    { category: null, income: '0.00', expense: '2.55', net: '-2.55' },
  ],
}

const november = {
  from: '2026-11-01',
  to: '2026-11-30',
  totals: { income: '0.20', expense: '0.10', net: '0.10' },
  months: [year.months[2]],
  categories: [{ category: super_, income: '0.20', expense: '0.10', net: '0.10' }],
}

const empty = {
  from: null,
  to: null,
  totals: { income: '0.00', expense: '0.00', net: '0.00' },
  months: [],
  categories: [],
}

const withData = () => ({
  [YEAR]: jsonResponse(200, year),
  [SEP]: jsonResponse(200, september),
  [OCT]: jsonResponse(200, empty),
  [NOV]: jsonResponse(200, november),
})

const called = (fetchMock: ReturnType<typeof mockApi>) =>
  fetchMock.mock.calls.map((c) => `GET ${c[0].replace(/^\/api/, '')}`)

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

const button = (w: VueWrapper, text: string) => w.findAll('button').find((b) => b.text() === text)!

const kpiValues = (w: VueWrapper) => w.findAll('.g-kpi__value').map((v) => v.text())

const rowTexts = (t: ReturnType<typeof table>, part: 'tbody' | 'tfoot') =>
  t.findAll(`${part} tr`).map((tr) => tr.findAll('th, td').map((c) => c.text()))

describe('SummaryView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 24))
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = null
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('por defecto elige el último mes con movimientos y lo pone en la URL', async () => {
    const fetchMock = mockApi(withData())

    const { wrapper, router } = await mountAt('/resumen')

    expect(router.currentRoute.value.query).toEqual({ month: '2026-11' })
    expect(called(fetchMock)).toEqual([YEAR, NOV])
    expect(wrapper.find('.g-dd__btn').text()).toBe('Noviembre 2026')
    expect(kpiValues(wrapper)).toEqual(['0,20 €', '0,10 €', '+0,10 €', '50 %'])
  })

  it('el gráfico recibe los 12 meses y el mes elegido', async () => {
    mockApi(withData())

    const { wrapper } = await mountAt('/resumen')

    const chart = wrapper.findComponent(SummaryMonthsChart)
    expect(chart.props()).toEqual({ months: year.months, selected: '2026-11' })
    expect(wrapper.find('#summary-months-title').text()).toBe(
      'Ingresos y gastos · últimos 12 meses',
    )
    expect(wrapper.findAll('.summary-view__legend').map((l) => l.text())).toEqual([
      'Ingresos',
      'Gastos',
    ])
    expect(wrapper.findAll('table')).toHaveLength(1)
  })

  it('respeta el mes de la URL', async () => {
    const fetchMock = mockApi(withData())

    const { wrapper, router } = await mountAt('/resumen?month=2026-09')

    expect(router.currentRoute.value.query).toEqual({ month: '2026-09' })
    expect(called(fetchMock).sort()).toEqual([SEP, YEAR].sort())
    expect(wrapper.find('.g-dd__btn').text()).toBe('Septiembre 2026')
    expect(wrapper.findComponent(SummaryMonthsChart).props('selected')).toBe('2026-09')
  })

  it.each(['2026-13', '2025-11', 'noviembre'])(
    'un mes no válido o fuera de los 12 (%s) se cambia por el mes por defecto',
    async (month) => {
      const fetchMock = mockApi(withData())

      const { router } = await mountAt(`/resumen?month=${month}`)

      expect(router.currentRoute.value.query).toEqual({ month: '2026-11' })
      expect(called(fetchMock)).toEqual([YEAR, NOV])
    },
  )

  it('el selector solo ofrece los últimos 12 meses, sin «Todas las fechas»', async () => {
    mockApi(withData())
    const { wrapper } = await mountAt('/resumen')

    await wrapper.find('.g-dd__btn').trigger('click')

    const options = wrapper.findAll('[role="option"]').map((o) => o.text())
    expect(options).toHaveLength(12)
    expect(options[0]).toBe('Noviembre 2026')
    expect(options[11]).toBe('Diciembre 2025')
    expect(wrapper.text()).not.toContain('Todas las fechas')
    expect(wrapper.text()).not.toContain('Personalizado')
  })

  it('al cambiar de mes solo vuelve a pedir el mes, sin esqueleto en el gráfico', async () => {
    let finish: (body: unknown) => void = () => {}
    const fetchMock = mockApi({
      ...withData(),
      [SEP]: { ok: true, status: 200, json: () => new Promise((resolve) => (finish = resolve)) },
    })
    const { wrapper, router } = await mountAt('/resumen')

    await wrapper.find('.g-dd__btn').trigger('click')
    await wrapper
      .findAll('[role="option"]')
      .find((o) => o.text() === 'Septiembre 2026')!
      .trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ month: '2026-09' })
    expect(called(fetchMock)).toEqual([YEAR, NOV, SEP])
    expect(wrapper.find('[aria-label="Cifras del mes"]').attributes('aria-busy')).toBe('true')
    expect(wrapper.findComponent(SummaryMonthsChart).props('selected')).toBe('2026-09')
    expect(wrapper.find('.summary-view__skel-chart').exists()).toBe(false)

    finish(september)
    await flushPromises()
    expect(kpiValues(wrapper)).toEqual(['2.150,00 €', '892,45 €', '+1.257,55 €', '58,5 %'])
  })

  it('al pulsar un mes del gráfico lo elige', async () => {
    const fetchMock = mockApi(withData())
    const { wrapper, router } = await mountAt('/resumen')

    wrapper.findComponent(SummaryMonthsChart).vm.$emit('select-month', '2026-09')
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ month: '2026-09' })
    expect(called(fetchMock)).toEqual([YEAR, NOV, SEP])
    expect(wrapper.find('.g-dd__btn').text()).toBe('Septiembre 2026')
  })

  it('«Ver como tabla» alterna el gráfico con la tabla de meses', async () => {
    mockApi(withData())
    const { wrapper } = await mountAt('/resumen')

    await button(wrapper, 'Ver como tabla').trigger('click')
    expect(wrapper.findComponent(SummaryMonthsChart).exists()).toBe(false)
    expect(table(wrapper, 'Ingresos y gastos · últimos 12 meses').exists()).toBe(true)

    await button(wrapper, 'Ver gráfico').trigger('click')
    expect(wrapper.findComponent(SummaryMonthsChart).exists()).toBe(true)
    expect(wrapper.findAll('table')).toHaveLength(1)
  })

  it('la tabla de meses tiene los 12 meses, meses a cero incluidos, y su total', async () => {
    mockApi(withData())

    const { wrapper } = await mountAt('/resumen')
    await button(wrapper, 'Ver como tabla').trigger('click')

    const months = table(wrapper, 'Ingresos y gastos · últimos 12 meses')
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

  it('muestra las categorías del mes con su gasto, su parte del gasto y sus ingresos', async () => {
    mockApi(withData())

    const { wrapper } = await mountAt('/resumen?month=2026-09')

    expect(rowTexts(table(wrapper, 'Por categoría'), 'tbody')).toEqual([
      ['Hogar', '850,00 €', '95,2 %', '0,00 €'],
      ['Supermercado', '39,90 €', '4,5 %', '0,00 €'],
      ['Nómina', '0,00 €', '0 %', '2.150,00 €'],
      ['Sin categoría', '2,55 €', '0,3 %', '0,00 €'],
    ])
  })

  it('resume el mes en cuatro cifras, con la tasa de ahorro sobre los ingresos', async () => {
    mockApi(withData())

    const { wrapper } = await mountAt('/resumen?month=2026-09')

    const kpis = wrapper
      .find('[aria-label="Cifras del mes"]')
      .findAll('.g-kpi')
      .map((k) => [k.find('.g-kpi__label').text(), k.find('.g-kpi__value').text()])
    expect(kpis).toEqual([
      ['Ingresos', '2.150,00 €'],
      ['Gastos', '892,45 €'],
      ['Ahorro', '+1.257,55 €'],
      ['Tasa de ahorro', '58,5 %'],
    ])
  })

  it('sin ingresos, la tasa de ahorro y los porcentajes sin gasto no se calculan', async () => {
    mockApi({
      ...withData(),
      [NOV]: jsonResponse(200, {
        ...november,
        totals: { income: '0.00', expense: '0.00', net: '0.00' },
        categories: [{ category: hogar, income: '0.00', expense: '0.00', net: '0.00' }],
      }),
    })

    const { wrapper } = await mountAt('/resumen')

    expect(kpiValues(wrapper)[3]).toBe('—')
    expect(rowTexts(table(wrapper, 'Por categoría'), 'tbody')[0]![2]).toBe('—')
  })

  it('un mes sin movimientos muestra las cifras a cero y lo dice en «Por categoría»', async () => {
    mockApi(withData())

    const { wrapper } = await mountAt('/resumen?month=2026-10')

    expect(kpiValues(wrapper)).toEqual(['0,00 €', '0,00 €', '0,00 €', '—'])
    expect(wrapper.find('.summary-view__categories').text()).toContain(
      'No hay movimientos este mes.',
    )
    expect(wrapper.findAll('table')).toHaveLength(0)
    expect(wrapper.findComponent(SummaryMonthsChart).exists()).toBe(true)
  })

  it('mientras carga muestra esqueletos', async () => {
    mockApi(withData())

    const { wrapper } = await mountAt('/resumen', { flush: false })

    expect(wrapper.findAll('[aria-busy="true"]')).toHaveLength(3)
    expect(wrapper.findAll('.g-skel').length).toBeGreaterThan(0)
    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.findComponent(SummaryMonthsChart).exists()).toBe(false)

    await flushPromises()
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
    expect(wrapper.find('.g-skel').exists()).toBe(false)
  })

  it('sin movimientos en los últimos 12 meses muestra el estado vacío, sin selector', async () => {
    const fetchMock = mockApi({ [YEAR]: jsonResponse(200, empty) })

    const { wrapper, router } = await mountAt('/resumen')

    expect(wrapper.find('.g-empty h2').text()).toBe('Aún no hay nada que resumir')
    expect(wrapper.find('.g-empty p').text()).toContain(
      'No hay movimientos en los últimos 12 meses',
    )
    expect(wrapper.find('table').exists()).toBe(false)
    expect(wrapper.find('.g-dd').exists()).toBe(false)
    expect(router.currentRoute.value.query).toEqual({})
    expect(called(fetchMock)).toEqual([YEAR])
    await wrapper.find('.g-empty button').trigger('click')

    expect(useImportsStore().dialogOpen).toBe(true)
  })

  it('si falla la carga muestra el aviso', async () => {
    mockApi({ [YEAR]: jsonResponse(500) })

    const { wrapper } = await mountAt('/resumen')

    expect(wrapper.find('[role="alert"]').text()).toContain('No hemos podido cargar el resumen')
    expect(wrapper.find('table').exists()).toBe(false)
  })

  it('tras importar vuelve a pedir los 12 meses y el mes elegido', async () => {
    const fetchMock = mockApi(withData())
    await mountAt('/resumen?month=2026-09')
    fetchMock.mockClear()

    useImportsStore().imported(7)
    await flushPromises()

    expect(called(fetchMock).sort()).toEqual([SEP, YEAR].sort())
  })

  it('si antes no había movimientos, tras importar elige el último mes', async () => {
    mockApi({ [YEAR]: jsonResponse(200, empty) })
    const { wrapper, router } = await mountAt('/resumen')
    mockApi(withData())

    useImportsStore().imported(7)
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ month: '2026-11' })
    expect(wrapper.find('.g-empty').exists()).toBe(false)
    expect(wrapper.findComponent(SummaryMonthsChart).exists()).toBe(true)
    expect(kpiValues(wrapper)[0]).toBe('0,20 €')
  })
})
