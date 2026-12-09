import { describe, expect, it } from 'vitest'
import {
  formatAxisEuros,
  formatDate,
  formatDayHeader,
  formatEuros,
  formatMonth,
  formatPercent,
  formatShortMonth,
  formatSignedEuros,
  formatTimestamp,
  parseAmount,
  parseDate,
} from '../format'

describe('formatEuros', () => {
  it('pone punto de miles, coma decimal y € detrás', () => {
    expect(formatEuros('1234.5')).toBe('1.234,50 €')
  })

  it('usa el signo menos tipográfico en los negativos', () => {
    expect(formatEuros('-45.30')).toBe('−45,30 €')
  })
})

describe('formatDate', () => {
  it('muestra día/mes/año con ceros', () => {
    expect(formatDate('2026-03-05')).toBe('05/03/2026')
  })
})

describe('formatTimestamp', () => {
  it('muestra el día en la hora local', () => {
    const local = new Date(2026, 10, 25, 23, 30)
    expect(formatTimestamp(local.toISOString())).toBe('25/11/2026')
  })
})

describe('formatSignedEuros', () => {
  it('pone «+» delante de los ingresos', () => {
    expect(formatSignedEuros('2150')).toBe('+2.150,00\u00a0€')
  })

  it('deja el signo menos tipográfico en los gastos', () => {
    expect(formatSignedEuros('-45.30')).toBe('−45,30\u00a0€')
  })

  it('no pone signo al cero', () => {
    expect(formatSignedEuros('0.00')).toBe('0,00\u00a0€')
  })
})

describe('formatDayHeader', () => {
  it('muestra el día de la semana en mayúscula y la fecha', () => {
    expect(formatDayHeader('2026-11-24')).toBe('Martes, 24/11/2026')
  })
})

describe('parseAmount', () => {
  it('acepta coma decimal y punto de miles', () => {
    expect(parseAmount('1234,56')).toBe('1234.56')
    expect(parseAmount('1.234,5')).toBe('1234.50')
    expect(parseAmount(' 20 € ')).toBe('20.00')
  })

  it('rechaza lo que no es un importe sin signo', () => {
    for (const text of ['', 'abc', '-5', '12,345', '1.23', '1,2,3']) {
      expect(parseAmount(text)).toBeNull()
    }
  })
})

describe('parseDate', () => {
  it('pasa dd/mm/aaaa a la fecha de la API', () => {
    expect(parseDate('05/03/2026')).toBe('2026-03-05')
  })

  it('rechaza otros formatos y fechas que no existen', () => {
    for (const text of ['', '5/3/2026', '2026-03-05', '31/02/2026', '00/01/2026']) {
      expect(parseDate(text)).toBeNull()
    }
  })
})

describe('formatMonth', () => {
  it('pone el nombre del mes en minúscula y el año', () => {
    expect(formatMonth('2026-11')).toBe('noviembre de 2026')
    expect(formatMonth('2027-01')).toBe('enero de 2027')
  })
})

describe('formatShortMonth', () => {
  it('abrevia el mes con mayúscula inicial', () => {
    expect(formatShortMonth('2026-11')).toBe('Nov')
    expect(formatShortMonth('2027-01')).toBe('Ene')
  })
})

describe('formatAxisEuros', () => {
  it('redondea a euros con punto de miles', () => {
    expect(formatAxisEuros(1000)).toBe('1.000 €')
    expect(formatAxisEuros(0)).toBe('0 €')
    expect(formatAxisEuros(1234.56)).toBe('1.235 €')
  })
})

describe('formatPercent', () => {
  it('redondea a un decimal, con espacio fijo antes de %', () => {
    expect(formatPercent(0.1234)).toBe('12,3\u00a0%')
    expect(formatPercent(1)).toBe('100\u00a0%')
    expect(formatPercent(0)).toBe('0\u00a0%')
  })

  it('usa el signo menos tipográfico en negativos', () => {
    expect(formatPercent(-0.05)).toBe('−5\u00a0%')
  })
})
