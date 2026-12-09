---
description: Prepara los bloques (sesiones) de una parte del plan en docs/prompts/parte-N.md
argument-hint: <número de parte>
---

Prepara los bloques de la **Parte $1** de docs/PLAN-v2.md. En esta sesión NO
implementes nada: solo planifica y escribe el fichero de bloques.

1. Lee AGENTS.md (y frontend/AGENTS.md si la parte toca el front) y, de
   docs/PLAN-v2.md, solo la "Parte $1". Usa docs/prompts/parte-10.md como
   modelo de formato y de nivel de detalle.
2. Explora solo lo necesario para la parte: código relacionado, diseño de
   docs/design/ que le toca y documentación oficial de las librerías que se
   usarán, para la versión instalada (composer.lock / package-lock.json).
3. Propón la división en bloques: 2 a 4, cada uno pequeño, que deje los tests
   en verde y no dependa del contexto de una sesión anterior. El último bloque
   comprueba el criterio de terminado. Espera mi OK.
4. Escribe docs/prompts/parte-$1.md. Para cada bloque, un prompt listo para
   una sesión limpia con:
   - Qué hacer y qué NO hacer (lo que es de otro bloque o de otra parte).
   - Contexto ya resuelto para no explorar de más: rutas exactas de los
     archivos a leer o tocar, patrones a seguir, contratos de API, fragmento
     o ruta concreta del diseño, y enlaces a la documentación oficial (versión
     instalada) con lo que se ha decidido a partir de ella.
   - Pasos, con "espera mi OK" solo donde haya decisiones de diseño reales.
   - Verificación: solo los tests de ese bloque (los completos, en el último).
   - Qué casillas de docs/PLAN-v2.md marca.
   - Modelo recomendado, en la cabecera del bloque
     (`## Bloque B — … · Modelo: Opus|Sonnet|Haiku`), con una línea de motivo:
     - **Opus**: decisiones de diseño o arquitectura, lógica de negocio
       delicada (seguridad, aislamiento entre usuarios, datos sensibles),
       integración con librerías o APIs nuevas, depurar causas raíz.
     - **Sonnet**: implementación normal siguiendo patrones que ya existen en
       el repo y con el contexto bien resuelto en el bloque (la mayoría).
     - **Haiku**: tareas mecánicas sin decisiones: ejecutar tests y comprobar
       el criterio de terminado, marcar casillas, documentación, repetir algo
       casi idéntico a lo ya hecho.
     Elige el más barato que pueda hacer el bloque bien; si dudas, el de
     arriba.
   Al final del fichero, una sección `## Notas entre bloques` vacía.
5. No pongas nunca credenciales ni secretos en el fichero. Resumen breve y
   detente. No hagas commit.
