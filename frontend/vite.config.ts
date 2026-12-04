import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // En dev, nginx (http://localhost:8080) hace de proxy hacia este servidor.
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    hmr: { clientPort: 8080 },
    // El informe de Playwright no es código: sin esto, cada ejecución de los e2e recarga la app.
    // Vite ya ignora test-results/. https://vite.dev/config/server-options#server-watch
    watch: { ignored: ['**/playwright-report/**'] },
  },
})
