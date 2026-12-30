# Pinta la carrocería: para cada píxel de las cuatro texturas (izquierda, derecha, planta, frontal+trasera) busca su punto 3D en la piel del coche y le aplica cada hoja de la librea en el plano donde se midió.
# Así una misma pegatina sigue de una cara a otra sin escalones. Alfa: 255 = plata metalizada, 204 = color liso. Uso: python3 scripts/pinta.py [lado|sup|ft …]
import os, sys, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); PLATA = np.array([174, 178, 184], np.float32); ROJO = np.array([207, 15, 25], np.float32)
def s5(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10)
def piel():
    b = np.memmap(os.path.join(R, 'build/mallas/c_piel.msh'), dtype=np.uint8, mode='r'); n = int(np.frombuffer(b[:24].tobytes(), np.int32)[1]); p = np.frombuffer(b[24:24 + 12 * n].tobytes(), np.float32).reshape(-1, 3) * 1000; q = np.frombuffer(b[24 + 12 * n:24 + 24 * n].tobytes(), np.float32).reshape(-1, 3); return p, q
def fondo(P, N, vista, E, g=6.0):  # mapa de profundidad suavizado de una vista (mm)
    k, a, b, d = {'izq': (N[:, 1] < -0.02, P[:, 0], P[:, 2], -P[:, 1]), 'der': (N[:, 1] > 0.02, P[:, 0], P[:, 2], P[:, 1]), 'sup': (N[:, 2] > 0.02, P[:, 0], P[:, 1], P[:, 2]), 'fre': ((N[:, 0] < -0.02) & (P[:, 0] < 1500), P[:, 1], P[:, 2], -P[:, 0]), 'tra': ((N[:, 0] > 0.02) & (P[:, 0] > 1200), P[:, 1], P[:, 2], P[:, 0])}[vista]
    n0 = {'izq': (0, 2, -N[:, 1]), 'der': (0, 2, N[:, 1]), 'sup': (0, 1, N[:, 2]), 'fre': (1, 2, -N[:, 0]), 'tra': (1, 2, N[:, 0])}[vista]; pa, pb = [np.clip(-N[:, q] / np.maximum(n0[2], 0.05), -3, 3)[k] for q in n0[:2]]; a, b, d = a[k], b[k], d[k]; d = d + pa * ((np.floor((a - E[0]) / g) + .5) * g + E[0] - a) + pb * ((np.floor((b - E[2]) / g) + .5) * g + E[2] - b); nx, ny = int((E[1] - E[0]) / g) + 1, int((E[3] - E[2]) / g) + 1; D = np.full((ny, nx), -1e9); np.maximum.at(D, (np.clip(((b - E[2]) / g).astype(int), 0, ny - 1), np.clip(((a - E[0]) / g).astype(int), 0, nx - 1)), d)
    W = (D > -1e8).astype(float); S = np.where(W > 0, D, 0)
    for it in range(26):  # rellena huecos y prolonga hacia fuera del contorno
        Z = np.zeros_like(S); Y = np.zeros_like(S)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1): Z += np.roll(S * W, (dy, dx), (0, 1)); Y += np.roll(W, (dy, dx), (0, 1))
        n = Z / np.maximum(Y, 1); S = np.where(W > 0, S * 0.4 + n * 0.6 if it < 1 else S, n); W = (Y > 0).astype(float)
    return S
def bil(S, E, g, a, b): fx = np.clip((a - E[0]) / g - .5, 0, S.shape[1] - 1.01); fy = np.clip((b - E[2]) / g - .5, 0, S.shape[0] - 1.01); i, j = fx.astype(int), fy.astype(int); u, v = fx - i, fy - j; return S[j, i] * (1 - u) * (1 - v) + S[j, i + 1] * u * (1 - v) + S[j + 1, i] * (1 - u) * v + S[j + 1, i + 1] * u * v
HOJAS = {}
def hoja(n):
    if n not in HOJAS: a = np.asarray(Image.open(os.path.join(R, 'build/hojas', n + '.png')).convert('RGBA')); HOJAS[n] = a
    return HOJAS[n]
