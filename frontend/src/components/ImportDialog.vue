<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Check, CircleAlert, FileUp, X } from '@lucide/vue'
import { ApiError, api } from '@/api/client'
import type { ImportSummary } from '@/api/imports'
import { formatDate, formatEuros } from '@/utils/format'
import { useImportsStore } from '@/stores/imports'
import BaseDialog from './BaseDialog.vue'

// Modal de carga del extracto (docs/design/Gastos/components/Modal): Subir → Listo.
const open = defineModel<boolean>('open', { required: true })

const router = useRouter()
const imports = useImportsStore()
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const summary = ref<ImportSummary | null>(null)
const error = ref<{ filename: string; detail: string } | null>(null)
const uploading = ref(false)
const isOver = ref(false)

const steps = computed(() => [
  { n: 1, name: 'Subir fichero', current: summary.value === null },
  { n: 2, name: 'Listo', current: summary.value !== null },
])

const stats = computed(() => {
  const s = summary.value!
  return [
    { label: 'Nuevos', value: s.newCount },
    { label: 'Categorizados automáticamente', value: s.autoCategorizedCount },
    { label: 'Duplicados descartados', value: s.duplicateCount },
    { label: 'Pendientes ignorados', value: s.pendingCount },
  ]
})

const title = computed(() => {
  const n = summary.value!.newCount
  if (n === 0) return 'No hay movimientos nuevos'
  return n === 1 ? 'Hemos importado 1 movimiento nuevo' : `Hemos importado ${n} movimientos nuevos`
})

const explanation = computed(() => {
  const { pendingCount: pending, duplicateCount: duplicates } = summary.value!
  const parts = []
  if (pending === 1) {
    parts.push(
      'El pendiente es un movimiento que el banco aún no ha liquidado: no se importa y llegará en un próximo extracto.',
    )
  } else if (pending > 1) {
    parts.push(
      `Los ${pending} pendientes son movimientos que el banco aún no ha liquidado: no se importan y llegarán en un próximo extracto.`,
    )
  }
  if (duplicates === 1) parts.push('El duplicado ya estaba cargado.')
  else if (duplicates > 1) parts.push(`Los ${duplicates} duplicados ya estaban cargados.`)
  return parts.join(' ')
})

watch(open, (isOpen) => {
  if (isOpen) reset()
})

function reset() {
  summary.value = null
  error.value = null
  isOver.value = false
}

function onDrop(event: DragEvent) {
  isOver.value = false
  const file = event.dataTransfer?.files[0]
  if (file) upload(file)
}

function onFileChosen() {
  const file = fileInput.value?.files?.[0]
  if (file) upload(file)
  // Permite volver a elegir el mismo fichero.
  fileInput.value!.value = ''
}

async function upload(file: File) {
  const form = new FormData()
  form.append('file', file)
  uploading.value = true
  error.value = null
  try {
    summary.value = await api.post<ImportSummary>('/imports', form)
    imports.imported(summary.value.id)
  } catch (e) {
    error.value = { filename: file.name, detail: errorDetail(e) }
  } finally {
    uploading.value = false
  }
}

function errorDetail(e: unknown): string {
  if (e instanceof ApiError && e.status === 422 && e.message) return e.message
  if (e instanceof ApiError && e.status === 413) return 'El fichero pesa más de 10 MB.'
  return 'No hemos podido conectar. Inténtalo de nuevo en un momento.'
}

async function showMovements() {
  open.value = false
  await router.push({ name: 'movements' })
}
</script>

