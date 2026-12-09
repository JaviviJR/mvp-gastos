# AGENTS.md — frontend

Normas propias del frontend (Vue). Se suman a las del [AGENTS.md raíz](../AGENTS.md), que sigue mandando: flujo de trabajo por partes, sin sobreingeniería, consultar la documentación oficial de cada librería para la versión instalada y enlazarla.

## Stack
- TypeScript, Vue 3.5 con Composition API y `<script setup lang="ts">`, Vite 8, Vue Router 5, Pinia 4, iconos con `@lucide/vue` 1.x, Vitest 5 + `@vue/test-utils`, ESLint + Oxlint y Prettier.
- Las versiones son las que fija la plantilla create-vue 3.24.0, salvo Vitest y los tipos de Node (ver más abajo). La plantilla instala Vitest 4.1, que con Node 26 deja `localStorage` sin definir en los tests de jsdom. Vitest 5 lo corrige.
- La versión exacta está en `package-lock.json`. La documentación de referencia es la de esa versión.
- Comandos (dentro del contenedor, `docker compose exec node …`):
  - Tests: `npm run test:unit -- --run`.
  - Tipos: `npm run type-check`.
  - Linter: `npm run lint`.
  - Formato: `npm run format`.
- Playwright (e2e): se ejecuta en el servicio `playwright` de compose.yaml, no en `node` (comandos en el [AGENTS.md raíz](../AGENTS.md)).
- `@tsconfig/node26` y `@types/node` 26 en lugar de los de Node 24 de la plantilla, para que coincidan con Node 26 del contenedor.