def pega(C, n, k, u, v, ok):  # u, v en mm de la hoja; k píxeles por mm
    H = hoja(n); h, w = H.shape[:2]; x, y = u * k - .5, v * k - .5; m = ok & (x > 0) & (y > 0) & (x < w - 1.01) & (y < h - 1.01)
    if not m.any(): return
    x, y = x[m], y[m]; i, j = x.astype(int), y.astype(int); fu, fv = (x - i)[:, None].astype(np.float32), (y - j)[:, None].astype(np.float32); s = 0; al = 0
    for dj, wj in ((0, 1 - fv), (1, fv)):
        for di, wi in ((0, 1 - fu), (1, fu)): t = H[j + dj, i + di].astype(np.float32); pa = wi * wj * t[:, 3:4] / 255; s = s + t[:, :3] * pa; al = al + pa
    c = C[m]; c[:, :3] = c[:, :3] * (1 - al) + s; c[:, 3:] = c[:, 3:] * (1 - al) + 204 * al; C[m] = c
def tinta(C, a, col): a = a[..., None].astype(np.float32); C[..., :3] = C[..., :3] * (1 - a) + col * a; C[..., 3:] = C[..., 3:] * (1 - a) + 204 * a
def dpol(P, x, y):  # distancia con signo a un polígono (negativa dentro)
    P = np.array(P, float); d = np.full(x.shape, 1e18); s = np.ones(x.shape)
    for i in range(len(P)):
        a, b = P[i], P[i - 1]; e = b - a; wx, wy = x - a[0], y - a[1]; t = np.clip((wx * e[0] + wy * e[1]) / (e @ e), 0, 1); d = np.minimum(d, (wx - e[0] * t) ** 2 + (wy - e[1] * t) ** 2); c1, c2, c3 = y >= a[1], y < b[1], e[0] * wy > e[1] * wx; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * np.sqrt(d)
def suave(P, n=8):  # curva que pasa por los puntos (abierta)
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.arange(n) / n: a, b, c, d = Q[i - 1:i + 3]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return o + [P[-1]]
# Rojo del capó en alzado frontal (|y|, z) y orla del faro en alzado lateral (x, z)
CAPO_ALTO = suave([(-40, 722), (0, 722), (100, 721), (200, 722), (280, 721), (350, 716), (430, 706), (480, 696), (530, 685), (580, 678), (630, 678), (680, 690), (720, 704), (760, 711)]); CAPO = CAPO_ALTO + [(800, 700), (800, 420), (452, 420), (447, 584), (395, 587), (300, 592), (200, 595), (0, 598), (-40, 598)]
ORLA = suave([(-700, 668), (-620, 671), (-560, 676), (-510, 683), (-470, 691), (-426, 701), (-381, 708), (-344, 711), (-322, 709), (-313, 701), (-322, 690), (-352, 662), (-381, 640), (-418, 614), (-456, 585), (-485, 563), (-515, 548), (-544, 537), (-580, 525), (-612, 518), (-660, 512)]) + [(-700, 508)]
def contorno(P):  # recorrido de la esquina del paragolpes a 470 mm del suelo: ángulo → longitud
    m = (np.abs(P[:, 2] - 470) < 3) & (P[:, 0] < -380) & (P[:, 1] > 380); a, b = P[m, 0], P[m, 1]; A = np.degrees(np.arctan2(b - 560, -(a + 430))); G = np.arange(-20, 111, 2.); H = [np.hypot(a + 430, b - 560)[np.abs(A - g) < 1.6] for g in G]; v = [len(h) > 0 for h in H]; r = np.interp(G, G[v], [np.median(h) for h in H if len(h)]); g = np.radians(G); x, y = -430 - r * np.cos(g), 560 + r * np.sin(g); s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))]); i0 = np.interp(596, y, s); return G, s - i0
