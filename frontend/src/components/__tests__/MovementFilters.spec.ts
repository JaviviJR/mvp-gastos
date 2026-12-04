import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { jsonResponse, mockApi } from '@/__tests__/test-utils'
import { NO_FILTERS, recentMonths, type MovementFilters as Filters } from '@/utils/movementFilters'
import MovementFilters from '../MovementFilters.vue'

const ocio = { id: 3, name: 'Ocio', color: 'azul', icon: 'gift', movementCount: 2 }

async function mountFilters(modelValue: Filters = { ...NO_FILTERS }) {
  mockApi({ 'GET /categories': jsonResponse(200, { items: [ocio], uncategorizedCount: 0 }) })
  const wrapper = mount(MovementFilters, {
    props: {
      modelValue,
      'onUpdate:modelValue': (v: Filters) => wrapper.setProps({ modelValue: v }),
    },
    global: { plugins: [createPinia()] },
    attachTo: document.body,
  })
  await flushPromises()
  return wrapper
}

type Wrapper = Awaited<ReturnType<typeof mountFilters>>

const lastFilters = (wrapper: Wrapper) =>
  wrapper.emitted<[Filters]>('update:modelValue')!.slice(-1)[0]![0]

const dropdown = (wrapper: Wrapper, label: string) =>
  wrapper.findAll('.g-dd').find((dd) => dd.find('.g-sr').text() === label)!

async function pick(wrapper: Wrapper, label: string, option: string) {
  const dd = dropdown(wrapper, label)
  await dd.find('button[aria-haspopup="listbox"]').trigger('click')
  await dd
    .findAll('[role="option"]')
    .find((o) => o.text() === option)!
    .trigger('click')
}

describe('MovementFilters', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('aplica el texto de búsqueda al confirmarlo, sin espacios sobrantes', async () => {
    const wrapper = await mountFilters()

    const search = wrapper.find('input[type="search"]')
    await search.setValue('  mercadona ')

    expect(lastFilters(wrapper)).toEqual({ ...NO_FILTERS, q: 'mercadona' })
    wrapper.unmount()
  })

  it('filtra por tipo con el selector Todos/Gastos/Ingresos', async () => {
    const wrapper = await mountFilters()

    await wrapper
      .findAll('.g-seg__opt')
      .find((b) => b.text() === 'Ingresos')!
      .trigger('click')

    expect(lastFilters(wrapper).type).toBe('income')
    expect(wrapper.find('.g-seg__opt[aria-pressed="true"]').text()).toBe('Ingresos')
    wrapper.unmount()
  })

  it('ofrece las categorías del usuario y «Sin categoría»', async () => {
    const wrapper = await mountFilters()

    await pick(wrapper, 'Categoría', 'Ocio')
    expect(lastFilters(wrapper).category).toBe('3')

    await pick(wrapper, 'Categoría', 'Sin categoría')
    expect(lastFilters(wrapper).category).toBe('none')
    wrapper.unmount()
  })

  it('elige un mes reciente o todas las fechas', async () => {
    const wrapper = await mountFilters()
    const month = recentMonths(new Date())[1]!

    await pick(wrapper, 'Periodo', month.label)
    expect(lastFilters(wrapper)).toMatchObject({ from: month.from, to: month.to })
    expect(dropdown(wrapper, 'Periodo').find('button').text()).toBe(month.label)

    await pick(wrapper, 'Periodo', 'Todas las fechas')
    expect(lastFilters(wrapper)).toMatchObject({ from: '', to: '' })
    wrapper.unmount()
  })

  it('aplica un rango personalizado en dd/mm/aaaa, aunque vaya al revés', async () => {
    const wrapper = await mountFilters()
    const dd = dropdown(wrapper, 'Periodo')
    await dd.find('button[aria-haspopup="listbox"]').trigger('click')

    const [from, to] = dd.findAll('.g-dd__range input')
    await from!.setValue('15/11/2026')
    await to!.setValue('01/11/2026')
    await dd
      .findAll('button')
      .find((b) => b.text() === 'Aplicar')!
      .trigger('click')

    expect(lastFilters(wrapper)).toMatchObject({ from: '2026-11-01', to: '2026-11-15' })
    expect(dd.find('[role="listbox"]').exists()).toBe(false)
    expect(dd.find('button').text()).toBe('01/11/2026 – 15/11/2026')
    wrapper.unmount()
  })

  it('no aplica un rango con fechas no válidas y lo marca', async () => {
    const wrapper = await mountFilters()
    const dd = dropdown(wrapper, 'Periodo')
    await dd.find('button[aria-haspopup="listbox"]').trigger('click')

    await dd.find('.g-dd__range input').setValue('31/02/2026')
    await dd
      .findAll('button')
      .find((b) => b.text() === 'Aplicar')!
      .trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(dd.find('.g-dd__range input').attributes('aria-invalid')).toBe('true')
    expect(dd.find('[role="alert"]').exists()).toBe(true)
    wrapper.unmount()
  })

  it('acepta importes con coma decimal y marca los no válidos sin aplicarlos', async () => {
    const wrapper = await mountFilters()
    const min = wrapper.find('input[aria-label="Importe mínimo"]')
    const max = wrapper.find('input[aria-label="Importe máximo"]')

    await min.setValue('1.234,5')
    expect(lastFilters(wrapper).min).toBe('1234.50')

    await max.setValue('-20')
    expect(lastFilters(wrapper).max).toBe('')
    expect(max.attributes('aria-invalid')).toBe('true')
    wrapper.unmount()
  })
})
