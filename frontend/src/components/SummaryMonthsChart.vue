<script setup lang="ts">
import { computed, ref } from 'vue'
import { Bar } from 'vue-chartjs'
import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip } from 'chart.js'
import type { SummaryMonth } from '@/api/summary'
import { useThemeStore } from '@/stores/theme'
import {
  monthsChartData,
  monthsChartLabel,
  monthsChartOptions,
  readChartTheme,
} from '@/utils/summaryCharts'

// Barras de ingresos y gastos por mes de Resumen (Chart.js con vue-chartjs), con
// la etiqueta del mes elegido (selected) resaltada.
// Solo se registran las piezas que usa: la leyenda la pinta la vista en HTML.
ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

const props = defineProps<{ months: SummaryMonth[]; selected: string | null }>()
const emit = defineEmits<{ 'select-month': [month: string] }>()

const theme = useThemeStore()

// Se vuelven a leer los colores al cambiar el tema; data y options son objetos
// nuevos y vue-chartjs actualiza el gráfico solo.
const chartTheme = computed(() => {
  void theme.appliedTheme
  return readChartTheme()
})

// Ancho del gráfico, para juntar las barras de cada mes (categoryPercentage en
// summaryCharts.ts). Chart.js llama a onResize al dibujarlo y cada vez que
// cambia de tamaño (documentación de Chart.js, «Responsive Charts»).
const width = ref(0)

const data = computed(() => monthsChartData(props.months, chartTheme.value, width.value))
const options = computed(() => ({
  ...monthsChartOptions(props.months, props.selected, chartTheme.value, (month) =>
    emit('select-month', month),
  ),
  onResize: (_chart: unknown, size: { width: number }) => {
    width.value = size.width
  },
}))
const ariaLabel = computed(() => monthsChartLabel(props.months))
</script>

<template>
  <div class="summary-months-chart">
    <Bar :data="data" :options="options" :aria-label="ariaLabel" />
  </div>
</template>

<style scoped>
/* Chart.js con maintainAspectRatio: false toma el alto del contenedor, que
   tiene que ser relativo (documentación de Chart.js, «Responsive Charts»). */
.summary-months-chart {
  position: relative;
  height: 260px;
}
</style>
