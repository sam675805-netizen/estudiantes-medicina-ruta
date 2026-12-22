# Ruta médica · app de estudio para estudiantes de medicina

App web de un solo archivo (`index.html`) para estudiar medicina en todos los niveles: 12 semestres,
internado, servicio social, ENARM, especialidad, subespecialidad, maestría y doctorado.

- Abre `index.html` en Chrome o Edge de escritorio. La primera vez pide **una carpeta**: ahí vive tu
  expediente (`ruta-medica-datos.json`). El navegador no guarda nada.
- Publicada: https://sam675805-netizen.github.io/estudiantes-medicina-ruta/
- Versión: v3.127 · 22 de diciembre de 2026.
- Banco: 231 preguntas originales, cada una con fuente y explicación por opción. No son reactivos
  oficiales. La app no certifica competencias ni garantiza plaza.

## Qué hay en este repositorio

| Archivo | Qué es |
|---|---|
| `index.html` | la app completa (HTML, CSS, datos y código en un archivo) |
| `manifest.webmanifest`, `sw.js`, `icono-*.png` | lo que la hace instalable y usable sin conexión |
| `textos/es-MX.json` | **el catálogo de textos**: todo lo que lee el usuario vive aquí |
| `test/revisar.sh` | la revisión: 24 puntos, PASA o FALLA, código 1 si algo falla |
| `test/autoprueba.mjs` | rompe reglas a propósito y exige que la revisión truene |
| `doc/REVISION.md` | qué comprueba cada punto y cómo se prueba el guardado |
| `REGLAS.md` | las reglas que no se negocian, cada una con su comprobación |
| `bitacora/` | lo que se hizo cada día, con fecha y evidencia |

## Cómo se corre

```sh
sh test/revisar.sh        # revisión completa (abre Chrome sin ventana)
node test/autoprueba.mjs  # comprueba que la revisión falla cuando debe
node test/sincronizar-catalogo.mjs  # mete textos/es-MX.json dentro de index.html
```

## Lo que esta app no hace

No es atención clínica ni sustituye un programa universitario. No reproduce el examen oficial ni su
puntaje. No guarda datos de pacientes.
