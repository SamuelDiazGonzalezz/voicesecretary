// Motor 1.6 TSI completo con su cinemática. Ejes del motor en metros: x hacia el escape, y hacia la distribución, z arriba; origen en el cigüeñal.
// θ en grados de cigüeñal: θ=0 es el PMS de encendido del cilindro 1. Orden de encendido 1-3-4-2.
import { defMat, defTex, mm, T, RX, RY, RZ, S, I, V, ap, entre } from './motor3.js';
defTex('placaVW', 'assets/tex/placa.png');
defMat('placaVW', { type: 15, col: '#0b57a8', rough: 0.32, coat: 1, coatR: 0.05, tex: ['placaVW', -1, -1, -1], par: [1, 1, 1, 2.6, 0, 0, 0, 0] });
defMat('azulTapa', { type: 0, col: '#0a4f9c', rough: 0.34, coat: 1, coatR: 0.05 });
defMat('negroTapa', { type: 1, col: '#1a1b1e', rough: 0.45, bump: 0.16, scale: 1500 });
defMat('aluArena', { type: 1, col: '#c6c4bf', rough: 0.60, metal: 0.92, bump: 0.42, scale: 1050 }); // fundición en arena, sin pulir
defMat('escape', { type: 12, col: '#888888', rough: 0.30, metal: 1, par: [0.95, 0, 0, 0, 0, 0, 0, 0], scale: 0 });
defMat('fuego', { type: 17, col: [1.0, 0.72, 0.30], col2: [0.95, 0.20, 0.03], scale: 2.6, axis: [0.4, 0.2, 1], org: [0, 0, 0], par: [0.22, 2.4, 60, 0.45, 0, 0, 0, 0] });
defMat('niebla', { type: 17, col: [0.86, 0.92, 0.98], col2: [0.62, 0.74, 0.88], scale: 3.4, axis: [0, 0, 1], org: [0, 0, 0], par: [0.24, 2.0, 90, 0.8, 0, 0, 0, 0] });
defMat('aguaCal', { type: 14, col: '#c6c9cb', rough: 0.4, metal: 1 });
const D = Math.PI / 180; export const RC = 0.0369, LB = 0.148, PASO = 0.088, IA = 11, IE = 12, TAPA = 0.214;
export const yCil = (i) => (1.5 - i) * PASO; export const ENC = [0, 540, 180, 360]; // cilindros 1..4
const mod = (a, n) => ((a % n) + n) % n; const dif = (a) => mod(a + 180, 360) - 180;
export const fase = (i, th) => mod(th - ENC[i], 720); // 0 = PMS de encendido
export const alza = (g) => (Math.abs(g) < 86 ? 0.005 * (1 + Math.cos((Math.PI * g) / 86)) : 0);
export const lvA = (i, th) => alza(dif((fase(i, th) - 470) / 2)), lvE = (i, th) => alza(dif((fase(i, th) - 250) / 2));
export const zBulon = (i, th) => { const f = (th - ENC[i]) * D; return RC * Math.cos(f) + Math.sqrt(LB * LB - (RC * Math.sin(f)) ** 2); };
const ejeV = (s, inc) => (inc > 0 ? RY(inc) : RY(inc)); // +Z local a lo largo de la válvula
export const VALV = [[-0.019, 0.0185, -IA, 'A'], [0.0185, 0.017, IE, 'E']];
// Cadena de distribución: recorrido exterior tangente a tres piñones, con el ramal flojo tensado para que cierre en un número entero de eslabones
const PC = 0.00635, R1 = PC / (2 * Math.sin(Math.PI / 19)), R2 = PC / (2 * Math.sin(Math.PI / 38)); const CA = [-0.0425, 0.339], CE = [0.0441, 0.339];
const cadena = (() => { const hacer = (b) => { const P = []; const arco = (c, r, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) / 0.05); for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; P.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } }; // sentido horario visto con x a la derecha y z arriba: el cigüeñal gira de +z hacia +x
    const tang = (c0, r0, c1, r1, lado) => { const dx = c1[0] - c0[0], dz = c1[1] - c0[1], L = Math.hypot(dx, dz), a = Math.atan2(dz, dx), k = Math.acos((r0 - r1) / L); return a + lado * k; };
    const iz = tang([0, 0], R1, CA, R2, 1), de = tang([0, 0], R1, CE, R2, -1); // ángulos de contacto a izquierda y derecha
    // izquierda subiendo: del cigüeñal al árbol de admisión, con guía curvada
    const a0 = [R1 * Math.cos(iz), R1 * Math.sin(iz)], a1 = [CA[0] + R2 * Math.cos(iz), CA[1] + R2 * Math.sin(iz)]; const nx = Math.cos(iz), nz = Math.sin(iz); for (let k = 0; k <= 60; k++) { const t = k / 60, w = Math.sin(Math.PI * t) ** 2 * b; P.push([a0[0] + (a1[0] - a0[0]) * t - nx * w, a0[1] + (a1[1] - a0[1]) * t - nz * w]); }
    arco(CA, R2, iz, Math.PI / 2); arco(CE, R2, Math.PI / 2, de); const b0 = [CE[0] + R2 * Math.cos(de), CE[1] + R2 * Math.sin(de)], b1 = [R1 * Math.cos(de), R1 * Math.sin(de)]; for (let k = 1; k <= 40; k++) P.push([b0[0] + ((b1[0] - b0[0]) * k) / 40, b0[1] + ((b1[1] - b0[1]) * k) / 40]); arco([0, 0], R1, de, iz - 2 * Math.PI); return P; };
  const largo = (P) => P.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0); const L0 = largo(hacer(0.004)); const N = Math.ceil(L0 / PC / 2) * 2; let a = 0.0, b = 0.05; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (largo(hacer(m)) < N * PC) a = m; else b = m; } const P = hacer((a + b) / 2), s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, s, N, L: s[s.length - 1] }; })();
