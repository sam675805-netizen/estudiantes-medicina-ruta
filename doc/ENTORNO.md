# Qué necesita una máquina limpia para correr la revisión

No hay dependencias que instalar: el proyecto no usa paquetes de npm. Solo necesita tres cosas.

| Necesita | Para qué | Cómo se comprueba |
|---|---|---|
| Node 18 o más nuevo | correr `test/revisar.mjs` y la autoprueba | `node -v` |
| python3 | servir la app por HTTP mientras Chrome la abre | `python3 --version` |
| Chrome o Chromium | abrir la app y recorrerla de verdad | `google-chrome --version` o `echo $CHROME_BIN` |

Si Chrome está en otra ruta, se apunta con la variable `CHROME_BIN`:

```sh
CHROME_BIN=/ruta/a/chrome sh test/revisar.sh
```

El punto 0 de la revisión revisa esto primero y dice exactamente qué falta, en vez de fallar más
adelante con un error raro.

## Cómo se corre desde una copia, en otra carpeta

```sh
cp -r . /tmp/prueba && cd /tmp/prueba && sh test/revisar.sh
```

Funciona igual: las rutas son relativas al proyecto. La autoprueba (`node test/autoprueba.mjs`) hace
justo eso: copia el árbol a una carpeta temporal y corre la revisión contra la copia.
