// miniatura.mjs carpeta [prueba] : el Polo despiezado sobre fondo oscuro, con sitio a la izquierda para el texto de la miniatura. Con «prueba» saca varias cámaras en pequeño.
import path from 'node:path'; import fs from 'node:fs'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { cabecera, cuadro } from '../src/motor3.js'; import { estudio } from '../src/planos/base.js'; import { camara, pe, cur } from '../src/curvas.js'; import { todo } from '../src/conjunto.js'; import { despiece } from '../src/planos/p1.js'; import '../src/planos/index.js'; // index: da de alta todos los materiales
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const [dir, modo] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const escena = (cam, abre) => { const e = estudio('grafito', [1.1, 0, 1.0], 3.0, 1.18, { pos: { ao: 0.9, bloom: 0.06 } }); todo(e, { sinSusp: ['latig'], off: despiece(() => abre), mot: -40, rueda: 12, sinCuerpo: [] }); return camara(e, [[0, ...cam], [1, ...cam]], 0, { v0: 0, v1: 0 }); };
const CAM = { a: [[-6.6, -5.2, 2.5, -0.10, 1.15, 1.22, 31], 0.92], b: [[-5.2, -6.6, 2.5, -0.30, 0.75, 1.22, 31], 0.92], c: [[-7.4, -4.0, 2.1, 0.10, 1.35, 1.16, 30], 0.88] };
const T = spawn(root + '/motor/bin/trazador', [root + '/build/mallas/', root + '/build/', '4'], { stdio: ['pipe', 'pipe', 'inherit'] }); T.stdout.on('data', () => {}); T.stdin.write(cabecera(root + '/'));
for (const id of modo === 'prueba' ? Object.keys(CAM) : [modo ?? 'a']) { const e = escena(...CAM[id]), p = modo === 'prueba'; T.stdin.write(cuadro(e, e, { out: path.resolve(dir, `mini-${id}.jpg`), w: p ? 960 : 1920, h: p ? 540 : 1080, spp: p ? 2 : 8, frame: 0, t: 0 })); }
T.stdin.end(); T.on('close', (c) => process.exit(c ?? 1));
