#!/bin/bash
# Compila y genera piezas en paralelo. Uso: scripts/piezas.sh [patrón…] (sin patrón, todas)
cd "$(dirname "$0")/.."; mkdir -p build/mallas motor/obj motor/bin; (cd motor && make -j4 bin/piezas 2>&1 | grep -E "error|Error") && exit 1
[ -f build/cuerpo.campo ] || motor/bin/piezas build/mallas/ coche_bulto > /dev/null
motor/bin/piezas -l | (if [ $# -gt 0 ]; then P=$(printf '%s\n' "$@" | sed 's/\*/.*/g; s/^/^/; s/$/$/' | paste -sd'|'); grep -E "$P"; else cat; fi) | xargs -P4 -I{} sh -c 'motor/bin/piezas build/mallas/ {} | head -1' | awk '{t+=$2; printf "%s %s %ss · ", $1, $2, $4} END {print "\ntotal", t}'
