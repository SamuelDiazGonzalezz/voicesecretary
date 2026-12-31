#!/usr/bin/env bash
# Hoja de contactos del MP4 final: un fotograma cada 5 s en una rejilla de 10 × 11.
cd "$(dirname "$0")/.."
ffmpeg -nostdin -v error -y -i "${1:-out/peugeot-206-wrc.mp4}" -vf "select='not(mod(n-62\,125))*gte(n\,62)',scale=384:216,tile=10x11:padding=8:margin=8:color=0x222222" -vsync 0 -frames:v 1 -q:v 2 out/hoja-de-contactos.jpg && echo HOJA
