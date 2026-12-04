import type { Category } from '@/utils/categories'

// Movimiento tal como lo devuelve la API (GET /api/movements).
export interface Movement {
  id: number
  bookingDate: string
  valueDate: string
  description: string
  amount: string
  balance: string
  currency: string
  category: Category | null
  // Otros movimientos del usuario con la misma descripción.
  sameDescriptionCount: number
}

// Respuesta de PATCH /api/movements/{id}/category.
export interface CategorizeResult {
  movement: Movement
  updated: number
}
