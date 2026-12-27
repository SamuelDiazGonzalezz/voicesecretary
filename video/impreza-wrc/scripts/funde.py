# Mezcla dos estados del mismo fotograma: python3 -I scripts/funde.py a.png b.png peso salida.jpg
import os, sys
from PIL import Image
a, b, k, s = sys.argv[1:]; im = Image.blend(Image.open(a).convert('RGB'), Image.open(b).convert('RGB'), float(k)); im.save(s + '.tmp', format='JPEG', quality=97, subsampling=0); os.replace(s + '.tmp', s); os.remove(a); os.remove(b)
