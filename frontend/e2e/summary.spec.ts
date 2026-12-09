import { test, expect, type Page } from '@playwright/test'

// La API se simula con page.route: estos tests prueban el front, no el backend.
// https://playwright.dev/docs/mock#mock-api-requests
const hogar = { id: 2, name: 'Hogar', color: 'morado', icon: 'house' }

// Últimos 12 meses (hoy es el 24/11/2026): octubre y noviembre con movimientos.
const year = {
  from: '2025-12-01',
  to: '2026-11-30',
  totals: { income: '2150.20', expense: '892.55', net: '1257.65' },
  months: [
    { month: '2026-10', income: '2150.00', expense: '850.00', net: '1300.00', categories: [] },
    { month: '2026-11', income: '0.20', expense: '42.55', net: '-42.35', categories: [] },
  ],
  categories: [],
}

const october = {
  from: '2026-10-01',
  to: '2026-10-31',
  totals: { income: '2150.00', expense: '850.00', net: '1300.00' },
  months: [year.months[0]],
  categories: [
    { category: hogar, income: '0.00', expense: '850.00', net: '-850.00' },
    { category: null, income: '2150.00', expense: '0.00', net: '2150.00' },
  ],
}

const november = {
  from: '2026-11-01',
  to: '2026-11-30',
  totals: { income: '0.20', expense: '42.55', net: '-42.35' },
  months: [year.months[1]],
  categories: [{ category: null, income: '0.20', expense: '42.55', net: '-42.35' }],
}

const empty = {
  from: null,
  to: null,
  totals: { income: '0.00', expense: '0.00', net: '0.00' },
  months: [],
  categories: [],
}

// Devuelve el resumen de los 12 meses o el de un mes, según ?from. Guarda las
// búsquedas pedidas para comprobarlas.
async function openSummary(page: Page, withData = true) {
  const requested: string[] = []
  // El selector ofrece los 12 meses anteriores a hoy: se fija la fecha.
  // https://playwright.dev/docs/clock
  await page.clock.setFixedTime(new Date(2026, 10, 24, 10))
  await page.route('**/api/me', (route) => route.fulfill({ json: { id: 1, username: 'ana' } }))
  await page.route(/\/api\/movements(\?|$)/, (route) =>
    route.fulfill({ json: { items: [], page: 1, perPage: 50, total: 0 } }),
  )
  await page.route(/\/api\/summary(\?|$)/, (route) => {
    const url = new URL(route.request().url())
    requested.push(url.search)
    const byFrom: Record<string, unknown> = {
      '2025-12-01': year,
      '2026-10-01': october,
      '2026-11-01': november,
    }
    const body = withData ? (byFrom[url.searchParams.get('from') ?? ''] ?? empty) : empty
    return route.fulfill({ json: body })
  })
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Resumen' })
    .click()
  return requested
}

const YEAR = '?from=2025-12-01&to=2026-11-30'
const monthsChart = (page: Page) =>
  page.getByRole('img', { name: /^Ingresos y gastos de los últimos 12 meses/ })
const categoryRows = (page: Page) =>
  page.getByRole('region', { name: 'Por categoría' }).getByRole('listitem')
const kpis = (page: Page) => page.getByRole('region', { name: 'Cifras del mes' })

