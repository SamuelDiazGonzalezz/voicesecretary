// Robot de soldadura, línea de producción, actuador del cambio, mantas aislantes y funda. Metros.
import { defMat, V, I, mm, T, RX, RY, RZ, S, ap, suave } from './motor3.js';
defMat('robot', { type: 0, col: '#e3e5e6', rough: 0.40, coat: 0.7, coatR: 0.12 }); defMat('robotOsc', { type: 0, col: '#2b2e33', rough: 0.45, coat: 0.3, coatR: 0.2 });
defMat('acLinea', { type: 0, col: '#5b626a', rough: 0.45, metal: 0.6 }); defMat('fieltro', { type: 5, col: '#3a3b3d', rough: 0.95, spec: 0.25, bump: 0.5, scale: 900 });
defMat('telaFunda', { type: 0, col: '#4b5a72', rough: 0.44, spec: 1, coat: 0.35, coatR: 0.38 }); defMat('aceite', { type: 0, col: '#c98a1c', rough: 0.10, spec: 1, coat: 0.6, coatR: 0.04, par: [0, 0, 0, 0, 0, 0, 0, 1] }); defMat('aceiteB', { type: 0, col: '#7b5a26', rough: 0.16, spec: 0.8, coat: 0.3, coatR: 0.08, par: [0, 0, 0, 0, 0, 0, 0, 1] });
defMat('q_juntaN', { type: 0, col: '#101112', rough: 0.5 }); defMat('anodNegro', { type: 0, col: '#1d1f23', rough: 0.30, metal: 0.5, coat: 0.2, coatR: 0.2 });
const D = Math.PI / 180, k = 0.001;
// ───── robot: tip = punta del electrodo en el mundo, g = inclinación de la pinza (° sobre la horizontal), pie = base
export function robot(e, pie, tip, g = -25, o = {}) {
  const d = V.sub(tip, pie), yaw = Math.atan2(d[1], d[0]), r = Math.hypot(d[0], d[1]), G = g * D; const Wr = r - 0.420 * Math.cos(G), Wz = d[2] - 0.420 * Math.sin(G); const Sr = 0.300, Sz = 0.744, L1 = 0.9, L2 = Math.hypot(0.985, 0.06), of2 = Math.atan2(0.06, 0.985);
  const dd = Math.min(Math.hypot(Wr - Sr, Wz - Sz), L1 + L2 - 0.004), fi = Math.atan2(Wz - Sz, Wr - Sr), al = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd)))), t1 = fi + al; const E = [Sr + L1 * Math.cos(t1), Sz + L1 * Math.sin(t1)], t2 = Math.atan2(Sz + dd * Math.sin(fi) - E[1], Sr + dd * Math.cos(fi) - E[0]);
  const B = mm(o.m ?? I, T(...pie)), Y = mm(B, RZ(yaw / D)); const op = o.op ?? {}; const mat = o.mat ?? 'robot'; e.pon('z_base', 'robotOsc', B, op); e.pon('z_columna', mat, mm(Y, T(0, 0, 0.414)), op); e.pon('z_brazo', mat, mm(Y, T(Sr, 0, Sz), RY(90 - t1 / D)), op);
  const F = mm(Y, T(E[0], 0, E[1]), RY(-(t2 - of2) / D)); e.pon('z_antebrazo', mat, F, op); e.pon('z_manguera', 'robotOsc', mm(F, T(-0.02, 0, 0.16), S(0.95, 1, 0.55)), op); const P = mm(Y, T(E[0], 0, E[1]), RY(-(t2 - of2) / D), T(0.985, 0, 0.06)); const Q = mm(T(...ap(P, [0, 0, 0])), RZ(yaw / D), RY(-g)); e.pon('z_pinza', 'robotOsc', Q, op); const ab = (o.abre ?? 0) * 0.030; e.pon('z_electrodo', 'cobre', mm(Q, T(0.42, 0, 0.002 + ab)), op); e.pon('z_electrodo', 'cobre', mm(Q, T(0.42, 0, -0.002), RX(180)), op); return Q; }
// Carro con rodillos bajo cada carrocería
// ───── actuador. x: posición del pistón (m, ±0.026), v: apertura de las dos válvulas 0..1; giro de la palanca devuelto en grados
export function actuador(e, x = 0, o = {}) {
  const M = o.m ?? I, c = o.corte ? { corte: o.corte } : {}, op = o.op ?? {}, v = o.v ?? [0, 0]; const pon = (n, mat, m = I, ex = {}) => e.pon(n, mat, mm(M, m), { ...op, ...ex }); pon('q_cuerpo', 'anodNegro', I, c); pon('q_piston', 'aceroPul', T(x)); pon('q_juntas', 'q_juntaN', T(x));
  // aceite a los dos lados del pistón (cámaras que crecen y menguan)
  if (o.aceite !== false) for (const s of [-1, 1]) { const a = s < 0 ? -0.0458 : x + 0.0086, b = s < 0 ? x - 0.0086 : 0.0458, L = b - a; e.pon('u_cilindro', v[s < 0 ? 0 : 1] > 0.05 ? 'aceite' : 'aceiteB', mm(M, T((a + b) / 2, 0, 0), RY(90), S(0.01395, 0.01395, L)), { ...op, ...c }); }
  for (const s of [-1, 1]) { const q = T(s * 0.033, 0, 0.026); pon('q_valvula', 'aluMec', q, c); pon('q_valvulaCon', 'negro', q); pon('q_corredera', 'aceroPul', mm(q, T(0, 0, -0.009 - (v[s < 0 ? 0 : 1]) * 0.0042))); for (let j = -5; j <= 5; j++) if (o.muelles !== false) e.tubo(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * 2 * Math.PI; return [Math.cos(a) * 0.0033, Math.sin(a) * 0.0033, 0.0018 * (j + i / 8)]; }), 0.00045, 'aceroPul', mm(M, q, T(0, 0, 0.050)), { seg: 8, ...op }); }
  pon('q_horquilla', 'aceroOsc', T(x + 0.104)); const g = Math.asin(Math.max(-0.95, Math.min(0.95, x / 0.062))) / D; pon('q_palanca', 'aceroPul', mm(T(0.126, -0.062, 0), RZ(-g))); return g; }

// Flecha maciza de a hasta b; r: radio del astil, k: cuánto se ha desplegado
export const flecha = (e, a, b, r, mat, k = 1, o = {}) => { if (k < 0.02) return; const d = V.sub(b, a), L = V.len(d), n = V.mul(d, 1 / L), l = L * k, h = Math.min(l * 0.5, r * 5.2); const q = (s) => V.add(a, V.mul(n, s)); const s = [0, l - h, l - h + 1e-4, l - h * 0.5, l], f = [1, 1, 2.5, 1.25, 0.02]; e.tubo(s.map(q), r, mat, I, { rr: f, seg: 28, ...o }); };
