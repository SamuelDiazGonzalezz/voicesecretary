# Cortes exactos del vídeo: diferencia entre fotogramas frente a la mediana de su entorno
import subprocess, numpy as np, sys
f = sys.argv[1]; W, H = 160, 90
p = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
a = np.frombuffer(p, np.uint8).reshape(-1, H, W, 3).astype(np.float32); n = len(a)
d = np.abs(a[1:] - a[:-1]).mean((1, 2, 3)); hist = np.stack([np.concatenate([np.histogram(x[..., c], 24, (0, 256))[0] for c in range(3)]) for x in a]).astype(np.float32); hd = np.abs(hist[1:] - hist[:-1]).sum(1) / (W * H * 3)
out = []
for i in range(n - 1):
    v = np.concatenate([d[max(0, i - 6):i], d[i + 1:i + 7]]); m = np.median(v) + 1.2
    if d[i] / m > 2.4 and (hd[i] > 0.28 or d[i] > 26): out.append(i + 1)
print(n, 'fotogramas'); lum = a.mean((1, 2, 3))
print(' '.join(f'{i}({i/25:.2f})' for i in out)); print('casi negro:', ' '.join(str(i) for i in np.where(lum < 6)[0][:40]))