<template>
  <BaseDialog v-model:open="open" labelledby="import-dialog-title">
    <div class="g-modal__head">
      <div>
        <h2 id="import-dialog-title" class="import-dialog__title">Cargar extracto</h2>
        <p class="import-dialog__subtitle">
          Sube el Excel (.xlsx) que descargas desde la web de tu banco.
        </p>
      </div>
      <button
        class="g-btn g-btn--icon import-dialog__close"
        type="button"
        aria-label="Cerrar"
        @click="open = false"
      >
        <X :size="18" />
      </button>
    </div>

    <div class="g-modal__body">
      <ol class="g-steps" aria-label="Pasos">
        <li
          v-for="step in steps"
          :key="step.n"
          :class="{ 'is-done': step.n === 1 && summary }"
          :aria-current="step.current ? 'step' : undefined"
        >
          <span>{{ step.n }}</span
          >{{ step.name }}
        </li>
      </ol>

      <template v-if="!summary">
        <div v-if="error" class="g-banner g-banner--error" role="alert">
          <CircleAlert :size="18" />
          <span>
            <strong>No hemos podido leer «{{ error.filename }}»</strong><br />
            <span class="import-dialog__muted">{{ error.detail }}</span>
          </span>
        </div>

        <section
          class="g-card g-card--drop import-dialog__drop"
          :class="{ 'is-over': isOver, 'import-dialog__drop--error': error }"
          aria-label="Subir fichero"
          @dragover.prevent="isOver = true"
          @dragleave="isOver = false"
          @drop.prevent="onDrop"
        >
          <span class="import-dialog__icon" aria-hidden="true"><FileUp :size="30" /></span>
          <h2 class="import-dialog__title">Arrastra aquí tu extracto</h2>
          <p class="import-dialog__muted import-dialog__line">o elígelo desde tu ordenador</p>
          <input
            ref="fileInput"
            class="import-dialog__input"
            type="file"
            accept=".xlsx"
            aria-label="Extracto en Excel"
            @change="onFileChosen"
          />
          <button
            class="g-btn g-btn--primary import-dialog__choose"
            type="button"
            :disabled="uploading"
            @click="fileInput?.click()"
          >
            {{ uploading ? 'Subiendo…' : 'Elegir fichero' }}
          </button>
          <p class="import-dialog__hint">Excel (.xlsx) de tu banco · hasta 10 MB</p>
        </section>
      </template>

      <section v-else class="g-card import-dialog__done">
        <span class="import-dialog__icon import-dialog__icon--done" aria-hidden="true">
          <Check :size="30" :stroke-width="2.4" />
        </span>
        <h2 class="import-dialog__done-title">{{ title }}</h2>
        <p class="import-dialog__hint import-dialog__line">
          {{ summary.filename }} · del {{ formatDate(summary.periodFrom) }} al
          {{ formatDate(summary.periodTo) }} · saldo final
          <span class="num">{{ formatEuros(summary.balance) }}</span>
        </p>
        <dl class="import-dialog__stats">
          <div v-for="stat in stats" :key="stat.label" class="import-dialog__stat">
            <dt>{{ stat.label }}</dt>
            <dd class="num">{{ stat.value }}</dd>
          </div>
        </dl>
        <p v-if="explanation" class="import-dialog__hint import-dialog__explanation">
          {{ explanation }}
        </p>
        <div class="import-dialog__actions">
          <button class="g-btn g-btn--primary" type="button" @click="showMovements">
            Ver movimientos
          </button>
          <button class="g-btn g-btn--secondary" type="button" @click="reset">
            Cargar otro extracto
          </button>
        </div>
      </section>
    </div>
  </BaseDialog>
</template>

<style scoped>
.import-dialog__title {
  margin: 0;
  font: var(--text-title);
}

.import-dialog__subtitle {
  margin: 2px 0 0;
  font: var(--text-small);
  color: var(--text-muted);
}

.import-dialog__close {
  flex: none;
  width: 40px;
  min-height: 40px;
  background: var(--surface-muted);
  color: var(--text);
}

.import-dialog__muted {
  color: var(--text-muted);
}

.import-dialog__line {
  margin: 0;
}

.import-dialog__hint {
  margin: 0;
  font: var(--text-small);
  color: var(--text-muted);
}

.import-dialog__drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: 40px var(--space-6);
}

.import-dialog__drop--error {
  border-color: var(--expense);
}

.import-dialog__icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: var(--radius-full);
  background: var(--primary-soft);
  color: var(--primary);
}

.import-dialog__icon--done {
  background: var(--primary);
  color: var(--on-primary);
}

/* El input queda oculto: se abre con el botón «Elegir fichero». */
.import-dialog__input {
  display: none;
}

.import-dialog__choose {
  margin-top: var(--space-2);
}

.import-dialog__done {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: 40px var(--space-8);
  text-align: center;
}

.import-dialog__done-title {
  margin: var(--space-1) 0 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
}

.import-dialog__stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-3);
  width: 100%;
  max-width: 600px;
  margin: var(--space-2) 0 0;
  text-align: left;
}

.import-dialog__stat {
  padding: var(--space-3) 14px;
  border-radius: var(--radius-lg);
  background: var(--surface-muted);
}

.import-dialog__stat dt {
  font: var(--text-small);
  color: var(--text-muted);
}

.import-dialog__stat dd {
  margin: 0;
  font-weight: 700;
  font-size: 22px;
  line-height: 28px;
}

.import-dialog__explanation {
  max-width: 520px;
}

.import-dialog__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-3);
  margin-top: var(--space-2);
}
</style>
