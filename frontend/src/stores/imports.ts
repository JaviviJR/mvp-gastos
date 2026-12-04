import { ref } from 'vue'
import { defineStore } from 'pinia'

// Modal «Cargar extracto»: lo abren la navegación y el estado vacío de Movimientos,
// y la lista de movimientos se recarga cuando termina una importación.
export const useImportsStore = defineStore('imports', () => {
  const dialogOpen = ref(false)
  // Id de la última importación terminada; null si aún no se ha importado nada.
  const lastImportId = ref<number | null>(null)

  function openDialog() {
    dialogOpen.value = true
  }

  function imported(importId: number) {
    lastImportId.value = importId
  }

  return { dialogOpen, lastImportId, openDialog, imported }
})
