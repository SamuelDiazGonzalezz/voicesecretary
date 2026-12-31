#!/usr/bin/env bash
# Hoja de contactos del MP4 final: un fotograma cada 5 s en una rejilla de 10 × 12.
cd "$(dirname "$0")/.."
ffmpeg -nostdin -v error -y -i "${1:-out/ford-raptor-t1-dakar-2027.mp4}" -vf "select='not(mod(n-62\,125))*gte(n\,62)',scale=384:216,tile=10x12:padding=8:margin=8:color=0x222222" -vsync 0 -frames:v 1 -q:v 2 out/hoja-de-contactos.jpg && echo HOJA
