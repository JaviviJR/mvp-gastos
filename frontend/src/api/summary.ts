import type { Category } from '@/utils/categories'

// Respuesta de GET /api/summary (contrato en docs/api/summary.md).
// Importes en texto con 2 decimales: expense va en positivo y net = income − expense.
export interface SummaryTotals {
  income: string
  expense: string
  net: string
}

export interface SummaryMonth extends SummaryTotals {
  // '2026-11'
  month: string
  // null es «sin categoría».
  categories: (SummaryTotals & { categoryId: number | null })[]
}

export interface SummaryCategory extends SummaryTotals {
  // null es «sin categoría», siempre la última.
  category: Pick<Category, 'id' | 'name' | 'color' | 'icon'> | null
}

export interface Summary {
  // Rango efectivo; null si el usuario no tiene movimientos.
  from: string | null
  to: string | null
  totals: SummaryTotals
  months: SummaryMonth[]
  categories: SummaryCategory[]
}
