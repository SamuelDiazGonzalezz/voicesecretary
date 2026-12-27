# Cuadros negros sueltos en los fotogramas 3D (un valor no válido extendido por el filtro): python3 -I scripts/negros.py [plano …]
# Busca una zona negra compacta donde el fotograma de antes y el de después no lo son.
import os, sys, numpy as np
from PIL import Image
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build', '3d'); ids = sys.argv[1:] or sorted(os.listdir(B)); tot = 0
def lee(f):
    im = Image.open(f); im.draft('RGB', (480, 270)); return np.asarray(im.convert('RGB').resize((480, 270), 0)).max(2).astype(np.int32)
for p in ids:
    d = os.path.join(B, p); F = sorted(f for f in os.listdir(d) if f[:-4].isdigit() and f.endswith('.jpg')); M = []; A = [lee(os.path.join(d, f)) for f in F]
    for i in range(len(F)):
        L = [A[j] for j in (i - 1, i + 1) if 0 <= j < len(F)]
        if not L: continue
        m = ((A[i] <= 14) & (np.min(L, 0) - A[i] >= 10)).astype(np.int32); s = np.pad(m.cumsum(0).cumsum(1), ((1, 0), (1, 0))); k = 9; q = s[k:, k:] - s[:-k, k:] - s[k:, :-k] + s[:-k, :-k]
        if q.max() >= 34: y, x = np.unravel_index(q.argmax(), q.shape); M.append(f'{F[i][:-4]}@{x * 4},{y * 4}({q.max()})')
    tot += len(M)
    if M: print(f'{p:12s}', ' '.join(M[:14]), '…' if len(M) > 14 else '', flush=True)
print('fotogramas señalados:', tot)
