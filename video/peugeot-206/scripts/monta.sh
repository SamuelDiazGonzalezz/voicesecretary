#!/usr/bin/env bash
# Pasada 2D por trozos de 20 s (reanudable: solo hace los que faltan) y unión en out/render.mp4.
# Para repetir un plano tras un cambio se borra su trozo: out/trozos/tNN.mp4 (NN = segundo inicial / 20). Con HASTA=184 solo monta hasta ahí; con LISTOS=1 salta los trozos a los que aún les falta 3D.
echo 8 > /proc/self/autogroup 2>/dev/null # cada sesión recibe su parte del procesador: esta cede ante el 3D
cd "$(dirname "$0")/.."
mkdir -p out/trozos
NF=$(node -e "import('./src/linea.js').then((m) => console.log(Math.round(m.DURACION * m.FPS)))"); k=0; : > out/trozos/lista.txt; falta=0
for ((a = 0; a < NF; a += 480)); do
  b=$((a + 480)); [ $b -gt $NF ] && b=$NF; f=out/trozos/t$(printf %02d $k).mp4; n=$((b - a)); sa=$((a / 24)); sb=$(node -p "$b / 24")
  cuenta() { [ -s $f ] && [ "$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $f 2>/dev/null)" = "$n" ]; }
  if [ $b -le $((${HASTA:-99999} * 24)) ] && ! cuenta && { [ -z "$LISTOS" ] || node scripts/listo.mjs $sa $sb; }; then
    for intento in 1 2 3; do
      node scripts/render.mjs --desde $sa --hasta $sb --out $f.tmp.mp4 --paginas ${PAGINAS:-3} > out/trozos/t$k.log 2>&1 && mv $f.tmp.mp4 $f && echo "trozo $k ($sa-$sb) $(date -u +%T)" && break
      echo "trozo $k intento $intento falló: $(grep -v '^$' out/trozos/t$k.log | tail -1 | cut -c1-200)"
    done
  fi
  cuenta || falta=1; echo "file '$PWD/$f'" >> out/trozos/lista.txt; k=$((k + 1))
done
[ $falta = 0 ] && ffmpeg -nostdin -v error -y -f concat -safe 0 -i out/trozos/lista.txt -c copy out/render.mp4 && echo "UNIDO $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 out/render.mp4) fotogramas"
