# Corrige las normales de vértice que contradicen a la superficie (chapa fina: el gradiente del campo salta a la otra cara y deja puntos claros).
# uso: python3 -I scripts/normales.py build/mallas [--ver] [malla …]
import sys, os, glob, numpy as np
D = sys.argv[1]; ver = '--ver' in sys.argv; L = [a for a in sys.argv[2:] if a[0] != '-'] or sorted(os.path.basename(f)[:-4] for f in glob.glob(D + '/*.msh'))
for m in L:
    f = f'{D}/{m}.msh'; q = bytearray(open(f, 'rb').read()); h = np.frombuffer(bytes(q[:24]), '<i4'); nv, nt = int(h[1]), int(h[2])
    if nv < 3 or nt < 1: continue
    o = 24 + nv * 24 + (nv * 8 if h[3] else 0) + (nv * 4 if h[4] else 0); v = np.frombuffer(bytes(q[24:24 + nv * 12]), '<f4').reshape(-1, 3).astype(np.float64); n = np.frombuffer(bytes(q[24 + nv * 12:24 + nv * 24]), '<f4').reshape(-1, 3).astype(np.float64); t = np.frombuffer(bytes(q[o:o + nt * 12]), '<i4').reshape(-1, 3)
    c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); s = np.zeros((nv, 3))
    for k in range(3):
        for j in range(3): s[:, k] += np.bincount(t[:, j], c[:, k], nv)
    l = np.linalg.norm(s, axis=1); g = s / np.maximum(l, 1e-30)[:, None]; d = (g * n).sum(1); sg = 1.0 if np.median(d[l > 0]) > 0 else -1.0; mal = (l > 1e-30) & (d * sg < 0.35); k = int(mal.sum())
    if k: print(f'{m:16s} {k:7d} de {nv:8d}  {100 * k / nv:.3f} %')
    if k and not ver: n[mal] = g[mal] * sg; q[24 + nv * 12:24 + nv * 24] = n.astype('<f4').tobytes(); open(f + '.tmp', 'wb').write(q); os.replace(f + '.tmp', f)
