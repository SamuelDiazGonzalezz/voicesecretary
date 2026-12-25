# Hoja de revisión: python3 -I scripts/sheet.py salida.jpg columnas ancho archivo...
import sys
from PIL import Image
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); fs = sys.argv[4:]
h = w * 9 // 16; rows = -(-len(fs) // cols)
S = Image.new('RGB', (cols * w, rows * h))
for i, f in enumerate(fs): S.paste(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), ((i % cols) * w, (i // cols) * h))
S.save(out, quality=90)
