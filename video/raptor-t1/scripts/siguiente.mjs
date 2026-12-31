// Elige el próximo plano 3D sin terminar y lo reserva para un proceso, para que dos colas repartan el trabajo sin pisarse.
// node scripts/siguiente.mjs <pid> [atras]   →  nombre del plano, o nada si no queda ninguno. Si existe build/orden.txt solo reparte los planos ya revisados que figuran ahí, en ese orden
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..')); const [pid, modo] = process.argv.slice(2);
const { PLANOS, nFot } = await import('../src/planos/index.js'); const pref = fs.existsSync('build/orden.txt') ? fs.readFileSync('build/orden.txt', 'utf8').split(/\s+/).filter(Boolean) : [];
const lista = PLANOS.filter((p) => p.tres && (!pref.length || pref.includes(p.id))).map((p, i) => ({ id: p.id, n: nFot(p), i, o: pref.indexOf(p.id) })).sort((a, b) => (a.o < 0 ? 1e6 : a.o) - (b.o < 0 ? 1e6 : b.o) || a.i - b.i); if (modo === 'atras') lista.reverse();
fs.mkdirSync('build/reserva', { recursive: true }); const vivo = (p) => fs.existsSync(`/proc/${p}`);
// Memoria: lo que ya está calculándose más el plano nuevo tiene que caber en 13,3 GB
const MEM = fs.existsSync('build/memoria.json') ? JSON.parse(fs.readFileSync('build/memoria.json', 'utf8')) : {}; let usada = 0; for (const f of fs.readdirSync('build/reserva')) if (vivo(fs.readFileSync('build/reserva/' + f, 'utf8').trim())) usada += MEM[f] ?? 2;
for (const { id, n } of lista) { const d = `build/3d/${id}`, h = fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /^\d+\.jpg$/.test(f)).length : 0; if (h >= n) continue; if (usada + (MEM[id] ?? 2) > 13.3) continue; const r = `build/reserva/${id}`; try { fs.writeFileSync(r, pid, { flag: 'wx' }); } catch { if (vivo(fs.readFileSync(r, 'utf8').trim())) continue; fs.writeFileSync(r, pid); } console.log(id); break; }
