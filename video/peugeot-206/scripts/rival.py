# Une los paneles de la carrocería de cuatro puertas de ../impreza-wrc (código propio, ya generada allí) en una sola malla de arcilla sin marca: la berlina larga con la que se compara el 206.
import sys, numpy as np
org, dst = sys.argv[1], sys.argv[2]
def lee(n):
    b = open(f'{org}/{n}.msh', 'rb').read(); h = np.frombuffer(b, np.int32, 6); o = 24; nv, nt = int(h[1]), int(h[2]); p = np.frombuffer(b, np.float32, nv * 3, o); o += nv * 12; n_ = np.frombuffer(b, np.float32, nv * 3, o); o += nv * 12; o += nv * 8 if h[3] else 0; o += nv * 4 if h[4] else 0; return p, n_, np.frombuffer(b, np.int32, nt * 3, o)
def une(L, sal):
    P, N, I, b = [], [], [], 0
    for n in L: p, q, i = lee(n); P.append(p); N.append(q); I.append(i + b); b += len(p) // 3
    P, N, I = map(np.concatenate, (P, N, I))
    with open(f'{dst}/{sal}.msh', 'wb') as f: f.write(np.array([0x314D4C31, len(P) // 3, len(I) // 3, 0, 0, 0], np.int32).tobytes()); f.write(P.tobytes()); f.write(N.tobytes()); f.write(I.astype(np.int32).tobytes())
    q = P.reshape(-1, 3); print(sal, len(q), q.min(0).round(3).tolist(), q.max(0).round(3).tolist())
une(['c_casco', 'c_cascoA', 'c_cascoF', 'c_capo', 'c_malet', 'c_parF', 'c_parT', 'c_puertaI', 'c_puertaD', 'c_tapaAnt', 'c_pasos', 'c_espejosI', 'c_espejosD'], 'r_rival'); une(['c_lunaDel', 'c_luneta', 'c_lunaCI', 'c_lunaCD', 'c_lunaPI', 'c_lunaPD', 'c_malla'], 'r_rivalL')
