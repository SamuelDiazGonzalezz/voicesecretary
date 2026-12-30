#!/bin/bash
# Reparte los planos 3D pendientes: varias copias a la vez, cada una reserva el suyo. reparte.sh [atras]. Se detiene al crear build/parar.
cd "$(dirname "$0")/.." || exit 1
export MALLOC_MMAP_THRESHOLD_=1000000 MALLOC_TRIM_THRESHOLD_=4000000 MALLOC_ARENA_MAX=4 # que la memoria de los tubos de cada fotograma vuelva al sistema
while [ ! -e build/parar ]; do p=$(flock build/reparte.cerrojo node scripts/siguiente.mjs $$ $1 2>>build/log/reparte.err); if [ -z "$p" ]; then sleep 20; continue; fi; echo "$(date -u +%H:%M:%S) $p"; nice -n 19 node scripts/render3d.mjs "$p" 2>&1 | tail -4; rm -f "build/reserva/$p"; done; echo parado
