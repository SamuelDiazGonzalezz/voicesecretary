#!/usr/bin/env bash
# Pasada 2D por trozos de 20 s (reanudable: solo hace los que faltan) y unión en out/render.mp4.
# Para repetir un plano tras un cambio se borra su trozo: out/trozos/tNN.mp4 (NN = segundo inicial / 20). Con HASTA=184 solo monta hasta ahí.
cd "$(dirname "$0")/.."
mkdir -p out/trozos
D=$(node -e "import('./src/linea.js').then((m) => console.log(m.DURACION))"); FIN=${HASTA:-$D}; k=0; : > out/trozos/lista.txt; falta=0
for ((a = 0; a < D; a += 20)); do
  b=$((a + 20)); [ $b -gt $D ] && b=$D; f=out/trozos/t$(printf %02d $k).mp4; n=$(((b - a) * 25))
  if [ $b -le $FIN ]; then
    for intento in 1 2 3; do
      [ -s $f ] && [ "$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $f 2>/dev/null)" = "$n" ] && break
      node scripts/render.mjs --desde $a --hasta $b --out $f.tmp.mp4 --paginas ${PAGINAS:-3} > out/trozos/t$k.log 2>&1 && mv $f.tmp.mp4 $f && echo "trozo $k ($a-$b) $(date -u +%T)" && break
      echo "trozo $k intento $intento falló: $(tail -1 out/trozos/t$k.log | cut -c1-200)"
    done
  fi
  [ -s $f ] || falta=1; echo "file '$PWD/$f'" >> out/trozos/lista.txt; k=$((k + 1))
done
[ $falta = 0 ] && ffmpeg -nostdin -v error -y -f concat -safe 0 -i out/trozos/lista.txt -c copy out/render.mp4 && echo "UNIDO $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 out/render.mp4) fotogramas"
