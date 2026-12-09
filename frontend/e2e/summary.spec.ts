import { test, expect, type Page } from '@playwright/test'

// La API se simula con page.route: estos tests prueban el front, no el backend.
// https://playwright.dev/docs/mock#mock-api-requests
const hogar = { id: 2, name: 'Hogar', color: 'morado', icon: 'house' }

const allDates = {
  from: '2026-10-01',
  to: '2026-11-24',
  totals: { income: '2150.20', expense: '892.55', net: '1257.65' },
  months: [
    { month: '2026-10', income: '2150.00', expense: '850.00', net: '1300.00', categories: [] },
    { month: '2026-11', income: '0.20', expense: '42.55', net: '-42.35', categories: [] },
  ],
  categories: [
    { category: hogar, income: '0.00', expense: '850.00', net: '-850.00' },
    { category: null, income: '2150.20', expense: '42.55', net: '2107.65' },
  ],
}

const oneMonth = {
  from: '2026-11-01',
  to: '2026-11-30',
  totals: { income: '0.20', expense: '42.55', net: '-42.35' },
  months: [{ month: '2026-11', income: '0.20', expense: '42.55', net: '-42.35', categories: [] }],
  categories: [{ category: null, income: '0.20', expense: '42.55', net: '-42.35' }],
}

const empty = {
  from: null,
  to: null,
  totals: { income: '0.00', expense: '0.00', net: '0.00' },
  months: [],
  categories: [],
}

// Devuelve el resumen de todas las fechas o, con ?from&to, el de un mes.
// Guarda las búsquedas pedidas para comprobarlas.
async function openSummary(page: Page, withData = true) {
  const requested: string[] = []
  await page.route('**/api/me', (route) => route.fulfill({ json: { id: 1, username: 'ana' } }))
  await page.route(/\/api\/movements(\?|$)/, (route) =>
    route.fulfill({ json: { items: [], page: 1, perPage: 50, total: 0 } }),
  )
  await page.route(/\/api\/summary(\?|$)/, (route) => {
    const search = new URL(route.request().url()).search
    requested.push(search)
    const body = !withData ? empty : search ? oneMonth : allDates
    return route.fulfill({ json: body })
  })
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Resumen' })
    .click()
  return requested
}

const monthsChart = (page: Page) => page.getByRole('img', { name: /^Ingresos y gastos por mes/ })

test('desde la navegación se ven los totales por mes y por categoría', async ({ page }) => {
  await openSummary(page)

  await expect(page).toHaveURL(/\/resumen$/)
  await expect(page.getByRole('heading', { name: 'Resumen', level: 1 })).toBeVisible()
  await expect(monthsChart(page)).toBeVisible()

  await page.getByRole('button', { name: 'Ver como tabla' }).click()
  await expect(monthsChart(page)).toBeHidden()
  const months = page.getByRole('table', { name: 'Ingresos y gastos por mes' })
  await expect(months.getByRole('row', { name: /octubre de 2026/ }).getByRole('cell')).toHaveText([
    '2.150,00 €',
    '850,00 €',
    '+1.300,00 €',
  ])
  await expect(months.getByRole('row', { name: /Total/ }).getByRole('cell')).toHaveText([
    '2.150,20 €',
    '892,55 €',
    '+1.257,65 €',
  ])

  const categories = page.getByRole('table', { name: 'Por categoría' })
  await expect(categories.getByRole('rowheader')).toHaveText(['Hogar', 'Sin categoría'])
  await expect(categories.getByRole('row', { name: /Hogar/ }).getByRole('cell')).toHaveText([
    '850,00 €',
    '95,2 %',
    '0,00 €',
  ])
})

test('al elegir un mes en el periodo, la URL y los totales son los de ese mes', async ({
  page,
}) => {
  const requested = await openSummary(page)
  await expect(monthsChart(page)).toHaveAccessibleName(/de octubre de 2026 a noviembre de 2026/)

  await page.getByRole('button', { name: /Periodo/ }).click()
  // La segunda opción es el mes actual (la primera, «Todas las fechas»).
  await page.getByRole('option').nth(1).click()

  await expect(page).toHaveURL(/\/resumen\?from=\d{4}-\d{2}-01&to=\d{4}-\d{2}-\d{2}$/)
  await expect(monthsChart(page)).toHaveAccessibleName(/por mes en noviembre de 2026/)
  await page.getByRole('button', { name: 'Ver como tabla' }).click()
  const months = page.getByRole('table', { name: 'Ingresos y gastos por mes' })
  await expect(months.getByRole('row', { name: /Total/ }).getByRole('cell')).toHaveText([
    '0,20 €',
    '42,55 €',
    '−42,35 €',
  ])
  expect(requested).toEqual(['', new URL(page.url()).search])
})

test('al pulsar un mes en el gráfico, la pantalla pasa a ese mes', async ({ page }) => {
  const requested = await openSummary(page)
  const chart = monthsChart(page)
  await expect(chart).toBeVisible()

  // Dos meses: la mitad izquierda del área del gráfico es octubre.
  const box = (await chart.boundingBox())!
  await chart.click({ position: { x: box.width * 0.35, y: box.height / 2 } })

  await expect(page).toHaveURL(/\/resumen\?from=2026-10-01&to=2026-10-31$/)
  expect(requested).toEqual(['', '?from=2026-10-01&to=2026-10-31'])
})

test('sin movimientos, «Cargar extracto» abre el modal', async ({ page }) => {
  await openSummary(page, false)

  await expect(page.getByRole('heading', { name: 'Aún no hay nada que resumir' })).toBeVisible()
  await page.getByRole('main').getByRole('button', { name: 'Cargar extracto' }).click()

  await expect(page.getByRole('dialog', { name: 'Cargar extracto' })).toBeVisible()
})
