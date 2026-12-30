// Cambios de golpe en los planos 3D, sin renderizar: node scripts/golpes.mjs [plano …]
// Avisa de piezas que en un solo fotograma saltan de sitio, aparecen o desaparecen a la vista, o cambian de material, color u opacidad.
import fs from 'node:fs'; import path from 'node:path'; import { PLANOS, nFot } from '../src/planos/index.js'; import { baseCam, parejas } from '../src/motor3.js'; import { FPS } from '../src/linea.js';
const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), pide = process.argv.slice(2), cajas = {};
const ap = (M, p) => [0, 4, 8].map((k) => M[k] * p[0] + M[k + 1] * p[1] + M[k + 2] * p[2] + M[k + 3]);
const ESQ = Array.from({ length: 8 }, (_, i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1]);
function caja(n) { // las ocho esquinas de la malla
  if (n in cajas) return cajas[n]; let b; try { b = fs.readFileSync(`${raiz}/build/mallas/${n}.msh`); } catch { return (cajas[n] = null); }
  const nv = b.readInt32LE(4), P = new Float32Array(b.buffer.slice(b.byteOffset + 24, b.byteOffset + 24 + nv * 12)), l = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let i = 0; i < P.length; i++) { l[0][i % 3] = Math.min(l[0][i % 3], P[i]); l[1][i % 3] = Math.max(l[1][i % 3], P[i]); }
  return (cajas[n] = ESQ.map((q) => q.map((s, k) => l[s][k])));
}
function vista(e) { const b = baseCam(e.cam), k = 540 / Math.tan((e.cam.fov / 2) * Math.PI / 180); return (p) => { const v = p.map((x, i) => x - b.p[i]), d = (a) => v[0] * a[0] + v[1] * a[1] + v[2] * a[2], z = d(b.f); return z < 0.05 ? null : [960 + (d(b.r) / z) * k, 540 - (d(b.u) / z) * k]; }; }
const dentro = ([x, y]) => x > -200 && x < 2120 && y > -200 && y < 1280;
function anda(q, A, B, pr) { const c = caja(q.malla); if (!c) return 0; let m = 0, ve = false; for (const p of c) { const a = pr(ap(A, p)), b = pr(ap(B, p)); if (!a || !b) continue; ve ||= dentro(a) || dentro(b); m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); } return ve ? m : 0; }
function ocupa(q, pr) { const c = caja(q.malla); if (!c) return 0; const s = c.map((p) => pr(ap(q.M, p))).filter(Boolean); if (!s.length) return 0; const x = s.map((p) => p[0]), y = s.map((p) => p[1]), w = Math.min(1920, Math.max(...x)) - Math.max(0, Math.min(...x)), h = Math.min(1080, Math.max(...y)) - Math.max(0, Math.min(...y)); return w > 0 && h > 0 ? Math.max(w, h) : 0; }
const muelle = /^s_m[ap]\d+$/; // los muelles cambian de malla según se comprimen
let malos = 0;
for (const p of PLANOS) {
  if (!p.tres || (pide.length && !pide.includes(p.id))) continue; const n = nFot(p), avisos = [];
  for (const c of p.funde ? [0, 1] : [undefined]) {
    const barre = [], salta = []; let ant = null;
    for (let f = 0; f < n; f++) {
      const u = f / FPS, k = c == null ? null : p.funde(u); if (c != null && (c === 0 ? k > 0.98 : k < 0.02)) { barre.push(new Map()); salta.push(new Map()); ant = null; continue; }
      const e = p.tres(u, p.dur, c), pj = parejas(e, p.tres(u + p.obt / FPS, p.dur, c)), pr = vista(e), hay = new Map(), porMalla = new Map(), b = new Map(), s = new Map();
      e.inst.forEach((q, i) => { if (q.malla[0] === '~') return; const l = porMalla.get(q.malla) ?? porMalla.set(q.malla, []).get(q.malla); l.push(q); const id = q.malla + '#' + (q.clave ?? l.length - 1); hay.set(id, q); b.set(id, anda(q, q.M, pj[i].M, pr)); });
      if (ant) {
        for (const [id, q] of hay) { const a = ant.hay.get(id), m = q.malla; if (!a || porMalla.get(m).length !== ant.porMalla.get(m)?.length) continue; s.set(id, anda(q, a.M, q.M, pr)); if (ocupa(q, pr) < 30) continue; const T = (z) => z.tinte ?? [1, 1, 1], O = (z) => z.par?.[3] ?? 1; if (a.mat !== q.mat && !(T(q)[0] < 0.2)) avisos.push(`${f}: ${id} pasa de ${a.mat} a ${q.mat}`); if (Math.abs(O(a) - O(q)) > 0.3) avisos.push(`${f}: ${id} cambia de opacidad`); }
        for (const m of new Set([...porMalla.keys(), ...ant.porMalla.keys()])) { if (muelle.test(m)) continue; const A = ant.porMalla.get(m) ?? [], B = porMalla.get(m) ?? []; if (A.length === B.length) continue; const [mas, men, que] = B.length > A.length ? [B, A, 'aparece'] : [A, B, 'desaparece'], us = new Set(); for (const q of men) { let g = Infinity, j = -1; mas.forEach((r, i) => { const d = Math.hypot(r.M[3] - q.M[3], r.M[7] - q.M[7], r.M[11] - q.M[11]); if (!us.has(i) && d < g) { g = d; j = i; } }); us.add(j); } mas.forEach((r, i) => { const t = us.has(i) || (r.par?.[3] ?? 1) < 0.25 ? 0 : ocupa(r, pr); if (t > 45) avisos.push(`${f}: ${m} ${que} (${t.toFixed(0)} px)`); }); }
      }
      barre.push(b); salta.push(s); ant = { hay, porMalla };
    }
    for (const [L, que] of [[barre, 'se barre'], [salta, 'salta']]) for (let f = 0; f < n; f++) for (const [id, d] of L[f]) { if (d < 14 || muelle.test(id.split('#')[0])) continue; const w = [f - 2, f - 1, f + 1, f + 2].map((g) => L[g]?.get(id)).filter((x) => x != null); if (w.length > 1 && d > 3 * Math.max(...w) + 8) avisos.push(`${f}: ${id} ${que} ${d.toFixed(0)} px`); }
  }
  if (avisos.length) malos++; console.log(`${p.id.padEnd(13)} ${avisos.length ? avisos.slice(0, 6).join(' · ') + (avisos.length > 6 ? ` · y ${avisos.length - 6} más` : '') : 'limpio'}`);
}
console.log(malos ? `${malos} planos con avisos` : 'ningún cambio de golpe');