export const enCadena = (u) => { const { P, s, L } = cadena; u = mod(u, L); let a = 0, b = s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (s[m] <= u) a = m; else b = m; } const t = (u - s[a]) / Math.max(s[b] - s[a], 1e-9); return [P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t]; };
export const N_ESL = cadena.N;
// Turbo: matriz de sus ejes propios (eje en Z, compresor hacia el volante) a los del motor
export const TURBO = mm(T(0.252, -0.108, 0.236), RX(90));
// Añade el motor a la escena. o.m: matriz al mundo; o.sin / o.solo: grupos; o.off(g): despiece en ejes del motor; o.corte: región que corta las fundiciones; o.turbo: giro del turbo (grados)
export function motor(e, th, o = {}) {
  const M0 = o.m ?? I, sin = new Set(o.sin ?? []), solo = o.solo ? new Set(o.solo) : null; const off = o.off ?? (() => [0, 0, 0]); const ve = (g) => (solo ? solo.has(g) : !sin.has(g));
  const pon = (g, n, mat, m = I, ex = {}) => { if (!ve(g)) return; const d = off(g) ?? [0, 0, 0]; e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, T(d[0], d[1], d[2]), m), { ...(o.op?.(g, n) ?? {}), ...ex }); };
  const fijo = (g) => (o.corte && (o.corta ? o.corta(g) : true) ? { corte: o.corte } : {});
  pon('bloque', 'e_bloque', 'aluFund', I, fijo('bloque')); pon('camisas', o.gas ? 'e_gasCil' : 'e_camisas', 'acero', I, fijo('camisas')); pon('culata', 'e_culata', 'aluFund', I, fijo('culata')); pon('carter', 'e_carter', 'aluFundOsc', I, fijo('carter')); pon('tapa', 'e_tapa', 'negroTapa', I, fijo('tapa'));
  if (o.placa !== false) pon('tapa', 'e_placa', 'azulTapa'), pon('tapa', 'e_placaTxt', 'placaVW');
  // Tren alternativo
  pon('ciguenal', 'e_ciguenal', 'acero', RY(th)); pon('ciguenal', 'e_pinonCig', 'acero', mm(T(0, 0.2235, 0), RY(th))); pon('volante', 'e_volante', 'acero', mm(T(0, -0.226, 0), RY(th))); pon('volante', 'e_volanteTor', 'aceroOsc', mm(T(0, -0.226, 0), RY(th)));
  for (let i = 0; i < 4; i++) { const y = yCil(i), f = (th - ENC[i]) * D, pz = zBulon(i, th), px = RC * Math.sin(f), pc = RC * Math.cos(f); const g = `piston${i + 1}`; const gg = ve('pistones') && (!o.cil || o.cil.includes(i)); if (!gg) continue; const d = off('pistones', i) ?? [0, 0, 0], md = T(d[0], d[1], d[2]);
    const P = (n, mat, m, ex) => e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, md, m), { ...(o.op?.(g, n) ?? {}), ...ex }); const incl = Math.atan2(-px, pz - pc) / D; const mb = mm(T(px, y, pc), RY(incl));
    P('e_piston', 'aluMec', T(0, y, pz), o.cortaPiston ? { corte: o.corte } : {}); P('e_segmentos', 'aceroOsc', T(0, y, pz), o.cortaPiston ? { corte: o.corte } : {}); P('e_bulon', 'aceroPul', T(0, y, pz)); P('e_biela', 'acero', mb); P('e_bielaTor', 'aceroOsc', mb); }
  // Distribución
  pon('arbolA', 'e_levaA', 'acero', mm(T(-0.0425, 0, 0.339), RY(th / 2))); pon('arbolE', 'e_levaE', 'acero', mm(T(0.0441, 0, 0.339), RY(th / 2)));
  for (const x of [-0.0425, 0.0441]) { pon(x < 0 ? 'arbolA' : 'arbolE', 'e_pinonLeva', 'aluMec', mm(T(x, 0.2235, 0.339), RY(th / 2 + 2))); }
  if (ve('cadena')) { const s0 = R1 * th * D; for (let k = 0; k < N_ESL; k++) { const p = enCadena(s0 + k * PC), q = enCadena(s0 + k * PC + PC); const a = Math.atan2(q[1] - p[1], q[0] - p[0]) / D; const ancho = k % 2 ? 1 : 0.72; pon('cadena', 'e_eslabon', k % 2 ? 'aceroOsc' : 'acero', mm(T((p[0] + q[0]) / 2, 0.2235, (p[1] + q[1]) / 2), RY(-a), RX(90), S(1, 1, ancho))); } }
  if (ve('valvulas')) for (let i = 0; i < 4; i++) { if (o.cil && !o.cil.includes(i)) continue; for (const [x0, y0, inc, k] of VALV) for (const s of [-1, 1]) { const lv = k === 'A' ? lvA(i, th) : lvE(i, th); const d = off(k === 'A' ? 'valvA' : 'valvE', i) ?? [0, 0, 0]; const b = mm(M0, T(d[0], d[1], d[2]), T(x0, yCil(i) + s * y0, 0.2185), RY(inc)); const P = (n, mat, dz, sz = 1) => e.pon(n, mat, mm(b, T(0, 0, dz), sz === 1 ? I : S(1, 1, sz)), o.op?.('valvulas', n) ?? {});
    const Lm = 0.0372; P(k === 'A' ? 'e_valvA' : 'e_valvE', k === 'A' ? 'aceroPul' : 'aceroOsc', -lv); P('e_guia', 'laton', 0); P('e_muelleV', 'aceroOsc', 0.0565, (Lm - lv) / 0.036 ); P('e_platillo', 'aceroPul', 0.0565 + Lm - lv); P('e_taque', 'aceroPul', -lv); } }
  // Encendido e inyección
  for (let i = 0; i < 4; i++) { if (o.cil && !o.cil.includes(i)) continue; pon('bujias', 'e_bujia', 'aceroPul', T(0, yCil(i), 0.2235)); pon('bujias', 'e_bujiaCer', 'blanco', T(0, yCil(i), 0.2235)); pon('bobinas', 'e_bobina', 'negro', T(0, yCil(i), 0.315)); pon('inyectores', 'e_inyector', 'acero', mm(T(-0.033, yCil(i), 0.221), RY(-64))); }
  pon('rampa', 'e_rampa', 'aluMec', mm(T(-0.033 - 0.103 * Math.cos(26 * D), 0, 0.221 + 0.103 * Math.sin(26 * D))));
  pon('dist', 'e_dist', 'aluFund', I); pon('polea', 'e_polea', 'aluMec', mm(T(0, 0.272, 0), RY(th)));
  // Admisión y escape
  pon('plenum', 'a_plenum', 'aluArena', I, o.cortaPlenum ? { corte: o.corte } : {}); pon('codo', 'a_codo', 'aluCep'); pon('codo', 'a_mariposa', 'aluMec', T(-0.226, -0.296, 0.134)); pon('codo', 'a_clapeta', 'laton', mm(T(-0.226, -0.296, 0.134), RY(o.gas ?? 0)));
  for (let k = 1; k <= 4; k++) pon('colector', `x_ramal${k}`, 'escape', I, { par: [o.calor ?? 0, 0, 0, 0], ...(o.cortaColector ? { corte: o.corte } : {}) }); pon('colector', 'x_bridas', 'acero'); pon('colector', 'x_colector', 'acero');
  turbo(e, o.turbo ?? 0, { m: mm(M0, TURBO), ve: (g) => ve('turbo') && (!o.veT || o.veT(g)), off: o.offT, corte: o.corteT, tubo: o.tubo, op: o.opT });
  pon('accesorios', 'e_alternador', 'aluFund', mm(T(-0.165, 0.10, -0.012), RZ(0))); pon('accesorios', 'e_arranque', 'aluMec', mm(T(-0.152, -0.115, -0.045), RY(200)));
  if (ve('cables')) for (const [n, m] of [['v_cables', 'mallaNeg'], ['v_tubos', 'malla'], ['v_racAzul', 'anodAzul'], ['v_racRojo', 'anodRojo'], ['v_racOro', 'anodOro'], ['v_soportes', 'aluMec']]) pon('cables', n, m);
}
export function turbo(e, w, o = {}) { const M0 = o.m ?? I, ve = o.ve ?? (() => true), off = o.off ?? (() => 0); const pon = (g, n, mat, m = I, ex = {}) => { if (ve(g)) e.pon(n, mat, mm(M0, T(0, 0, off(g) ?? 0), m), { ...(o.op?.(g, n) ?? {}), ...ex }); }; const c = o.corte ? { corte: o.corte } : {};
  pon('compresor', o.corte ? 't_compresorC' : 't_compresor', 'aluFund', I, c); pon('compresor', 't_tor', 'aceroOsc', I, c); pon('centro', 't_centro', 'hierro', I, c); pon('turbina', o.corte ? 't_turbinaC' : 't_turbina', 'hierro', I, { ...c, emis: (o.calor ?? 0) * 0.0 }); pon('turbina', 't_abrazadera', 'acero');
  pon('ruedaC', 't_ruedaC', 'aluMec', RZ(w)); pon('ruedaT', 't_ruedaT', 'aceroTem', RZ(w)); pon('eje', 't_eje', 'aceroPul', RZ(w)); pon('brida', 't_brida', 'anodAzul', I, c); if (o.tubo !== false && o.tubo !== 'bajante') pon('tubo', 't_tubo', 'carbono'); if (o.tubo !== false) pon('bajante', 'x_bajante', 'escape', I, { par: [0, 0, 0, 0] }); }
