// Motor XU de cuatro cilindros en línea del 206 WRC con su cinemática (diámetro 85, carrera 88 con la escala EM). Ejes del motor en metros: x hacia el escape, y hacia la distribución, z arriba; origen en el cigüeñal.
// θ en grados de cigüeñal: θ=0 es el PMS de encendido del cilindro 1. Orden de encendido 1-3-4-2.
import { defMat, defTex, mm, T, RX, RY, RZ, S, I, V, ap, entre, suave } from './motor3.js';
defMat('carbonoT', { type: 4, col: '#2b2c2f', rough: 0.40, metal: 0.4, bump: 0.30, scale: 300, coat: 0.55, coatR: 0.18 }); defMat('colecNeg', { type: 1, col: '#2d2a27', rough: 0.62, metal: 0.25, spec: 0.9, bump: 0.55, scale: 1250 }); defMat('correa', { type: 1, col: '#17181a', rough: 0.72, spec: 0.6, bump: 0.18, scale: 2600 }); defMat('anodNeg', { type: 2, col: '#2b2d31', rough: 0.30, metal: 0.9, bump: 0.06, scale: 5200 }); defMat('anodNar', { type: 0, col: '#d8781c', rough: 0.36, metal: 0.55 }); defMat('anodAm', { type: 0, col: '#d9b325', rough: 0.36, metal: 0.55 }); defMat('anodVerde', { type: 0, col: '#3f9a4e', rough: 0.36, metal: 0.55 }); defMat('aluSatin', { type: 1, col: '#c3c7cb', rough: 0.46, metal: 0.9, bump: 0.03, scale: 2400 });
defMat('azulTapa', { type: 0, col: '#0a4f9c', rough: 0.34, coat: 1, coatR: 0.05 });
defMat('negroTapa', { type: 1, col: '#1a1b1e', rough: 0.45, bump: 0.16, scale: 1500 });
defMat('aluArena', { type: 1, col: '#c6c4bf', rough: 0.60, metal: 0.92, bump: 0.42, scale: 1050 }); // fundición en arena, sin pulir
defMat('escape', { type: 12, col: '#888888', rough: 0.30, metal: 1, par: [0.95, 0, 0, 0, 0, 0, 0, 0], scale: 0 });
defMat('fuego', { type: 17, col: [1.0, 0.72, 0.30], col2: [0.95, 0.20, 0.03], scale: 2.6, axis: [0.4, 0.2, 1], org: [0, 0, 0], par: [0.22, 2.4, 60, 0.45, 0, 0, 0, 0] });
defMat('niebla', { type: 17, col: [0.86, 0.92, 0.98], col2: [0.62, 0.74, 0.88], scale: 3.4, axis: [0, 0, 1], org: [0, 0, 0], par: [0.24, 2.0, 90, 0.8, 0, 0, 0, 0] });
defMat('aguaCal', { type: 14, col: '#c6c9cb', rough: 0.4, metal: 1 });
defMat('negroBrillo2', { type: 0, col: '#0e0f11', rough: 0.25, coat: 1, coatR: 0.08 }); defMat('gomaNeg', { type: 0, col: '#141517', rough: 0.48, spec: 0.8 });
export const DIR = -1; // el motor transversal gira en el mismo sentido que las ruedas
const D = Math.PI / 180; const mod = (a, n) => ((a % n) + n) % n; export const EM = 85 / 83; export const RC = 0.04297, LB = 0.1419, PASO = 0.088, IA = 11, IE = 12, TAPA = 0.214;
export const yCil = (i) => (1.5 - i) * PASO; export const ENC = [0, 540, 180, 360]; // cilindros 1..4
const dif = (a) => mod(a + 180, 360) - 180;
export const fase = (i, th) => mod(th - ENC[i], 720); // 0 = PMS de encendido
export const alza = (g) => (Math.abs(g) < 86 ? 0.005 * (1 + Math.cos((Math.PI * g) / 86)) : 0);
export const lvA = (i, th) => alza(dif((fase(i, th) - 470) / 2)), lvE = (i, th) => alza(dif((fase(i, th) - 250) / 2));
export const zBulon = (i, th) => { const f = (th - ENC[i]) * D; return RC * Math.cos(f) + Math.sqrt(LB * LB - (RC * Math.sin(f)) ** 2); };
const ejeV = (s, inc) => (inc > 0 ? RY(inc) : RY(inc)); // +Z local a lo largo de la válvula
export const VALV = [[-0.019, 0.0185, -IA, 'A'], [0.0185, 0.017, IE, 'E']];
// Correa dentada (paso 8): cigüeñal de 16 dientes, dos poleas de árbol de 32, rodillo en el ramal tenso y tensor en el flojo. El tensor se coloca donde la correa cierra con un número entero de dientes
export const PC = 0.008, R1 = (16 * PC) / (2 * Math.PI), R2 = (32 * PC) / (2 * Math.PI), YCOR = 0.2275; export const CA = [-0.0425, 0.339], CE = [0.0441, 0.339]; const RT = 0.024 + 0.0018;
const lazo = (cs) => { const n = cs.length, dir = cs.map((a, i) => { const b = cs[(i + 1) % n], dx = b.c[0] - a.c[0], dz = b.c[1] - a.c[1], m = Math.hypot(dx, dz); return Math.atan2(dz, dx) - Math.asin((a.s * a.r - b.s * b.r) / m); }); const P = []; const pt = (c, a) => [c.c[0] - c.s * c.r * Math.sin(a), c.c[1] + c.s * c.r * Math.cos(a)];
  for (let i = 0; i < n; i++) { const c = cs[i], ae = dir[(i + n - 1) % n], as = dir[i]; const g = c.s > 0 ? -mod(ae - as, 2 * Math.PI) : mod(as - ae, 2 * Math.PI); const k = Math.max(2, Math.ceil(Math.abs(g) / 0.04)); if (i) for (let q = 0; q <= k; q++) P.push(pt(c, ae + (g * q) / k)); else { cs.ini = ae; cs.g0 = g; } if (!i) P.push(pt(c, as)); } const c = cs[0], ae = cs.ini, k = Math.max(2, Math.ceil(Math.abs(cs.g0) / 0.04)); for (let q = 0; q <= k; q++) P.push(pt(c, ae + (cs.g0 * q) / k)); return P; };
