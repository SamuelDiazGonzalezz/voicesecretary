// Transmisión del Polo R: caja secuencial de seis marchas, diferenciales de rampas, toma de fuerza, árbol y embrague del freno de mano.
import { defMat, mm, T, RX, RY, RZ, S, I, V, ap, entre } from './motor3.js';
defMat('bronce', { type: 2, col: '#9c8354', rough: 0.24, metal: 1, bump: 0.07, scale: 5200 });
defMat('sinter', { type: 0, col: '#8a6a4c', rough: 0.55, metal: 0.45 });
defMat('aceroDisco', { type: 2, col: '#b9bbbd', rough: 0.26, metal: 1, bump: 0.08, scale: 5200 });
defMat('grisCaja', { type: 1, col: '#b9bdc0', rough: 0.46, metal: 1, bump: 0.22, scale: 1500 });
const D = Math.PI / 180; const k = 0.001;
export const ZE = [17, 21, 25, 28, 31, 34], ZS = [47, 43, 39, 36, 33, 30]; export const YG = [-128, -176, -196, -244, -264, -312].map((v) => v * k), YA = [-152, -220, -288].map((v) => v * k);
export const SEC = [0.060, -0.064], DIF = [0.170, -0.020], BAR = [-0.032, -0.112], RAIL = [-0.004, -0.092]; const YP = -0.100;
const B1 = Math.atan2(SEC[0], SEC[1]) / D, B2 = Math.atan2(DIF[0] - SEC[0], DIF[1] - SEC[1]) / D;
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const pista = (q, g) => { const u = Math.min(5, Math.max(0, g / 50)), i = Math.min(4, Math.floor(u)), f = u - i; const pos = (m) => (Math.floor(m / 2) === q ? (m % 2 ? -5.2 : 5.2) : 0); const a = pos(i), b = pos(i + 1); return (a !== 0 && b !== 0 ? a + (b - a) * sst(0.12, 0.88, f) : a * (1 - sst(0.10, 0.46, f)) + b * sst(0.54, 0.90, f)) * k; };
export const girS = (m, thE) => B1 + 180 + 180 / ZS[m] - ((thE - B1) * ZE[m]) / ZS[m]; // giro de la rueda conducida m con el primario en thE
const thEde = (m, rot) => B1 + ((B1 + 180 + 180 / ZS[m] - rot) * ZS[m]) / ZE[m];
const HOLG = 8.0;
// Estado de la caja en t. wS: giro del secundario (°/s); cambios: [t0, dur, de, a] con marchas 1..6
export function estado(t, { wS = 200, marcha = 1, cambios = [] } = {}) {
  const thS = wS * t; const sg = Math.sign(wS) || 1; const linea = (m, tt, n) => thEde(m - 1, wS * tt + sg * HOLG + n * 60); let m = marcha, n = 0, g = (marcha - 1) * 50, thE = linea(m, t, n);
  for (const [t0, d, a, b] of cambios) { const tm = t0 + d / 2; const A = linea(a, tm, n); let mejor = 0, md = 1e9; for (let q = -60; q <= 60; q++) { const e = Math.abs(linea(b, tm, q) - A); if (e < md) { md = e; mejor = q; } } if (t >= t0) { const u = Math.min(1, (t - t0) / d); g = (a - 1 + (b - a) * (u * u * (3 - 2 * u))) * 50; const s = sst(0.42, 0.62, u); thE = linea(a, t, n) * (1 - s) + linea(b, t, mejor) * s; m = b; } if (t >= t0 + d) { n = mejor; } else break; }
  return { thE, thS, g, m }; }
