import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { jsonResponse, mockApi, stubDialog } from '@/__tests__/test-utils'
import { useImportsStore } from '@/stores/imports'
import ImportDialog from '../ImportDialog.vue'

const summary = {
  id: 1,
  filename: 'movimientos.xlsx',
  periodFrom: '2026-10-01',
  periodTo: '2026-10-31',
  newCount: 6,
  autoCategorizedCount: 0,
  duplicateCount: 1,
  pendingCount: 2,
  balance: '1830.25',
}

async function mountOpenDialog() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'movements', component: { template: '<div />' } }],
  })
  const wrapper = mount(ImportDialog, {
    props: { open: false, 'onUpdate:open': (open: boolean) => wrapper.setProps({ open }) },
    global: { plugins: [router, pinia] },
    attachTo: document.body,
  })
  await wrapper.setProps({ open: true })
  return wrapper
}

async function chooseFile(wrapper: Awaited<ReturnType<typeof mountOpenDialog>>, name: string) {
  const input = wrapper.find('input[type="file"]')
  Object.defineProperty(input.element, 'files', {
    value: [new File(['x'], name)],
    configurable: true,
  })
  await input.trigger('change')
  await flushPromises()
}

describe('ImportDialog', () => {
  beforeEach(stubDialog)
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('se abre como modal al ponerse open a true', async () => {
    await mountOpenDialog()

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce()
  })

  it('sube el fichero elegido como FormData y muestra el resumen', async () => {
    const fetchMock = mockApi({ 'POST /imports': jsonResponse(201, summary) })
    const wrapper = await mountOpenDialog()

    await chooseFile(wrapper, 'movimientos.xlsx')

    const [, options] = fetchMock.mock.calls[0]!
    expect((options!.body as FormData).get('file')).toBeInstanceOf(File)
    expect(wrapper.text()).toContain('Hemos importado 6 movimientos nuevos')
    expect(wrapper.text()).toContain('del 01/10/2026 al 31/10/2026')
    expect(wrapper.text()).toContain('1.830,25')
    const stats = wrapper.findAll('.import-dialog__stat').map((s) => s.text())
    expect(stats).toEqual([
      'Nuevos6',
      'Categorizados automáticamente0',
      'Duplicados descartados1',
      'Pendientes ignorados2',
    ])
    expect(wrapper.text()).toContain('Los 2 pendientes son movimientos')
    expect(wrapper.text()).toContain('El duplicado ya estaba cargado.')
  })

  it('avisa de la importación terminada para que se recargue la lista', async () => {
    mockApi({ 'POST /imports': jsonResponse(201, summary) })
    const wrapper = await mountOpenDialog()

    await chooseFile(wrapper, 'movimientos.xlsx')

    expect(useImportsStore().lastImportId).toBe(1)
  })

  it('muestra el motivo del backend si rechaza el fichero', async () => {
    mockApi({
      'POST /imports': jsonResponse(422, { error: 'El fichero es de otra cuenta (…1332).' }),
    })
    const wrapper = await mountOpenDialog()

    await chooseFile(wrapper, 'otra-cuenta.xlsx')

    const alert = wrapper.find('[role="alert"]')
    expect(alert.text()).toContain('No hemos podido leer «otra-cuenta.xlsx»')
    expect(alert.text()).toContain('El fichero es de otra cuenta (…1332).')
    expect(wrapper.find('section[aria-label="Subir fichero"]').exists()).toBe(true)
  })

  it('«Cargar otro extracto» vuelve al paso de subir', async () => {
    mockApi({ 'POST /imports': jsonResponse(201, summary) })
    const wrapper = await mountOpenDialog()
    await chooseFile(wrapper, 'movimientos.xlsx')

    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Cargar otro extracto')!
      .trigger('click')

    expect(wrapper.find('section[aria-label="Subir fichero"]').exists()).toBe(true)
  })

  it('se cierra con el botón Cerrar', async () => {
    const wrapper = await mountOpenDialog()

    await wrapper.find('button[aria-label="Cerrar"]').trigger('click')

    expect(wrapper.props('open')).toBe(false)
    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled()
  })
})
