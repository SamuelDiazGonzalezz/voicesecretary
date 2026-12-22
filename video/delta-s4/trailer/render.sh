#!/usr/bin/env bash
# Tráiler completo: escenas, música, render en dos mitades en paralelo, mezcla y exportación (BT.601 → BT.709).
# Uso: trailer/render.sh        SOLO_EXPORTAR=1 trailer/render.sh  (reutiliza trailer/tmp/p1.mp4 y p2.mp4)
set -euo pipefail
cd "$(dirname "$0")/.."
T=trailer/tmp; mkdir -p $T
if [ -z "${SOLO_EXPORTAR:-}" ]; then
  bash trailer/build.sh
  node scripts/render.mjs --src trailer --from 0 --to 8 --out $T/p1.mp4 --workers 2 & A=$!
  node scripts/render.mjs --src trailer --from 8 --to 20 --out $T/p2.mp4 --workers 2 & B=$!
  wait $A; wait $B
fi
[ -f trailer/music.wav ] || node trailer/music.mjs
[ -f trailer/mix.wav ] || python3 trailer/mix.py
ffmpeg -nostdin -v error -y -i $T/p1.mp4 -i $T/p2.mp4 -i trailer/mix.wav -filter_complex \
  "[0:v][1:v]concat=n=2:v=1,scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709[v]" \
  -map '[v]' -map 2:a -c:v libx264 -preset slow -crf 15 -pix_fmt yuv420p -r 30 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -movflags +faststart trailer/delta-s4-trailer.mp4