test('al abrir Resumen se ve el último mes con movimientos', async ({ page }) => {
  const requested = await openSummary(page)

  await expect(page.getByRole('heading', { name: 'Resumen', level: 1 })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mes Noviembre 2026' })).toBeVisible()
  await expect(kpis(page)).toContainText('42,55 €')
  await expect(page).toHaveURL(/\/resumen$/)
  await expect(monthsChart(page)).toBeVisible()
  await expect(categoryRows(page)).toHaveText([/^Sin categoría\s*100\s*%\s*42,55\s*€$/])
  expect(requested).toEqual([YEAR, '?from=2026-11-01&to=2026-11-30'])
})

test('al elegir otro mes cambian las cifras y las categorías, pero no el gráfico', async ({
  page,
}) => {
  const requested = await openSummary(page)
  const chart = monthsChart(page)
  await expect(chart).toHaveAccessibleName(/de octubre de 2026 a noviembre de 2026/)
  const label = await chart.getAttribute('aria-label')

  await page.getByRole('button', { name: /^Mes/ }).click()
  await expect(page.getByRole('option')).toHaveCount(12)
  await expect(page.getByRole('option', { name: 'Todas las fechas' })).toHaveCount(0)
  await page.getByRole('option', { name: 'Octubre 2026' }).click()

  await expect(page.getByRole('button', { name: 'Mes Octubre 2026' })).toBeVisible()
  await expect(kpis(page)).toContainText('2.150,00 €')
  await expect(categoryRows(page)).toHaveText([/^Hogar\s*100\s*%\s*850,00\s*€$/])
  await expect(chart).toHaveAttribute('aria-label', label!)
  await expect(page).toHaveURL(/\/resumen$/)
  expect(requested).toEqual([
    YEAR,
    '?from=2026-11-01&to=2026-11-30',
    '?from=2026-10-01&to=2026-10-31',
  ])
})

test('al pulsar un mes en el gráfico, se elige ese mes', async ({ page }) => {
  await openSummary(page)
  const chart = monthsChart(page)
  await expect(page.getByRole('button', { name: 'Mes Noviembre 2026' })).toBeVisible()

  // Dos meses: la mitad izquierda del área del gráfico es octubre.
  const box = (await chart.boundingBox())!
  await chart.click({ position: { x: box.width * 0.35, y: box.height / 2 } })

  await expect(page.getByRole('button', { name: 'Mes Octubre 2026' })).toBeVisible()
  await expect(kpis(page)).toContainText('2.150,00 €')
  await expect(page).toHaveURL(/\/resumen$/)
})

test('«Ver como tabla» muestra los meses y el total de los últimos 12 meses', async ({ page }) => {
  await openSummary(page)
  await expect(monthsChart(page)).toBeVisible()

  await page
    .getByRole('region', { name: 'Ingresos y gastos · últimos 12 meses' })
    .getByRole('button', { name: 'Ver como tabla' })
    .click()
  await expect(monthsChart(page)).toBeHidden()
  const months = page.getByRole('table', { name: 'Ingresos y gastos · últimos 12 meses' })
  await expect(months.getByRole('rowheader')).toHaveText([
    'octubre de 2026',
    'noviembre de 2026',
    'Total',
  ])
  await expect(months.getByRole('row', { name: /Total/ }).getByRole('cell')).toHaveText([
    '2.150,20 €',
    '892,55 €',
    '+1.257,65 €',
  ])
})

test('«Ver como tabla» en «Por categoría» añade los ingresos de cada categoría', async ({
  page,
}) => {
  await openSummary(page)
  await page.getByRole('button', { name: /^Mes/ }).click()
  await page.getByRole('option', { name: 'Octubre 2026' }).click()
  // Nómina (solo ingresos) no sale en las barras.
  await expect(categoryRows(page)).toHaveCount(1)

  await page
    .getByRole('region', { name: 'Por categoría' })
    .getByRole('button', { name: 'Ver como tabla' })
    .click()
  const table = page.getByRole('table', { name: 'Por categoría' })
  await expect(table.getByRole('rowheader')).toHaveText(['Hogar', 'Sin categoría'])
  await expect(categoryRows(page)).toHaveCount(0)
})

test('sin movimientos, «Cargar extracto» abre el modal', async ({ page }) => {
  await openSummary(page, false)

  await expect(page.getByRole('heading', { name: 'Aún no hay nada que resumir' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Mes/ })).toHaveCount(0)
  await page.getByRole('main').getByRole('button', { name: 'Cargar extracto' }).click()

  await expect(page.getByRole('dialog', { name: 'Cargar extracto' })).toBeVisible()
})
