<script setup lang="ts" generic="T extends string | number | null">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'
import { nextIndex } from '@/utils/keyboard'

// Desplegable del diseño (docs/design/Gastos/components/Dropdown) para elegir una
// opción. Sigue el patrón de listbox de ARIA con el foco en cada opción:
// flechas, Inicio y Fin para moverse, Intro o Espacio para elegir, Escape para
// cerrar. Se cierra también al pulsar fuera.
// https://www.w3.org/WAI/ARIA/apg/patterns/listbox/
// Las opciones pueden llevar delante un icono con el slot «icon»; place dice si
// se pinta en el botón o en la lista, porque el diseño a veces los distingue
// (punto de color en el botón, círculo de categoría en la lista). El slot
// «footer» añade contenido bajo las opciones, dentro de la tarjeta (el rango de
// fechas del periodo); recibe close() para cerrar la lista.
// El footer queda fuera del elemento listbox, que solo debe contener opciones.
export interface DropdownOption<V> {
  value: V
  label: string
}

const selected = defineModel<T>({ required: true })
const props = defineProps<{
  options: DropdownOption<T>[]
  // Etiqueta para lectores de pantalla (el diseño no la muestra).
  label: string
}>()
const slots = defineSlots<{
  icon(props: { value: T; place: 'button' | 'option' }): unknown
  footer?(props: { close: () => void }): unknown
}>()

const id = useId()
const isOpen = ref(false)
const button = useTemplateRef<HTMLButtonElement>('button')
const list = useTemplateRef<HTMLElement>('list')

const current = computed(() => props.options.find((o) => o.value === selected.value))

// Los refs dentro de v-for no garantizan el orden, así que se buscan en el DOM.
const optionButtons = () => [
  ...(list.value?.querySelectorAll<HTMLElement>('[role="option"]') ?? []),
]

async function openList() {
  isOpen.value = true
  await nextTick()
  const index = Math.max(
    0,
    props.options.findIndex((o) => o.value === selected.value),
  )
  optionButtons()[index]?.focus()
}

function close() {
  isOpen.value = false
  button.value?.focus()
}

function choose(value: T) {
  selected.value = value
  close()
}

function onButtonKeydown(event: KeyboardEvent) {
  if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault()
    openList()
  }
}

// Escape cierra desde cualquier punto de la tarjeta, también desde el footer.
function onListKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  event.preventDefault()
  close()
}

function onOptionKeydown(event: KeyboardEvent, index: number) {
  // Con footer, Tab sigue su curso y lleva el foco a sus campos.
  if (event.key === 'Tab' && !slots.footer) {
    event.preventDefault()
    close()
    return
  }
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') return
  const next = nextIndex(event.key, index, props.options.length)
  if (next === null) return
  event.preventDefault()
  optionButtons()[next]?.focus()
}
</script>

<template>
  <div class="g-dd">
    <span :id="`${id}-label`" class="g-sr">{{ label }}</span>
    <button
      ref="button"
      class="g-input g-dd__btn"
      type="button"
      aria-haspopup="listbox"
      :aria-expanded="isOpen"
      :aria-labelledby="`${id}-label ${id}-value`"
      @click="isOpen ? close() : openList()"
      @keydown="onButtonKeydown"
    >
      <slot v-if="current" name="icon" :value="current.value" place="button" />
      <span :id="`${id}-value`" class="base-dropdown__value">{{ current?.label }}</span>
      <ChevronDown class="g-dd__chev" :size="18" aria-hidden="true" />
    </button>
    <template v-if="isOpen">
      <!-- Capa transparente: un clic fuera de la lista la cierra, como en el diseño. -->
      <div class="base-dropdown__scrim" aria-hidden="true" @click="isOpen = false"></div>
      <div ref="list" class="g-dd__list" @keydown="onListKeydown">
        <div role="listbox" :aria-labelledby="`${id}-label`">
          <button
            v-for="(option, index) in options"
            :key="String(option.value)"
            class="g-dd__opt"
            type="button"
            role="option"
            :aria-selected="option.value === selected"
            @click="choose(option.value)"
            @keydown="onOptionKeydown($event, index)"
          >
            <slot name="icon" :value="option.value" place="option" />
            <span class="base-dropdown__label">{{ option.label }}</span>
            <Check v-if="option.value === selected" :size="18" aria-hidden="true" />
          </button>
        </div>
        <slot name="footer" :close="close" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.base-dropdown__value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.base-dropdown__label {
  flex-grow: 1;
}

.base-dropdown__scrim {
  position: fixed;
  inset: 0;
  z-index: 30;
}
</style>
