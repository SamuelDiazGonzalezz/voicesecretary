#!/bin/bash
# Cola de render: va pintando los planos apuntados en build/cola.txt, de uno en uno y con la prioridad más baja. Termina con una línea «fin».
cd "$(dirname "$0")/.." || exit 1; L=${1:-build/cola.txt}; touch "$L"; n=1
while true; do p=$(sed -n "${n}p" "$L"); if [ -z "$p" ]; then sleep 5; continue; fi; [ "$p" = fin ] && break; echo "$(date -u +%H:%M:%S) $p"; nice -n 19 node scripts/render3d.mjs $p; n=$((n+1)); done
