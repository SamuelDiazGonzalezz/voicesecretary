"""Separa los aletines ensanchados del casco: c_casco → c_aletI, c_aletD y c_cascoS (uso: python3 -I scripts/aletines.py build/mallas)."""
import sys, numpy as np
D = sys.argv[1]
def lee(f):
    d = open(f, 'rb').read(); h = np.frombuffer(d[:24], '<i4'); nv, nt = int(h[1]), int(h[2]); o = 24
    p = np.frombuffer(d, '<f4', nv * 3, o).reshape(-1, 3); o += nv * 12; n = np.frombuffer(d, '<f4', nv * 3, o).reshape(-1, 3); o += nv * 12
    uv = val = None
    if h[3]: uv = np.frombuffer(d, '<f4', nv * 2, o).reshape(-1, 2); o += nv * 8
    if h[4]: val = np.frombuffer(d, '<f4', nv, o).reshape(-1, 1); o += nv * 4
    return p, n, uv, val, np.frombuffer(d, '<i4', nt * 3, o).reshape(-1, 3)
def guarda(f, p, n, val, i):
    u, inv = np.unique(i, return_inverse=True); i = inv.reshape(-1, 3).astype('<i4'); h = np.array([0x314D4C31, len(u), len(i), 0, int(val is not None), 0], '<i4')
    with open(f, 'wb') as o:
        o.write(h.tobytes()); o.write(p[u].astype('<f4').tobytes()); o.write(n[u].astype('<f4').tobytes())
        if val is not None: o.write(val[u].astype('<f4').tobytes())
        o.write(i.tobytes())
def corta(p, n, val, i, f):  # conserva f > 0
    q = np.hstack([p, n] + ([val] if val is not None else [])); s = f[i] > 0; c = s.sum(1); fuera = [i[c == 3]]; ext = []; nb = len(q)
    for k in (1, 2):
        t = i[c == k]; st = s[c == k]; solo = np.argmax(st if k == 1 else ~st, 1); r = np.arange(len(t)); a, b, d = t[r, solo], t[r, (solo + 1) % 3], t[r, (solo + 2) % 3]
        def cr(u, v): w = (f[u] / (f[u] - f[v]))[:, None]; return q[u] * (1 - w) + q[v] * w
        e1, e2 = cr(a, b), cr(a, d); i1 = nb + sum(map(len, ext)) + np.arange(len(t)); ext.append(e1); i2 = nb + sum(map(len, ext)) + np.arange(len(t)); ext.append(e2)
        if k == 1: fuera.append(np.stack([a, i1, i2], 1))
        else: fuera += [np.stack([i1, b, d], 1), np.stack([i1, d, i2], 1)]
    q = np.vstack([q] + ext); i = np.vstack(fuera); nn = q[:, 3:6]; nn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); return q[:, :3], nn, (q[:, 6:7] if val is not None else None), i
p, n, uv, val, i = lee(f'{D}/c_casco.msh'); x, y, z = p.T; k = np.clip((x - 0.9) / 0.7, 0, 1); y0 = 0.795 * (1 - k) + 0.838 * k
f = np.minimum(np.abs(y) - y0, 0.835 - z - 0.02 * k); f = np.where(f == 0, 1e-7, f)
for nom, g in (('c_aletI', np.minimum(f, -y)), ('c_aletD', np.minimum(f, y)), ('c_cascoS', -f)):
    r = corta(p, n, val, i, g); guarda(f'{D}/{nom}.msh', *r); print(nom, len(r[3]), 'triángulos')
