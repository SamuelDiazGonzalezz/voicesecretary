# Fotogramas sueltos que no casan con los de al lado en los planos 3D: python3 -I scripts/sueltos.py [plano …]
# Mide por casillas cuánto cambia la imagen entre fotogramas seguidos. Salto: un cambio mucho mayor que los de antes y después. Parpadeo: algo que está (o falta) un solo instante.
import os, sys, numpy as np
from PIL import Image
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', '3d'); ids = sys.argv[1:] or sorted(os.listdir(B)); UM = 2.4
def lee(f):
    im = Image.open(f); im.draft('RGB', (480, 270)); return np.asarray(im.convert('RGB').resize((480, 270), 2), dtype=np.float32)
def casillas(d): return d.mean(2).reshape(18, 15, 32, 15).mean((1, 3))
def ancho(a, r=2):  # máximo en un entorno: lo que ya se movía cerca no cuenta como salto
    q = np.pad(a, r, mode='edge'); return np.max([q[i:i + a.shape[0], j:j + a.shape[1]] for i in range(2 * r + 1) for j in range(2 * r + 1)], 0)
for p in ids:
    d = os.path.join(B, p); F = sorted(f for f in os.listdir(d) if f[:-4].isdigit() and f.endswith('.jpg'))
    if len(F) < 8: continue
    N = [int(f[:-4]) for f in F]; I = [lee(os.path.join(d, f)) for f in F]; n = len(F); D = [casillas(np.abs(I[k + 1] - I[k])) if N[k + 1] == N[k] + 1 else None for k in range(n - 1)]; W = [None if x is None else ancho(x) for x in D]; R = []
    def base(ks):
        L = [W[k] for k in ks if 0 <= k < n - 1 and W[k] is not None]; return np.max(L, 0) if len(L) >= 2 else None
    for k in range(n - 1):
        if D[k] is None: continue
        b = base((k - 2, k - 1, k + 1, k + 2))
        if b is not None: q = np.where(D[k] > 3.5, D[k] / (b + 1.5), 0); y, x = np.unravel_index(q.argmax(), q.shape); R.append((float(q[y, x]), N[k + 1], x * 60, y * 60, 'salto'))
        if k > 0 and D[k - 1] is not None:
            b = base((k - 3, k - 2, k + 1, k + 2)); m = np.minimum(D[k - 1], D[k])
            if b is not None: q = np.where(m > 3.5, m / (b + 1.5), 0); y, x = np.unravel_index(q.argmax(), q.shape); R.append((float(q[y, x]), N[k], x * 60, y * 60, 'parpadeo'))
    R.sort(reverse=True); M = [r for r in R if r[0] > UM]; print(f'{p:12s} {n:4d}  máx {R[0][0]:.2f}', ' '.join(f'{t} {f}@{x},{y}({q:.1f})' for q, f, x, y, t in M[:8]), flush=True)
