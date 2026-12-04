import { test, expect, type Page } from '@playwright/test'

// La API se simula con page.route: estos tests prueban el front, no el backend.
// https://playwright.dev/docs/mock#mock-api-requests
const movement = (id: number, bookingDate: string, description: string, amount: string) => ({
  id,
  bookingDate,
  valueDate: bookingDate,
  description,
  amount,
  balance: '1830.25',
  currency: 'EUR',
  category: null as null | typeof SUBSCRIPTIONS,
  sameDescriptionCount: 0,
})

const SUBSCRIPTIONS = { id: 3, name: 'Suscripciones', color: 'morado', icon: 'repeat' }

const pageOf = (items: unknown[], page: number, total: number) => ({
  items,
  page,
  perPage: 50,
  total,
})

const MOVEMENTS = /\/api\/movements(\?|$)/

async function signedIn(page: Page) {
  await page.route('**/api/me', (route) => route.fulfill({ json: { id: 1, username: 'ana' } }))
}

test('muestra los movimientos por día y pasa de página', async ({ page }) => {
  await signedIn(page)
  await page.route(MOVEMENTS, (route) => {
    const n = new URL(route.request().url()).searchParams.get('page')
    return route.fulfill({
      json:
        n === '2'
          ? pageOf([movement(51, '2026-10-01', 'RECIBO ALQUILER', '-650.00')], 2, 51)
          : pageOf([movement(1, '2026-11-24', 'NOMINA EMPRESA', '2150.00')], 1, 51),
    })
  })

  await page.goto('/')

  const list = page.getByRole('region', { name: 'Lista de movimientos' })
  await expect(list.getByText('Martes, 24/11/2026')).toBeVisible()
  await expect(list.getByText('NOMINA EMPRESA')).toBeVisible()
  await expect(list.getByText('Página 1 de 2')).toBeVisible()

  await list.getByRole('button', { name: 'Siguiente' }).click()

  await expect(page).toHaveURL('/?page=2')
  await expect(list.getByText('RECIBO ALQUILER')).toBeVisible()
  await expect(list.getByRole('button', { name: 'Siguiente' })).toBeDisabled()

  await list.getByRole('button', { name: 'Anterior' }).click()

  await expect(page).toHaveURL('/')
  await expect(list.getByText('NOMINA EMPRESA')).toBeVisible()
})

test('sin movimientos, el estado vacío abre el modal y al importar aparece la lista', async ({
  page,
}) => {
  await signedIn(page)
  let imported = false
  await page.route(MOVEMENTS, (route) =>
    route.fulfill({
      json: imported
        ? pageOf([movement(1, '2026-10-31', 'COMPRA SUPERMERCADO', '-32.30')], 1, 1)
        : pageOf([], 1, 0),
    }),
  )
  await page.route('**/api/imports', (route) => {
    imported = true
    return route.fulfill({
      status: 201,
      json: {
        id: 1,
        filename: 'movimientos.xlsx',
        periodFrom: '2026-10-01',
        periodTo: '2026-10-31',
        newCount: 1,
        autoCategorizedCount: 0,
        duplicateCount: 0,
        pendingCount: 0,
        balance: '1830.25',
      },
    })
  })

  await page.goto('/')
  const empty = page.getByRole('region', { name: 'Carga tu primer extracto' })
  await empty.getByRole('button', { name: 'Cargar extracto' }).click()
  const dialog = page.getByRole('dialog', { name: 'Cargar extracto' })
  await dialog.getByLabel('Extracto en Excel').setInputFiles({
    name: 'movimientos.xlsx',
    mimeType: 'application/octet-stream',
    buffer: Buffer.from('x'),
  })
  await dialog.getByRole('button', { name: 'Ver movimientos' }).click()

  await expect(empty).toBeHidden()
  await expect(page.getByText('COMPRA SUPERMERCADO')).toBeVisible()
})

