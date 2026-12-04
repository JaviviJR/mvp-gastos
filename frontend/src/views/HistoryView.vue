<script setup lang="ts">
import { ref, watch } from 'vue'
import { CircleAlert, FileUp, History, Upload } from '@lucide/vue'
import { api } from '@/api/client'
import type { ImportRecord } from '@/api/imports'
import { formatDate, formatTimestamp } from '@/utils/format'
import { useImportsStore } from '@/stores/imports'

// Pantalla Histórico (Historico.dc.html): las importaciones del usuario, solo consulta.
// Sin la columna «Pendientes ignorados» del diseño: la importación no guarda ese contador.
const imports = useImportsStore()
const items = ref<ImportRecord[] | null>(null)
const loadFailed = ref(false)

async function load() {
  try {
    items.value = (await api.get<{ items: ImportRecord[] }>('/imports')).items
    loadFailed.value = false
  } catch {
    loadFailed.value = true
  }
}

// También se recarga si se importa un extracto estando en esta pantalla.
watch(() => imports.lastImportId, load, { immediate: true })
</script>

<template>
  <div class="history-view">
    <div>
      <h1 class="history-view__title">Histórico de importaciones</h1>
      <p class="history-view__subtitle">
        Los extractos que has cargado y qué pasó con sus movimientos. Solo consulta.
      </p>
    </div>

    <div v-if="loadFailed" class="g-banner g-banner--error" role="alert">
      <CircleAlert :size="18" />
      <span>No hemos podido cargar el histórico. Inténtalo de nuevo en un momento.</span>
    </div>

    <section
      v-else-if="items && items.length === 0"
      class="g-empty"
      aria-labelledby="history-empty-title"
    >
      <span class="g-empty__icon" aria-hidden="true"><History :size="32" /></span>
      <h2 id="history-empty-title" class="history-view__empty-title">
        Aún no has importado ningún extracto
      </h2>
      <p class="history-view__empty-text">
        Cada vez que cargues el Excel de tu banco, aquí verás qué se importó y qué se descartó.
      </p>
      <button class="g-btn g-btn--primary" type="button" @click="imports.openDialog()">
        <Upload :size="18" />Cargar extracto
      </button>
    </section>

    <template v-else-if="items">
      <section class="g-card g-card--flush" aria-labelledby="history-caption">
        <div class="history-view__scroll">
          <table class="history-view__table">
            <caption id="history-caption" class="g-sr">
              Histórico de importaciones
            </caption>
            <thead>
              <tr>
                <th scope="col">Fecha</th>
                <th scope="col">Fichero</th>
                <th scope="col">Periodo</th>
                <th scope="col" class="history-view__count">Nuevos</th>
                <th scope="col" class="history-view__count">Categorizados automáticamente</th>
                <th scope="col" class="history-view__count">Duplicados</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id">
                <td class="g-num">{{ formatTimestamp(item.importedAt) }}</td>
                <td>
                  <span class="history-view__file">
                    <FileUp :size="16" class="history-view__file-icon" />{{ item.filename }}
                  </span>
                </td>
                <td class="g-num history-view__period">
                  {{ formatDate(item.periodFrom) }} – {{ formatDate(item.periodTo) }}
                </td>
                <td class="g-num history-view__count">{{ item.newCount }}</td>
                <td class="g-num history-view__count">{{ item.autoCategorizedCount }}</td>
                <td class="g-num history-view__count">{{ item.duplicateCount }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <p class="history-view__note">Los duplicados ya estaban cargados.</p>
    </template>
  </div>
</template>

<style scoped>
.history-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.history-view__title {
  margin: 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
}

.history-view__subtitle {
  margin: var(--space-1) 0 0;
  color: var(--text-muted);
}

.history-view__empty-title {
  margin: var(--space-2) 0 0;
  font: var(--text-display);
  letter-spacing: -0.02em;
}

.history-view__empty-text {
  margin: 0;
  max-width: 480px;
  color: var(--text-muted);
}

.history-view__scroll {
  overflow-x: auto;
}

.history-view__table {
  width: 100%;
  min-width: 860px;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 20px;
}

.history-view__table th,
.history-view__table td {
  padding: 14px var(--space-4);
  border-bottom: 1px solid var(--border);
  text-align: left;
}

.history-view__table th {
  padding-block: 10px;
  font: var(--text-overline);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.history-view__table th:first-child,
.history-view__table td:first-child {
  padding-left: var(--space-6);
}

.history-view__table th:last-child,
.history-view__table td:last-child {
  padding-right: var(--space-6);
}

.history-view__table .history-view__count {
  text-align: right;
}

.history-view__table td.history-view__count {
  font-weight: 600;
}

.history-view__file {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.history-view__file-icon,
.history-view__period {
  color: var(--text-muted);
}

.history-view__note {
  margin: 0;
  font: var(--text-small);
  color: var(--text-muted);
}
</style>
