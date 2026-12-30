// Trazado para las vistas aéreas: recta de llegada, curva cerrada a derechas y recta de salida; rodadas, linderos y postura del coche sobre el recorrido.
import { T, mm, S, RZ, ap, defMat, I } from './motor3.js'; import { mez, sat } from './curvas.js';
defMat('firmeGr', { type: 0, col: '#3a3b3e', rough: 0.86, spec: 0.35 }); defMat('lindeBl', { type: 0, col: '#e6e7e8', rough: 0.7, spec: 0.4 }); defMat('firmeCl', { type: 0, col: '#a9adb2', rough: 0.86, spec: 0.35 }); defMat('rodCl', { type: 0, col: '#5d6167', rough: 0.9, spec: 0.3 }); defMat('rodGr', { type: 0, col: '#0c0c0d', rough: 0.9, spec: 0.3 }); defMat('trazoBl', { type: 9, col: [1, 1, 1], rough: 0.5 });
export const RCU = 10.5, AF = 2.45; // radio (m) y ángulo (rad) de la curva
export const rumbo = (s, R = RCU) => Math.max(0, Math.min(AF, s / R));
export const eje_ = (s, R = RCU) => { if (s <= 0) return [-s, 0]; const f = rumbo(s, R), p = [-R * Math.sin(f), R - R * Math.cos(f)], r = s - AF * R; return r > 0 ? [p[0] - Math.cos(AF) * r, p[1] + Math.sin(AF) * r] : p; };
export const pose = (s, b = 0) => { const f = rumbo(s), p = eje_(s); return { M: mm(T(p[0], p[1], 0), RZ((-(f + b) * 180) / Math.PI), T(-1.2375, 0, 0)), f, p }; };
export const lateral = (s, d, R = RCU) => { const f = rumbo(s, R), p = eje_(s, R); return [p[0] + Math.sin(f) * d, p[1] + Math.cos(f) * d, 0]; }; // d > 0: hacia el interior
export const calzada = (e, s0, s1, o = {}) => { const n = Math.max(140, Math.ceil(Math.abs(s1 - s0) / 0.25)), R = o.R ?? RCU, an = o.an ?? 2.85, L = (d) => Array.from({ length: n + 1 }, (_, i) => lateral(mez(s0, s1, i / n), d, R)); e.tubo(L(0), an + 0.15, o.mat ?? 'firmeGr', S(1, 1, 0.0012), { seg: 24 }); for (const d of [-an, an]) e.tubo(L(d), 0.045, 'lindeBl', mm(T(0, 0, 0.004), S(1, 1, 0.03)), { seg: 10 }); };
// rodadas: M(k) devuelve la matriz del coche k metros (o segundos) atrás
export const rodadas = (e, M, o = {}) => { const n = o.n ?? 44; for (const X of o.X ?? [0, 2.475]) for (const Y of [-0.757, 0.757]) { const h = Array.from({ length: n + 1 }, (_, i) => { const q = ap(M((i / n) * (o.lon ?? 7)), [X, Y, 0]); return [q[0], q[1], 0]; }); e.tubo(h, o.r ?? 0.10, o.mat ?? 'rodGr', mm(T(0, 0, 0.0045), S(1, 1, 0.018)), { seg: 10, rr: h.map((_, i) => 1 - (i / n) * 0.55) }); } };
// trazo discontinuo sobre el suelo
