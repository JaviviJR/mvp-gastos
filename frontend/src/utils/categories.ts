// Colores e iconos que el usuario puede elegir para una categoría
// (docs/design/Gastos/README.md, secciones Color e Iconos). Las claves son las
// mismas que acepta la API. Los iconos se importan uno a uno, como indica
// https://lucide.dev/guide/packages/lucide-vue, para que el bundle lleve solo estos.
import {
  Baby,
  Banknote,
  Briefcase,
  Bus,
  Car,
  Clapperboard,
  Coffee,
  Droplet,
  Dumbbell,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  PawPrint,
  PiggyBank,
  Pill,
  Plane,
  Receipt,
  Repeat,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Utensils,
  Wifi,
  Wrench,
  Zap,
} from '@lucide/vue'

// En el orden fijo de la paleta del diseño.
export const COLORS = [
  { key: 'naranja', label: 'Naranja' },
  { key: 'ambar', label: 'Ámbar' },
  { key: 'rojo', label: 'Rojo' },
  { key: 'rosa', label: 'Rosa' },
  { key: 'morado', label: 'Morado' },
  { key: 'azul', label: 'Azul' },
  { key: 'turquesa', label: 'Turquesa' },
  { key: 'verde', label: 'Verde' },
  { key: 'marron', label: 'Marrón' },
] as const

export type CategoryColor = (typeof COLORS)[number]['key']

// label: el uso típico, que es lo que lee un lector de pantalla.
export const ICONS = [
  { key: 'shopping-cart', label: 'Supermercado', component: ShoppingCart },
  { key: 'utensils', label: 'Restaurantes', component: Utensils },
  { key: 'coffee', label: 'Cafeterías', component: Coffee },
  { key: 'car', label: 'Coche', component: Car },
  { key: 'fuel', label: 'Gasolina', component: Fuel },
  { key: 'bus', label: 'Transporte público', component: Bus },
  { key: 'plane', label: 'Viajes', component: Plane },
  { key: 'house', label: 'Hogar, alquiler', component: House },
  { key: 'zap', label: 'Luz', component: Zap },
  { key: 'droplet', label: 'Agua', component: Droplet },
  { key: 'wifi', label: 'Internet', component: Wifi },
  { key: 'smartphone', label: 'Móvil', component: Smartphone },
  { key: 'receipt', label: 'Recibos', component: Receipt },
  { key: 'repeat', label: 'Suscripciones', component: Repeat },
  { key: 'wrench', label: 'Reparaciones', component: Wrench },
  { key: 'shirt', label: 'Ropa', component: Shirt },
  { key: 'shopping-bag', label: 'Compras', component: ShoppingBag },
  { key: 'heart-pulse', label: 'Salud', component: HeartPulse },
  { key: 'pill', label: 'Farmacia', component: Pill },
  { key: 'dumbbell', label: 'Deporte', component: Dumbbell },
  { key: 'graduation-cap', label: 'Formación', component: GraduationCap },
  { key: 'baby', label: 'Hijos', component: Baby },
  { key: 'paw-print', label: 'Mascotas', component: PawPrint },
  { key: 'gift', label: 'Regalos', component: Gift },
  { key: 'clapperboard', label: 'Ocio, cine', component: Clapperboard },
  { key: 'gamepad-2', label: 'Juegos', component: Gamepad2 },
  { key: 'briefcase', label: 'Nómina', component: Briefcase },
  { key: 'piggy-bank', label: 'Ahorro', component: PiggyBank },
  { key: 'landmark', label: 'Banco, impuestos', component: Landmark },
  { key: 'banknote', label: 'Efectivo', component: Banknote },
] as const

export type CategoryIconName = (typeof ICONS)[number]['key']

// Icono que se propone al crear una categoría, como en el diseño.
export const DEFAULT_ICON: CategoryIconName = 'shopping-bag'

export interface Category {
  id: number
  name: string
  color: CategoryColor
  icon: CategoryIconName
}

export function iconComponent(icon: CategoryIconName) {
  return ICONS.find((i) => i.key === icon)!.component
}

// Color que se propone para una categoría nueva: el primero de la paleta que no
// usa ninguna; si se usan todos, el menos usado (README de ColorPicker).
export function suggestColor(categories: Pick<Category, 'color'>[]): CategoryColor {
  const uses = (color: CategoryColor) => categories.filter((c) => c.color === color).length
  let best: CategoryColor = COLORS[0].key
  for (const { key } of COLORS) {
    if (uses(key) < uses(best)) best = key
  }
  return best
}
