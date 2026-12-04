// Teclado de los grupos de radio y de las listas de opciones
// (https://www.w3.org/WAI/ARIA/apg/patterns/radio/ y .../listbox/).
// Devuelve la posición a la que se mueve el foco, o null si la tecla no mueve nada.
// Con varias columnas (rejilla de iconos), arriba y abajo saltan una fila.
export function nextIndex(key: string, index: number, count: number, columns = 1): number | null {
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  const steps: Record<string, number> = {
    ArrowRight: 1,
    ArrowLeft: -1,
    ArrowDown: columns,
    ArrowUp: -columns,
  }
  const step = steps[key]
  if (step === undefined) return null
  // Paso a paso se da la vuelta; saltando filas se queda en el borde.
  if (Math.abs(step) === 1) return (index + step + count) % count
  const next = index + step
  return next >= 0 && next < count ? next : index
}
