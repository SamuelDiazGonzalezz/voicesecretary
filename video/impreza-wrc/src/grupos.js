import { parejas } from './motor3.js';
// Piezas que se mueven juntas durante todo el plano (misma presencia, misma máscara y posición relativa constante): el trazador las funde en un solo árbol
// de intersección. No cambia la imagen, solo evita recorrer cientos de cajas solapadas.
const fnv = (s) => { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length; };
const claves = (e) => { const n = new Map(); return e.inst.map((q) => { const g = q.malla[0] === '~' ? '~' + fnv(e.geo[+q.malla.slice(2)].replace(/^(\S+) \S+ /, '$1 ')) : q.malla; const b = g + '|' + q.mask, k = n.get(b) ?? 0; n.set(b, k + 1); return b + '#' + k; }); };
const inv = (m) => { const [A, B, C, , D, E, G, , H, J, K] = m; const d = A * (E * K - G * J) - B * (D * K - G * H) + C * (D * J - E * H); if (Math.abs(d) < 1e-30) return null; const q = 1 / d; const r = [(E * K - G * J) * q, (C * J - B * K) * q, (B * G - C * E) * q, 0, (G * H - D * K) * q, (A * K - C * H) * q, (C * D - A * G) * q, 0, (D * J - E * H) * q, (B * H - A * J) * q, (A * E - B * D) * q, 0]; for (let i = 0; i < 3; i++) r[i * 4 + 3] = -(r[i * 4] * m[3] + r[i * 4 + 1] * m[7] + r[i * 4 + 2] * m[11]); return r; };
const por = (a, b) => { const r = new Array(12); for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) r[i * 4 + k] = a[i * 4] * b[k] + a[i * 4 + 1] * b[4 + k] + a[i * 4 + 2] * b[8 + k] + (k === 3 ? a[i * 4 + 3] : 0); return r; };
const igual = (a, b) => { for (let k = 0; k < 12; k++) if (Math.abs(a[k] - b[k]) > 2e-7) return false; return true; };
// tiempos: lista de instantes [u0, u1] de cada fotograma; devuelve f(e0) → grupos de índices del fotograma
export function agrupa(id, tres, tiempos) {
  const T = new Map(); tiempos.forEach(([u0, u1], f) => { const a = tres(u0), pj = parejas(a, tres(u1)); claves(a).forEach((k, i) => { let r = T.get(k); if (!r) T.set(k, (r = { f: [], M: [], mask: a.inst[i].mask })); const q = a.inst[i], z = pj[i]; r.f.push(f); r.M.push(q.M, z.M); }); });
  const cubo = new Map(); let ng = 0; const de = new Map();
  for (const [k, r] of T) { const c = r.mask + ':' + r.f.length + ':' + fnv(r.f.join()); let L = cubo.get(c); if (!L) cubo.set(c, (L = [])); let g = L.find((g) => { const R = por(g.inv, r.M[0]); for (let i = 0; i < r.M.length; i++) if (!igual(por(g.M[i], R), r.M[i])) return false; return true; }); if (!g) { const iv = inv(r.M[0]); if (!iv) continue; g = { inv: iv, M: r.M, n: 0, id: ng++ }; L.push(g); } g.n++; de.set(k, g); }
  return (e) => { const s = new Map(); claves(e).forEach((k, i) => { const g = de.get(k); if (g && g.n > 1) { if (!s.has(g.id)) s.set(g.id, []); s.get(g.id).push(i); } }); return [...s].map(([g, l]) => ({ id: `${id}/${g}`, l })).filter((g) => g.l.length > 1); };
}
