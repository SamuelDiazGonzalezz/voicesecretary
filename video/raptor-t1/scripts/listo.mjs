// ¿Están ya calculados todos los fotogramas, de 3D y de vídeo real, que pide un tramo del montaje? node scripts/listo.mjs desde hasta → código 0 si están; si no, dice cuáles faltan
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const { cuadros3D, cuadrosV } = await import('../src/montaje.js'), { FPS } = await import('../src/linea.js'); const [a, b] = process.argv.slice(2).map(Number); const F = new Map();
for (let f = Math.round(a * FPS); f < Math.round(b * FPS); f++) for (const [L, d] of [[cuadros3D, '3d'], [cuadrosV, 'clip']]) for (const [id, i] of L(f / FPS)) if (!fs.existsSync(`build/${d}/${id}/${String(i).padStart(4, '0')}.jpg`)) F.set(id, (F.get(id) ?? 0) + 1);
if (F.size) { console.log([...F].map(([k, n]) => `${k}:${n}`).join(' ')); process.exit(1); }
