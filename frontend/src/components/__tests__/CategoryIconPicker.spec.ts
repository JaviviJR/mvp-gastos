import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import type { CategoryIconName } from '@/utils/categories'
import CategoryIconPicker from '../CategoryIconPicker.vue'

function mountPicker(modelValue: CategoryIconName = 'shopping-cart') {
  const wrapper = mount(CategoryIconPicker, {
    props: {
      modelValue,
      color: 'azul' as const,
      'onUpdate:modelValue': (v: CategoryIconName) => wrapper.setProps({ modelValue: v }),
    },
    attachTo: document.body,
  })
  return wrapper
}

describe('CategoryIconPicker', () => {
  it('muestra los iconos con su uso como nombre y el color de la categoría', () => {
    const wrapper = mountPicker('gift')

    expect(wrapper.findAll('[role="radio"]')).toHaveLength(30)
    expect(wrapper.find('[aria-checked="true"]').attributes('aria-label')).toBe('Regalos')
    expect(wrapper.find('fieldset').attributes('style')).toContain('--c: var(--cat-azul)')
  })

  it('elige con un clic y con las flechas', async () => {
    const wrapper = mountPicker()

    await wrapper.find('[aria-label="Restaurantes"]').trigger('click')
    await wrapper.find('[aria-label="Restaurantes"]').trigger('keydown', { key: 'ArrowRight' })

    expect(wrapper.emitted('update:modelValue')).toEqual([['utensils'], ['coffee']])
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Cafeterías')
    wrapper.unmount()
  })
})
