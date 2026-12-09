import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SummaryCategoryBars from '../SummaryCategoryBars.vue'

const bar = (name: string, width: number, color: 'morado' | null) => ({
  key: name === 'Sin categoría' ? ('none' as const) : 1,
  category: color ? { id: 1, name, color, icon: 'house' as const } : null,
  name,
  expense: '10,00 €',
  share: '50 %',
  width,
})

describe('SummaryCategoryBars', () => {
  it('lee nombre, % e importe como texto y esconde la barra a los lectores', () => {
    const wrapper = mount(SummaryCategoryBars, { props: { bars: [bar('Hogar', 100, 'morado')] } })

    expect(wrapper.find('li').text()).toBe('Hogar50 %10,00 €')
    expect(wrapper.find('.category-bars__track').attributes('aria-hidden')).toBe('true')
  })

  it('pinta cada barra con el color de su categoría y «sin categoría» en gris', () => {
    const wrapper = mount(SummaryCategoryBars, {
      props: { bars: [bar('Hogar', 100, 'morado'), bar('Sin categoría', 25, null)] },
    })

    const fills = wrapper.findAll('.category-bars__fill').map((f) => f.attributes('style'))
    expect(fills[0]).toContain('width: 100%')
    expect(fills[0]).toContain('var(--cat-morado)')
    expect(fills[1]).toContain('width: 25%')
    expect(fills[1]).toContain('var(--sin-categoria)')
  })

  it('sin barras dice que no hay gastos', () => {
    const wrapper = mount(SummaryCategoryBars, { props: { bars: [] } })

    expect(wrapper.text()).toBe('Sin gastos este mes.')
  })
})
