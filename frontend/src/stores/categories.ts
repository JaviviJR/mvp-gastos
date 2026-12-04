import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/api/client'
import type { Category } from '@/utils/categories'

export interface CategoryWithCount extends Category {
  movementCount: number
}

// Respuesta de GET /api/categories.
interface CategoryList {
  items: CategoryWithCount[]
  uncategorizedCount: number
}

export type CategoryInput = Omit<Category, 'id'>

// Categorías del usuario: las gestiona la pantalla Categorías y las usa el
// detalle de un movimiento. Tras cada cambio se vuelve a pedir la lista, que
// trae el orden por nombre y el número de movimientos ya calculados.
export const useCategoriesStore = defineStore('categories', () => {
  const items = ref<CategoryWithCount[]>([])
  const uncategorizedCount = ref(0)
  const loaded = ref(false)

  async function load() {
    const list = await api.get<CategoryList>('/categories')
    items.value = list.items
    uncategorizedCount.value = list.uncategorizedCount
    loaded.value = true
  }

  async function create(input: CategoryInput) {
    await api.post<Category>('/categories', input)
    await load()
  }

  async function update(id: number, input: CategoryInput) {
    await api.patch<Category>(`/categories/${id}`, input)
    await load()
  }

  async function remove(id: number) {
    await api.delete(`/categories/${id}`)
    await load()
  }

  return { items, uncategorizedCount, loaded, load, create, update, remove }
})
