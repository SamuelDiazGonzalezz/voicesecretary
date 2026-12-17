#!/usr/bin/env bash
# Prepara las fotos del cliente y extrae los tramos de vídeo (a 30 fps).
# Dos vídeos del cliente:
# - onboard.mp4 (640×480, 4:3): las cámaras a bordo del Corolla WRC de 1998. Va dentro de la tele antigua, que tiene
#   pantalla 4:3, así que se extrae entero a 960×720, sin recortar.
# - recop.mp4 (1280×720): la recopilación de todas las épocas. Lleva el logotipo «TELESPORT» arriba a la derecha
#   (y = 35-85): se recorta por debajo de y = 96 (1110×624, misma proporción 16:9) y se escala a 1600×900.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/img build/clip
for f in assets/img/*; do
  n=$(basename "${f%.*}")
  case "$n" in logo|tv) cp "$f" "build/img/$n.png"; continue;; esac
  ffmpeg -nostdin -v error -y -i "$f" -vf "scale='if(lt(ih,1300),-2,iw)':'if(lt(ih,1300),1300,ih)':flags=lanczos,unsharp=5:5:0.6:5:5:0.0,eq=contrast=1.04:saturation=1.03" -q:v 2 "build/img/$n.jpg"
done
python3 -I - <<'PY'
import json, subprocess, os
VF = {'onboard': 'scale=960:720:flags=lanczos,fps=30,eq=contrast=1.04:saturation=1.05',
      'recop': 'crop=1110:624:85:96,scale=1600:900:flags=lanczos,fps=30,eq=contrast=1.04:saturation=1.05',
      'arranca': 'crop=1440:1080:240:0,scale=960:720:flags=lanczos,fps=30'}   # momento original de Margam: 4:3 entre bandas negras
for k, v in json.load(open('scripts/clips.json')).items():
    os.makedirs(f'build/clip/{k}', exist_ok=True)
    src = f"assets/clip/{v['src']}.mp4"
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', str(v['from']), '-t', str(v['dur']), '-i', src,
                    '-vf', VF[v['src']], '-q:v', '3', f'build/clip/{k}/f%03d.jpg'], check=True)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', str(v['from']), '-t', str(v['dur']), '-i', src,
                    '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'build/clip/{k}.wav'], check=True)
    print(k, len(os.listdir(f'build/clip/{k}')))
PY
