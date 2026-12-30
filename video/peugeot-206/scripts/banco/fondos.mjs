// Muestras de color de los tres estudios vacíos, para que los fondos dibujados en 2D casen con los planos 3D: node scripts/banco/fondos.mjs carpeta
import { spawn, execFileSync } from 'node:child_process'; import path from 'node:path'; import '../../src/planos/comun.js'; import { cabecera, cuadro, mm, T as T_, S } from '../../src/motor3.js'; import { camara } from '../../src/curvas.js'; import { estudio } from '../../src/planos/base.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), dir = path.resolve(process.argv[2]); const T = spawn(path.join(root, 'motor/bin/trazador'), [path.join(root, 'build/mallas/'), path.join(root, 'build/'), '3'], { stdio: ['pipe', 'ignore', 'inherit'] }); T.stdin.write(cabecera(root + '/')); const L = [];
for (const [k, t] of [['g', 'grafito'], ['c', 'claro'], ['r', 'rojo']]) { const e = estudio(t, [1.15, 0, 0.6], 2.1, 1.1, {}); e.suelo = null; e.pon('u_esfera', 'gris1', mm(T_(0, 0, -6), S(0.01)), {}); const q = camara(e, [[0, -3.9, -3.9, 1.1, 1.0, 0, 0.62, 28], [1, -3.9, -3.9, 1.1, 1.0, 0, 0.62, 28]], 0, {}); const f = path.join(dir, `fondo_${k}.png`); T.stdin.write(cuadro(q, q, { out: f, w: 480, h: 270, spp: 4, t: 0 })); L.push([k, f]); }
T.stdin.end(); await new Promise((ok) => T.on('close', ok)); console.log(execFileSync('python3', ['-I', '-c', `
import sys; from PIL import Image; import numpy as np
for k,f in [x.split('|') for x in sys.argv[1:]]:
    a=np.asarray(Image.open(f).convert('RGB').resize((480,270)),dtype=float); R=[]
    for j in range(5):
        R.append(' '.join(''.join('%02x'%int(round(v)) for v in a[max(0,min(269,int(j*269/4))-12):min(270,int(j*269/4)+13), max(0,min(479,int(i*479/4))-12):min(480,int(i*479/4)+13)].reshape(-1,3).mean(0)) for i in range(5)))
    print(k,R)
`, ...L.map((x) => x.join('|'))]).toString());
