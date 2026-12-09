import type { LocationQuery } from 'vue-router'

// Filtros de Movimientos. Viven en la URL con los mismos nombres que acepta
// GET /api/movements; '' significa sin filtro.
export interface MovementFilters {
  q: string
  // Fecha contable desde y hasta, incluidas (aaaa-mm-dd).
  from: string
  to: string
  // Importes sin signo con punto decimal ('20.50').
  min: string
  max: string
  // Id de una categoría o 'none' (sin categoría).
  category: string
  type: '' | 'expense' | 'income'
}

export const UNCATEGORIZED = 'none'

export const NO_FILTERS: Readonly<MovementFilters> = {
  q: '',
  from: '',
  to: '',
  min: '',
  max: '',
  category: '',
  type: '',
}

// Lo que no tiene el formato esperado se ignora, como con la página.
const VALID: Record<keyof MovementFilters, RegExp> = {
  q: /^.{0,255}$/,
  from: /^\d{4}-\d{2}-\d{2}$/,
  to: /^\d{4}-\d{2}-\d{2}$/,
  min: /^\d+(\.\d{1,2})?$/,
  max: /^\d+(\.\d{1,2})?$/,
  category: /^(\d+|none)$/,
  type: /^(expense|income)$/,
}

const KEYS = Object.keys(NO_FILTERS) as (keyof MovementFilters)[]

export function filtersFromQuery(query: LocationQuery): MovementFilters {
  const filters = { ...NO_FILTERS }
  for (const key of KEYS) {
    const value = query[key]
    if (typeof value === 'string' && VALID[key].test(value)) {
      Object.assign(filters, { [key]: value })
    }
  }
  return filters
}

// Solo los filtros informados: para la URL y para la API.
export function filtersToQuery(filters: MovementFilters): Record<string, string> {
  return Object.fromEntries(
    KEYS.filter((key) => filters[key] !== '').map((key) => [key, filters[key]]),
  )
}

export function hasFilters(filters: MovementFilters): boolean {
  return KEYS.some((key) => filters[key] !== '')
}

export interface MonthPeriod {
  // '2026-11'
  value: string
  // 'Noviembre 2026'
  label: string
  from: string
  to: string
}

const monthNames = new Intl.DateTimeFormat('es-ES', { month: 'long' })

// El mes de today y los anteriores, del más reciente al más antiguo.
export function recentMonths(today: Date, count = 12): MonthPeriod[] {
  return Array.from({ length: count }, (_, i) =>
    periodOf(new Date(today.getFullYear(), today.getMonth() - i, 1)),
  )
}

// Rango de recentMonths: del día 1 del mes más antiguo al último día del de today.
export function recentMonthsRange(today: Date, count = 12): { from: string; to: string } {
  const months = recentMonths(today, count)
  return { from: months[months.length - 1]!.from, to: months[0]!.to }
}

// Un mes de la API como periodo: '2026-02' → del 2026-02-01 al 2026-02-28.
export function monthPeriod(isoMonth: string): MonthPeriod {
  const [year, month] = isoMonth.split('-').map(Number)
  return periodOf(new Date(year!, month! - 1, 1))
}

function periodOf(first: Date): MonthPeriod {
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0)
  const name = monthNames.format(first)
  return {
    value: isoDate(first).slice(0, 7),
    label: `${name.charAt(0).toUpperCase()}${name.slice(1)} ${first.getFullYear()}`,
    from: isoDate(first),
    to: isoDate(last),
  }
}

function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
