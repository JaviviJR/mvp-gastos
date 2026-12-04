<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from 'vue'

// Ventana modal del diseño (docs/design/Gastos/components/Modal) sobre un <dialog>
// nativo abierto con showModal(): el navegador atrapa el foco, deja inerte el
// resto de la página y la cierra con Escape.
// https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog
const open = defineModel<boolean>('open', { required: true })
defineProps<{
  labelledby: string
  // sm: confirmaciones (g-modal--sm).
  size?: 'sm'
  role?: 'alertdialog'
}>()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')

watch(open, show)
onMounted(() => show(open.value))

function show(isOpen: boolean) {
  if (isOpen && !dialog.value?.open) dialog.value?.showModal()
  if (!isOpen && dialog.value?.open) dialog.value.close()
}

// Un clic cuyo destino es el propio <dialog> es un clic en el fondo (::backdrop).
function closeOnBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) open.value = false
}
</script>

<template>
  <dialog
    ref="dialog"
    class="g-modal base-dialog"
    :class="{ 'g-modal--sm': size === 'sm' }"
    :role="role"
    :aria-labelledby="labelledby"
    @close="open = false"
    @click="closeOnBackdrop"
  >
    <slot />
  </dialog>
</template>

<style scoped>
/* g-modal ya coloca la ventana; aquí solo se anulan los estilos del navegador para <dialog>. */
.base-dialog {
  right: auto;
  bottom: auto;
  margin: 0;
  padding: 0;
  border: none;
  color: var(--text);
}

.base-dialog::backdrop {
  background: var(--scrim);
}
</style>
