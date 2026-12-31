# Cortes exactos del vídeo, leído a 25 imágenes por segundo: diferencia entre fotogramas frente a la mediana de su entorno
import subprocess, numpy as np, sys
f = sys.argv[1]; W, H = 128, 72; T = W * H * 3
p = subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-vf', f'crop=1440:810:240:150,fps=25,scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
ant = hant = None; d = []; hd = []; lum = []; mov = []
while True:
    b = p.stdout.read(T)
    if len(b) < T: break
    x = np.frombuffer(b, np.uint8).reshape(H, W, 3).astype(np.float32); h = np.concatenate([np.histogram(x[..., c], 24, (0, 256))[0] for c in range(3)]).astype(np.float32); lum.append(x.mean())
    if ant is not None: d.append(np.abs(x - ant).mean()); hd.append(np.abs(h - hant).sum() / T)
    ant, hant = x, h
d = np.array(d); hd = np.array(hd); n = len(lum); out = [0]
for i in range(n - 1):
    v = np.concatenate([d[max(0, i - 6):i], d[i + 1:i + 7]]); m = np.median(v) + 1.2
    if d[i] / m > 2.2 and (hd[i] > 0.24 or d[i] > 24): out.append(i + 1)
out.append(n); print(n, 'fotogramas'); print(' '.join(f'{a}+{b - a}' for a, b in zip(out, out[1:])))