test('categoriza un movimiento desde el panel y lo aplica a los de la misma descripción', async ({
  page,
}) => {
  await signedIn(page)
  const movements = [
    { ...movement(1, '2026-11-24', 'NETFLIX.COM', '-12.99'), sameDescriptionCount: 1 },
    { ...movement(2, '2026-10-24', 'NETFLIX.COM', '-12.99'), sameDescriptionCount: 1 },
    movement(3, '2026-10-20', 'MERCADONA', '-45.10'),
  ]
  let sent: unknown = null
  await page.route(MOVEMENTS, (route) => route.fulfill({ json: pageOf(movements, 1, 3) }))
  await page.route('**/api/categories', (route) =>
    route.fulfill({
      json: { items: [{ ...SUBSCRIPTIONS, movementCount: 0 }], uncategorizedCount: 3 },
    }),
  )
  await page.route('**/api/movements/1/category', (route) => {
    sent = route.request().postDataJSON()
    movements[0]!.category = SUBSCRIPTIONS
    movements[1]!.category = SUBSCRIPTIONS
    return route.fulfill({ json: { movement: movements[0], updated: 2 } })
  })

  await page.goto('/')
  const list = page.getByRole('region', { name: 'Lista de movimientos' })
  await list
    .getByRole('button', { name: /NETFLIX\.COM/ })
    .first()
    .click()

  const panel = page.getByRole('complementary', { name: 'Panel de detalle' })
  await expect(panel.getByRole('heading', { name: 'NETFLIX.COM' })).toBeVisible()
  await panel.getByRole('button', { name: /Categoría del movimiento/ }).click()
  await panel.getByRole('option', { name: 'Suscripciones' }).click()
  await expect(
    panel.getByRole('checkbox', {
      name: 'Aplicar también a 1 movimiento con la misma descripción',
    }),
  ).toBeChecked()
  await panel.getByRole('button', { name: 'Guardar' }).click()

  await expect(panel.getByRole('status')).toHaveText('2 movimientos actualizados')
  expect(sent).toEqual({ categoryId: 3, applyToSame: true })
  await expect(list.getByText('Suscripciones')).toHaveCount(2)
})

test('filtra por «Sin categoría» y por texto, con los filtros en la URL, y los limpia', async ({
  page,
}) => {
  await signedIn(page)
  const all = [
    { ...movement(1, '2026-11-24', 'NETFLIX.COM', '-12.99'), category: SUBSCRIPTIONS },
    movement(2, '2026-11-23', 'COMPRA MERCADONA', '-45.10'),
    movement(3, '2026-11-22', 'BIZUM A LUCIA', '-20.00'),
  ]
  const requests: string[] = []
  // Simula los filtros de la API que usa este test: categoría y texto.
  await page.route(MOVEMENTS, (route) => {
    const params = new URL(route.request().url()).searchParams
    requests.push(params.toString())
    const q = params.get('q')?.toLowerCase()
    const items = all
      .filter((m) => params.get('category') !== 'none' || m.category === null)
      .filter((m) => !q || m.description.toLowerCase().includes(q))
    return route.fulfill({ json: pageOf(items, 1, items.length) })
  })
  await page.route('**/api/categories', (route) =>
    route.fulfill({
      json: { items: [{ ...SUBSCRIPTIONS, movementCount: 1 }], uncategorizedCount: 2 },
    }),
  )

  await page.goto('/')
  const list = page.getByRole('region', { name: 'Lista de movimientos' })
  const filters = page.getByRole('region', { name: 'Filtros' })
  await expect(list.getByText('NETFLIX.COM')).toBeVisible()

  await filters.getByRole('button', { name: /Categoría/ }).click()
  await filters.getByRole('option', { name: 'Sin categoría' }).click()

  await expect(page).toHaveURL('/?category=none')
  await expect(list.getByText('NETFLIX.COM')).toBeHidden()
  await expect(list.getByText('2 movimientos')).toBeVisible()

  await filters.getByRole('searchbox', { name: 'Buscar' }).fill('mercadona')
  await filters.getByRole('searchbox', { name: 'Buscar' }).press('Enter')

  await expect(page).toHaveURL('/?q=mercadona&category=none')
  await expect(list.getByText('COMPRA MERCADONA')).toBeVisible()
  await expect(list.getByText('BIZUM A LUCIA')).toBeHidden()
  expect(requests.at(-1)).toBe('q=mercadona&category=none&page=1')

  await page.reload()
  await expect(list.getByText('1 movimiento')).toBeVisible()
  await expect(filters.getByRole('searchbox', { name: 'Buscar' })).toHaveValue('mercadona')

  await filters.getByRole('searchbox', { name: 'Buscar' }).fill('nada')
  await filters.getByRole('searchbox', { name: 'Buscar' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'No hay movimientos con estos filtros' })).toBeVisible()
  await page.getByRole('button', { name: 'Limpiar filtros' }).click()

  await expect(page).toHaveURL('/')
  await expect(list.getByText('3 movimientos')).toBeVisible()
})
