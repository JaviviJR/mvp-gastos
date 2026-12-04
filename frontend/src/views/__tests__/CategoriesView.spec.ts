import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { jsonResponse, mockApi, stubDialog } from '@/__tests__/test-utils'
import CategoriesView from '../CategoriesView.vue'

const ocio = { id: 1, name: 'Ocio', color: 'azul', icon: 'gift', movementCount: 1 }
const casa = { id: 2, name: 'Casa', color: 'naranja', icon: 'house', movementCount: 12 }
const list = (items: unknown[], uncategorizedCount = 4) =>
  jsonResponse(200, { items, uncategorizedCount })

async function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(CategoriesView, { global: { plugins: [pinia] }, attachTo: document.body })
  await flushPromises()
  return wrapper
}

const button = (wrapper: Awaited<ReturnType<typeof mountView>>, label: string) =>
  wrapper.findAll('button').find((b) => b.text() === label || b.attributes('aria-label') === label)!

describe('CategoriesView', () => {
  beforeEach(stubDialog)
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('lista las categorías con su número de movimientos y la fila «Sin categoría»', async () => {
    mockApi({ 'GET /categories': list([casa, ocio]) })

    const wrapper = await mountView()

    expect(wrapper.find('.g-listbar').text()).toBe('2 categorías')
    const rows = wrapper
      .findAll('.g-row')
      .map((r) => [r.find('.g-row__concept').text(), r.find('.g-row__meta').text()])
    expect(rows).toEqual([
      ['Casa', '12 movimientos'],
      ['Ocio', '1 movimiento'],
      ['Sin categoría', '4 movimientos'],
    ])
  })

  it('sin categorías muestra el estado vacío, que abre el modal de nueva categoría', async () => {
    mockApi({ 'GET /categories': list([]) })
    const wrapper = await mountView()

    expect(wrapper.find('.g-empty h2').text()).toBe('Crea tu primera categoría')
    await button(wrapper, 'Nueva categoría').trigger('click')

    expect(wrapper.find('#category-dialog-title').text()).toBe('Nueva categoría')
    expect(
      wrapper.find('dialog[aria-labelledby="category-dialog-title"]').attributes('open'),
    ).toBeDefined()
  })

  it('abre el modal de edición con la categoría elegida', async () => {
    mockApi({ 'GET /categories': list([ocio]) })
    const wrapper = await mountView()

    await button(wrapper, 'Editar Ocio').trigger('click')

    expect(wrapper.find('#category-dialog-title').text()).toBe('Editar categoría')
    expect((wrapper.find('dialog input[type="text"]').element as HTMLInputElement).value).toBe(
      'Ocio',
    )
  })

  it('borra tras confirmar y avisa de que sus movimientos quedan sin categoría', async () => {
    const fetchMock = mockApi({
      'GET /categories': list([casa]),
      'DELETE /categories/2': jsonResponse(204),
    })
    const wrapper = await mountView()

    await button(wrapper, 'Borrar Casa').trigger('click')
    expect(wrapper.find('#category-delete-title').text()).toBe('¿Borrar «Casa»?')
    expect(wrapper.find('[role="alertdialog"]').text()).toContain(
      'Sus 12 movimientos quedarán sin categoría. No se borra ningún movimiento.',
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await button(wrapper, 'Borrar categoría').trigger('click')
    await flushPromises()

    expect(fetchMock.mock.calls[1]![1]!.method).toBe('DELETE')
    expect(wrapper.find('[role="alertdialog"]').attributes('open')).toBeUndefined()
  })

  it('avisa si no se pueden cargar las categorías', async () => {
    mockApi({ 'GET /categories': jsonResponse(500) })

    const wrapper = await mountView()

    expect(wrapper.find('[role="alert"]').text()).toContain('No hemos podido cargar tus categorías')
  })
})
