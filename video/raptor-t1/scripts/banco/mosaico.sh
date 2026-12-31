#!/bin/bash
# mosaico.sh módulo escena,escena… ancho spp salida.jpg: dibuja y monta una lámina de dos columnas
set -eo pipefail; O=${TMPV:-/tmp/claude-0/s/669353113337/scratchpad/raptor/x}; node scripts/banco/ve.mjs "$1" "$O/mz_%.jpg" "$2" --ancho "$3" --spp "$4" 2>&1 | grep -v "^ *at" | head -8 || true; python3 -I - "$2" "$5" "$O" <<'P'
import sys; from PIL import Image
n=sys.argv[1].split(','); O=sys.argv[3]; L=[Image.open(f'{O}/mz_{k}.jpg') for k in n]; w=max(q.width for q in L); c=1 if len(L)==1 else 2; f=(len(L)+c-1)//c; hs=[max(q.height for q in L[i*c:i*c+c]) for i in range(f)]; M=Image.new('RGB',(c*w,sum(hs)))
for i,q in enumerate(L): M.paste(q,((i%c)*w,sum(hs[:i//c])))
M.save(sys.argv[2],quality=87)
P
