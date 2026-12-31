#!/usr/bin/env bash
# Une los tramos ya codificados (codifica.sh) y les pone la mezcla (mezcla.mjs): out/peugeot-206-wrc-alta.mp4, la de máxima calidad, y out/peugeot-206-wrc.mp4, la ligera de menos de 100 MB que va a git. «entrega.sh alta» hace solo la primera.
cd "$(dirname "$0")/.."; T=$(ls out/trozos/t??.mp4 | wc -l)
for v in ${@:-alta ligera}; do
  [ "$(ls out/$v/t??.mp4 | wc -l)" = "$T" ] || { echo "faltan tramos en out/$v"; exit 1; }
  for f in out/$v/t??.mp4; do echo "file '$PWD/$f'"; done > out/$v/lista.txt; [ $v = alta ] && { s=out/peugeot-206-wrc-alta.mp4; a=320k; } || { s=out/peugeot-206-wrc.mp4; a=192k; }
  ffmpeg -nostdin -v error -y -f concat -safe 0 -i out/$v/lista.txt -i out/tmp/mezcla.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a $a -shortest -movflags +faststart out/$v.union.mp4 && mv out/$v.union.mp4 $s
  echo "$s $(( $(stat -c %s $s) / 1048576 )) MiB, $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $s) fotogramas, $(ffprobe -v error -show_entries stream=duration -of csv=p=0 $s | tr '\n' ' ')"
done
