// Elige el próximo plano 3D sin terminar y lo reserva para un proceso, para que dos colas repartan el trabajo sin pisarse.
// node scripts/siguiente.mjs <pid> [atras]   →  nombre del plano, o nada si no queda ninguno. Orden preferente en build/orden.txt
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..')); const [pid, modo] = process.argv.slice(2);
const { PLANOS, nFot } = await import('../src/planos/index.js'); const pref = fs.existsSync('build/orden.txt') ? fs.readFileSync('build/orden.txt', 'utf8').split(/\s+/).filter(Boolean) : [];
const lista = PLANOS.filter((p) => p.tres).map((p, i) => ({ id: p.id, n: nFot(p), i, o: pref.indexOf(p.id) })).sort((a, b) => (a.o < 0 ? 1e6 : a.o) - (b.o < 0 ? 1e6 : b.o) || a.i - b.i); if (modo === 'atras') lista.reverse();
fs.mkdirSync('build/reserva', { recursive: true }); const vivo = (p) => fs.existsSync(`/proc/${p}`);
for (const { id, n } of lista) { const d = `build/3d/${id}`, h = fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /^\d+\.jpg$/.test(f)).length : 0; if (h >= n) continue; const r = `build/reserva/${id}`; try { fs.writeFileSync(r, pid, { flag: 'wx' }); } catch { if (vivo(fs.readFileSync(r, 'utf8').trim())) continue; fs.writeFileSync(r, pid); } console.log(id); break; }
