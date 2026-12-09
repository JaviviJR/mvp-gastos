import type { ChartData, ChartOptions, TooltipItem } from 'chart.js'
import type { SummaryCategory, SummaryMonth } from '@/api/summary'
import {
  formatAxisEuros,
  formatEuros,
  formatMonth,
  formatPercent,
  formatShortMonth,
  formatSignedEuros,
} from './format'

// Datos y opciones de Chart.js para los gráficos de Resumen, según
// docs/design/Gastos/components/Charts/README.md.

// Colores y tipografía del tema. Chart.js dibuja en un canvas y no lee
// variables CSS, así que se leen de tokens.css y se pasan ya resueltos.
export interface ChartTheme {
  income: string
  expense: string
  text: string
  textMuted: string
  border: string
  surface: string
  font: string
}

export function readChartTheme(): ChartTheme {
  const style = getComputedStyle(document.documentElement)
  const read = (name: string) => style.getPropertyValue(name).trim()
  return {
    income: read('--chart-in'),
    expense: read('--chart-out'),
    text: read('--text'),
    textMuted: read('--text-muted'),
    border: read('--border'),
    surface: read('--surface'),
    font: read('--font-sans'),
  }
}

// Importe de la API en euros como número para Chart.js, pasando por céntimos
// enteros para no arrastrar decimales.
const cents = (amount: string) => Math.round(Number(amount) * 100)
const euros = (amount: string) => cents(amount) / 100

const capitalize = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

const BAR_STYLE = {
  borderRadius: 4,
  borderSkipped: 'bottom',
  barPercentage: 0.9,
  maxBarThickness: 26,
} as const
const CATEGORY_PERCENTAGE = 0.7

// Parte de cada mes que ocupa el par de barras (categoryPercentage), según el
// ancho del gráfico en píxeles. Chart.js reparte esa parte en un hueco por
// serie y centra cada barra en su hueco; maxBarThickness estrecha la barra
// pero no la mueve, así que con pocos meses las dos barras quedaban separadas.
// Cuando las barras llegan al máximo, se reduce la parte del mes para que el
// par mida justo dos barras máximas: quedan juntas, a unos 3 px, como en el
// diseño. Con muchos meses (barras por debajo del máximo) se queda en 0,7.
// Documentación de Chart.js, «Bar Chart»: barPercentage vs categoryPercentage
// y maxBarThickness.
export function categoryPercentage(monthCount: number, width: number): number {
  if (monthCount === 0 || width <= 0) return CATEGORY_PERCENTAGE
  const pairAtMax = (2 * BAR_STYLE.maxBarThickness) / BAR_STYLE.barPercentage
  return Math.min(CATEGORY_PERCENTAGE, pairAtMax / (width / monthCount))
}

// width es el ancho del gráfico (onResize de Chart.js); 0 si aún no se conoce.
export function monthsChartData(
  months: SummaryMonth[],
  theme: ChartTheme,
  width: number,
): ChartData<'bar'> {
  const barStyle = { ...BAR_STYLE, categoryPercentage: categoryPercentage(months.length, width) }
  return {
    labels: months.map((m) => formatShortMonth(m.month)),
    datasets: [
      {
        label: 'Ingresos',
        data: months.map((m) => euros(m.income)),
        backgroundColor: theme.income,
        ...barStyle,
      },
      {
        label: 'Gastos',
        data: months.map((m) => euros(m.expense)),
        backgroundColor: theme.expense,
        ...barStyle,
      },
    ],
  }
}

// Textos del tooltip de un mes: título, una línea por serie y el ahorro al pie.
export function monthTooltipTitle(month: SummaryMonth): string {
  return capitalize(formatMonth(month.month))
}

export function monthTooltipLabel(month: SummaryMonth, datasetIndex: number): string {
  return datasetIndex === 0
    ? `Ingresos: ${formatEuros(month.income)}`
    : `Gastos: ${formatEuros(month.expense)}`
}

export function monthTooltipFooter(month: SummaryMonth): string {
  return `Ahorro: ${formatSignedEuros(month.net)}`
}

