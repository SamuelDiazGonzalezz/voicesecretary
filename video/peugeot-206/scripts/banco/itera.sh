#!/bin/bash
# Recompila el volumen y lo superpone a las fotos ajustadas. Uso: scripts/banco/itera.sh pieza módulo escenas carpeta
set -e; cd "$(dirname "$0")/../.."; (cd motor && make bin/piezas 2>&1 | grep -E "error|warning: unused" || true); motor/bin/piezas build/mallas/ $1 | tail -1; node scripts/banco/ve.mjs $2 "$4/%.png" $3 --ancho 2000 --spp 2
