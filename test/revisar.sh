#!/bin/sh
# Revisión de la app. Uso: sh test/revisar.sh
# Imprime PASA o FALLA en cada punto y sale con 1 si cualquiera falla.
cd "$(dirname "$0")/.." || exit 1
exec node test/revisar.mjs "$@"
