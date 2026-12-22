#!/usr/bin/env bash
# Versión de máxima calidad (no va a git por tamaño). Necesita out/render-30fps.mp4 y out/tmp/mix.wav (de mix.mjs).
cd "$(dirname "$0")/.."
ffmpeg -nostdin -v error -y -i out/render-30fps.mp4 -i out/tmp/mix.wav -map 0:v -map 1:a -pix_fmt yuv420p \
  -vf "scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709" \
  -c:v libx264 -preset slow -crf 19 -profile:v high -level 4.2 -x264-params keyint=60:min-keyint=30 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -movflags +faststart -t 592 out/delta-s4-alta.mp4 && echo ALTA
