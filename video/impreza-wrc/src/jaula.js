// Jaula del Impreza WRC según la foto del casco desnudo: arco principal, laterales por el montante, doble cruz en las puertas y tirantes a las torretas. Metros.
import { V, I, defMat, doblado, tramo } from './motor3.js';
defMat('tuboCrema', { type: 0, col: '#ddd8c4', rough: 0.34, coat: 0.8, coatR: 0.08 }); defMat('tuboAcero', { type: 2, col: '#8b8f94', rough: 0.30, metal: 1, bump: 0.05, scale: 3000 }); defMat('cordon', { type: 1, col: '#a7a39b', rough: 0.34, metal: 1, bump: 0.5, scale: 900 }); defMat('cremaChapa', { type: 0, col: '#d9d4bf', rough: 0.40, coat: 0.7, coatR: 0.10 });
const RP = 0.0225, RS = 0.019; const P = [
  ['arco', [[1.76, -0.655, 0.268], [1.76, -0.700, 0.760], [1.76, -0.652, 0.985], [1.76, -0.488, 1.285], [1.76, 0, 1.328], [1.76, 0.488, 1.285], [1.76, 0.652, 0.985], [1.76, 0.700, 0.760], [1.76, 0.655, 0.268]], RP, 0.12, 0, 0],
  ['lateral', [[0.575, -0.655, 0.268], [0.570, -0.690, 0.800], [0.820, -0.572, 1.050], [1.070, -0.486, 1.232], [1.76, -0.468, 1.292]], RP, [0, 0.14, 0.2, 0.2, 0], 1, 1],
  ['parabrisas', [[1.040, -0.496, 1.215], [1.030, 0, 1.255], [1.040, 0.496, 1.215]], RS, 0.4, 0, 2], ['salpicadero', [[0.570, -0.690, 0.796], [0.570, 0.690, 0.796]], RS, 0, 0, 2.3],
  ['tirante', [[1.76, -0.455, 1.290], [2.450, -0.470, 0.800]], RP, 0, 1, 3], ['arcoX', [[1.76, -0.672, 0.340], [1.76, 0.500, 1.268]], RS, 0, 1, 4], ['arnes', [[1.76, -0.698, 0.800], [1.76, 0.698, 0.800]], RS, 0, 0, 4.6],
  ['techoX', [[1.060, -0.488, 1.226], [1.76, 0.460, 1.292]], RS, 0, 1, 5], ['puertaA', [[0.574, -0.660, 0.335], [1.76, -0.699, 0.780]], RS, 0, 1, 6], ['puertaB', [[0.571, -0.688, 0.780], [1.76, -0.664, 0.335]], RS, 0, 1, 6.4],
  ['refuerzo', [[0.574, -0.672, 0.560], [0.830, -0.568, 1.052]], RS, 0, 1, 7.3], ['traseraX', [[1.76, -0.452, 1.288], [2.450, 0.470, 0.800]], RS, 0, 1, 8], ['costado', [[1.76, -0.696, 0.720], [2.450, -0.480, 0.790]], RS, 0, 1, 8.5],
  ['torretas', [[2.450, -0.480, 0.796], [2.450, 0.480, 0.796]], RS, 0, 0, 9], ['delantera', [[0.572, -0.676, 0.800], [0.100, -0.560, 0.770]], RP, 0, 1, 9.6] ];
const esp = (p) => p.map((q) => [q[0], -q[1], q[2]]);
export const TUBOS = []; for (const [n, p, r, R, e, o] of P) { const pts = doblado(p, R, 0.045); TUBOS.push({ n: n + (e ? 'I' : ''), pts, r, o, g: n }); if (e) TUBOS.push({ n: n + 'D', pts: esp(pts), r, o: o + 0.18, g: n }); }
export const DURA = 10.6;
// Cartelas en el cruce de las puertas y pletinas de los pies
const cruce = (s) => [1.167, s * 0.683, 0.558];
export function jaula(e, o = {}) { const M = o.m ?? I, op = o.op ?? {}, mat = o.mat ?? 'tuboCrema', t = o.t ?? 99; for (const q of TUBOS) { if (o.sin?.includes(q.g)) continue; const u = Math.min(1, Math.max(0, t - q.o)); if (u <= 0) continue; const p = u < 1 ? tramo(q.pts, 0, u * u * (3 - 2 * u)) : q.pts; if (p.length > 1) e.tubo(p, q.r, mat, M, { seg: o.seg ?? 22, ...op }); } if (t > 8) for (const s of [-1, 1]) { const c = cruce(s); e.tubo([[c[0], c[1] - 0.012, c[2]], [c[0], c[1] + 0.012, c[2]]], 0.062, mat, M, { seg: 36, ...op }); } }
