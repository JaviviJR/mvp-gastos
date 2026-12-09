<script setup lang="ts">
import CategoryIcon from '@/components/CategoryIcon.vue'
import type { CategoryBar } from '@/utils/summaryCharts'

// Gasto por categoría del mes: filas con círculo, nombre, % del gasto, barra e
// importe (Resumen.dc.html y Charts/README.md, «Gasto por categoría (HTML)»).
// La barra es decorativa (aria-hidden): el nombre, el % y el importe se leen
// como texto. El color de la categoría va siempre con su nombre al lado.
defineProps<{ bars: CategoryBar[] }>()

const barColor = (bar: CategoryBar) =>
  bar.category ? `var(--cat-${bar.category.color})` : 'var(--sin-categoria)'
</script>

<template>
  <p v-if="bars.length === 0" class="category-bars__empty">Sin gastos este mes.</p>
  <ul v-else class="category-bars">
    <li v-for="bar in bars" :key="bar.key" class="category-bars__row">
      <CategoryIcon :category="bar.category" :size="32" />
      <span class="category-bars__main">
        <span class="category-bars__line">
          <span>{{ bar.name }}</span>
          <span class="g-num category-bars__share">{{ bar.share }}</span>
        </span>
        <span class="category-bars__track" aria-hidden="true">
          <span
            class="category-bars__fill"
            :style="{ width: `${bar.width}%`, background: barColor(bar) }"
          ></span>
        </span>
      </span>
      <span class="g-num category-bars__amount">{{ bar.expense }}</span>
    </li>
  </ul>
</template>

<style scoped>
.category-bars {
  margin: 0;
  padding: 0;
  list-style: none;
}

.category-bars__empty {
  margin: 0;
  padding-block: var(--space-2);
  color: var(--text-muted);
}

.category-bars__row {
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--border);
}

.category-bars__row:last-child {
  border-bottom: 0;
}

.category-bars__line {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  font-size: 14px;
  line-height: 20px;
}

.category-bars__share {
  color: var(--text-muted);
}

.category-bars__track {
  display: block;
  height: 8px;
  margin-top: 4px;
  border-radius: var(--radius-full);
  background: var(--surface-muted);
}

.category-bars__fill {
  display: block;
  height: 100%;
  border-radius: var(--radius-full);
}

.category-bars__amount {
  min-width: 96px;
  text-align: right;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
}
</style>
