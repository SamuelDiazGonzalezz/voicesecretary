#!/usr/bin/env python3
# Mezcla del tráiler: voz del cliente (ya procesada para el documental), sonido real del S4 y música, a -14 LUFS.
# Los tramos se colocan por muestras: con adelay + amix, ffmpeg los adelantaba 0,27 s respecto a la imagen.
# Uso: python3 trailer/mix.py → trailer/mix.wav
import json, os, re, subprocess
import numpy as np
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SR = 48000
T = json.loads(subprocess.run(['node', '-e', "Promise.all([import('./trailer/timeline.js'),import('./src/timeline.js')]).then(([a,b])=>console.log(JSON.stringify({vo:a.VO.map(c=>[b.V(c.i),b.E(c.i),c.start]),cuts:a.CUTS,end:a.END,d:a.DURATION})))"], capture_output=True, text=True, check=True).stdout)
D, C, E = T['d'], T['cuts'], T['end']
N = int(D * SR); tt = np.arange(N) / SR
db = lambda x: 10 ** (x / 20)

def read(f, a=0, d=None):
    cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{a:.5f}'] + (['-t', f'{d:.5f}'] if d else []) + ['-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, '<f4').astype(float).reshape(-1, 2)

def place(bus, x, t, fi, fo, g=1.0):
    n = len(x); u = np.arange(n) / SR
    x = x * (np.clip(u / fi, 0, 1) * np.clip((n / SR - u) / fo, 0, 1))[:, None] * g
    i = round(t * SR); m = min(n, N - i); bus[i:i + m] += x[:m]

vo, car = np.zeros((N, 2)), np.zeros((N, 2))
for a, b, t in T['vo']:
    pre = min(0.08, t); place(vo, read('out/tmp/vo.wav', a - pre, b - a + pre + 0.25), t - pre, 0.03, 0.12)
clip = lambda s, a, b, *k: place(car, read(f'build/clip/{s}.wav', a, b - a), *k)
clip('onboard', 1.0, 3.9, 0, 0.04, 0.7, db(-13))                                                   # motor desde dentro
clip('onboard', 3.0, 3.0 + C['launch'] - C['turbo'] + 0.3, C['turbo'], 1.0, 0.5, db(-15))           # sube con el turbo
clip('aldea', 2.2, 5.2, E - 1.75, 0.35, 1.1, db(-12))                                              # la pasada: pico en el corte final
mus = read('trailer/music.wav')[:N]; mus = np.pad(mus, ((0, N - len(mus)), (0, 0)))

# La voz aparta un poco la música y el coche (seguidor de envolvente con ataque y caída suaves).
e = np.abs(vo).max(1); step = 480; env = np.array([e[i:i + step].max() for i in range(0, N, step)]); s = np.zeros_like(env); y = 0
for i, v in enumerate(env): y += (min(1, v / 0.12) - y) * (0.4 if min(1, v / 0.12) > y else 0.05); s[i] = y
duck = np.interp(np.arange(N), np.arange(len(s)) * step, s)
end = np.clip((tt - E + 0.1) / 0.1, 0, 1)                      # en la imagen final la música pasa a primer plano
out = vo + mus * (db(-9 - 5 * duck + 6 * end))[:, None] + car * db(-3.5 * duck)[:, None]
out *= np.clip((D - 0.05 - tt) / 0.6, 0, 1)[:, None]
pre = 'trailer/_pre.wav'
subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', pre], input=out.astype('<f4').tobytes(), check=True)
def lufs(af=''):
    o = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', pre, '-af', af + 'ebur128=framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', o)[-1])
lim = lambda g: f'volume={g:.2f}dB,aresample=192000,alimiter=limit=0.82:attack=2:release=60:level=false:latency=1,aresample=48000,'
g = 0.0
for _ in range(4): g += -14 - lufs(lim(g))
subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', pre, '-af', lim(g)[:-1], '-c:a', 'pcm_s24le', 'trailer/mix.wav'], check=True)
os.remove(pre); print(f'ganancia {g:.1f} dB')
