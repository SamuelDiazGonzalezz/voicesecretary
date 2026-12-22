#!/usr/bin/env bash
# Prepara las fotos del cliente y extrae los tramos del vídeo (a 30 fps).
# El vídeo del cliente es 3840 × 1920 (2:1, 23,976 fps). Solo lleva marca de agua (una web, abajo a la derecha) en el
# último plano, a partir de 3:15: ningún tramo llega ahí. Se recorta el centro a 16:9 (3414 × 1920) y se escala.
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
# El original trae una dominante verde en estos dos planos (cielo 146/169/147): se neutraliza a medias.
WB = {k: ',colorchannelmixer=rr=1.05:gg=0.93:bb=1.06' for k in ('paisaje', 'pradera')}
for k, v in json.load(open('scripts/clips.json')).items():
    os.makedirs(f'build/clip/{k}', exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(v['from']), '-t', str(v['dur']), '-i', 'assets/clip/lancia.mp4',
                    '-vf', 'crop=3414:1920:213:0,scale=1600:900:flags=lanczos,fps=30,eq=contrast=1.04:saturation=1.03' + WB.get(k, ''), '-q:v', '3', f'build/clip/{k}/f%03d.jpg'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(v['from']), '-t', str(v['dur']), '-i', 'assets/clip/lancia.mp4',
                    '-vn', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_f32le', f'build/clip/{k}.wav'], check=True)
    print(k, len(os.listdir(f'build/clip/{k}')))
PY
