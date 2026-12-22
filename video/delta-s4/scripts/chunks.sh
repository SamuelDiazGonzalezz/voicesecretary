#!/usr/bin/env bash
# Render por tramos de 20 s (reanudable: solo hace los que faltan) y unión final en out/render-30fps.mp4.
# Para repetir un plano tras un cambio, se borra su tramo: out/chunks/cNN.mp4 (NN = segundo inicial / 20).
cd "$(dirname "$0")/.."
mkdir -p out/chunks
D=$(node -e "import('./src/timeline.js').then(m=>console.log(m.DURATION))")
cp src/scenes.js out/chunks/scenes.used.js
k=0; : > out/chunks/list.txt
for ((a=0; a<D; a+=20)); do
  b=$((a+20)); [ $b -gt $D ] && b=$D
  f=out/chunks/c$(printf %02d $k).mp4
  for try in 1 2 3; do
    [ -s $f ] && ffprobe -v error $f >/dev/null 2>&1 && break
    node scripts/render.mjs --from $a --to $b --out $f.tmp.mp4 --workers 2 > out/chunks/log$k.txt 2>&1 && mv $f.tmp.mp4 $f && echo "tramo $k ($a-$b) $(date +%T)" && break
    echo "tramo $k intento $try falló: $(tail -1 out/chunks/log$k.txt | cut -c1-200)"
  done
  echo "file '$PWD/$f'" >> out/chunks/list.txt; k=$((k+1))
done
ffmpeg -nostdin -v error -y -f concat -safe 0 -i out/chunks/list.txt -c copy out/render-30fps.mp4 && echo UNIDO
