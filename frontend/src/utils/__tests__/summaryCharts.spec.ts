import { describe, expect, it, vi } from 'vitest'
import type { ScriptableScaleContext, TooltipItem } from 'chart.js'
import type { SummaryCategory, SummaryMonth } from '@/api/summary'
import {
  categoryBars,
  categoryPercentage,
  monthsChartData,
  monthsChartLabel,
  monthsChartOptions,
  monthTooltipFooter,
  monthTooltipLabel,
  monthTooltipTitle,
  share,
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
    expect(monthsChartData(months, theme, 0).labels).toEqual(['Sept', 'Oct', 'Nov'])
  })

  it('da los importes de cada serie en euros como número', () => {
    const [income, expense] = monthsChartData(months, theme, 0).datasets

    expect(income).toMatchObject({ label: 'Ingresos', data: [2150.1, 0, 0.2] })
    expect(expense).toMatchObject({ label: 'Gastos', data: [892.45, 0, 1200.1] })
  })

  it('usa los colores del tema y el estilo de barra del diseño', () => {
    const [income, expense] = monthsChartData(months, theme, 0).datasets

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

// Ancho de cada barra y separación entre las dos de un mes, como los calcula
// Chart.js con grouped: un hueco por serie y la barra centrada en él.
function bars(monthCount: number, width: number) {
  const slot = ((width / monthCount) * categoryPercentage(monthCount, width)) / 2
  const bar = Math.min(26, slot * 0.9)
  return { bar, gap: slot - bar }
}

describe('categoryPercentage', () => {
  it('con pocos meses junta las dos barras de cada mes, al máximo de ancho', () => {
    const { bar, gap } = bars(4, 500)

    expect(bar).toBeCloseTo(26)
    expect(gap).toBeCloseTo(2.9, 1)
    expect(categoryPercentage(4, 500)).toBeLessThan(0.7)
  })

  it('con 12 meses y barras por debajo del máximo deja el estilo del diseño', () => {
    expect(categoryPercentage(12, 500)).toBe(0.7)
    expect(bars(12, 500).bar).toBeLessThan(26)
  })

  it('sin ancho o sin meses deja el estilo del diseño', () => {
    expect(categoryPercentage(4, 0)).toBe(0.7)
    expect(categoryPercentage(0, 500)).toBe(0.7)
  })

  it('monthsChartData lo aplica a las dos series según el ancho', () => {
    const datasets = monthsChartData(months, theme, 600).datasets

    expect(datasets.map((d) => d.categoryPercentage)).toEqual([
      categoryPercentage(3, 600),
      categoryPercentage(3, 600),
    ])
    expect(datasets[0]!.categoryPercentage).toBeLessThan(0.7)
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
    const callbacks = monthsChartOptions(months, null, theme, vi.fn()).plugins!.tooltip!.callbacks!
    const call = <T>(fn: unknown, arg: unknown): T => (fn as (a: unknown) => T)(arg)

    expect(call(callbacks.title, [item(2)])).toBe('Noviembre de 2026')
    expect(call(callbacks.label, item(2, 1))).toBe('Gastos: 1.200,10 €')
    expect(call(callbacks.footer, [item(2)])).toBe('Ahorro: −1.199,90 €')
  })
})

describe('monthsChartOptions', () => {
  it('eje y desde 0 con etiquetas en euros y sin leyenda de Chart.js', () => {
    const options = monthsChartOptions(months, null, theme, vi.fn())
    const y = options.scales!.y!
    const callback = y.ticks!.callback as (value: number) => string

    expect(y).toMatchObject({ beginAtZero: true, ticks: { maxTicksLimit: 4 } })
    expect(callback(1000)).toBe('1.000 €')
    expect(options.plugins!.legend!.display).toBe(false)
    expect(options.interaction).toEqual({ mode: 'index', intersect: false })
  })
})

describe('resaltado del mes elegido', () => {
  // Chart.js llama a las opciones scriptables de los ticks con su contexto.
  const tickStyle = (selected: string | null, index: number) => {
    const ticks = monthsChartOptions(months, selected, theme, vi.fn()).scales!.x!.ticks!
    const ctx = { index } as ScriptableScaleContext
    return {
      color: (ticks.color as (c: ScriptableScaleContext) => string)(ctx),
      weight: (ticks.font as (c: ScriptableScaleContext) => { weight: number })(ctx).weight,
    }
  }

  it('pone la etiqueta del mes elegido en negrita y en el color del texto', () => {
    expect(tickStyle('2026-10', 1)).toEqual({ color: theme.text, weight: 700 })
    expect(tickStyle('2026-10', 0)).toEqual({ color: theme.textMuted, weight: 500 })
    expect(tickStyle('2026-10', 2)).toEqual({ color: theme.textMuted, weight: 500 })
  })

  it('sin mes elegido o si no está en el gráfico no resalta ninguno', () => {
    expect([0, 1, 2].map((i) => tickStyle(null, i).weight)).toEqual([500, 500, 500])
    expect([0, 1, 2].map((i) => tickStyle('2025-01', i).weight)).toEqual([500, 500, 500])
  })
})

describe('monthsChartLabel', () => {
  it('resume el rango, los totales y el mes con más gasto', () => {
    expect(monthsChartLabel(months)).toBe(
      'Ingresos y gastos de los últimos 12 meses, de septiembre de 2026 a noviembre de 2026: ' +
        'ingresos 2.150,30 €, gastos 2.092,55 €. ' +
        'Mes con más gasto: noviembre de 2026, 1.200,10 €.',
    )
  })

  it('con un solo mes dice «en» ese mes', () => {
    expect(monthsChartLabel([months[0]!])).toContain('12 meses, en septiembre de 2026:')
  })

  it('sin meses lo dice', () => {
    expect(monthsChartLabel([])).toBe('Ingresos y gastos de los últimos 12 meses: sin datos.')
  })
})

const hogar = { id: 2, name: 'Hogar', color: 'morado', icon: 'house' } as const
const ocio = { id: 4, name: 'Ocio', color: 'rosa', icon: 'gamepad-2' } as const
const nomina = { id: 3, name: 'Nómina', color: 'verde', icon: 'banknote' } as const
const cat = (
  category: SummaryCategory['category'],
  income: string,
  expense: string,
): SummaryCategory => ({ category, income, expense, net: '0.00' })

describe('share', () => {
  it('da la proporción en porcentaje y «—» si el total es 0', () => {
    expect(share('850.00', '892.45')).toBe('95,2 %')
    expect(share('0.00', '0.00')).toBe('—')
  })
})

describe('categoryBars', () => {
  const categories = [
    cat(hogar, '0.00', '800.10'),
    cat(ocio, '0.00', '200.05'),
    cat(nomina, '2150.00', '0.00'),
    cat(null, '0.00', '0.10'),
  ]

  it('deja fuera las categorías sin gasto y mantiene el orden, «sin categoría» la última', () => {
    const bars = categoryBars(categories, '1000.25')

    expect(bars.map((b) => b.name)).toEqual(['Hogar', 'Ocio', 'Sin categoría'])
    expect(bars.map((b) => b.key)).toEqual([2, 4, 'none'])
    expect(bars[2]!.category).toBeNull()
  })

  it('da importe y % del gasto', () => {
    const bars = categoryBars(categories, '1000.25')

    expect(bars.map((b) => [b.expense, b.share])).toEqual([
      ['800,10 €', '80 %'],
      ['200,05 €', '20 %'],
      ['0,10 €', '0 %'],
    ])
  })

  it('el ancho es el % del gasto total, en céntimos', () => {
    const bars = categoryBars(categories, '1000.25')

    expect(bars.map((b) => b.width)).toEqual([(80010 / 100025) * 100, (20005 / 100025) * 100, (10 / 100025) * 100])
  })

  it('sin gasto no hay barras', () => {
    expect(categoryBars([cat(nomina, '10.00', '0.00')], '0.00')).toEqual([])
  })
})
