import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { defineComponent, h } from 'vue'
import type {
  ActiveElement,
  Chart,
  ChartData,
  ChartEvent,
  ChartOptions,
  ScriptableScaleContext,
} from 'chart.js'
import type { SummaryMonth } from '@/api/summary'
import { useThemeStore } from '@/stores/theme'
import SummaryMonthsChart from '../SummaryMonthsChart.vue'

const month = (value: string, income: string, expense: string): SummaryMonth => ({
  month: value,
  income,
  expense,
  net: (Number(income) - Number(expense)).toFixed(2),
  categories: [],
})

const months = [month('2026-10', '2000.00', '800.50'), month('2026-11', '0.00', '45.10')]

// jsdom no tiene canvas: Bar se sustituye por un componente vacío y se
// comprueban las props que recibe. El canvas de verdad lo prueba el e2e
// (e2e/summary.spec.ts). Se simula el módulo (vi.mock) y no con global.stubs
// de Vue Test Utils porque Bar no tiene nombre y el stub no lo encuentra.
vi.mock('vue-chartjs', () => ({
  Bar: defineComponent({
    name: 'BarChartStub',
    props: ['data', 'options', 'ariaLabel'],
    setup: () => () => h('canvas'),
  }),
}))

function mountChart(props: { months: SummaryMonth[]; selected?: string | null }) {
  const pinia = createPinia()
  const wrapper = mount(SummaryMonthsChart, {
    props: { selected: null, ...props },
    global: { plugins: [pinia] },
  })
  const bar = () => wrapper.findComponent({ name: 'BarChartStub' })
  return {
    wrapper,
    theme: useThemeStore(pinia),
    data: () => bar().props('data') as ChartData<'bar'>,
    options: () => bar().props('options') as ChartOptions<'bar'>,
    ariaLabel: () => bar().props('ariaLabel') as string,
  }
}

describe('SummaryMonthsChart', () => {
  afterEach(() => document.documentElement.removeAttribute('style'))

  it('pasa a Chart.js los meses y los importes de cada serie', () => {
    const { data, ariaLabel } = mountChart({ months })

    expect(data().labels).toEqual(['Oct', 'Nov'])
    expect(data().datasets.map((d) => [d.label, d.data])).toEqual([
      ['Ingresos', [2000, 0]],
      ['Gastos', [800.5, 45.1]],
    ])
    expect(ariaLabel()).toContain('de octubre de 2026 a noviembre de 2026')
  })

  it('cambia los datos al cambiar los meses', async () => {
    const { wrapper, data } = mountChart({ months })

    await wrapper.setProps({ months: [month('2027-01', '10.00', '5.00')] })

    expect(data().labels).toEqual(['Ene'])
    expect(data().datasets[1]!.data).toEqual([5])
  })

  it('resalta la etiqueta del mes elegido y la cambia con la prop', async () => {
    document.documentElement.style.setProperty('--text', '#16202b')
    document.documentElement.style.setProperty('--text-muted', '#596677')
    const { wrapper, options } = mountChart({ months, selected: '2026-11' })
    const colors = () => {
      const color = options().scales!.x!.ticks!.color as (c: ScriptableScaleContext) => string
      return [0, 1].map((index) => color({ index } as ScriptableScaleContext))
    }
    expect(colors()).toEqual(['#596677', '#16202b'])

    await wrapper.setProps({ selected: '2026-10' })

    expect(colors()).toEqual(['#16202b', '#596677'])
  })

  it('emite el mes pulsado', () => {
    const { wrapper, options } = mountChart({ months })
    const click = options().onClick!.bind({} as Chart)

    click({} as ChartEvent, [{ index: 1 } as ActiveElement], {} as Chart)
    click({} as ChartEvent, [], {} as Chart)

    expect(wrapper.emitted('select-month')).toEqual([['2026-11']])
  })

  it('ajusta el ancho del par de barras al tamaño del gráfico', async () => {
    const { wrapper, data, options } = mountChart({ months })
    expect(data().datasets[0]!.categoryPercentage).toBe(0.7)

    options().onResize!.call({} as Chart, {} as Chart, { width: 600, height: 260 })
    await wrapper.vm.$nextTick()

    // Dos meses en 600 px: el par mide 2 × 26 / 0,9 px de los 300 de cada mes.
    expect(data().datasets[0]!.categoryPercentage).toBeCloseTo((2 * 26) / 0.9 / 300)
  })

  it('vuelve a leer los colores del tema cuando cambia', async () => {
    document.documentElement.style.setProperty('--chart-in', '#0b8a7a')
    const { wrapper, theme, data } = mountChart({ months })
    expect(data().datasets[0]!.backgroundColor).toBe('#0b8a7a')

    document.documentElement.style.setProperty('--chart-in', '#2fb39e')
    theme.appliedTheme = 'dark'
    await wrapper.vm.$nextTick()

    expect(data().datasets[0]!.backgroundColor).toBe('#2fb39e')
  })
})
