# Une color y acabado de cada hoja de la decoración en una textura RGBA (el alfa es el acabado).
import sys, os; from concurrent.futures import ThreadPoolExecutor; from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); N = sys.argv[1:] or ['sup'] + [f'{l}_{k}' for l in ('izq', 'der') for k in ('chapa', 'fibra')]; Image.MAX_IMAGE_PIXELS = None
def une(n):
    a = Image.open(f'{R}/build/hojas/{n}.png').convert('RGB'); k = Image.open(f'{R}/build/hojas/{n}_k.png').convert('L'); a.putalpha(k); a.save(f'{R}/assets/tex/librea_{n}.png', compress_level=6); return n, a.size
with ThreadPoolExecutor(4) as ex: print(*ex.map(une, N))
