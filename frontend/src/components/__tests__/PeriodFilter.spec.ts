import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { recentMonths } from '@/utils/movementFilters'
import PeriodFilter, { type Period } from '../PeriodFilter.vue'

function mountPeriod(modelValue: Period = { from: '', to: '' }) {
  const wrapper = mount(PeriodFilter, {
    props: {
      modelValue,
      'onUpdate:modelValue': (v: Period) => wrapper.setProps({ modelValue: v }),
    },
    attachTo: document.body,
  })
  return wrapper
}

type Wrapper = ReturnType<typeof mountPeriod>

const lastPeriod = (wrapper: Wrapper) =>
  wrapper.emitted<[Period]>('update:modelValue')!.slice(-1)[0]![0]

const toggle = (wrapper: Wrapper) =>
  wrapper.find('button[aria-haspopup="listbox"]').trigger('click')

async function pick(wrapper: Wrapper, option: string) {
  await toggle(wrapper)
  await wrapper
    .findAll('[role="option"]')
    .find((o) => o.text() === option)!
    .trigger('click')
}

async function applyRange(wrapper: Wrapper, from: string, to = '') {
  await toggle(wrapper)
  const [fromInput, toInput] = wrapper.findAll('.g-dd__range input')
  await fromInput!.setValue(from)
  await toInput!.setValue(to)
  await wrapper
    .findAll('button')
    .find((b) => b.text() === 'Aplicar')!
    .trigger('click')
}

describe('PeriodFilter', () => {
  it('elige un mes reciente o todas las fechas', async () => {
    const wrapper = mountPeriod()
    const month = recentMonths(new Date())[1]!

    await pick(wrapper, month.label)
    expect(lastPeriod(wrapper)).toEqual({ from: month.from, to: month.to })
    expect(wrapper.find('button').text()).toBe(month.label)

    await pick(wrapper, 'Todas las fechas')
    expect(lastPeriod(wrapper)).toEqual({ from: '', to: '' })
    wrapper.unmount()
  })

  it('aplica un rango personalizado en dd/mm/aaaa, aunque vaya al revés', async () => {
    const wrapper = mountPeriod()

    await applyRange(wrapper, '15/11/2026', '01/11/2026')

    expect(lastPeriod(wrapper)).toEqual({ from: '2026-11-01', to: '2026-11-15' })
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    expect(wrapper.find('button').text()).toBe('01/11/2026 – 15/11/2026')
    wrapper.unmount()
  })

  it('admite un rango con una sola fecha', async () => {
    const wrapper = mountPeriod()

    await applyRange(wrapper, '01/10/2026')

    expect(lastPeriod(wrapper)).toEqual({ from: '2026-10-01', to: '' })
    expect(wrapper.find('button').text()).toBe('Desde 01/10/2026')
    wrapper.unmount()
  })

  it('no aplica un rango con fechas no válidas y lo marca', async () => {
    const wrapper = mountPeriod()

    await applyRange(wrapper, '31/02/2026')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.find('.g-dd__range input').attributes('aria-invalid')).toBe('true')
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    wrapper.unmount()
  })
})
