// Imagen suelta de una escena: node scripts/prueba3d.mjs modulo.js#funcion salida.jpg [t] [spp] [ancho]
import { spawn } from 'node:child_process';
import path from 'node:path';
import { cabecera, cuadro } from '../src/motor3.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [mod, out, ts = '0', spp = '8', w = '1920'] = process.argv.slice(2); const [f, fn] = mod.split('#'); const M = await import(path.resolve(f));
const p = spawn(path.join(root, 'motor/bin/trazador'), [path.join(root, 'build/mallas/'), path.join(root, 'build/'), '4'], { stdio: ['pipe', 'inherit', 'inherit'] });
const W = Number(w), H = Math.round((W * 9) / 16); p.stdin.write(cabecera(root + '/'));
for (const nom of fn.split(',')) for (const t of ts.split(',')) { const e = M[nom](Number(t)), o = out.replace('%', `${nom}_${t}`); p.stdin.write(cuadro(e, e, { out: path.resolve(o), w: W, h: H, spp: Number(spp) })); }
p.on('close', (c, s) => { if (c || s) console.log('trazador:', c, s); }); p.stdin.end(); await new Promise((r) => p.on('close', r));
