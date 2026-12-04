import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '@/api/client'

export interface User {
  id: number
  username: string
}

export const useSessionStore = defineStore('session', () => {
  // undefined: aún no se ha preguntado al servidor; null: sin sesión.
  const currentUser = ref<User | null | undefined>(undefined)

  // Al recargar la página se pregunta una vez a /api/me si la cookie sigue valiendo.
  async function loadCurrentUser() {
    if (currentUser.value === undefined) {
      try {
        currentUser.value = await api.get<User>('/me')
      } catch {
        // 401 o servidor caído: en ambos casos se muestra el login.
        currentUser.value = null
      }
    }
    return currentUser.value
  }

  async function login(username: string, password: string) {
    currentUser.value = await api.post<User>('/login', { username, password })
  }

  async function logout() {
    await api.post<null>('/logout')
    currentUser.value = null
  }

  function clearSession() {
    currentUser.value = null
  }

  return { currentUser, loadCurrentUser, login, logout, clearSession }
})
