#!/bin/bash
# Congela en build/obra el código de los planos ya revisados y añade los que se pasan a la cola: scripts/aprueba.sh plano… (el render lee siempre esa copia, así se puede seguir escribiendo)
cd "$(dirname "$0")/.." || exit 1; mkdir -p build/obra; rm -rf build/obra/src build/obra/scripts; cp -a src scripts package.json build/obra/; for d in build motor assets node_modules vo; do [ -e build/obra/$d ] || ln -s "$PWD/$d" build/obra/$d; done
o=$(cat build/orden.txt 2>/dev/null); for p in "$@"; do case " $o " in *" $p "*) ;; *) o="$o $p";; esac; done; echo $o > build/orden.txt; cat build/orden.txt
