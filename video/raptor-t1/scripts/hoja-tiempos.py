# Hoja con los fotogramas sueltos de una carpeta: python3 scripts/hoja-tiempos.py carpeta salida.jpg columnas ancho [desde hasta]
import sys, os
from PIL import Image, ImageDraw
d, out, cols, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); h = w * 9 // 16
L = sorted(f for f in os.listdir(d) if f.endswith('.jpg'))
if len(sys.argv) > 5: L = L[int(sys.argv[5]):int(sys.argv[6])]
S = Image.new('RGB', (cols * w, -(-len(L) // cols) * h)); g = ImageDraw.Draw(S)
for k, f in enumerate(L):
    im = Image.open(os.path.join(d, f)); im.draft('RGB', (w, h)); x, y = (k % cols) * w, (k // cols) * h; S.paste(im.resize((w, h), Image.LANCZOS), (x, y)); g.rectangle((x, y, x + 50, y + 11), fill=(0, 0, 0)); g.text((x + 3, y), f[1:-4], fill=(255, 255, 0))
S.save(out, quality=86)
