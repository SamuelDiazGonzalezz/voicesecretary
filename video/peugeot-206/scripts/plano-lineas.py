# Convierte normales y distancias del trazador en dibujo a línea: contorno, aristas y juntas de panel.
import sys, numpy as np
from PIL import Image
d = sys.argv[1]; W, H = int(sys.argv[2]), int(sys.argv[3])
def corre(a, dy, dx): return np.roll(np.roll(a, dy, 0), dx, 1)
for n in sys.argv[5:]:
    g = np.fromfile(f'{d}/{n}.jpg.geo', np.float32).reshape(H, W, 4); N = g[..., :3]; z = g[..., 3]
    fuera = np.abs(N).sum(-1) < 1e-3
    N = N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-6); N[fuera] = 0
    e = np.zeros((H, W), np.float32)
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        a, b = corre(N, dy, dx), corre(N, -dy, -dx); dn = 1 - (a * b).sum(-1); dn[fuera & corre(fuera, dy, dx) & corre(fuera, -dy, -dx)] = 0
        za, zb = corre(z, dy, dx), corre(z, -dy, -dx); cz = np.abs(za + zb - 2 * z); cz[fuera] = 0
        e = np.maximum(e, np.clip((dn - 0.045) / 0.16, 0, 1)); e = np.maximum(e, np.clip((cz - 0.012) / 0.03, 0, 1) * 1.0)
    sil = np.zeros_like(e)
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (0, 2), (2, 0), (0, -2), (-2, 0)): sil = np.maximum(sil, (fuera != corre(fuera, dy, dx)).astype(np.float32))
    e = np.maximum(e * 0.85, sil); im = Image.fromarray((np.clip(e, 0, 1) * 255).astype(np.uint8)).resize((int(sys.argv[4]), int(sys.argv[4]) * H // W), Image.LANCZOS)
    o = Image.new('RGBA', im.size, (255, 255, 255, 0)); o.putalpha(im); o.save(f'{d}/{n}.png'); print(n, float((e > 0.5).mean()))
