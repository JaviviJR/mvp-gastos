---
description: Ejecuta un bloque (sesión) de una parte según docs/prompts/parte-N.md
argument-hint: <número de parte> <número de bloque>
---

Haz SOLO el **bloque $2** de docs/prompts/parte-$1.md.

0. Antes de nada, mira el modelo recomendado en la cabecera del bloque $2. Si
   no coincide con el modelo con el que estás funcionando, dímelo en una
   línea (para que lo cambie con `/model`) y detente sin hacer nada más.
1. Lee AGENTS.md, el prompt del bloque $2 y la sección `## Notas entre
   bloques` de docs/prompts/parte-$1.md. Sigue ese prompt como instrucciones.
2. Ahorra contexto: lee solo los archivos que indica el bloque y los que
   tengas que modificar. No explores el repo ni releas documentación que el
   bloque ya resume; si algo no basta, dímelo antes de buscar más.
3. Ejecuta solo los tests que indica el bloque.
4. Al terminar:
   - Marca en docs/PLAN-v2.md las casillas que indica el bloque.
   - Añade en `## Notas entre bloques` 2 o 3 líneas para los bloques
     siguientes (decisiones tomadas, nombres creados, lo que quede pendiente).
   - Dame un resumen breve con las decisiones tomadas por tu cuenta y
     detente. No hagas commit.
5. Si el bloque se está alargando más de lo previsto, para, escribe las notas
   con lo que falta y dímelo para seguir en otra sesión.
