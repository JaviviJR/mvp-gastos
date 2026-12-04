import { test, expect, type Page } from '@playwright/test'

// La API se simula con page.route: estos tests prueban el front, no el backend.
// https://playwright.dev/docs/mock#mock-api-requests
const summary = {
  id: 1,
  filename: 'movimientos.xlsx',
  periodFrom: '2026-10-01',
  periodTo: '2026-10-31',
  newCount: 6,
  autoCategorizedCount: 0,
  duplicateCount: 0,
  pendingCount: 2,
  balance: '1830.25',
}

const excel = {
  name: 'movimientos.xlsx',
  mimeType: 'application/octet-stream',
  buffer: Buffer.from('x'),
}

async function openImportDialog(page: Page) {
  await page.route('**/api/me', (route) => route.fulfill({ json: { id: 1, username: 'ana' } }))
  await page.route(/\/api\/movements(\?|$)/, (route) =>
    route.fulfill({ json: { items: [], page: 1, perPage: 50, total: 0 } }),
  )
  await page.goto('/')
  await page.getByRole('banner').getByRole('button', { name: 'Cargar extracto' }).click()
  return page.getByRole('dialog', { name: 'Cargar extracto' })
}

test('sube el extracto y muestra el resumen', async ({ page }) => {
  await page.route('**/api/imports', (route) => route.fulfill({ status: 201, json: summary }))
  const dialog = await openImportDialog(page)
  const upload = page.waitForRequest('**/api/imports')

  await dialog.getByLabel('Extracto en Excel').setInputFiles(excel)

  expect((await upload).headers()['content-type']).toContain('multipart/form-data')
  await expect(
    dialog.getByRole('heading', { name: 'Hemos importado 6 movimientos nuevos' }),
  ).toBeVisible()
  await expect(dialog.getByText('Pendientes ignorados')).toBeVisible()

  await dialog.getByRole('button', { name: 'Ver movimientos' }).click()
  await expect(dialog).toBeHidden()
})

test('si el fichero no vale, muestra el motivo', async ({ page }) => {
  await page.route('**/api/imports', (route) =>
    route.fulfill({ status: 422, json: { error: 'No es un extracto del banco.' } }),
  )
  const dialog = await openImportDialog(page)

  await dialog.getByLabel('Extracto en Excel').setInputFiles(excel)

  const alert = dialog.getByRole('alert')
  await expect(alert).toContainText('No hemos podido leer «movimientos.xlsx»')
  await expect(alert).toContainText('No es un extracto del banco.')
})

test('el modal se cierra con Escape', async ({ page }) => {
  const dialog = await openImportDialog(page)
  await expect(dialog).toBeVisible()

  await page.keyboard.press('Escape')

  await expect(dialog).toBeHidden()
})
