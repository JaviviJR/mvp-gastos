import { describe, expect, it, vi } from 'vitest'
import type { TooltipItem } from 'chart.js'
import type { SummaryMonth } from '@/api/summary'
import {
  monthsChartData,
  monthsChartLabel,
  monthsChartOptions,
  monthTooltipFooter,
  monthTooltipLabel,
  monthTooltipTitle,
  type ChartTheme,
} from '../summaryCharts'

const theme: ChartTheme = {
  income: '#0b8a7a',
  expense: '#c2410c',
  text: '#16202b',
  textMuted: '#596677',
  border: '#e3e8ee',
  surface: '#ffffff',
  font: 'Inter',
}

const month = (value: string, income: string, expense: string, net: string): SummaryMonth => ({
  month: value,
  income,
  expense,
  net,
  categories: [],
})

// Septiembre con importes que en coma flotante no suman exacto, octubre a cero.
const months = [
  month('2026-09', '2150.10', '892.45', '1257.65'),
  month('2026-10', '0.00', '0.00', '0.00'),
  month('2026-11', '0.20', '1200.10', '-1199.90'),
]

const item = (dataIndex: number, datasetIndex = 0) =>
  ({ dataIndex, datasetIndex }) as TooltipItem<'bar'>

describe('monthsChartData', () => {
  it('pone un mes abreviado por barra, meses a cero incluidos', () => {
    expect(monthsChartData(months, theme).labels).toEqual(['Sept', 'Oct', 'Nov'])
  })

  it('da los importes de cada serie en euros como número', () => {
    const [income, expense] = monthsChartData(months, theme).datasets

    expect(income).toMatchObject({ label: 'Ingresos', data: [2150.1, 0, 0.2] })
    expect(expense).toMatchObject({ label: 'Gastos', data: [892.45, 0, 1200.1] })
  })

  it('usa los colores del tema y el estilo de barra del diseño', () => {
    const [income, expense] = monthsChartData(months, theme).datasets

    expect(income!.backgroundColor).toBe('#0b8a7a')
    expect(expense!.backgroundColor).toBe('#c2410c')
    expect(income).toMatchObject({
      borderRadius: 4,
      borderSkipped: 'bottom',
      categoryPercentage: 0.7,
      barPercentage: 0.9,
      maxBarThickness: 26,
    })
  })
})

describe('textos del tooltip', () => {
  it('da el mes, cada serie y el ahorro con signo', () => {
    expect(monthTooltipTitle(months[0]!)).toBe('Septiembre de 2026')
    expect(monthTooltipLabel(months[0]!, 0)).toBe('Ingresos: 2.150,10 €')
    expect(monthTooltipLabel(months[0]!, 1)).toBe('Gastos: 892,45 €')
    expect(monthTooltipFooter(months[0]!)).toBe('Ahorro: +1.257,65 €')
    expect(monthTooltipFooter(months[2]!)).toBe('Ahorro: −1.199,90 €')
  })

  it('las opciones los usan para el mes señalado', () => {
    const callbacks = monthsChartOptions(months, theme, vi.fn()).plugins!.tooltip!.callbacks!
    const call = <T>(fn: unknown, arg: unknown): T => (fn as (a: unknown) => T)(arg)

    expect(call(callbacks.title, [item(2)])).toBe('Noviembre de 2026')
    expect(call(callbacks.label, item(2, 1))).toBe('Gastos: 1.200,10 €')
    expect(call(callbacks.footer, [item(2)])).toBe('Ahorro: −1.199,90 €')
  })
})

describe('monthsChartOptions', () => {
  it('eje y desde 0 con etiquetas en euros y sin leyenda de Chart.js', () => {
    const options = monthsChartOptions(months, theme, vi.fn())
    const y = options.scales!.y!
    const callback = y.ticks!.callback as (value: number) => string

    expect(y).toMatchObject({ beginAtZero: true, ticks: { maxTicksLimit: 4 } })
    expect(callback(1000)).toBe('1.000 €')
    expect(options.plugins!.legend!.display).toBe(false)
    expect(options.interaction).toEqual({ mode: 'index', intersect: false })
  })
})

describe('monthsChartLabel', () => {
  it('resume el rango, los totales y el mes con más gasto', () => {
    expect(monthsChartLabel(months)).toBe(
      'Ingresos y gastos por mes de septiembre de 2026 a noviembre de 2026: ' +
        'ingresos 2.150,30 €, gastos 2.092,55 €. ' +
        'Mes con más gasto: noviembre de 2026, 1.200,10 €.',
    )
  })

  it('con un solo mes dice «en» ese mes', () => {
    expect(monthsChartLabel([months[0]!])).toContain('por mes en septiembre de 2026:')
  })

  it('sin meses lo dice', () => {
    expect(monthsChartLabel([])).toBe('Ingresos y gastos por mes: sin datos.')
  })
})
