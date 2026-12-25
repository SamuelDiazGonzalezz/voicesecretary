# Rectifica la banda publicitaria del neumático a partir de la foto de referencia: ajusta la cámara para que sus dos bordes salgan circulares y la estira en una tira plana.
import sys, numpy as np  # python3 -I scripts/michelin.py assets/img/neumatico-michelin.jpg assets/tex/michelin.png
from PIL import Image
f, out, prev = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else None)
im = np.asarray(Image.open(f).convert('RGB')).astype(np.float64); H, W, _ = im.shape
def bil(x, y):
    x = np.clip(x, 0, W - 1.001); y = np.clip(y, 0, H - 1.001); i = x.astype(int); j = y.astype(int); a = (x - i)[..., None]; b = (y - j)[..., None]
    return (im[j, i] * (1 - a) + im[j, i + 1] * a) * (1 - b) + (im[j + 1, i] * (1 - a) + im[j + 1, i + 1] * a) * b
# plano del flanco → imagen: centro, escala, giro (yaw), cabeceo y perspectiva
def proy(q, X, Y):
    cx, cy, s, yaw, pit, k = q; cyw, syw, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pit), np.sin(pit); x = X * cyw; z = X * syw; y = Y * cp - z * sp; z = Y * sp + z * cp; w = 1 + z * k; return cx + s * x / w, cy - s * y / w
def bordes(q, r0, r1, n=150):
    A = np.linspace(np.radians(30), np.radians(148), n); R = np.linspace(r0, r1, 900); AA, RR = np.meshgrid(A, R, indexing='ij'); x, y = proy(q, RR * np.cos(AA), RR * np.sin(AA)); c = bil(x, y); mx = c.max(-1); mn = c.min(-1); sat = (mx - mn) / np.maximum(mx, 1); deco = (sat > 0.30) & (mx > 110) | (mn > 200)
    I, O = [], []
    for i in range(n):
        d = deco[i]; med = int(len(R) * 0.55); a = med
        while a > 0 and d[max(0, a - 18):a + 1].any(): a -= 1
        b = med
        while b < len(R) - 1 and d[b:b + 18].any(): b += 1
        I.append((x[i, a], y[i, a])); O.append((x[i, b], y[i, b]))
    return np.array(I), np.array(O)
def inv(q, P):
    # imagen → plano por Newton
    X = (P[:, 0] - q[0]) / q[2] / np.cos(q[3]); Y = -(P[:, 1] - q[1]) / q[2]
    for _ in range(12):
        e = 1e-5; u, v = proy(q, X, Y); ux, vx = proy(q, X + e, Y); uy, vy = proy(q, X, Y + e); a, b, c, d = (ux - u) / e, (uy - u) / e, (vx - v) / e, (vy - v) / e; D = a * d - b * c; ru, rv = P[:, 0] - u, P[:, 1] - v; X = X + (d * ru - b * rv) / D; Y = Y + (a * rv - c * ru) / D
    return X, Y
def coste(q, I, O):
    a = np.hypot(*inv(q, I)); b = np.hypot(*inv(q, O)); da = np.abs(a - np.median(a)); db = np.abs(b - np.median(b)); return np.minimum(da, 0.02).mean() + np.minimum(db, 0.02).mean() + 5 * abs(np.median(b) - 1)
def simplex(fn, x0, esc, it=1400):
    n = len(x0); S = [np.array(x0, float)] + [np.array(x0, float) + np.eye(n)[i] * esc[i] for i in range(n)]; F = [fn(s) for s in S]
    for _ in range(it):
        o = np.argsort(F); S = [S[i] for i in o]; F = [F[i] for i in o]; c = np.mean(S[:-1], 0); r = c + (c - S[-1]); fr = fn(r)
        if fr < F[0]:
            e = c + 2 * (c - S[-1]); fe = fn(e); S[-1], F[-1] = (e, fe) if fe < fr else (r, fr)
        elif fr < F[-2]: S[-1], F[-1] = r, fr
        else:
            k = c + 0.5 * (S[-1] - c); fk = fn(k)
            if fk < F[-1]: S[-1], F[-1] = k, fk
            else: S = [S[0]] + [S[0] + 0.5 * (s - S[0]) for s in S[1:]]; F = [F[0]] + [fn(s) for s in S[1:]]
    return S[0], F[0]
q = np.array([1163.0, 1015.0, 770.0, 0.65, 0.0, 0.05])
for v in range(4):
    I, O = bordes(q, 0.70, 1.12); q, c = simplex(lambda p: coste(p, I, O), q, [12, 12, 20, 0.05, 0.05, 0.05]); a = np.hypot(*inv(q, I)); b = np.hypot(*inv(q, O)); print(v, np.round(q, 4), 'coste', round(c, 5), 'radios', round(float(np.median(a)), 4), round(float(np.median(b)), 4), 'desv', round(float(np.std(np.clip(a - np.median(a), -.02, .02))), 5), round(float(np.std(np.clip(b - np.median(b), -.02, .02))), 5))
r0 = float(np.median(a))
# tira de 140° centrada arriba, con un margen radial del 1,2 %
G, m = 70, 0.012; TW, TH = 3760, 396; u = np.linspace(np.radians(90 + G), np.radians(90 - G), TW); r = np.linspace(1 + m, r0 - m, TH); AA, RR = np.meshgrid(u, r); x, y = proy(q, RR * np.cos(AA), RR * np.sin(AA)); T = np.clip(bil(x, y), 0, 255)
# tintas planas: cada píxel se reparte entre las cuatro del original, con el canto suavizado
PAL = np.array([[0, 104, 201], [240, 240, 238], [240, 233, 20], [30, 30, 32]], float); SAL = np.array([[0, 92, 188], [236, 236, 234], [246, 226, 18], [20, 20, 22]], float)
d = ((T[..., None, :] - PAL) ** 2).sum(-1); w = np.exp(-(d - d.min(-1, keepdims=True)) / 2600); w /= w.sum(-1, keepdims=True); C = (w[..., None] * SAL).sum(-2)
# fuera de la banda: todo lo gris o negro que se alcanza desde el borde de la tira
mx, mn = T.max(-1), T.min(-1); tinta = ((mx - mn) / np.maximum(mx, 1) > 0.40) & (mx > 105) | (mn > 196); fu = np.zeros((TH, TW), bool); fu[0] = fu[-1] = True; fu[:, 0] = fu[:, -1] = True; fu &= ~tinta
for _ in range(4000):
    n = fu.copy(); n[1:] |= fu[:-1]; n[:-1] |= fu[1:]; n[:, 1:] |= fu[:, :-1]; n[:, :-1] |= fu[:, 1:]; n &= ~tinta
    if (n == fu).all(): break
    fu = n
a = 1.0 - fu.astype(float)
for _ in range(2): a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
a[0] = a[-1] = 0; a[:, 0] = a[:, -1] = 0; C[fu] = C[fu] * 0 + 20
Image.fromarray(np.dstack([np.clip(C, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8), 'RGBA').save(out); print('tira', TW, TH, 'radio interior', round(r0, 4))