export const RODILLO = [-0.0660, 0.170]; const CIRC = (x) => [{ c: [0, 0], r: R1, s: 1 }, { c: RODILLO, r: RT, s: -1 }, { c: CA, r: R2, s: 1 }, { c: CE, r: R2, s: 1 }, { c: [x, 0.150], r: RT, s: -1 }]; // el recorrido empieza donde la correa deja el cigüeñal, subiendo por la izquierda
const correa = (() => { const largo = (P) => P.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0); const N = Math.ceil(largo(lazo(CIRC(0.0700))) / PC + 0.1); let a = 0.0700, b = 0.020; for (let k = 0; k < 50; k++) { const m = (a + b) / 2; if (largo(lazo(CIRC(m))) < N * PC) a = m; else b = m; } const x = (a + b) / 2, P = lazo(CIRC(x)), s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, s, N, x, L: s[s.length - 1] }; })();
export const N_COR = correa.N, TENSOR = [correa.x, 0.150];
export const enCorrea = (u) => { const { P, s, L } = correa; u = mod(u, L); let a = 0, b = s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (s[m] <= u) a = m; else b = m; } const t = (u - s[a]) / Math.max(s[b] - s[a], 1e-9); return [P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t]; };
// Desfase de cada polea para que sus gargantas reciban los dientes de la correa (el diente va en el centro de cada segmento)
const desf = (c, r) => { let mejor = 0, z = -1e9; correa.P.forEach((p, i) => { if (Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - r) < 1e-5 && p[1] > z) { z = p[1]; mejor = correa.s[i] - Math.atan2(p[0] - c[0], p[1] - c[1]) * r; } }); const k = Math.ceil(mejor / PC); return (((k + 0.5) * PC - mejor) / r) / D; };
export const FA = desf(CA, R2), FE = desf(CE, R2), FC = (Math.atan2(correa.P[0][0], correa.P[0][1]) + (0.5 * PC) / R1) / D;
// Turbo: matriz de sus ejes propios (eje en Z, compresor hacia el volante) a los del motor
export const TURBO = mm(T(0.252, -0.108, 0.236), RX(90));
// Añade el motor a la escena. o.m: matriz al mundo; o.sin / o.solo: grupos; o.off(g): despiece en ejes del motor; o.corte: región que corta las fundiciones; o.turbo: giro del turbo (grados)
export function motor(e, th, o = {}) {
  const M0 = o.m ?? I, sin = new Set(o.sin ?? []), solo = o.solo ? new Set(o.solo) : null; const off = o.off ?? (() => [0, 0, 0]); const ve = (g) => (solo ? solo.has(g) : !sin.has(g));
  const pon = (g, n, mat, m = I, ex = {}) => { if (!ve(g)) return; const d = off(g) ?? [0, 0, 0]; e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, T(d[0], d[1], d[2]), m), { ...(o.op?.(g, n) ?? {}), ...ex }); };
  const fijo = (g) => (o.corte && (o.corta ? o.corta(g) : true) ? { corte: o.corte } : {});
  pon('bloque', 'e_bloque', 'aluFund', I, fijo('bloque')); pon('camisas', o.gas ? 'e_gasCil' : 'e_camisas', 'acero', I, fijo('camisas')); pon('culata', 'e_culata', 'aluFund', I, fijo('culata')); pon('carter', 'e_carter', 'aluFundOsc', I, fijo('carter')); pon('tapa', 'e_tapaC', 'carbonoT', I, fijo('tapa')); pon('tapa', 'e_tapaCTor', 'aceroPul', I);
  // Tren alternativo
  pon('ciguenal', 'e_ciguenal', 'acero', RY(DIR * th)); pon('correa', 'e_poleaC', 'aceroOsc', mm(T(0, YCOR, 0), RY(DIR * th + FC))); pon('volante', 'e_volante', 'acero', mm(T(0, -0.226, 0), RY(DIR * th))); pon('volante', 'e_volanteTor', 'aceroOsc', mm(T(0, -0.226, 0), RY(DIR * th)));
  for (let i = 0; i < 4; i++) { const y = yCil(i), f = (th - ENC[i]) * D, pz = zBulon(i, th), px = DIR * RC * Math.sin(f), pc = RC * Math.cos(f); const g = `piston${i + 1}`; const gg = ve('pistones') && (!o.cil || o.cil.includes(i)); if (!gg) continue; const d = off('pistones', i) ?? [0, 0, 0], md = T(d[0], d[1], d[2]);
    const P = (n, mat, m, ex) => e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, md, m), { ...(o.op?.(g, n) ?? {}), ...ex }); const incl = Math.atan2(-px, pz - pc) / D; const mb = mm(T(px, y, pc), RY(incl));
    P('e_piston', 'aluMec', T(0, y, pz), o.cortaPiston ? { corte: o.corte } : {}); P('e_segmentos', 'aceroOsc', T(0, y, pz), o.cortaPiston ? { corte: o.corte } : {}); P('e_bulon', 'aceroPul', T(0, y, pz)); P('e_biela', 'acero', mb); P('e_bielaTor', 'aceroOsc', mb); }
  // Distribución
  pon('arbolA', 'e_levaA', 'acero', mm(T(-0.0425, 0, 0.339), RY((DIR * th) / 2))); pon('arbolE', 'e_levaE', 'acero', mm(T(0.0441, 0, 0.339), RY((DIR * th) / 2)));
  for (const x of [-0.0425, 0.0441]) { pon('correa', 'e_poleaL', 'aluMec', mm(T(x, YCOR, 0.339), RY((DIR * th) / 2 + (x < 0 ? FA : FE)))); }
  if (ve('correa')) { const s0 = DIR * R1 * th * D; for (let k = 0; k < N_COR; k++) { const p = enCorrea(s0 + k * PC), q = enCorrea(s0 + k * PC + PC), a = Math.atan2(q[1] - p[1], q[0] - p[0]) / D; pon('correa', 'e_correaT', o.matCorrea ?? 'correa', mm(T((p[0] + q[0]) / 2, YCOR, (p[1] + q[1]) / 2), RY(-a))); } for (const [c, r] of [[TENSOR, 1], [RODILLO, 1]]) pon('correa', 'e_tensor', 'aluMec', mm(T(c[0], YCOR, c[1]), RY(((-DIR * th * R1) / 0.0258) * r))); }
  pon('dorso', 'e_dorso', 'negroTapa'); pon('tapaCor', 'e_tapaCor', 'carbono');
  if (ve('valvulas')) for (let i = 0; i < 4; i++) { if (o.cil && !o.cil.includes(i)) continue; for (const [x0, y0, inc, k] of VALV) for (const s of [-1, 1]) { const lv = k === 'A' ? lvA(i, th) : lvE(i, th); const d = off(k === 'A' ? 'valvA' : 'valvE', i) ?? [0, 0, 0]; const b = mm(M0, T(d[0], d[1], d[2]), T(x0, yCil(i) + s * y0, 0.2185), RY(inc)); const P = (n, mat, dz, sz = 1) => e.pon(n, mat, mm(b, T(0, 0, dz), sz === 1 ? I : S(1, 1, sz)), o.op?.('valvulas', n) ?? {});
    const Lm = 0.0372; P(k === 'A' ? 'e_valvA' : 'e_valvE', k === 'A' ? 'aceroPul' : 'aceroOsc', -lv); P('e_guia', 'laton', 0); P('e_muelleV', 'aceroOsc', 0.0565, (Lm - lv) / 0.036 ); P('e_platillo', 'aceroPul', 0.0565 + Lm - lv); P('e_taque', 'aceroPul', -lv); } }
  // Encendido e inyección
  for (let i = 0; i < 4; i++) { if (o.cil && !o.cil.includes(i)) continue; pon('bujias', 'e_bujia', 'aceroPul', T(0, yCil(i), 0.2235)); pon('bujias', 'e_bujiaCer', 'blanco', T(0, yCil(i), 0.2235)); pon('bobinas', 'e_bobina', 'negro', T(0, yCil(i), 0.305)); }
  pon('inyeccion', 'a_iny', 'negroMate'); pon('inyeccion', 'a_rampa', 'aluMec');
  pon('polea', 'e_polea', 'aluMec', mm(T(0, 0.256, 0), RY(DIR * th)));
  // Admisión: cilindro delantero, mariposa a la derecha y caja de conexiones a la izquierda
  pon('colecA', 'a_colec', 'colecNeg', I, o.cortaPlenum ? { corte: o.corte } : {}); pon('colecA', 'a_colecTor', 'aceroPul'); pon('mariposa', 'a_cuerpoM', 'aluFundOsc', I, o.cortaPlenum ? { corte: o.corte } : {}); pon('mariposa', 'a_cuerpoTor', 'aceroOsc'); pon('mariposa', 'a_mandoM', 'aluMec'); pon('mariposa', 'a_topeM', 'anodRojo'); pon('mariposa', 'a_clapeta', 'laton', mm(T(CPL[0], 0.184, CPL[1]), RZ(0), RX(90), RX(0), RY(o.gas ?? 0)));
  pon('regul', 'a_regul', 'aceroPul'); pon('regul', 'a_regulS', 'aluMec'); pon('captadores', 'e_capt', 'aluSatin'); pon('captadores', 'e_captN', 'negroMate'); pon('captadores', 'e_captA', 'anodNar');
  const CX = mm(T(...CAJAC), RY(-6)); pon('cajaC', 'a_cajaC', 'carbonoT', CX); pon('cajaC', 'a_cajaCTor', 'aceroPul', CX); CONEC.forEach(([y, c], i) => { const Q = mm(CX, T(-0.0445, y, 0.001), RY(-90), RZ(-90)); pon('cajaC', 'a_milM', 'aceroPul', Q); pon('cajaC', 'a_milA', c, Q); pon('cajaC', 'a_milB', 'negroMate', mm(Q, RZ(0))); });
  // Escape
  for (let k = 1; k <= 4; k++) pon('colector', `x_ramal${k}`, 'escape', I, { par: [o.calor ?? 0, 0, 0, 0], ...(o.cortaColector ? { corte: o.corte } : {}) }); pon('colector', 'x_bridas', 'acero'); pon('colector', 'x_colector', 'acero');
  turbo(e, o.turbo ?? 0, { m: mm(M0, TURBO), ve: (g) => ve('turbo') && (!o.veT || o.veT(g)), off: o.offT, corte: o.corteT, tubo: o.tubo ?? false, op: o.opT, giraC: o.giraC ?? GIRAC });
  pon('accesorios', 'e_alternador', 'aluFund', mm(T(-0.165, 0.10, -0.012), RZ(0))); pon('accesorios', 'e_arranque', 'aluMec', mm(T(-0.152, -0.115, -0.045), RY(200)));
  if (ve('mazos')) { const d = off('mazos') ?? [0, 0, 0]; for (const [p, r, mat] of MAZOS) e.tubo(p, r, mat, mm(M0, T(...d)), { seg: 14, ...(o.op?.('mazos', 'mazo') ?? {}) }); }
}
// Colector: centro del cilindro, caja de conexiones y sus seis conectores (posición y color del anillo)
export const CPL = [-0.196, 0.338], CAJAC = [-0.196, -0.098, 0.3905], GIRAC = 30; export const CONEC = [[-0.073, 'anodAm'], [-0.045, 'anodVerde'], [-0.017, 'anodAzul'], [0.013, 'aluMec'], [0.043, 'anodNar'], [0.071, 'anodRojo']];
export const MAZOS = (() => { const l = []; CONEC.forEach(([y], i) => { const Y = CAJAC[1] + y; l.push([suave([[-0.282, Y, 0.350], [-0.2835, Y + 0.002, 0.330], [-0.279 - (i % 2) * 0.004, Y * 0.9 - 0.012, 0.290], [-0.268, Y * 0.72 - 0.03, 0.235], [-0.250, Y * 0.5 - 0.05, 0.180]], 8), 0.0042, 'mallaNeg']); }); for (const [i, y] of [0.176, 0.148, 0.120, 0.092, 0.064].entries()) l.push([suave([[-0.0415, y, 0.420], [-0.034, y - 0.004, 0.428], [-0.018, y - 0.022, 0.431 + (i % 2) * 0.006], [0.010, y - 0.060, 0.426 + (i % 3) * 0.004], [0.030, 0.02 - i * 0.012, 0.420], [0.046, -0.06 - i * 0.008, 0.414], [0.050, -0.16, 0.402 + i * 0.004]], 8), 0.0048, 'mallaNeg']); for (let i = 0; i < 4; i++) { const y = yCil(i); l.push([suave([[-0.152, y, 0.366], [-0.156, y + 0.012, 0.378], [-0.150, y + 0.030, 0.392], [-0.118, y + 0.042, 0.402], [-0.098, y + 0.030, 0.396]], 8), 0.0032, 'mallaNeg']); }
  l.push([suave([[-0.148, 0.106, 0.412], [-0.140, 0.080, 0.428], [-0.118, 0.052, 0.440], [-0.086, 0.030, 0.436], [-0.060, 0.012, 0.424], [-0.010, -0.010, 0.418], [0.040, -0.02, 0.410]], 10), 0.0058, 'malla']); return l; })();
