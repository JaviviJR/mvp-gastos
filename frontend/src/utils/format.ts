// Formatos de importes y fechas del README del diseño (docs/design/Gastos/README.md).

const euros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
})

const dates = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const weekdays = new Intl.DateTimeFormat('es-ES', { weekday: 'long' })

const months = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })

const shortMonths = new Intl.DateTimeFormat('es-ES', { month: 'short' })

const axisEuros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
  maximumFractionDigits: 0,
})

const percents = new Intl.NumberFormat('es-ES', { style: 'percent', maximumFractionDigits: 1 })

// '-1234.5' → '−1.234,50 €' (los negativos con el signo menos tipográfico U+2212).
export function formatEuros(amount: string): string {
  return euros.format(Number(amount)).replace('-', '−')
}

// Importe con signo siempre: '2150' → '+2.150,00 €', '-45.3' → '−45,30 €'.
export function formatSignedEuros(amount: string): string {
  return Number(amount) > 0 ? `+${formatEuros(amount)}` : formatEuros(amount)
}

// '2026-03-05' (fecha de la API, sin hora) → '05/03/2026'.
export function formatDate(isoDate: string): string {
  return dates.format(localDate(isoDate))
}

// '2026-11-25T09:30:00+00:00' (fecha y hora con zona) → '25/11/2026' en la hora local.
export function formatTimestamp(isoDateTime: string): string {
  return dates.format(new Date(isoDateTime))
}

// Cabecera de día de la lista: '2026-11-24' → 'Martes, 24/11/2026'.
export function formatDayHeader(isoDate: string): string {
  const weekday = weekdays.format(localDate(isoDate))
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDate(isoDate)}`
}

// Mes de la API: '2026-11' → 'noviembre de 2026'.
export function formatMonth(isoMonth: string): string {
  return months.format(localDate(`${isoMonth}-01`))
}

// Mes abreviado de los gráficos: '2026-11' → 'Nov'.
export function formatShortMonth(isoMonth: string): string {
  const name = shortMonths.format(localDate(`${isoMonth}-01`))
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`
}

// Etiqueta del eje de importes, sin decimales: 1000 → '1.000 €'.
export function formatAxisEuros(amount: number): string {
  return axisEuros.format(amount).replace('-', '−')
}

// Proporción: 0.1234 → '12,3 %' (negativos con «−», como los importes).
export function formatPercent(ratio: number): string {
  return percents.format(ratio).replace('-', '−')
}

// Medianoche local, para que la zona horaria no cambie el día.
function localDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year!, month! - 1, day)
}

// Importe escrito por el usuario, sin signo, con coma decimal y punto de miles
// opcional (README de Field): '1.234,5' → '1234.50'. null si no es válido.
export function parseAmount(text: string): string | null {
  const clean = text.replace(/[\s€]/g, '')
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(clean)) return null
  const [whole, decimals = ''] = clean.replace(/\./g, '').split(',')
  return `${Number(whole)}.${decimals.padEnd(2, '0')}`
}

// Fecha escrita por el usuario en dd/mm/aaaa: '05/03/2026' → '2026-03-05'.
// null si no tiene ese formato o no existe (31/02/2026).
export function parseDate(text: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim())
  if (!match) return null
  const [, day, month, year] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  if (date.getDate() !== Number(day) || date.getMonth() !== Number(month) - 1) return null
  return `${year}-${month}-${day}`
}
