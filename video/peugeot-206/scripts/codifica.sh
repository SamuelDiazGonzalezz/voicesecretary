#!/usr/bin/env bash
# Codifica cada tramo ya montado en las dos calidades de entrega, sin esperar a que estén todos: out/alta/tNN.mp4 y out/ligera/tNN.mp4. Solo usa la CPU que sobra.
# Con todos los tramos hechos, scripts/entrega.sh los une y les pone el sonido. CALTA y CLIGERA: factor de calidad de cada versión (más alto, menos peso). PAR: tramos a la vez.
echo 19 > /proc/self/autogroup 2>/dev/null # cada sesión recibe su parte del procesador: esta cede ante el 3D
cd "$(dirname "$0")/.."; mkdir -p out/alta out/ligera
MX="in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv"; BT="setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709"
C="-an -pix_fmt yuv420p -c:v libx264 -threads 2 -preset slow -profile:v high -level 4.2 -x264-params keyint=48:min-keyint=24:aq-mode=3 -colorspace bt709 -color_primaries bt709 -color_trc bt709"
una() { # versión, filtro, calidad y tope: codifica los tramos que falten o hayan cambiado
  for f in out/trozos/t??.mp4; do n=$(basename $f); [ out/$1/$n -nt $f ] && continue
    while [ "$(jobs -rp | wc -l)" -ge "${PAR:-1}" ]; do wait -n; done
    { chrt -i 0 ffmpeg -nostdin -v error -y -i $f -vf "$2,$BT" $C $3 out/$1/$n.tmp.mp4 && mv out/$1/$n.tmp.mp4 out/$1/$n && echo "$n $(date -u +%T) $1 $(( $(stat -c %s out/$1/$n) / 1000 )) kB"; } & done; wait; }
una alta "scale=$MX:flags=accurate_rnd+full_chroma_int" "-crf ${CALTA:-23} -maxrate 16000k -bufsize 32000k" # primero la de máxima calidad, que es la que se entrega
una ligera "scale=$MX,hqdn3d=1.5:1.2:4:3" "-crf ${CLIGERA:-33} -maxrate 4500k -bufsize 9000k"
