import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import BaseDropdown from '../BaseDropdown.vue'

const options = [
  { value: 1, label: 'Ocio' },
  { value: 2, label: 'Regalos' },
  { value: null, label: 'Sin categoría' },
]

function mountDropdown(modelValue: number | null = 2) {
  const wrapper = mount(BaseDropdown<number | null>, {
    props: {
      modelValue,
      options,
      label: 'Categoría',
      'onUpdate:modelValue': (v: number | null) => wrapper.setProps({ modelValue: v }),
    },
    attachTo: document.body,
  })
  return wrapper
}

const focused = () => document.activeElement?.textContent?.trim()

describe('BaseDropdown', () => {
  it('muestra la opción elegida y abre la lista con el foco en ella', async () => {
    const wrapper = mountDropdown()
    const button = wrapper.find('button[aria-haspopup="listbox"]')
    expect(button.text()).toBe('Regalos')

    await button.trigger('click')

    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.findAll('[role="option"]').map((o) => o.attributes('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
    ])
    expect(focused()).toBe('Regalos')
    wrapper.unmount()
  })

  it('elige una opción al pulsarla y cierra la lista', async () => {
    const wrapper = mountDropdown()
    await wrapper.find('button[aria-haspopup="listbox"]').trigger('click')

    await wrapper.findAll('[role="option"]')[2]!.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[null]])
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    expect(focused()).toBe('Sin categoría')
    wrapper.unmount()
  })

  it('se mueve con las flechas y se cierra con Escape sin cambiar nada', async () => {
    const wrapper = mountDropdown(1)
    await wrapper.find('button[aria-haspopup="listbox"]').trigger('keydown', { key: 'ArrowDown' })
    expect(focused()).toBe('Ocio')

    await wrapper.findAll('[role="option"]')[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(focused()).toBe('Regalos')
    await wrapper.findAll('[role="option"]')[1]!.trigger('keydown', { key: 'Escape' })

    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(document.activeElement?.getAttribute('aria-haspopup')).toBe('listbox')
    wrapper.unmount()
  })

  it('pinta el footer bajo las opciones: Tab entra en él y Escape cierra desde allí', async () => {
    const wrapper = mount(BaseDropdown<number | null>, {
      props: { modelValue: 1, options, label: 'Categoría' },
      slots: {
        footer: `<template #footer="{ close }">
          <input aria-label="Desde" /><button type="button" @click="close">Aplicar</button>
        </template>`,
      },
      attachTo: document.body,
    })
    await wrapper.find('button[aria-haspopup="listbox"]').trigger('click')
    expect(wrapper.find('[role="listbox"] input').exists()).toBe(false)

    await wrapper.find('[role="option"]').trigger('keydown', { key: 'Tab' })
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true)

    await wrapper.find('input[aria-label="Desde"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    expect(document.activeElement?.getAttribute('aria-haspopup')).toBe('listbox')

    await wrapper.find('button[aria-haspopup="listbox"]').trigger('click')
    await wrapper.find('.g-dd__list button:not([role])').trigger('click')
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })
})
