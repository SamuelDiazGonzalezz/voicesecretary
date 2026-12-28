#!/usr/bin/env bash
# Exporta el tráiler: sonido → fotogramas → MP4 vertical listo para subir. bash trailer/exporta.sh  (solo-mp4: junta lo que ya está hecho)
set -euo pipefail; cd "$(dirname "$0")/.."
[ "${1:-}" = solo-mp4 ] || { node trailer/sonido.mjs; node trailer/render.mjs --out out/tmp/trailer-video.mp4 --paginas 4; }
ffmpeg -nostdin -v error -y -i out/tmp/trailer-video.mp4 -i out/tmp/trailer.wav -filter_complex \
  "[0:v]scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709[v]" \
  -map '[v]' -map 1:a -c:v libx264 -preset slow -crf 15 -pix_fmt yuv420p -r 24 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -movflags +faststart trailer/impreza-wrc-trailer.mp4