def pinta(A, x, y, z, ESQ, ARCO, mm):  # A = '' tierra, '_a' asfalto
    C = np.empty(x.shape + (4,), np.float32); C[..., :3] = PLATA; C[..., 3] = 255; ay = np.abs(y); der = y > 0
    # capó y orla de los faros
    z1 = (x < 60) & (z > 480) & (z < 760)
    if z1.any(): d = np.full(x.shape, 50.); a, b, c = ay[z1], x[z1], z[z1]; w = s5(620, 712, a); d[z1] = np.maximum(dpol(CAPO, a, c) * (1 - w) + dpol(ORLA, b, c) * w, np.interp(a, [300, 400, 500, 600, 660, 676, 700], [508, 512, 518, 528, 537, 520, 440]) - c); tinta(C, np.clip(0.5 - d / (1.6 * mm), 0, 1), ROJO)
    s = np.interp(z, *ARCO); pega(C, 'capo_total', 3, 400 - y, 208 - s, (x < -200) & (z > 560) & (ay < 420)); pega(C, 'capo_placa' + A, 4, 240 - y, 210 - (x + 325), (x > -420) & (x < -60) & (z > 700))
    # esquinas del paragolpes y frontal
    m = (x < -468) & (z > 380) & (z < 560) & (ay > 500); ang = np.degrees(np.arctan2(ay - 560, -(x + 430))); u = np.interp(ang, *ESQ); pega(C, 'esq_izq', 4, u + 20, 560 - z, m & ~der); pega(C, 'esq_der', 4, 620 - u, 560 - z, m & der); pega(C, 'frente', 3, 900 - y, 800 - z, (x < -500) & (z < 340))
    # techo, costados y portón
    pega(C, 'techo' + A, 3, 280 + y, 510 - (1740 - x), (z > 1290) & (x > 1240) & (x < 1800) & (ay < 300))
    q = (ay > 400) & (x > 200) & (x < 2800); q &= ~((z > 1190) & (x > 1100) & (x < 1740)) | (ay > 470)
    pega(C, 'lado_izq' + A, 2.2, x + 950, 1500 - z, q & ~der); pega(C, 'lado_der' + A, 2.2, 3550 - x, 1500 - z, q & der); pega(C, 'tras', 4, 300 + (y - 6), 159.5 - (z - 767), (x > 2700) & (z > 740) & (ay < 330)); return C
CARAS = {'librea_izq': ('izq', 1.8), 'librea_der': ('der', 1.8), 'librea_sup': ('sup', 1.6), 'librea_fre': ('fre', 2.4), 'librea_tra': ('tra', 2.4)}
def hazla(n):
    A = '_a' if n.endswith('_a') else ''; P, N = piel(); v, k = CARAS[n.removesuffix('_a')]; E = {'izq': (-950, 3550, 0, 1500), 'der': (-950, 3550, 0, 1500), 'sup': (-950, 3550, -1000, 1000), 'fre': (-1000, 1000, 0, 1500), 'tra': (-1000, 1000, 0, 1500)}[v]; S = fondo(P, N, v, E); ESQ = contorno(P)
    F = fondo(P, N, 'fre', (-1000, 1000, 0, 1500)); zz = np.arange(500, 900, 4.); xx = np.mean([-bil(F, (-1000, 1000, 0, 1500), 6., np.full(zz.shape, y0), zz) for y0 in (-260, -160, 160, 260)], 0); s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(zz), np.diff(xx)))]); ARCO = (zz, s - np.interp(596, zz, s))
    w, h = round((E[1] - E[0]) * k), round((E[3] - E[2]) * k); o = np.empty((h, w, 4), np.uint8)
    for r in range(0, h, 240):
        b, a = np.meshgrid((np.arange(r, min(r + 240, h)) + .5) / k, E[0] + (np.arange(w) + .5) / k, indexing='ij'); b = E[2] + b if v == 'sup' else E[3] - b; d = bil(S, E, 6., a, b); x, y, z = {'izq': (a, -d, b), 'der': (a, d, b), 'sup': (a, b, d), 'fre': (-d, a, b), 'tra': (d, a, b)}[v]; o[r:r + 240] = np.clip(pinta(A, x, y, z, ESQ, ARCO, 1 / k) + .5, 0, 255)
    return n, o
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: O = dict(ex.map(hazla, sys.argv[1:] or [*CARAS, 'librea_izq_a', 'librea_der_a', 'librea_sup_a']))
    T = os.path.join(R, 'assets/tex')
    if 'librea_fre' in O and 'librea_tra' in O: O['librea_ft'] = np.vstack([O.pop('librea_fre'), O.pop('librea_tra')])
    for n, o in O.items(): Image.fromarray(o).save(os.path.join(T, n + '.png'), compress_level=3); print(n, o.shape)
