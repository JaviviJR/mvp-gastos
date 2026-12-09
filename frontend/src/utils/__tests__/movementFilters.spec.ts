import { describe, expect, it } from 'vitest'
import {
  filtersFromQuery,
  filtersToQuery,
  hasFilters,
  monthPeriod,
  NO_FILTERS,
  recentMonths,
  recentMonthsRange,
} from '../movementFilters'

describe('filtersFromQuery', () => {
  it('lee los filtros de la URL', () => {
    const query = {
      q: 'mercadona',
      from: '2026-11-01',
      to: '2026-11-30',
      min: '20',
      max: '50.5',
      category: 'none',
      type: 'expense',
      page: '2',
    }

    expect(filtersFromQuery(query)).toEqual({
      q: 'mercadona',
      from: '2026-11-01',
      to: '2026-11-30',
      min: '20',
      max: '50.5',
      category: 'none',
      type: 'expense',
    })
  })

  it('ignora los valores con un formato raro', () => {
    const query = { from: '01/11/2026', min: '-5', category: 'abc', type: 'todos', q: ['a', 'b'] }

    expect(filtersFromQuery(query)).toEqual(NO_FILTERS)
  })
})

describe('filtersToQuery', () => {
  it('deja fuera los filtros vacíos', () => {
    expect(filtersToQuery({ ...NO_FILTERS, q: 'bizum', category: '7' })).toEqual({
      q: 'bizum',
      category: '7',
    })
  })
})

describe('hasFilters', () => {
  it('dice si hay algún filtro informado', () => {
    expect(hasFilters(NO_FILTERS)).toBe(false)
    expect(hasFilters({ ...NO_FILTERS, type: 'income' })).toBe(true)
  })
})

describe('recentMonths', () => {
  it('da el mes actual y los anteriores con su primer y último día', () => {
    const months = recentMonths(new Date(2026, 2, 15), 3)

    expect(months).toEqual([
      { value: '2026-03', label: 'Marzo 2026', from: '2026-03-01', to: '2026-03-31' },
      { value: '2026-02', label: 'Febrero 2026', from: '2026-02-01', to: '2026-02-28' },
      { value: '2026-01', label: 'Enero 2026', from: '2026-01-01', to: '2026-01-31' },
    ])
  })

  it('cruza el cambio de año', () => {
    expect(recentMonths(new Date(2026, 0, 31), 2).map((m) => m.value)).toEqual([
      '2026-01',
      '2025-12',
    ])
  })
})

describe('recentMonthsRange', () => {
  it('va del día 1 de hace 11 meses al último día del mes actual', () => {
    expect(recentMonthsRange(new Date(2026, 11, 9))).toEqual({
      from: '2026-01-01',
      to: '2026-12-31',
    })
  })

  it('cruza el cambio de año', () => {
    expect(recentMonthsRange(new Date(2026, 1, 15))).toEqual({
      from: '2025-03-01',
      to: '2026-02-28',
    })
  })
})

describe('monthPeriod', () => {
  it('da el primer y el último día del mes', () => {
    expect(monthPeriod('2028-02')).toEqual({
      value: '2028-02',
      label: 'Febrero 2028',
      from: '2028-02-01',
      to: '2028-02-29',
    })
  })
})
