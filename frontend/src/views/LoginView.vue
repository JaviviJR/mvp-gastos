<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CircleAlert, Lock } from '@lucide/vue'
import { ApiError } from '@/api/client'
import { useSessionStore } from '@/stores/session'

const router = useRouter()
const session = useSessionStore()
const username = ref('')
const password = ref('')
const submitting = ref(false)
// null, 'credentials' (401) o 'connection' (cualquier otro fallo)
const error = ref<'credentials' | 'connection' | null>(null)

const hasCredentialsError = computed(() => error.value === 'credentials')

async function submit() {
  submitting.value = true
  error.value = null
  try {
    await session.login(username.value, password.value)
    await router.push({ name: 'movements' })
  } catch (e) {
    error.value = e instanceof ApiError && e.status === 401 ? 'credentials' : 'connection'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="login-view">
    <main class="login-view__main">
      <div class="login-view__brand">
        <span class="g-nav__mark" aria-hidden="true"></span>Gastos
      </div>
      <form class="g-card login-view__card" aria-labelledby="login-title" @submit.prevent="submit">
        <div>
          <h1 id="login-title" class="login-view__title">Entra en tu cuenta</h1>
          <p class="login-view__subtitle">Tus movimientos te esperan donde los dejaste.</p>
        </div>

        <div v-if="error" class="g-banner g-banner--error" role="alert">
          <CircleAlert :size="18" />
          <span v-if="hasCredentialsError">
            <strong>Usuario o contraseña incorrectos</strong><br />
            <span class="login-view__hint"
              >Revísalos e inténtalo de nuevo. Ojo con las mayúsculas.</span
            >
          </span>
          <span v-else>
            <strong>No hemos podido conectar</strong><br />
            <span class="login-view__hint">Inténtalo de nuevo en un momento.</span>
          </span>
        </div>

        <label class="g-field" :class="{ 'g-field--error': hasCredentialsError }">
          <span class="g-field__label">Usuario</span>
          <input
            v-model="username"
            class="g-input"
            type="text"
            name="username"
            autocomplete="username"
            required
            :aria-invalid="hasCredentialsError"
          />
        </label>
        <label class="g-field" :class="{ 'g-field--error': hasCredentialsError }">
          <span class="g-field__label">Contraseña</span>
          <input
            v-model="password"
            class="g-input"
            type="password"
            name="password"
            autocomplete="current-password"
            required
            :aria-invalid="hasCredentialsError"
          />
        </label>

        <button
          class="g-btn g-btn--primary login-view__submit"
          type="submit"
          :disabled="submitting"
        >
          <Lock :size="18" />Entrar
        </button>
      </form>
    </main>
  </div>
</template>

<style scoped>
.login-view {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-12) var(--space-4);
  box-sizing: border-box;
}

.login-view__main {
  width: 100%;
  max-width: 420px;
}

.login-view__brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-bottom: var(--space-6);
  font-size: 22px;
  line-height: 28px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.login-view__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: 40px;
}

.login-view__title {
  margin: 0;
  font-size: 24px;
  line-height: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.login-view__subtitle {
  margin: var(--space-1) 0 0;
  color: var(--text-muted);
}

.login-view__hint {
  color: var(--text-muted);
}

.login-view__submit {
  width: 100%;
}

/* MovilLogin: menos relleno en la tarjeta */
@media (max-width: 480px) {
  .login-view__card {
    padding: var(--space-6) var(--space-5);
  }
}
</style>
