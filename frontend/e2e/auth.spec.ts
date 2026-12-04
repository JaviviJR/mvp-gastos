import { test, expect, type Page } from '@playwright/test'

// La API se simula con page.route: estos tests prueban el front, no el backend.
// https://playwright.dev/docs/mock#mock-api-requests
const user = { id: 1, username: 'ana' }
const noMovements = { items: [], page: 1, perPage: 50, total: 0 }

async function mockApi(page: Page, path: string, status: number, json?: unknown) {
  await page.route(`**/api${path}`, (route) =>
    json === undefined ? route.fulfill({ status }) : route.fulfill({ status, json }),
  )
}

// Movimientos es la página de inicio y se pide nada más entrar.
async function mockNoMovements(page: Page) {
  await page.route(/\/api\/movements(\?|$)/, (route) => route.fulfill({ json: noMovements }))
}

async function submitLogin(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Usuario').fill('ana')
  await page.getByLabel('Contraseña').fill('s3creta')
  await page.getByRole('button', { name: 'Entrar' }).click()
}

test('sin sesión, redirige al login', async ({ page }) => {
  await mockApi(page, '/me', 401, { error: 'unauthorized' })

  await page.goto('/')

  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('heading', { name: 'Entra en tu cuenta' })).toBeVisible()
})

test('con credenciales correctas envía usuario y contraseña y entra en Movimientos', async ({
  page,
}) => {
  await mockApi(page, '/me', 401, { error: 'unauthorized' })
  await mockApi(page, '/login', 200, user)
  await mockNoMovements(page)
  const loginRequest = page.waitForRequest('**/api/login')

  await submitLogin(page)

  expect((await loginRequest).postDataJSON()).toEqual({ username: 'ana', password: 's3creta' })
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: 'Movimientos' })).toBeVisible()
})

test('con credenciales incorrectas muestra el error y sigue en el login', async ({ page }) => {
  await mockApi(page, '/me', 401, { error: 'unauthorized' })
  await mockApi(page, '/login', 401, { error: 'Invalid credentials.' })

  await submitLogin(page)

  await expect(page.getByRole('alert')).toContainText('Usuario o contraseña incorrectos')
  await expect(page).toHaveURL('/login')
})

test('si el servidor falla al entrar, avisa de que no ha podido conectar', async ({ page }) => {
  await mockApi(page, '/me', 401, { error: 'unauthorized' })
  await mockApi(page, '/login', 500)

  await submitLogin(page)

  await expect(page.getByRole('alert')).toContainText('No hemos podido conectar')
  await expect(page).toHaveURL('/login')
})

test('con sesión abierta, al recargar se queda en Movimientos', async ({ page }) => {
  await mockApi(page, '/me', 200, user)
  await mockNoMovements(page)

  await page.goto('/')
  await page.reload()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: 'Movimientos' })).toBeVisible()
})

test('al cerrar sesión llama al logout y vuelve al login', async ({ page }) => {
  await mockApi(page, '/me', 200, user)
  await mockApi(page, '/logout', 204)
  await mockNoMovements(page)
  const logoutRequest = page.waitForRequest('**/api/logout')

  await page.goto('/')
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()

  expect((await logoutRequest).method()).toBe('POST')
  await expect(page).toHaveURL('/login')
})
