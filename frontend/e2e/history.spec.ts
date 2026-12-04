import { test, expect, type Page } from '@playwright/test'

// La API se simula con page.route: estos tests prueban el front, no el backend.
// https://playwright.dev/docs/mock#mock-api-requests
const noviembre = {
  id: 2,
  importedAt: '2026-11-25T10:00:00+00:00',
  filename: 'extracto_noviembre.xlsx',
  periodFrom: '2026-11-01',
  periodTo: '2026-11-24',
  newCount: 16,
  autoCategorizedCount: 13,
  duplicateCount: 3,
}

async function openHistory(page: Page, items: unknown[]) {
  await page.route('**/api/me', (route) => route.fulfill({ json: { id: 1, username: 'ana' } }))
  await page.route(/\/api\/movements(\?|$)/, (route) =>
    route.fulfill({ json: { items: [], page: 1, perPage: 50, total: 0 } }),
  )
  await page.route('**/api/imports', (route) => route.fulfill({ json: { items } }))
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Histórico' })
    .click()
}

test('desde la navegación se ven las importaciones con sus contadores', async ({ page }) => {
  await openHistory(page, [noviembre])

  await expect(page).toHaveURL(/\/historico$/)
  await expect(page.getByRole('heading', { name: 'Histórico de importaciones' })).toBeVisible()
  const row = page.getByRole('table', { name: 'Histórico de importaciones' }).getByRole('row', {
    name: /extracto_noviembre\.xlsx/,
  })
  await expect(row.getByRole('cell')).toHaveText([
    '25/11/2026',
    'extracto_noviembre.xlsx',
    '01/11/2026 – 24/11/2026',
    '16',
    '13',
    '3',
  ])
})

test('sin importaciones, «Cargar extracto» abre el modal', async ({ page }) => {
  await openHistory(page, [])

  await page.getByRole('main').getByRole('button', { name: 'Cargar extracto' }).click()

  await expect(page.getByRole('dialog', { name: 'Cargar extracto' })).toBeVisible()
})