// Caja. s: estado; o.m matriz; o.sin; o.corte; o.dif: matriz/fase del diferencial
export function caja(e, s, o = {}) {
  const M0 = o.m ?? I, sin = new Set(o.sin ?? []), solo = o.solo ? new Set(o.solo) : null; const off = o.off ?? (() => [0, 0, 0]); const ve = (g) => (solo ? solo.has(g) : !sin.has(g)); const pon = (g, n, mat, m = I, ex = {}) => { if (!ve(g)) return; const d = off(g, n) ?? [0, 0, 0]; e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, T(d[0], d[1], d[2]), m), { ...(o.op?.(g, n) ?? {}), ...ex }); }; const c = o.corte ? { corte: o.corte } : {};
  const TS = T(SEC[0], 0, SEC[1]), TD = T(DIF[0], 0, DIF[1]); pon('carcasa', 'g_carcasa', 'grisCaja', I, c); pon('carcasa', 'g_carcasaTor', 'aceroOsc', I, c); pon('rodam', 'g_rodam', 'aceroPul');
  pon('primario', 'g_ejeE', 'acero', RY(s.thE)); pon('secundario', 'g_ejeS', 'acero', mm(TS, RY(s.thS)));
  for (let q = 0; q < 6; q++) { pon('primario', `g_ent${q + 1}`, o.col?.(q, 0) ?? 'aceroPul', mm(T(0, YG[q], 0), RY(s.thE))); pon('secundario', `g_sal${q + 1}`, o.col?.(q, 1) ?? 'aceroPul', mm(TS, T(0, YG[q], 0), RY(girS(q, s.thE)))); }
  for (let q = 0; q < 3; q++) { const y = YA[q] + pista(q, s.g); pon('anillos', 'g_anillo', 'bronce', mm(TS, T(0, y, 0), RY(s.thS))); pon('horquillas', 'g_horquilla', 'aluMec', T(0, y, 0)); }
  pon('barril', 'g_barril', 'aceroOsc', mm(T(BAR[0], 0, BAR[1]), RY(179.5 - s.g))); pon('varilla', 'g_varilla', 'aceroPul');
  const rD = B2 + 180 + 180 / 58 - ((s.thS - B2) * 15) / 58; pon('grupo', 'g_corona', 'acero', mm(TD, T(0, YP, 0), RY(rD))); if (ve('diferencial')) diferencial(e, { m: mm(M0, T(...(off('diferencial') ?? [0, 0, 0])), TD, T(0, YP, 0), RY(rD), S(0.8), RX(90), T(0, 0, 0.040)), ...(o.difO ?? {}) });
  if (ve('embrague')) { pon('embrague', 'g_embrague', 'aceroOsc', mm(T(0, 0.004, 0), RY(s.thE))); for (const y of [-0.014, -0.026]) pon('embrague', 'g_embDisco', 'sinter', mm(T(0, y, 0), RY(s.thE))); }
  return rD; }
// Diferencial de rampas y discos. Eje Z propio. o.abre: separación de las rampas (m); o.x: despiece 0..1; o.gi, o.gd: giro de los planetarios
export const NDISC = 4;
export function diferencial(e, o = {}) {
  const M0 = o.m ?? I, x = o.x ?? 0, ab = o.abre ?? 0, sin = new Set(o.sin ?? []); const pon = (g, n, mat, m = I, ex = {}) => { if (!sin.has(g)) e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, m), { ...(o.op?.(g, n) ?? {}), ...ex }); }; const c = o.corte ? { corte: o.corte } : {}; const gi = o.gi ?? 0, gd = o.gd ?? 0;
  const ex = (n) => n * x; // desplazamiento a lo largo del eje
  pon('carcasa', 'd_carcasa', 'aluMec', T(0, 0, ex(-0.30)), c); pon('carcasa', 'd_corTor', 'aceroOsc', T(0, 0, ex(-0.36))); pon('tapa', 'd_tapa', 'aluMec', T(0, 0, ex(0.30)), c); pon('tapa', 'd_tapaTor', 'aceroOsc', T(0, 0, ex(0.36)), c);
  pon('cruceta', 'd_cruz', 'aceroPul', I); for (let q = 0; q < 4; q++) pon('satelites', 'd_sat', 'acero', mm(RZ(q * 90), RY(90), RZ((q % 2 ? 1 : -1) * (gi - gd) * 0.5 * (16 / 10) + 18), T(0, 0, ex(0.02))));
  for (const [s, g] of [[1, gd], [-1, gi]]) { const F = s > 0 ? I : RX(180); const L = (z) => mm(F, T(0, 0, z)); pon('planetarios', 'd_plan', 'acero', mm(L(ex(0.045)), RZ(s * g))); pon('rampas', 'd_rampa', 'aceroOsc', mm(L(0.0005 + ab + ex(0.09)))); const z0 = 0.0246 + ab, ap_ = (0.0246 + 0.0002 - 0) ; let z = z0; const h = (0.0545 - 0.0052 - z0) / (NDISC * 2); for (let q = 0; q < NDISC * 2; q++) { const par = q % 2 === 0; const zz = z0 + h * (q + 0.5) + ex(0.125 + q * 0.011); pon(par ? 'discos' : 'aceros', par ? 'd_disco' : 'd_acero', par ? 'sinter' : 'aceroDisco', mm(L(zz), par ? RZ(s * g) : I)); } pon('arandela', 'd_arandela', 'aceroPul', L(0.0491 + ex(0.125 + NDISC * 2 * 0.011 + 0.012))); } }