export function turbo(e, w, o = {}) { const GC = RZ(o.giraC ?? 0); const M0 = o.m ?? I, ve = o.ve ?? (() => true), off = o.off ?? (() => 0); const pon = (g, n, mat, m = I, ex = {}) => { if (ve(g)) e.pon(n, mat, mm(M0, T(0, 0, off(g) ?? 0), m), { ...(o.op?.(g, n) ?? {}), ...ex }); }; const c = o.corte ? { corte: o.corte } : {};
  pon('compresor', 't_compresorC', 'aluFund', GC, c); pon('compresor', 't_tor', 'aceroOsc', GC, c); pon('centro', 't_centro', 'hierro', I, c); pon('turbina', 't_turbinaC', 'hierro', I, { ...c, emis: (o.calor ?? 0) * 0.0 }); pon('turbina', 't_abrazadera', 'acero');
  pon('ruedaC', 't_ruedaC', 'aluMec', RZ(w)); pon('ruedaT', 't_ruedaT', 'aceroTem', RZ(w)); pon('eje', 't_eje', 'aceroPul', RZ(w)); pon('brida', 't_brida', 'anodAzul', I, c); if (o.tubo !== false && o.tubo !== 'bajante') pon('tubo', 't_tubo', 'carbono'); if (o.tubo !== false) pon('bajante', 'x_bajante', 'escape', I, { par: [0, 0, 0, 0] }); }
