import { defineConfig, devices } from '@playwright/test'

// Se ejecuta dentro del servicio `playwright` de compose.yaml (ver AGENTS.md).
// Prueba el front en un navegador real con la API simulada en cada test (page.route):
// no depende del backend. https://playwright.dev/docs/mock
// https://playwright.dev/docs/test-configuration
export default defineConfig({
  testDir: './e2e',
  timeout: 30 * 1000,
  expect: { timeout: 5000 },
  // Consola + informe HTML sin abrirlo: con `on-failure` (por defecto) se queda sirviendo
  // el informe y el contenedor no termina. https://playwright.dev/docs/test-reporters#html-reporter
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    // Sin reintentos, `on-first-retry` no guardaría nunca la traza.
    // https://playwright.dev/docs/trace-viewer
    trace: 'retain-on-failure',
    // headless es el valor por defecto: https://playwright.dev/docs/api/class-testoptions#test-options-headless
  },
  projects: [
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
  ],
  // Vite propio dentro del contenedor de Playwright. Detrás no hay /api: cada test la simula.
  // https://playwright.dev/docs/test-webserver
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
  },
})
