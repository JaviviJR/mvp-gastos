import { createRouter, createWebHistory } from 'vue-router'
import { onUnauthorized } from '@/api/client'
import { useSessionStore } from '@/stores/session'
import AppLayout from '@/components/AppLayout.vue'
import CategoriesView from '../views/CategoriesView.vue'
import HistoryView from '../views/HistoryView.vue'
import LoginView from '../views/LoginView.vue'
import MovementsView from '../views/MovementsView.vue'
import SummaryView from '../views/SummaryView.vue'

// https://router.vuejs.org/guide/advanced/meta.html#TypeScript
declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // Al pasar de página en Movimientos se vuelve arriba; con atrás/adelante, a donde estaba.
  // https://router.vuejs.org/guide/advanced/scroll-behavior.html
  scrollBehavior: (_to, _from, savedPosition) => savedPosition ?? { top: 0 },
  routes: [
    { path: '/login', name: 'login', component: LoginView, meta: { public: true } },
    {
      path: '/',
      component: AppLayout,
      children: [
        { path: '', name: 'movements', component: MovementsView },
        { path: 'resumen', name: 'summary', component: SummaryView },
        { path: 'categorias', name: 'categories', component: CategoriesView },
        { path: 'historico', name: 'history', component: HistoryView },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'movements' } },
  ],
})

// https://router.vuejs.org/guide/advanced/navigation-guards.html#Global-Before-Guards
// El store se pide dentro del guard, cuando Pinia ya está instalada:
// https://pinia.vuejs.org/core-concepts/outside-component-usage.html
router.beforeEach(async (to) => {
  const user = await useSessionStore().loadCurrentUser()
  if (!to.meta.public && !user) return { name: 'login' }
  if (to.name === 'login' && user) return { name: 'movements' }
})

// La sesión ha caducado mientras se usaba la app. Los 401 esperados (comprobar
// la sesión al cargar, credenciales incorrectas) llegan sin usuario y no hacen nada.
onUnauthorized(() => {
  const session = useSessionStore()
  if (!session.currentUser) return
  session.clearSession()
  router.push({ name: 'login' })
})

export default router
