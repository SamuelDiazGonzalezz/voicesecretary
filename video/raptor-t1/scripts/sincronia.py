# Comprueba que el sonido de cada toma va clavado a su imagen: busca el sonido calculado para la toma dentro de la mezcla y mide el desfase.
# python3 -I scripts/sincronia.py build/coche/usos.json out/tmp/mezcla.wav build/coche
import sys, json, subprocess, numpy as np
usos = json.load(open(sys.argv[1])); SR = 16000
def lee(f, a, d):
    b = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{max(0, a - 1):.4f}', '-i', f, '-vn', '-af', f'atrim=start={min(a, 1):.4f}:duration={d:.4f},highpass=f=250', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], stdout=subprocess.PIPE).stdout
    return np.frombuffer(b, np.float32)
peor = 0
for u in usos:
    d = min(1.6, u['t1'] - u['t0'] - 0.1); m0 = u['t0'] + (u['t1'] - u['t0'] - d) / 2; s0 = m0 - u['t0']
    x = lee(f"{sys.argv[3]}/{u['id']}.wav", s0, d); y = lee(sys.argv[2], m0 - 0.4, d + 0.8); n = len(x)
    if len(y) < n: print(u['id'], 'sin datos'); continue
    F = 1 << int(np.ceil(np.log2(len(y) + n))); c = np.fft.irfft(np.fft.rfft(y, F) * np.conj(np.fft.rfft(x, F)), F)[: len(y) - n + 1]
    q = np.concatenate([[0], np.cumsum(y.astype(np.float64) ** 2)]); e = q[n:] - q[:-n]; c = c / np.sqrt(e * (x ** 2).sum() + 1e-12); k = int(np.argmax(c)); lag = (k / SR - 0.4) * 1000; peor = max(peor, abs(lag) if c[k] > 0.25 else 0)
    print(f"{u['id']:9s} {u['t0']:7.2f}  desfase {lag:+6.1f} ms  parecido {c[k]:.2f}")
print(f'mayor desfase fiable: {peor:.1f} ms')
