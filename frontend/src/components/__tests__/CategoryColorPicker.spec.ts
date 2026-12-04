import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { CategoryColor } from '@/utils/categories'
import CategoryColorPicker from '../CategoryColorPicker.vue'

function mountPicker(modelValue: CategoryColor = 'naranja') {
  const wrapper = mount(CategoryColorPicker, {
    props: {
      modelValue,
      'onUpdate:modelValue': (v: CategoryColor) => wrapper.setProps({ modelValue: v }),
    },
    attachTo: document.body,
  })
  return wrapper
}

const checked = (wrapper: ReturnType<typeof mountPicker>) =>
  wrapper.find('[aria-checked="true"]').attributes('aria-label')

describe('CategoryColorPicker', () => {
  it('muestra los 9 colores con el elegido marcado y solo él en el orden de tabulación', () => {
    const wrapper = mountPicker('rojo')

    const radios = wrapper.findAll('[role="radio"]')
    expect(radios).toHaveLength(9)
    expect(checked(wrapper)).toBe('Rojo')
    expect(radios.filter((r) => r.attributes('tabindex') === '0')).toHaveLength(1)
  })

  it('elige un color al pulsarlo', async () => {
    const wrapper = mountPicker()

    await wrapper.find('[aria-label="Verde"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['verde']])
  })

  it('las flechas eligen el color siguiente o el anterior y mueven el foco', async () => {
    const wrapper = mountPicker('naranja')

    await wrapper.find('[aria-label="Naranja"]').trigger('keydown', { key: 'ArrowRight' })
    expect(checked(wrapper)).toBe('Ámbar')
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Ámbar')

    await wrapper.find('[aria-label="Ámbar"]').trigger('keydown', { key: 'ArrowLeft' })
    await wrapper.find('[aria-label="Naranja"]').trigger('keydown', { key: 'ArrowLeft' })
    expect(checked(wrapper)).toBe('Marrón')
    wrapper.unmount()
  })
})
