# Revisión automática

Un comando: `sh test/revisar.sh`. Corre los puntos, imprime PASA o FALLA en cada uno y sale con
código 1 si cualquiera falla. La corrida del 22 de diciembre de 2026: **24/24, código 0**.

La autoprueba `node test/autoprueba.mjs` rompe tres reglas a propósito en copias de la app y exige
que la revisión marque FALLA en ese punto exacto y salga con 1. Si la revisión no detectara la
rotura, la autoprueba truena.

| # | Punto | Qué comprueba |
|---|---|---|
| 1 | index.html existe y pesa más de 1 MB | que el archivo está completo |
| 2 | El código no tiene errores de sintaxis | `node --check` a cada bloque de script |
| 3 | El catálogo es JSON válido y sin claves vacías | que nadie deje un texto en blanco |
| 4 | El catálogo embebido es idéntico al archivo | que la copia de la app no se quede atrás |
| 5 | Cada clave del catálogo se usa | que no haya textos muertos |
| 6 | Las pestañas se pintan desde el catálogo | que no vuelva la lista de textos al código |
| 7 | La app no escribe en el navegador | cero `localStorage.setItem` |
| 8 | La única lectura del navegador es la importación | una sola, la del progreso viejo |
| 9 | El pie no dice que los datos viven en el navegador | el aviso correcto |
| 10 | El almacén en carpeta existe | `escribirDatos`, `elegirCarpeta`, `usarCarpeta`, `iniciarAlmacen` |
| 11 | Sin fechas en formato gringo | en los textos del catálogo |
| 12 | El banco tiene 231 preguntas | el número declarado y el real |
| 13 | Cada pregunta trae fuente y explicación de cada opción | ni una sin cita |
| 14 | Cada pregunta tiene una sola respuesta correcta válida | índice dentro de las opciones |
| 15 | El manifiesto permite instalar | `standalone`, iconos 192 y 512 que existan |
| 16 | El service worker guarda la app | instala, activa, responde sin conexión |
| 17 | No hay llaves ni tokens dentro | patrones de llave privada y API |
| 18 | Las fechas del ENARM 2026 están dentro, con su fuente | 28, 29 y 30 de septiembre de 2026 |
| 19 | La app declara versión y fecha | en la cabecera |
| 20 | Abre sin errores de consola | Chrome sin ventana, consola limpia |
| 21 | Sin carpeta no guarda nada y pide la carpeta | y no deja nada en el navegador |
| 22 | Con carpeta, el expediente sobrevive | a recargar y a limpiar el almacenamiento del navegador |
| 23 | Las 19 pestañas pintan | una por una, sin error de consola |
| 24 | La práctica corre, califica y cita | 4 opciones, calificación y fuente a la vista |

## Cómo se prueba el guardado sin una persona eligiendo carpeta

El navegador sin ventana no puede abrir el selector de carpeta. La app trae un gancho de prueba que
solo existe con `?prueba=1` en la dirección: usa como carpeta el almacenamiento privado del origen
(OPFS), que se comporta igual que una carpeta para el código (`getFileHandle`, `createWritable`).
Con eso la revisión guarda, recarga y vuelve a leer. Lo que se comprueba es la ruta de código real:
si el expediente dependiera del navegador, el punto 7 o el 22 fallarían.
