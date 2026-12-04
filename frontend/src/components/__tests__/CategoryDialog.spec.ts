import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { jsonResponse, mockApi, sentBody, stubDialog } from '@/__tests__/test-utils'
import type { Category } from '@/utils/categories'
import CategoryDialog from '../CategoryDialog.vue'

const ocio: Category = { id: 3, name: 'Ocio', color: 'azul', icon: 'gift' }
const list = jsonResponse(200, { items: [], uncategorizedCount: 0 })

async function mountOpen(category: Category | null = null) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(CategoryDialog, {
    props: {
      open: false,
      category,
      suggestedColor: 'turquesa' as const,
      'onUpdate:open': (open: boolean) => wrapper.setProps({ open }),
    },
    global: { plugins: [pinia] },
    attachTo: document.body,
  })
  await wrapper.setProps({ open: true })
  return wrapper
}

describe('CategoryDialog', () => {
  beforeEach(stubDialog)
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('crea una categoría con el color propuesto y el icono elegido', async () => {
    const fetchMock = mockApi({
      'POST /categories': jsonResponse(201, ocio),
      'GET /categories': list,
    })
    const wrapper = await mountOpen()
    expect(wrapper.find('h2').text()).toBe('Nueva categoría')

    await wrapper.find('input').setValue('  Restaurantes ')
    await wrapper.find('[aria-label="Restaurantes"]').trigger('click')
    expect(wrapper.find('.category-dialog__preview').text()).toContain('Restaurantes')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(sentBody(fetchMock)).toEqual({
      name: 'Restaurantes',
      color: 'turquesa',
      icon: 'utensils',
    })
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('al editar parte de la categoría y la guarda por su id', async () => {
    const fetchMock = mockApi({
      'PATCH /categories/3': jsonResponse(200, ocio),
      'GET /categories': list,
    })
    const wrapper = await mountOpen(ocio)
    expect(wrapper.find('h2').text()).toBe('Editar categoría')
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('Ocio')

    await wrapper.find('[aria-label="Rojo"]').trigger('click')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(sentBody(fetchMock)).toEqual({ name: 'Ocio', color: 'rojo', icon: 'gift' })
  })

  it('sin nombre no llama a la API y lo pide', async () => {
    const fetchMock = mockApi({})
    const wrapper = await mountOpen()

    await wrapper.find('form').trigger('submit')

    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.find('.g-field--error').text()).toContain('Escribe un nombre.')
  })

  it('muestra en el campo el error de nombre repetido', async () => {
    mockApi({
      'POST /categories': jsonResponse(422, { error: 'Ya tienes una categoría con ese nombre.' }),
    })
    const wrapper = await mountOpen()

    await wrapper.find('input').setValue('Ocio')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('.g-field--error').text()).toContain(
      'Ya tienes una categoría con ese nombre.',
    )
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })
})
