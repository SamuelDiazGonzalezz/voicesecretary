#!/usr/bin/env bash
# Versión ligera (< 100 MB, la que va a git): dos pasadas a tasa fija con una reducción de ruido suave, porque la hierba y el grano se comen la tasa.
cd "$(dirname "$0")/.."
VF="scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,hqdn3d=1.5:1.2:4:3,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709"
C="-pix_fmt yuv420p -c:v libx264 -preset slow -b:v ${TASA:-960k} -maxrate 4500k -bufsize 9000k -profile:v high -level 4.2 -x264-params keyint=48:min-keyint=24:aq-mode=3 -colorspace bt709 -color_primaries bt709 -color_trc bt709"
P=out/tmp/x264l; D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 out/render.mp4)
ffmpeg -nostdin -v error -y -i out/render.mp4 -vf "$VF" -an $C -pass 1 -passlogfile $P -f null - &&
ffmpeg -nostdin -v error -y -i out/render.mp4 -i out/tmp/mezcla.wav -map 0:v -map 1:a -vf "$VF" $C -pass 2 -passlogfile $P -c:a aac -b:a 192k -t $D -movflags +faststart out/impreza-ligera.mp4 && mv out/impreza-ligera.mp4 out/impreza-wrc.mp4 && echo LIGERA