## Estructura
La documentación de Vue no fija una estructura de carpetas, así que se sigue la plantilla oficial [create-vue](https://github.com/vuejs/create-vue) (TypeScript + Vue Router + Pinia + Vitest): `vite.config.ts` con el alias `@` → `src/`, `vitest.config.ts` aparte y los `tsconfig.*.json` de la plantilla.
- `src/views/`: una vista por ruta, con sufijo `View` (`LoginView.vue`).
- `src/router/index.ts`: rutas y guards, `export default router`.
- `src/components/`: componentes reutilizables (`AppLayout.vue`, `ThemeSwitcher.vue`).
- `src/stores/`: estado compartido con Pinia, un store por fichero, en formato *setup store* y con nombre `useXxxStore` ([Pinia](https://pinia.vuejs.org/core-concepts/#Setup-Stores)): `session.ts` (`useSessionStore`), `theme.ts` (`useThemeStore`), `imports.ts` (`useImportsStore`: modal de carga y aviso de importación terminada) y `categories.ts` (`useCategoriesStore`: categorías del usuario, para la pantalla Categorías y el detalle de un movimiento). Fuera de los componentes (por ejemplo, en los guards del router), el store se pide dentro de la función, nunca al cargar el módulo ([Pinia](https://pinia.vuejs.org/core-concepts/outside-component-usage.html)).
- `src/assets/`: estilos (`main.css`, que se importa en la primera línea de `main.ts`).
- Sin equivalente en la plantilla, se toman las carpetas de la [estructura de Nuxt](https://nuxt.com/docs/guide/directory-structure/app/utils), la referencia oficial más cercana del ecosistema Vue. En la raíz de `src/` solo quedan `App.vue` y `main.ts`.
  - `src/api/`: lo que habla con `/api` o describe sus respuestas. `client.ts` (cliente HTTP), `movements.ts` (tipos de la API de movimientos), `imports.ts` (tipos de la API de importaciones) y `summary.ts` (tipos de la API de resumen).
  - `src/utils/`: funciones puras, sin estado ni marcado. `format.ts` (formatos), `categories.ts` (tipo `Category`, colores e iconos de categoría), `movementFilters.ts` (filtros de Movimientos en la URL, meses del periodo y rango de los últimos 12 meses de Resumen), `keyboard.ts` (teclado de grupos de radio y listas) y `summaryCharts.ts` (datos, opciones y colores del tema para los gráficos de Chart.js de Resumen, y las filas del gasto por categoría).
- Imports con `@/` al cruzar carpetas; relativos dentro de la misma carpeta o hacia su padre inmediato, como hace la plantilla.

## Buenas prácticas de Vue.js
Hay que seguir las buenas prácticas oficiales de Vue.js. Ante cualquier duda, se consulta la documentación oficial antes de inventar una convención propia.

- **[Guía de estilo](https://vuejs.org/style-guide/):**
  - Reglas *A: Essential*: obligatorias.
  - Reglas *B: Strongly Recommended*: por defecto; saltarse una se justifica.
  - Reglas *C: Recommended*: se elige una opción y se mantiene.
  - Reglas *D: Use with Caution*: se evitan.
- **Reglas que más afectan a este proyecto:**
  - Nombres de componente de varias palabras, salvo `App` ([Essential](https://vuejs.org/style-guide/rules-essential.html#use-multi-word-component-names)).
  - Props siempre tipadas, con `defineProps<…>()` ([Essential](https://vuejs.org/style-guide/rules-essential.html#use-detailed-prop-definitions)).
  - `v-for` siempre con `:key` ([Essential](https://vuejs.org/style-guide/rules-essential.html#use-keyed-v-for)). Nunca `v-if` y `v-for` en el mismo elemento ([Essential](https://vuejs.org/style-guide/rules-essential.html#avoid-v-if-with-v-for)): se filtra con un `computed`.
  - Un componente por fichero `.vue`, con el nombre en PascalCase ([Strongly Recommended](https://vuejs.org/style-guide/rules-strongly-recommended.html#component-files)).
  - Los componentes base (los que aplican el estilo de la app y solo contienen HTML u otros componentes base, nunca estado global) llevan el prefijo `Base`, por ejemplo `BaseDropdown` ([Strongly Recommended](https://vuejs.org/style-guide/rules-strongly-recommended.html#base-component-names)).
  - Un componente hijo muy ligado a su padre lleva el nombre del padre como prefijo, por ejemplo `MovementList` y `MovementListDay` ([Strongly Recommended](https://vuejs.org/style-guide/rules-strongly-recommended.html#tightly-coupled-component-names)).
  - Orden en el SFC: `<script setup>`, `<template>`, `<style>` ([Recommended](https://vuejs.org/style-guide/rules-recommended.html#single-file-component-top-level-element-order)).
- **Flujo de datos:**
  - Las props no se mutan nunca ([One-Way Data Flow](https://vuejs.org/guide/components/props.html#one-way-data-flow)).
  - El hijo avisa al padre con `emit` o con `v-model` usando `defineModel()` ([Component v-model](https://vuejs.org/guide/components/v-model.html#basic-usage)).
- **Reutilizar lógica:**
  - Lógica sin marcado → composable.
  - Lógica con marcado → componente ([Composables](https://vuejs.org/guide/reusability/composables.html#vs-renderless-components)).
  - No se crea un composable ni un componente hasta que hay un uso real.
- **Seguridad:**
  - Nada de `v-html` con datos del banco, de la IA ni del usuario.
  - El texto se pinta con `{{ }}`, que escapa el HTML ([Security](https://vuejs.org/guide/best-practices/security.html#html-injection)).
- **Accesibilidad** ([Accessibility](https://vuejs.org/guide/best-practices/accessibility.html)):
  - Etiquetas en todos los campos.
  - `aria-label` en los botones que solo llevan icono.
  - Encabezados y landmarks semánticos.
  - Foco visible.

## Diseño
- La referencia visual está en [`docs/design/`](../docs/design/README.md).
- `src/assets/tokens.css` y `src/assets/componentes.css` son una copia sin cambios de `docs/design/`, porque Vite y el contenedor `node` solo ven `frontend/`. No se editan aquí, ni tampoco en `docs/design/`, que a su vez es una copia: se cambian en el design system «Gastos» de Claude, se copian a `docs/design/` y de ahí a `src/assets/`. `src/assets/main.css` los importa junto con `base.css` (estilos base de la app).
- Las clases `g-*` se usan tal cual y no se redefinen.
  - Estas clases son globales, y la guía de Vue lo admite: una estrategia de clases con prefijo cuenta como estilo con ámbito ([Essential](https://vuejs.org/style-guide/rules-essential.html#use-component-scoped-styling)).
  - Un componente que necesite estilos propios los pone en `<style scoped>`.
- El componente Vue solo añade la lógica: abrir y cerrar, teclado, foco y `aria-*`.
- Solo se crea un componente Vue para lo que tiene lógica propia. Lo que es solo CSS (Button, Field, Card, Banner, EmptyState…) se escribe como marcado con clases `g-*` en la vista, y se extrae a un `Base*` cuando el mismo bloque aparezca por tercera vez, no antes. Los componentes concretos de cada parte están en [docs/PLAN-v2.md](../docs/PLAN-v2.md).
- Importes y fechas se formatean siempre con `src/utils/format.ts`, según la tabla de formatos del README del diseño.
- Los textos siguen el tono del README del diseño: español de España, tuteo y frases cortas.

## Datos y API
- Todas las llamadas a `/api` pasan por `src/api/client.ts`.
- La API está en el mismo dominio y usa cookie de sesión, sin CORS ni tokens.
- Los componentes no llaman a `fetch` directamente.

## Tests
- Como en la plantilla oficial [create-vue](https://github.com/vuejs/create-vue/tree/main/template/config/vitest): cada test va en una carpeta `__tests__` junto a lo que prueba, con sufijo `.spec.ts` (`components/__tests__/Nombre.spec.ts` para `components/Nombre.vue`). Los ayudantes compartidos de los tests están en `src/__tests__/test-utils.ts`.
- Los stores se prueban con una Pinia real nueva en cada test (`setActivePinia(createPinia())`, [Pinia](https://pinia.vuejs.org/cookbook/testing.html#Unit-testing-a-store)). En los tests de componentes también se usa una Pinia real, pasada como plugin a `mount`, en lugar de `createTestingPinia`, porque interesa ejecutar las acciones de verdad contra la API simulada. La documentación de Pinia solo muestra `createTestingPinia` para componentes, pero Pinia es un plugin normal de Vue.
- La lógica nueva lleva su test: formato, teclado y foco de los componentes base, transformaciones de datos.
- e2e (Playwright): en `e2e/`, un `*.spec.ts` por flujo. Prueban el front en un navegador real y **no dependen del backend**: cada test simula las respuestas de `/api` que necesita con `page.route` ([Mock APIs](https://playwright.dev/docs/mock#mock-api-requests)). El contrato de la API lo prueban los tests funcionales de PHPUnit.
  - Localizadores por rol y etiqueta (`getByRole`, `getByLabel`), como recomienda [Playwright](https://playwright.dev/docs/locators).
  - Para flujos completos de usuario; los detalles de un componente o un store se prueban con Vitest.
