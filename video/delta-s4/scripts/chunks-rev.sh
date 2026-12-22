#!/usr/bin/env bash
# Segundo proceso de render: hace los tramos pendientes desde el final hacia atrás, a la vez que chunks.sh.
# Uso: chunks-rev.sh [tramos...]   (sin argumentos, del 29 al 18)
cd "$(dirname "$0")/.."
D=592
for k in ${@:-$(seq 29 -1 18)}; do
  f=out/chunks/c$(printf %02d $k).mp4; a=$((k*20)); b=$((a+20)); [ $b -gt $D ] && b=$D
  [ -s $f ] || [ -s $f.tmp.mp4 ] && continue
  node scripts/render.mjs --from $a --to $b --out $f.rev.mp4 --workers 2 > out/chunks/logr$k.txt 2>&1 && mv $f.rev.mp4 $f && echo "tramo $k $(date +%T)"
done
echo FIN
