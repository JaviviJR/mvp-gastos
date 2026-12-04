import { test, expect, type Page } from '@playwright/test'

// La API se simula con page.route y guarda las categorías en memoria:
// estos tests prueban el front, no el backend.
// https://playwright.dev/docs/mock#mock-api-requests
interface FakeCategory {
  id: number
  name: string
  color: string
  icon: string
  movementCount: number
}

async function fakeApi(page: Page, categories: FakeCategory[]) {
  await page.route('**/api/me', (route) => route.fulfill({ json: { id: 1, username: 'ana' } }))
  await page.route('**/api/categories', async (route) => {
    if (route.request().method() === 'POST') {
      const category = {
        id: categories.length + 10,
        movementCount: 0,
        ...route.request().postDataJSON(),
      }
      categories.push(category)
      return route.fulfill({ status: 201, json: category })
    }
    const items = [...categories].sort((a, b) => a.name.localeCompare(b.name))
    return route.fulfill({ json: { items, uncategorizedCount: 2 } })
  })
  await page.route('**/api/categories/*', async (route) => {
    const id = Number(route.request().url().split('/').pop())
    const index = categories.findIndex((c) => c.id === id)
    if (route.request().method() === 'DELETE') {
      categories.splice(index, 1)
      return route.fulfill({ status: 204 })
    }
    Object.assign(categories[index]!, route.request().postDataJSON())
    return route.fulfill({ json: categories[index] })
  })
}

test('crea, edita y borra categorías', async ({ page }) => {
  await fakeApi(page, [])

  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Categorías' })
    .click()
  await expect(page).toHaveURL('/categorias')

  // Crear desde el estado vacío.
  await page.getByRole('button', { name: 'Nueva categoría' }).click()
  const form = page.getByRole('dialog', { name: 'Nueva categoría' })
  await form.getByLabel('Nombre').fill('Restaurantes')
  await form.getByRole('radio', { name: 'Restaurantes' }).click()
  await form.getByRole('radio', { name: 'Rojo' }).click()
  await form.getByRole('button', { name: 'Crear categoría' }).click()

  await expect(form).toBeHidden()
  const list = page.getByRole('region', { name: 'Lista de categorías' })
  await expect(list.getByText('Restaurantes')).toBeVisible()
  await expect(list.getByText('1 categoría')).toBeVisible()

  // Editar.
  await list.getByRole('button', { name: 'Editar Restaurantes' }).click()
  const edit = page.getByRole('dialog', { name: 'Editar categoría' })
  await edit.getByLabel('Nombre').fill('Comer fuera')
  await edit.getByRole('button', { name: 'Guardar cambios' }).click()

  await expect(edit).toBeHidden()
  await expect(list.getByText('Comer fuera')).toBeVisible()

  // Borrar, con confirmación.
  await list.getByRole('button', { name: 'Borrar Comer fuera' }).click()
  const confirm = page.getByRole('alertdialog', { name: '¿Borrar «Comer fuera»?' })
  await confirm.getByRole('button', { name: 'Borrar categoría' }).click()

  await expect(confirm).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Crea tu primera categoría' })).toBeVisible()
})

test('el modal se cierra con Escape sin guardar nada', async ({ page }) => {
  await fakeApi(page, [{ id: 1, name: 'Ocio', color: 'azul', icon: 'gift', movementCount: 3 }])

  await page.goto('/categorias')
  await page.getByRole('button', { name: 'Editar Ocio' }).click()
  const edit = page.getByRole('dialog', { name: 'Editar categoría' })
  await edit.getByLabel('Nombre').fill('Otra cosa')
  await page.keyboard.press('Escape')

  await expect(edit).toBeHidden()
  await expect(page.getByText('Ocio', { exact: true })).toBeVisible()
})