// Par cónico: corona sobre el eje de las ruedas (Y) y piñón hacia ±X. dir: 1 salida hacia atrás, -1 entrada desde delante; w: giro del árbol longitudinal
export const RCON = 41 / 13;
export function conico(e, w, o = {}) { const M0 = o.m ?? I, dir = o.dir ?? 1, sc = o.s ?? 1; const pon = (n, mat, m, ex = {}) => e.pon(n, mat, mm(M0, S(sc), m), { ...(o.op ?? {}), ...ex }); pon('d_conCor', 'acero', mm(RX(-90), RZ((dir * w) / RCON + 180 / 41))); if (o.pinon !== false) pon('d_conPin', 'acero', mm(RY(90 * dir), RZ(w))); }
// Embrague del freno de mano en ejes propios (X hacia atrás). ab: 0 cerrado, 1 abierto; we, ws: giros de entrada y salida
export function embragueFM(e, ab, we, ws, o = {}) { const M0 = o.m ?? I, sin = new Set(o.sin ?? []), x = o.x ?? 0; const pon = (g, n, mat, m, ex = {}) => { if (!sin.has(g)) e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, m), { ...(o.op?.(g, n) ?? {}), ...ex }); }; const c = o.corte ? { corte: o.corte } : {};
  pon('campana', 'h_campana', 'aluMec', mm(T(-0.10 * x, 0, 0), RX(we)), c); pon('cubo', 'h_cubo', 'acero', mm(T(0.10 * x, 0, 0), RX(ws))); const N = 7, z0 = -0.021, p = 0.0031 + ab * 0.0012 + x * 0.010; for (let q = 0; q < N * 2 - 1; q++) { const d = q % 2 === 1; pon(d ? 'discos' : 'aceros', d ? 'h_disco' : 'h_acero', d ? 'sinter' : 'aceroDisco', mm(T(z0 + q * p + (x ? -N * 0.010 * x : 0), 0, 0), RX(d ? ws : we))); }
  const zp = z0 + (N * 2 - 1) * 0.0031 + 0.0075 + ab * 0.016 + x * 0.09; pon('piston', 'h_piston', 'aluMec', mm(T(zp, 0, 0), RX(we))); pon('piston', 'h_muelles', 'aceroOsc', mm(T(zp + 0.0085, 0, 0), RX(we), S(1 - ab * 0.45, 1, 1))); }
// Semieje de a a b con sus juntas; w: giro
export function semieje(e, a, b, w, o = {}) { const L = V.len(V.sub(b, a)); const op = o.op ?? {}; const M = entre(a, b); const pon = (n, mat, m) => e.pon(n, mat, mm(o.m ?? I, m), op); const lj = 0.105; pon('j_semieje', 'acero', mm(M, T(0, 0, lj), S(1, 1, L - 2 * lj), RZ(w))); const N = entre(b, a); for (const [Q, s] of [[M, 1], [N, -1]]) { pon('j_fuelle', 'goma', mm(Q, T(0, 0, 0.118 + 0.080 - 0), RX(180), S(0.9, 0.9, 1), T(0, 0, 0))); pon('j_junta', 'aceroOsc', mm(Q, T(0, 0, 0.198), RX(180), S(0.9, 0.9, 1), RZ(s * w))); } }
// Árbol longitudinal de a a b en dos tramos con apoyo central
export function arbolLong(e, a, b, w, o = {}) { const op = o.op ?? {}, m = o.m ?? I; const c = V.mix(a, b, 0.5); const pon = (n, mat, q) => e.pon(n, mat, mm(m, q), op); for (const [p, q] of [[a, c], [c, b]]) { const L = V.len(V.sub(q, p)), M = entre(p, q); pon('j_cardan', 'aceroOsc', mm(M, RZ(w))); pon('j_tubo', o.mat ?? 'carbono', mm(M, T(0, 0, 0.044), RZ(w), S(1, 1, L - 0.088))); } pon('j_cardan', 'aceroOsc', mm(entre(c, b), T(0, 0, V.len(V.sub(b, c))), RZ(w))); if (o.resSop) { e.pon('j_soporte', o.resSop.mat, mm(m, T(...V.add(c, [-0.075, 0, 0]))), { ...op, tinte: o.resSop.tinte }); } else pon('j_soporte', 'aluMec', T(...V.add(c, [-0.075, 0, 0]))); }
