# Busca defectos de movimiento en el vídeo montado: saltos de un solo fotograma, parpadeos y fotogramas repetidos fuera de los cortes.
# node scripts/cortes-lista.mjs cortes.json; python3 -I scripts/saltos.py cortes.json trozo.mp4 segundo-inicial …
import sys, json, subprocess, numpy as np
C = json.load(open(sys.argv[1])); W, H = 320, 180
def lee(f):
    b = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}:flags=area', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE).stdout
    return np.frombuffer(b, np.uint8).reshape(-1, H, W).astype(np.int16)
def cerca(t): return any(a - 0.05 <= t <= b + 0.05 for a, b in C['cortes'])
def tipo(t): return next((c['id'] for c in C['planos'] if c['t0'] <= t < c['t1']), '?')
a = sys.argv[2:]
for f, s in zip(a[0::2], map(float, a[1::2])):
    X = lee(f); d = np.abs(np.diff(X, axis=0)); m = d.mean((1, 2)); n = len(m)
    # parpadeo: el fotograma i se parece menos a sus vecinos que los vecinos entre sí
    v = np.abs(X[2:] - X[:-2]).mean((1, 2)); sal = []; rep = []
    for i in range(1, n):
        t = s + i / 24
        if cerca(t): continue
        if i + 1 < n:
            loc = np.median(m[max(0, i - 6): i + 7]) + 0.15
            if m[i - 1] > 3.2 * loc and m[i - 1] > 1.2: sal.append((t, m[i - 1] / loc, 'salto'))
            if i < len(v) and min(m[i - 1], m[i]) > 1.8 * v[i - 1] + 0.35: sal.append((t, min(m[i - 1], m[i]), 'parpadeo'))
        if m[i - 1] == 0 and 0 < i < n - 1 and (m[max(0, i - 4): i + 4] > 0.3).sum() >= 5: rep.append(t)
    print(f'{f.split("/")[-1]} {n + 1} fotogramas · saltos: ' + (', '.join(f'{t:.2f} {tipo(t)} {k} {q:.1f}' for t, q, k in sal) or 'ninguno') + ' · repetidos: ' + (', '.join(f'{t:.2f} {tipo(t)}' for t in rep) or 'ninguno'))
