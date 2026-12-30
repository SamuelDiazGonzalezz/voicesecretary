// Prueba rápida de planos: node scripts/prev.mjs salida.jpg plano[,plano…] [--n 4] [--ancho 640] [--spp 1] [--u t1,t2…]  → una hoja con varios instantes de cada plano
import { spawn, execFileSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { cabecera, cuadro } from '../src/motor3.js'; import { PLANOS, medio } from '../src/planos/base.js'; import '../src/planos/index.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), a = process.argv.slice(2), op = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a.splice(i, 2)[1] : d; }; const n = +op('--n', 4), w = +op('--ancho', 640), spp = +op('--spp', 1), us = op('--u', null), h = Math.round((w * 9) / 16), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prev-'));
const p = spawn(path.join(root, 'motor/bin/trazador'), [path.join(root, 'build/mallas/'), path.join(root, 'build/'), '4'], { stdio: ['pipe', 'ignore', 'inherit'] }); p.stdin.write(cabecera(root + '/')); const F = [];
for (const id of a[1].split(',')) { const q = PLANOS.find((r) => r.id === id); if (!q) { console.error('no existe ' + id); continue; } const L = us ? us.split(',').map(Number) : Array.from({ length: n }, (_, i) => (q.dur * (i + 0.12)) / (n - 0.76)); for (const u of L) { const f = path.join(dir, `${F.length}.png`), c = q.funde ? (q.funde(u) > 0.5 ? 1 : 0) : undefined; const e = q.tres(u, q.dur, q.funde && medio(q.funde(u)) ? c : undefined); p.stdin.write(cuadro(e, e, { out: f, w, h, spp, t: u })); F.push([f, `${id} ${u.toFixed(1)}`]); } }
p.stdin.end(); await new Promise((r) => p.on('close', r)); const col = us ? Math.min(4, us.split(',').length) : n;
execFileSync('python3', ['-I', '-c', `
import sys; from PIL import Image, ImageDraw
w,h,c=int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); L=[x.split('|') for x in sys.argv[5:]]; W=Image.new('RGB',(w*c,h*((len(L)+c-1)//c)))
for i,(f,t) in enumerate(L):
    im=Image.open(f).convert('RGB'); ImageDraw.Draw(im).text((8,6),t,fill=(255,60,60)); W.paste(im,((i%c)*w,(i//c)*h))
W.save(sys.argv[1],quality=87)`, path.resolve(a[0]), String(w), String(h), String(col), ...F.map((q) => q.join('|'))]); fs.rmSync(dir, { recursive: true });
