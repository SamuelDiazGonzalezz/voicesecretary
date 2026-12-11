#!/usr/bin/env bash
# Prepara las fotos del cliente y extrae los tramos del vídeo de tramos (a 30 fps; la cámara lenta funde fotogramas).
# El vídeo del cliente es 1080p y lleva dos marcas de agua en la franja inferior («ITALIANSUPERCARVIDEO» abajo a la
# izquierda y «19BOZZY92» abajo a la derecha, y 1040-1074): se recorta el cuadro por encima de y = 1030
# (1830 × 1030, centrado, misma proporción 16:9), de modo que las marcas no aparecen nunca.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/img build/clip
for f in assets/img/*; do
  n=$(basename "${f%.*}")
  [ "$n" = "logo" ] && { cp "$f" build/img/logo.png; continue; }
  ffmpeg -v error -y -i "$f" -vf "scale='if(lt(ih,1300),-2,iw)':'if(lt(ih,1300),1300,ih)':flags=lanczos,unsharp=5:5:0.6:5:5:0.0,eq=contrast=1.04:saturation=1.03" -q:v 2 "build/img/$n.jpg"
done
python3 -I - <<'PY'
import json, subprocess, os
for k, v in json.load(open('scripts/clips.json')).items():
    os.makedirs(f'build/clip/{k}', exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(v['from']), '-t', str(v['dur']), '-i', 'assets/clip/focus.mp4',
                    '-vf', 'crop=1830:1030:45:0,scale=1600:900:flags=lanczos,fps=30,eq=contrast=1.03:saturation=1.04', '-q:v', '3', f'build/clip/{k}/f%03d.jpg'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(v['from']), '-t', str(v['dur']), '-i', 'assets/clip/focus.mp4',
                    '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'build/clip/{k}.wav'], check=True)
    print(k, len(os.listdir(f'build/clip/{k}')))
PY