// selected es el mes elegido en Resumen ('2026-11'): su etiqueta va en negrita y
// en el color del texto; las demás, apagadas (Resumen.dc.html). Las opciones de
// los ticks son scriptables y reciben el índice del tick (documentación de
// Chart.js, «Scriptable Options» y «Tick Configuration»).
export function monthsChartOptions(
  months: SummaryMonth[],
  selected: string | null,
  theme: ChartTheme,
  onSelect: (month: string) => void,
): ChartOptions<'bar'> {
  const monthAt = (items: TooltipItem<'bar'>[]) => months[items[0]!.dataIndex]!
  const font = (size: number, weight?: number) => ({ family: theme.font, size, weight })
  const isSelected = (index: number) => months[index]?.month === selected

  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    onClick: (_event, elements) => {
      const month = elements[0] && months[elements[0].index]
      if (month) onSelect(month.month)
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: ({ index }) => (isSelected(index) ? theme.text : theme.textMuted),
          font: ({ index }) => font(13, isSelected(index) ? 700 : 500),
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: theme.border },
        border: { display: false },
        ticks: {
          maxTicksLimit: 4,
          color: theme.textMuted,
          font: font(12),
          callback: (value) => formatAxisEuros(Number(value)),
        },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: theme.surface,
        borderColor: theme.border,
        borderWidth: 1,
        titleColor: theme.text,
        bodyColor: theme.text,
        footerColor: theme.text,
        titleFont: font(13, 600),
        bodyFont: font(13),
        footerFont: font(13, 600),
        cornerRadius: 10,
        padding: 12,
        displayColors: true,
        boxWidth: 10,
        boxHeight: 10,
        boxPadding: 6,
        callbacks: {
          title: (items) => monthTooltipTitle(monthAt(items)),
          label: (item) => monthTooltipLabel(months[item.dataIndex]!, item.datasetIndex),
          footer: (items) => monthTooltipFooter(monthAt(items)),
        },
      },
    },
  }
}

// Resumen del gráfico para lectores de pantalla (aria-label del canvas).
export function monthsChartLabel(months: SummaryMonth[]): string {
  if (months.length === 0) return 'Ingresos y gastos de los últimos 12 meses: sin datos.'

  const first = formatMonth(months[0]!.month)
  const last = formatMonth(months[months.length - 1]!.month)
  const range = months.length === 1 ? `en ${first}` : `de ${first} a ${last}`
  const sum = (key: 'income' | 'expense') =>
    formatEuros(String(months.reduce((total, m) => total + cents(m[key]), 0) / 100))
  const top = months.reduce((max, m) => (cents(m.expense) > cents(max.expense) ? m : max))

  return (
    `Ingresos y gastos de los últimos 12 meses, ${range}: ingresos ${sum('income')}, gastos ${sum('expense')}. ` +
    `Mes con más gasto: ${formatMonth(top.month)}, ${formatEuros(top.expense)}.`
  )
}

// Proporción de `part` sobre `total`, como '95,2 %'; '—' si el total es 0.
export function share(part: string, total: string): string {
  return cents(total) === 0 ? '—' : formatPercent(cents(part) / cents(total))
}

export interface CategoryBar {
  key: number | 'none'
  category: SummaryCategory['category']
  name: string
  expense: string
  share: string
  // Ancho de la barra en %, relativo al gasto total del mes.
  width: number
}

// Filas del gasto por categoría. Se omiten las categorías sin gasto (solo
// ingresos) y se mantiene el orden de la API: «sin categoría» la última.
export function categoryBars(categories: SummaryCategory[], totalExpense: string): CategoryBar[] {
  const spending = categories.filter((c) => cents(c.expense) > 0)
  return spending.map((c) => ({
    key: c.category?.id ?? 'none',
    category: c.category,
    name: c.category?.name ?? 'Sin categoría',
    expense: formatEuros(c.expense),
    share: share(c.expense, totalExpense),
    width: (cents(c.expense) / cents(totalExpense)) * 100,
  }))
}
