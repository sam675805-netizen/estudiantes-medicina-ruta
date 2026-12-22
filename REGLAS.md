# Reglas de esta app (no se negocian)

Estas reglas existen porque ya se rompieron una vez en otros proyectos. Cada una tiene un punto
en `test/revisar.sh` que falla si se rompe. Una regla sin comprobación es un comentario.

1. **El expediente vive en la carpeta, no en el navegador.** El estudiante elige una carpeta y ahí
   queda `ruta-medica-datos.json`. Si limpia los datos del sitio, su avance sigue. El navegador solo
   puede *leer* el progreso viejo una vez, para importarlo. Puntos 7, 8, 10, 21 y 22.
2. **Todo texto que ve el usuario está en `textos/es-MX.json`.** El código llama `T('clave')`. Si el
   catálogo embebido no coincide con el archivo, o si una clave no se usa, la revisión falla.
   Puntos 3, 4, 5, 6 y 19.
3. **Cada pregunta entra con fuente y con explicación de cada opción.** Si no hay cita, no entra.
   El banco no se infla con relleno: 231 preguntas citadas valen más que 2,000 sin fuente.
   Puntos 12, 13 y 14.
4. **Nada se entrega sin abrirse y recorrerse.** La revisión abre la app en un navegador de verdad,
   recorre las 19 pestañas, corre una práctica y contesta una pregunta. Puntos 20 a 24.
5. **La revisión falla de verdad.** `node test/autoprueba.mjs` rompe una regla a propósito en una
   copia y exige que la revisión marque FALLA y salga con código 1. Una revisión que nunca ha
   fallado no ha demostrado nada.
6. **Español de México, tú, fechas con el día primero.** Nada de 12/22/2026. Punto 11.
7. **Cada avance queda en la bitácora con fecha**, en `bitacora/`.
8. **No se borra ni se rediseña una función que ya funciona** sin saber por qué está. Se mejora
   encima y se anota.
9. **Las fechas oficiales van dentro de la app y con la fuente a la vista**, no en un comentario
   del código. Punto 18.
