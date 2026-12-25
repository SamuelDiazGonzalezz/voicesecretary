# Busca huecos en las mallas: cadenas de aristas con una sola cara que no están en el borde de la caja de la pieza.
# uso: python3 -I scripts/agujeros.py build/mallas [malla …]
import sys, os, glob, numpy as np
D = sys.argv[1]; L = sys.argv[2:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(D + '/*.msh'))
for m in L:
    q = np.memmap(f'{D}/{m}.msh', mode='r'); h = np.frombuffer(q[:24].tobytes(), '<i4'); nv, nt = int(h[1]), int(h[2])
    if nt < 200: continue
    v = np.frombuffer(q[24:24 + nv * 12].tobytes(), '<f4').reshape(-1, 3).astype(float) * 1000; o = 24 + nv * 24 + (nv * 8 if h[3] else 0) + (nv * 4 if h[4] else 0); t = np.frombuffer(q[o:o + nt * 12].tobytes(), '<i4').reshape(-1, 3)
    # suelda vértices iguales (aristas vivas separadas) antes de contar
    k = np.round(v * 200).astype(np.int64); k -= k.min(0); r = k.max(0) + 1; key = (k[:, 0] * r[1] + k[:, 1]) * r[2] + k[:, 2]; _, w = np.unique(key, return_inverse=True); t = w.reshape(-1)[t]; n = int(w.max()) + 1; pos = np.zeros((n, 3)); pos[w.reshape(-1)] = v
    t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); s = np.where(e[:, 0] < e[:, 1], 1, -1); e = np.sort(e, axis=1); key = e[:, 0].astype(np.int64) * n + e[:, 1]; u, inv = np.unique(key, return_inverse=True); c = np.bincount(inv.reshape(-1), s); b = u[np.abs(c) == 1]
    if not len(b): continue
    a, z = (b // n).astype(int), (b % n).astype(int); lo, hi = pos.min(0), pos.max(0); borde = ((np.abs(pos[a] - lo) < 0.02) & (np.abs(pos[z] - lo) < 0.02)).any(1) | ((np.abs(pos[a] - hi) < 0.02) & (np.abs(pos[z] - hi) < 0.02)).any(1); a, z = a[~borde], z[~borde]
    if not len(a): continue
    # componentes conexas de aristas sueltas
    ids, ab = np.unique(np.r_[a, z], return_inverse=True); ab = ab.reshape(-1); A, Z = ab[:len(a)], ab[len(a):]; lab = np.arange(len(ids))
    while True:
        m2 = np.minimum(lab[A], lab[Z]); nl = lab.copy(); np.minimum.at(nl, A, m2); np.minimum.at(nl, Z, m2); nl = nl[nl]
        if (nl == lab).all(): break
        lab = nl
    p = pos[ids]; out = []
    for g in np.unique(lab):
        x = p[lab == g]; d = x.max(0) - x.min(0); out.append((float(np.linalg.norm(d)), x.mean(0).round(0).astype(int).tolist(), int((lab == g).sum())))
    out.sort(reverse=True); big = [x for x in out if x[0] > 2.0]
    if big: print(f'{m:16s} {len(big):4d} huecos > 2 mm · mayores (mm, centro, vértices):', '; '.join(f'{d:.1f} {c} {k}' for d, c, k in big[:4]), flush=True)
