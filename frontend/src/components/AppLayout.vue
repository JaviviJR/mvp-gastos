<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { LogOut, Upload } from '@lucide/vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import ImportDialog from './ImportDialog.vue'
import ThemeSwitcher from './ThemeSwitcher.vue'
import { useImportsStore } from '@/stores/imports'
import { useSessionStore } from '@/stores/session'

const router = useRouter()
const session = useSessionStore()
const imports = useImportsStore()
// https://pinia.vuejs.org/core-concepts/#Destructuring-from-a-Store
const { dialogOpen } = storeToRefs(imports)

async function signOut() {
  await session.logout()
  await router.push({ name: 'login' })
}
</script>

<template>
  <header class="g-nav">
    <div class="g-nav__in">
      <RouterLink class="g-nav__brand" :to="{ name: 'movements' }">
        <span class="g-nav__mark" aria-hidden="true"></span>Gastos
      </RouterLink>
      <!-- RouterLink pone aria-current="page" en el enlace activo. El resto de secciones llegan con sus pantallas. -->
      <nav class="g-nav__links" aria-label="Principal">
        <RouterLink class="g-nav__link" :to="{ name: 'movements' }">Movimientos</RouterLink>
        <RouterLink class="g-nav__link" :to="{ name: 'summary' }">Resumen</RouterLink>
        <RouterLink class="g-nav__link" :to="{ name: 'categories' }">Categorías</RouterLink>
        <RouterLink class="g-nav__link" :to="{ name: 'history' }">Histórico</RouterLink>
      </nav>
      <div class="g-nav__tools">
        <ThemeSwitcher />
        <button class="g-btn g-btn--primary" type="button" @click="imports.openDialog()">
          <Upload :size="18" />Cargar extracto
        </button>
        <button
          class="g-btn g-btn--secondary g-btn--icon app-layout__logout"
          type="button"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          @click="signOut"
        >
          <LogOut :size="18" />
        </button>
      </div>
    </div>
  </header>
  <main class="app-layout__main">
    <RouterView />
  </main>
  <ImportDialog v-model:open="dialogOpen" />
</template>

<style scoped>
.app-layout__logout {
  border-color: transparent;
  color: var(--text);
}

.app-layout__main {
  max-width: 1440px;
  margin: 0 auto;
  padding: var(--space-6) var(--space-8);
  box-sizing: border-box;
}
</style>
