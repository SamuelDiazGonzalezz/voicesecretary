#!/usr/bin/env bash
# Cambia solo el principio de un MP4 ya exportado: comprime de 0 a CORTE y copia el resto sin tocarlo. Uso: empalma.sh alta|ligera salida.mp4
# CORTE tiene que ser un cambio de plano que ya sea fotograma clave (20,24 s: entra la segunda toma). El principio va sin fotogramas clave periódicos,
# que en un fondo casi quieto se ven como un latido cada 2 s, y con algo más de tasa. Las estadísticas del resto (out/tmp/x264?-0.log, de la exportación
# completa) se añaden a las del principio para que el reparto y las cabeceras del vídeo sean los mismos; si no lo son, avisa y no empalma.
cd "$(dirname "$0")/.."
CORTE=${CORTE:-20.24}; N=$(python3 -c "print(round($CORTE*25))"); q=$1; T=out/tmp/emp-$q
if [ $q = alta ]; then viejo=out/polo-r-alta.mp4; E=out/tmp/x264a; F="scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv:flags=accurate_rnd+full_chroma_int"; R="-b:v ${TASA:-6000k} -maxrate 16000k -bufsize 32000k"
else viejo=out/polo-r.mp4; E=out/tmp/x264l; F="scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,hqdn3d=1.5:1.2:4:3"; R="-b:v ${TASA:-1700k} -maxrate 4500k -bufsize 9000k"; fi
F="$F,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709"
C="-an -pix_fmt yuv420p -c:v libx264 -preset slow $R -profile:v high -level 4.2 -x264-params keyint=250:min-keyint=25:aq-mode=3 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -frames:v $N"
sed -n "$((N + 2))p" $E-0.log | grep -q "^in:$N out:$N type:I" || { echo "EL SEGUNDO $CORTE NO ES FOTOGRAMA CLAVE"; exit 1; }
ffmpeg -nostdin -v error -y -i out/render.mp4 -vf "$F" $C -pass 1 -passlogfile $T -f null - && tail -n +$((N + 2)) $E-0.log >> $T-0.log && ffmpeg -nostdin -v error -y -i out/render.mp4 -vf "$F" $C -pass 2 -passlogfile $T $T-a.mp4 || exit 1
ffmpeg -nostdin -v error -y -ss $CORTE -i $viejo -map 0:v -c copy -an $T-b.mp4 || exit 1
h() { ffprobe -v error -select_streams v -show_entries stream=extradata_hash -show_data_hash md5 -of csv=p=0 $1; }; [ "$(h $T-a.mp4)" = "$(h $viejo)" ] || { echo "CABECERAS DISTINTAS: hay que exportar entero"; exit 1; }
printf "file '%s'\nfile '%s'\n" "$PWD/$T-a.mp4" "$PWD/$T-b.mp4" > $T.txt
ffmpeg -nostdin -v error -y -f concat -safe 0 -i $T.txt -i $viejo -map 0:v -map 1:a -c copy -bsf:v filter_units=remove_types=7-8 -movflags +faststart $2 && echo "$q $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets,duration -of csv=p=0 $2) · $(stat -c %s $2) bytes"
rm -f $T-0.log $T-0.log.mbtree $T-a.mp4 $T-b.mp4 $T.txt
