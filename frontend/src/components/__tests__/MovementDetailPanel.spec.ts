import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { jsonResponse, mockApi, sentBody } from '@/__tests__/test-utils'
import type { Movement } from '@/api/movements'
import MovementDetailPanel from '../MovementDetailPanel.vue'

const ocio = { id: 3, name: 'Ocio', color: 'azul', icon: 'gift', movementCount: 0 }
const netflix: Movement = {
  id: 7,
  bookingDate: '2026-11-24',
  valueDate: '2026-11-22',
  description: 'NETFLIX.COM',
  amount: '-12.99',
  balance: '1830.25',
  currency: 'EUR',
  category: null,
  sameDescriptionCount: 3,
}
const categoriesResponse = jsonResponse(200, { items: [ocio], uncategorizedCount: 4 })

async function mountPanel(movement: Movement | null = netflix) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(MovementDetailPanel, {
    props: { movement },
    global: { plugins: [pinia] },
    attachTo: document.body,
  })
  await flushPromises()
  return wrapper
}

async function chooseOcio(wrapper: Awaited<ReturnType<typeof mountPanel>>) {
  await wrapper.find('button[aria-haspopup="listbox"]').trigger('click')
  await wrapper
    .findAll('[role="option"]')
    .find((o) => o.text() === 'Ocio')!
    .trigger('click')
}

const saveButton = (wrapper: Awaited<ReturnType<typeof mountPanel>>) =>
  wrapper.findAll('button').find((b) => b.text() === 'Guardar')!

describe('MovementDetailPanel', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('sin movimiento elegido invita a elegir uno y no pide nada', async () => {
    const fetchMock = mockApi({})

    const wrapper = await mountPanel(null)

    expect(wrapper.text()).toContain('Selecciona un movimiento de la lista')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('muestra los datos del movimiento y la casilla de propagar marcada', async () => {
    mockApi({ 'GET /categories': categoriesResponse })

    const wrapper = await mountPanel()

    expect(wrapper.find('h2').text()).toBe('NETFLIX.COM')
    expect(wrapper.find('.g-amount-lg').text()).toBe('−12,99 €')
    expect(wrapper.find('button[aria-haspopup="listbox"]').text()).toBe('Sin categoría')
    const checkbox = wrapper.find('input[type="checkbox"]')
    expect((checkbox.element as HTMLInputElement).checked).toBe(true)
    expect(wrapper.find('.g-check').text()).toBe(
      'Aplicar también a 3 movimientos con la misma descripción',
    )
  })

  it('guarda la categoría propagándola y avisa de cuántos se actualizaron', async () => {
    const result = { movement: { ...netflix, category: ocio }, updated: 4 }
    const fetchMock = mockApi({
      'GET /categories': categoriesResponse,
      'PATCH /movements/7/category': jsonResponse(200, result),
    })
    const wrapper = await mountPanel()

    await chooseOcio(wrapper)
    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(sentBody(fetchMock, 1)).toEqual({ categoryId: 3, applyToSame: true })
    expect(wrapper.find('[role="status"]').text()).toBe('4 movimientos actualizados')
    expect(wrapper.emitted('saved')).toEqual([[result]])
  })

  it('con la casilla desmarcada solo cambia ese movimiento', async () => {
    const fetchMock = mockApi({
      'GET /categories': categoriesResponse,
      'PATCH /movements/7/category': jsonResponse(200, { movement: netflix, updated: 1 }),
    })
    const wrapper = await mountPanel()

    await chooseOcio(wrapper)
    await wrapper.find('input[type="checkbox"]').setValue(false)
    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(sentBody(fetchMock, 1)).toEqual({ categoryId: 3, applyToSame: false })
    expect(wrapper.find('[role="status"]').text()).toBe('1 movimiento actualizado')
  })

  it('sin otros movimientos iguales no muestra la casilla', async () => {
    mockApi({ 'GET /categories': categoriesResponse })

    const wrapper = await mountPanel({ ...netflix, sameDescriptionCount: 0 })

    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)
  })

  it('avisa si no se puede guardar', async () => {
    mockApi({
      'GET /categories': categoriesResponse,
      'PATCH /movements/7/category': jsonResponse(500),
    })
    const wrapper = await mountPanel()

    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('No hemos podido guardar la categoría')
    expect(wrapper.emitted('saved')).toBeUndefined()
  })
})
