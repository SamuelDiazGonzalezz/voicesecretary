"""Aristas vivas: en los cantos donde el mallador promedia dos planos separa los vértices por cara, para que el sombreado no deje dientes de sierra.
Uso: python3 -I scripts/aristas.py build/mallas c_casco c_parF …   (después de generar los paneles y de aletines.py; repetirlo no cambia nada)"""
import sys, numpy as np
D = sys.argv[1]; LIM, GRUPO = np.cos(np.radians(24)), np.cos(np.radians(42))
for nom in sys.argv[2:]:
    f = f'{D}/{nom}.msh'; d = open(f, 'rb').read(); h = np.frombuffer(d[:24], '<i4').copy(); nv, nt = int(h[1]), int(h[2]); o = 24
    p = np.frombuffer(d, '<f4', nv * 3, o).reshape(-1, 3); o += nv * 12; n = np.frombuffer(d, '<f4', nv * 3, o).reshape(-1, 3).copy(); o += nv * 12; ex = []
    if h[3]: ex.append(np.frombuffer(d, '<f4', nv * 2, o).reshape(-1, 2)); o += nv * 8
    if h[4]: ex.append(np.frombuffer(d, '<f4', nv, o).reshape(-1, 1)); o += nv * 4
    i = np.frombuffer(d, '<i4', nt * 3, o).reshape(-1, 3).copy(); a, b, c = p[i[:, 0]].astype(float), p[i[:, 1]].astype(float), p[i[:, 2]].astype(float); fn = np.cross(b - a, c - a); ar = np.linalg.norm(fn, axis=1); fn /= np.maximum(ar, 1e-15)[:, None]
    v = i.reshape(-1); F = np.repeat(np.arange(nt), 3); ok = ar[F] > 1e-10; dd = (n[v] * fn[F]).sum(1); viva = np.zeros(nv, bool); viva[v[ok & (dd < LIM)]] = True
    k = np.flatnonzero(viva[v]); k = k[np.argsort(v[k], kind='stable')]; cor = np.flatnonzero(np.r_[True, np.diff(v[k]) > 0]); fin = np.r_[cor[1:], len(k)]; nn, orig, nuevo = [], [], i.reshape(-1).copy(); base = nv
    for s, e in zip(cor, fin):
        q = k[s:e]; g = fn[F[q]]; w = np.sqrt(ar[F[q]]); m = (g @ g.T > GRUPO) * w[None, :]; r = m @ g; r /= np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-12); u, inv = np.unique(np.round(r * 24).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1)
        for j in range(len(u)): nn.append(r[inv == j].mean(0)); orig.append(v[q[0]])
        nuevo[q] = base + inv; base += len(u)
    if not nn: print(nom, 'sin cambios'); continue
    nn = np.array(nn); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12); orig = np.array(orig); P, N = np.vstack([p, p[orig]]), np.vstack([n, nn]); ex = [np.vstack([x, x[orig]]) for x in ex]
    us, inv = np.unique(nuevo, return_inverse=True); h[1] = len(us)
    with open(f, 'wb') as s: s.write(h.tobytes()); s.write(P[us].astype('<f4').tobytes()); s.write(N[us].astype('<f4').tobytes()); [s.write(x[us].astype('<f4').tobytes()) for x in ex]; s.write(inv.reshape(-1, 3).astype('<i4').tobytes())
    print(nom, nv, '→', len(us), 'vértices;', int(viva.sum()), 'en arista')
