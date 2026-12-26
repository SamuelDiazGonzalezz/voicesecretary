#!/usr/bin/env bash
# Versión de máxima calidad (no va a git por tamaño). Necesita out/render.mp4 (monta.sh) y out/tmp/mezcla.wav (mezcla.mjs).
cd "$(dirname "$0")/.."
VF="scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv:flags=accurate_rnd+full_chroma_int,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709"
C="-pix_fmt yuv420p -c:v libx264 -preset slow -b:v ${TASA:-4900k} -maxrate 16000k -bufsize 32000k -profile:v high -level 4.2 -x264-params keyint=48:min-keyint=24:aq-mode=3 -colorspace bt709 -color_primaries bt709 -color_trc bt709"
P=out/tmp/x264a; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/render.mp4)
ffmpeg -nostdin -v error -y -i out/render.mp4 -vf "$VF" -an $C -pass 1 -passlogfile $P -f null - &&
ffmpeg -nostdin -v error -y -i out/render.mp4 -i out/tmp/mezcla.wav -map 0:v -map 1:a -vf "$VF" $C -pass 2 -passlogfile $P -c:a aac -b:a 320k -t $D -movflags +faststart out/impreza-wrc-alta.mp4 && echo ALTA
