#!/usr/bin/env bash
# Versión ligera (< 100 MB, la que va a git): dos pasadas a tasa fija con una reducción de ruido suave, porque el grano
# de fundición y el de las fotos se come la tasa. Sustituye a out/delta-s4.mp4. Necesita out/render-30fps.mp4 y mix.wav.
cd "$(dirname "$0")/.."
VF="scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,hqdn3d=1.5:1.2:4:3,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709"
C="-pix_fmt yuv420p -c:v libx264 -preset slow -b:v 1090k -maxrate 4500k -bufsize 9000k -profile:v high -level 4.2 -x264-params keyint=60:min-keyint=30 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -t 592"
P=out/tmp/x264
ffmpeg -nostdin -v error -y -i out/render-30fps.mp4 -vf "$VF" -an $C -pass 1 -passlogfile $P -f null - &&
ffmpeg -nostdin -v error -y -i out/render-30fps.mp4 -i out/tmp/mix.wav -map 0:v -map 1:a -vf "$VF" $C -pass 2 -passlogfile $P -c:a aac -b:a 192k -movflags +faststart out/delta-s4-ligera.mp4 &&
mv out/delta-s4-ligera.mp4 out/delta-s4.mp4 && echo LIGERA
