#!/usr/bin/env bash
# Codifica cada tramo ya montado en las dos calidades de entrega, sin esperar a que estén todos: out/alta/tNN.mp4 y out/ligera/tNN.mp4. Solo usa la CPU que sobra.
# Con todos los tramos hechos, scripts/entrega.sh los une y les pone el sonido. CALTA y CLIGERA: factor de calidad de cada versión (más alto, menos peso).
echo 19 > /proc/self/autogroup 2>/dev/null # cada sesión recibe su parte del procesador: esta cede ante el 3D
cd "$(dirname "$0")/.."; mkdir -p out/alta out/ligera
MX="in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv"; BT="setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709"
C="-an -pix_fmt yuv420p -c:v libx264 -threads 2 -preset slow -profile:v high -level 4.2 -x264-params keyint=48:min-keyint=24:aq-mode=3 -colorspace bt709 -color_primaries bt709 -color_trc bt709"
for f in out/trozos/t??.mp4; do n=$(basename $f)
  [ out/alta/$n -nt $f ] || { chrt -i 0 ffmpeg -nostdin -v error -y -i $f -vf "scale=$MX:flags=accurate_rnd+full_chroma_int,$BT" $C -crf ${CALTA:-23} -maxrate 16000k -bufsize 32000k out/alta/$n.tmp.mp4 && mv out/alta/$n.tmp.mp4 out/alta/$n; }
  [ out/ligera/$n -nt $f ] || { chrt -i 0 ffmpeg -nostdin -v error -y -i $f -vf "scale=$MX,hqdn3d=1.5:1.2:4:3,$BT" $C -crf ${CLIGERA:-33} -maxrate 4500k -bufsize 9000k out/ligera/$n.tmp.mp4 && mv out/ligera/$n.tmp.mp4 out/ligera/$n; }
  echo "$n $(date -u +%T) alta $(( $(stat -c %s out/alta/$n) / 1000 )) kB ligera $(( $(stat -c %s out/ligera/$n) / 1000 )) kB"
done
