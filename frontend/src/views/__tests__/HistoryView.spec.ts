import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { jsonResponse, mockApi } from '@/__tests__/test-utils'
import { useImportsStore } from '@/stores/imports'
import HistoryView from '../HistoryView.vue'

const noviembre = {
  id: 2,
  importedAt: new Date(2026, 10, 25, 10, 0).toISOString(),
  filename: 'extracto_noviembre.xlsx',
  periodFrom: '2026-11-01',
  periodTo: '2026-11-24',
  newCount: 16,
  autoCategorizedCount: 13,
  duplicateCount: 3,
}

async function mountView() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const wrapper = mount(HistoryView, { global: { plugins: [pinia] } })
  await flushPromises()
  return wrapper
}

describe('HistoryView', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('lista las importaciones con su fecha, fichero, periodo y contadores', async () => {
    mockApi({ 'GET /imports': jsonResponse(200, { items: [noviembre] }) })

    const wrapper = await mountView()

    const headers = wrapper.findAll('th').map((th) => th.text())
    expect(headers).toEqual([
      'Fecha',
      'Fichero',
      'Periodo',
      'Nuevos',
      'Categorizados automáticamente',
      'Duplicados',
    ])
    const cells = wrapper.findAll('tbody td').map((td) => td.text())
    expect(cells).toEqual([
      '25/11/2026',
      'extracto_noviembre.xlsx',
      '01/11/2026 – 24/11/2026',
      '16',
      '13',
      '3',
    ])
  })

  it('sin importaciones muestra el estado vacío, que abre el modal de carga', async () => {
    mockApi({ 'GET /imports': jsonResponse(200, { items: [] }) })
    const wrapper = await mountView()

    expect(wrapper.find('.g-empty h2').text()).toBe('Aún no has importado ningún extracto')
    expect(wrapper.find('table').exists()).toBe(false)
    await wrapper.find('.g-empty button').trigger('click')

    expect(useImportsStore().dialogOpen).toBe(true)
  })

  it('si falla la carga muestra el aviso', async () => {
    mockApi({ 'GET /imports': jsonResponse(500) })

    const wrapper = await mountView()

    expect(wrapper.find('[role="alert"]').text()).toContain('No hemos podido cargar el histórico')
  })

  it('se recarga al terminar una importación', async () => {
    mockApi({ 'GET /imports': jsonResponse(200, { items: [] }) })
    const wrapper = await mountView()
    mockApi({ 'GET /imports': jsonResponse(200, { items: [noviembre] }) })

    useImportsStore().imported(noviembre.id)
    await flushPromises()

    expect(wrapper.findAll('tbody tr')).toHaveLength(1)
  })
})
