# Corrige la alineación: si una cláusula empieza dentro de un silencio (o justo antes), su inicio pasa al final de ese
# silencio y el fin de la anterior, a su principio. Pasa en los cambios de párrafo, donde la toma deja pausas largas.
import subprocess, json, sys
import numpy as np
take, mp = sys.argv[1], sys.argv[2]
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', take, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.float32); n = 400
e = np.array([20 * np.log10(np.sqrt(np.mean(a[k:k + n] ** 2)) + 1e-9) for k in range(0, len(a) - n + 1, n)])
runs, st = [], None
for k, v in enumerate(list(e < -50) + [False]):
    if v and st is None: st = k
    if not v and st is not None:
        if k - st >= 5: runs.append((st * 0.05, k * 0.05))
        st = None
m = json.load(open(mp))
for i in range(1, len(m)):
    s = m[i]['start']
    for (r0, r1) in runs:
        if r0 - 0.2 <= s < r1 - 0.1:
            print(f"{i}: {s:.2f} -> {r1:.2f}  ({m[i]['text'][:40]})")
            m[i]['start'] = round(r1, 2); m[i - 1]['end'] = round(min(m[i - 1]['end'], r0 + 0.05), 2)
            break
# Inicios de párrafo (y la frase que sigue al título): la toma deja una pausa larga antes y el alineador tiende a
# ponerlos al principio de esa pausa. Se llevan al final del silencio más largo entre 1,6 s antes y 2,5 s después.
starts = [int(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else []
for i in starts:
    s = m[i]['start']
    cand = [(r0, r1) for (r0, r1) in runs if r1 > s - 1.6 and r0 < s + 2.5]
    if not cand: continue
    r0, r1 = max(cand, key=lambda r: r[1] - r[0])
    if abs(r1 - s) > 0.05:
        print(f"párrafo {i}: {s:.2f} -> {r1:.2f}  ({m[i]['text'][:40]})")
        m[i]['start'] = round(r1, 2); m[i - 1]['end'] = round(min(m[i - 1]['end'], r0 + 0.05), 2)
json.dump(m, open(mp, 'w'), ensure_ascii=False, indent=1)
