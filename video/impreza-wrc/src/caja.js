// Transmisión del Impreza WRC: embrague multidisco, caja longitudinal de seis marchas con el diferencial delantero dentro, central activo detrás y grupo trasero.
// Ejes de la caja: x atrás desde la cara trasera del motor, y derecha, z arriba, origen en el eje del cigüeñal. Metros.
import { defMat, mm, T, RX, RY, RZ, S, I, V, ap, entre } from './motor3.js';
import { estado, pista, girS, YG, YA, ZE, ZS, BAR, conico, semieje, RCON } from './transmision.js';
export { estado, RCON } from './transmision.js';
defMat('magnesio', { type: 1, col: '#a7a192', rough: 0.46, metal: 1, bump: 0.24, scale: 1400 }); defMat('magnesio2', { type: 1, col: '#96907f', rough: 0.48, metal: 1, bump: 0.24, scale: 1400 });
defMat('carbMate', { type: 4, col: '#2c2d30', rough: 0.55, metal: 0.25, bump: 0.35, scale: 520, coat: 0.12, coatR: 0.35 }); defMat('titEmb', { type: 2, col: '#a79d90', rough: 0.28, metal: 1, bump: 0.08, scale: 5200 });
defMat('gomaAzul', { type: 0, col: '#1b4fa8', rough: 0.45, spec: 0.8 }); defMat('laton2', { type: 2, col: '#c0a04c', rough: 0.24, metal: 1, bump: 0.06, scale: 5200 }); defMat('ecuNegra', { type: 1, col: '#1b1d20', rough: 0.46, bump: 0.12, scale: 1500, coat: 0.3, coatR: 0.3 });
const D = Math.PI / 180, B1 = Math.atan2(0.060, 0.064) / D;
export const LS = -0.0877, XD = 0.240, XC = 0.684; const X0 = 0.230;
// Ejes heredados (árboles a lo largo de -y) → longitudinales (+x) con el secundario justo debajo del primario
export const GIRO = mm(T(X0, 0, 0), RZ(90), RY(B1)); export const XG = YG.map((y) => X0 - y), XA = YA.map((y) => X0 - y);
export const thMotor = (s) => -s.thE; // giro del cigüeñal (sentido horario visto de frente) que corresponde al estado
const haz = (e, M0, o) => { const sin = new Set(o.sin ?? []), solo = o.solo ? new Set(o.solo) : null, off = o.off ?? (() => null), ve = (g) => (solo ? solo.has(g) : !sin.has(g)); const pon = (g, n, mat, m = I, ex = {}) => { if (!ve(g)) return; const d = off(g, n) ?? [0, 0, 0]; e.pon(n, o.mat?.(g, n, mat) ?? mat, mm(M0, T(d[0], d[1], d[2]), m), { ...(o.op?.(g, n) ?? {}), ...ex }); }; return { ve, pon, off }; };
// Embrague de cuatro discos de carbono. x: despiece 0..1; ab: desembragado 0..1
export function embrague(e, th, o = {}) { const M0 = o.m ?? I, x = o.x ?? 0, ab = o.ab ?? 0; const { pon } = haz(e, M0, o); const R = RX(th), c = o.corte ? { corte: o.corte } : {}; const X = (d) => mm(T(d, 0, 0), R); const N = 4;
  if (o.volante) { pon('volante', 'e_volante', 'acero', mm(T(-0.007 - 0.10 * x, 0, 0), R, RZ(90)), c); }
  pon('cesta', 'l_embCesta', 'titEmb', X(0.30 * x), c); pon('cesta', 'l_embTor', 'aceroOsc', X(0.30 * x), c); pon('cubo', 'l_embCubo', 'acero', mm(T(0.215 * x, 0, 0), RX(o.thS ?? th)), c);
  for (let i = 0; i < N * 2 - 1; i++) { const d = i % 2 === 0; pon(d ? 'discos' : 'platos', d ? 'l_embDisco' : 'l_embPlato', 'carbMate', d ? mm(T(0.0045 + i * (0.0053 + ab * 0.0006) + x * (0.012 + i * 0.024), 0, 0), RX(o.thS ?? th)) : X(0.0045 + i * (0.0053 + ab * 0.0006) + x * (0.012 + i * 0.024)), c); }
  const z = 0.0045 + (N * 2 - 1) * 0.0053 + 0.0015 + ab * 0.0045; pon('empuje', 'l_embEmpuje', 'carbMate', X(z + x * 0.186), c); pon('muelle', 'l_embMuelle', 'aceroOsc', X(0.0505 + x * 0.350), c); pon('collarin', 'l_collarin', 'aluMec', T(0.0615 - ab * 0.003 + x * 0.40, 0, 0), c); }
// Diferencial activo (delantero y trasero). Eje Z. p: presión 0..1; x: despiece; gi, gd: giro de los planetarios; el paquete va en el lado +Z
export const ND = 5;
export const ZCIL = 0.0965; // cilindro hidráulico
export function difActivo(e, o = {}) { const M0 = o.m ?? I, x = o.x ?? 0, p = o.p ?? 0, gi = o.gi ?? 0, gd = o.gd ?? 0; const { pon } = haz(e, M0, o); const c = o.corte ? { corte: o.corte } : {}, ct = o.corteTor ? { corte: o.corteTor } : c; const Z = (d, r = 0) => mm(T(0, 0, d), RZ(r)); const h = 0.00057 * (1 - p); // holgura entre discos sin presión: las nueve suman el recorrido del pistón dentro de su cilindro
  pon('carcasa', 'd_carcasa', o.matCar ?? 'aluMec', Z(-0.30 * x), c); pon('carcasa', 'd_corTor', 'aceroOsc', Z(-0.36 * x), ct); pon('cruceta', 'd_cruz', 'aceroPul'); for (let q = 0; q < 4; q++) pon('satelites', 'd_sat', 'acero', mm(RZ(q * 90), RY(90), RZ((q % 2 ? 1 : -1) * (gi - gd) * 0.8 + 18), T(0, 0, 0.02 * x)));
  pon('planetarios', 'd_plan', 'acero', Z(0.045 * x, gd)); pon('planetarios', 'd_plan', 'acero', mm(RX(180), Z(0.045 * x, -gi))); pon('apoyo', 'v_apoyo', 'aluMec', mm(RX(180), Z(0.026 + 0.12 * x)), c);
  const z0 = 0.0262, paso = 0.00215 + h; for (let q = 0; q < ND * 2; q++) { const d = q % 2 === 1; pon(d ? 'discos' : 'aceros', d ? 'd_disco' : 'd_acero', d ? 'sinter' : 'aceroDisco', Z(z0 + 0.001 + q * paso + x * (0.115 + q * 0.0125), d ? gd : 0), c); } const zp = z0 + 0.0056 + (ND * 2 - 1) * paso; pon('presion', 'v_presion', 'aceroOsc', Z(zp + x * 0.245), c);
  pon('tapa', 'v_tapa', o.matCar ?? 'aluMec', Z(0.33 * x), c); pon('tapa', 'd_tapaTor', 'aceroOsc', Z(0.36 * x), ct); const ze = zp + 0.0204; pon('empuje', 'v_empuje', 'acero', Z(ze + x * 0.395), c); pon('agujas', 'v_agujas', 'aceroPul', Z(ze + 0.0105 + x * 0.425), c); pon('piston', 'v_piston', 'aluMec', Z(ze + 0.0230 + x * 0.465), c); pon('piston', 'v_juntas', 'gomaNeg', Z(ze + 0.0230 + x * 0.465), c); pon('cilindro', 'v_cilindro', 'anodAzul2', Z(ZCIL + x * 0.52), c); pon('cilindro', 'v_racor', 'anodRojo', Z(ZCIL + x * 0.52)); }
defMat('anodAzul2', { type: 0, col: '#28456f', rough: 0.30, metal: 0.9 });
// Diferencial central: planetario y embrague de discos. Eje X; p: presión 0..1; wp, ws, wc: giros de portasatélites, planeta (delante) y corona (detrás)
export function difCentral(e, o = {}) { const M0 = o.m ?? I, x = o.x ?? 0, p = o.p ?? 0, wp = o.wp ?? 0, ws = o.ws ?? wp, wc = o.wc ?? wp; const { pon } = haz(e, M0, o); const c = o.corte ? { corte: o.corte } : {}; const X = (d, w = 0) => mm(T(d, 0, 0), RX(w));
  pon('porta', 'n_porta', 'aluMec', X(-0.10 * x, wp), c); for (let q = 0; q < 5; q++) { const a = q * 72; pon('satelites', 'n_sat', 'acero', mm(X(-0.02 * x, wp + a), T(0, 0.045, 0), RX(-(ws - wp) * 2 + 12 - a * 2 * 0 + (a * 30) / 15 * 1)), c); }
  pon('solar', 'n_solar', 'aceroPul', X(0.06 * x, ws), c); pon('corona', 'n_corona', 'aceroOsc', X(0.17 * x, wc), c); pon('cubo', 'n_cubo', 'acero', X(0.17 * x + 0.105 * x, ws), c);
  const N = 6, z0 = 0.0185, paso = 0.00224 + 0.00112 * (1 - p); for (let q = 0; q < N * 2; q++) { const d = q % 2 === 1; pon(d ? 'discos' : 'aceros', d ? 'h_disco' : 'h_acero', d ? 'sinter' : 'aceroDisco', mm(X(z0 + 0.0014 + q * paso + x * (0.315 + q * 0.0125), d ? ws : wc), S(0.8, 1, 1)), c); } // las lengüetas de los discos de acero van en las ranuras de la campana
  const zp = z0 + 0.0098 + (N * 2 - 1) * paso; pon('piston', 'h_piston', 'aluMec', mm(X(zp + x * 0.49, wc)), c); pon('salida', 'n_salida', 'aluMec', X(x * 0.56, wc), c); pon('salida', 'n_brida', 'acero', X(0.146 + x * 0.60, wc), c); }
// Caja completa. s: estado; o.x: despiece de la caja (0..1); o.pD, o.pC: presión de los diferenciales delantero y central; o.wF, o.wR: giro del árbol del piñón y del árbol trasero
export function cajaL(e, s, o = {}) { const M0 = o.m ?? I; const { pon, ve, off } = haz(e, M0, o); const c = o.corte ? { corte: o.corte } : {}; const wS = -s.thS, wF = o.wF ?? wS, wR = o.wR ?? wS; const G = GIRO;
  pon('carcasa', 'l_carcasa', 'magnesio', I, c); pon('carcasa', 'l_tornillos', 'aceroOsc', I, c); pon('trasera', 'l_trasera', 'magnesio', I, o.corteT ? { corte: o.corteT } : c); pon('rodam', 'l_rodam', 'aceroPul', I);
  pon('primario', 'l_ejeE', 'acero', RX(-s.thE)); pon('secundario', 'l_ejeS', 'acero', mm(T(0, 0, LS), RX(wS), T(0, 0, -LS)));
  const K = (y) => mm(G, T(0, y, 0)); const TS = T(0.060, 0, -0.064);
  for (let q = 0; q < 6; q++) { pon('primario', `g_ent${q + 1}`, o.col?.(q, 0) ?? 'aceroPul', mm(K(YG[q]), RY(s.thE))); pon('secundario', `g_sal${q + 1}`, o.col?.(q, 1) ?? 'aceroPul', mm(K(YG[q]), TS, RY(girS(q, s.thE)))); }
  for (let q = 0; q < 3; q++) { const y = YA[q] + pista(q, s.g); pon('anillos', 'g_anillo', 'laton2', mm(K(y), TS, RY(s.thS))); pon('horquillas', 'g_horquilla', 'aluMec', K(y)); } pon('barril', 'g_barril', 'aceroOsc', mm(G, T(BAR[0], 0, BAR[1]), RY(179.5 - s.g))); pon('barril', 'g_varilla', 'aceroPul', G);
  if (ve('pinon')) { const d = off('pinon') ?? [0, 0, 0]; pon('pinon', 'l_pinon', 'acero', mm(T(XD, 0, LS), RX(wF), RY(90))); }
  if (ve('delantero')) { const d = off('delantero') ?? [0, 0, 0], Q = mm(M0, T(XD + d[0], d[1], LS + d[2])); const op = o.op?.('delantero') ?? {}; // corona cónica y diferencial, eje de las ruedas en y
    e.pon('d_conCor', o.mat?.('delantero', 'd_conCor') ?? 'acero', mm(Q, S(0.92), RX(-90), RZ(-wF / RCON + 180 / 41)), op); difActivo(e, { m: mm(Q, RX(-90), RZ(-wF / RCON), S(0.78), T(0, 0, 0.012)), p: o.pD ?? 0, gi: o.dD ?? 0, gd: -(o.dD ?? 0), op: () => op, corte: o.corteD, ...(o.difD ?? {}) }); }
  if (ve('central')) { const d = off('central') ?? [0, 0, 0]; difCentral(e, { m: mm(M0, T(XC - 0.040 + d[0], d[1], LS + d[2])), p: o.pC ?? 0, wp: wS, ws: wF, wc: wR, op: () => o.op?.('central') ?? {}, corte: o.corteC, ...(o.difC ?? {}) }); }
  if (ve('embrague')) { const d = off('embrague') ?? [0, 0, 0]; embrague(e, -s.thE, { m: mm(M0, T(0.013 + d[0], d[1], d[2])), op: () => o.op?.('embrague') ?? {}, corte: o.corteE, ...(o.emb ?? {}) }); } }
// Actuador electrohidráulico del cambio (eje X). q: carrera del vástago en metros
export function actuador(e, o = {}) { const M0 = o.m ?? I, p = (n, mat, m = I) => e.pon(n, mat, mm(M0, m), o.op ?? {}); p('l_actCuerpo', 'aluMec'); p('l_actVast', 'aceroPul', T(o.q ?? 0, 0, 0)); p('l_actSol', 'negroBrillo2'); }
// Central hidráulica con acumulador y tres válvulas proporcionales; centralita
export function hidraulica(e, o = {}) { const M0 = o.m ?? I, g = o.act ?? [0, 0, 0]; const { pon } = haz(e, M0, o); pon('bomba', 'u_bomba', 'aluFund'); pon('acumulador', 'u_acumula', 'negroBrillo2', T(-0.055, 0.105, -0.045)); pon('bloque', 'u_bloque', 'anodAzul2', T(0.020, 0.105 - 0.0, 0.0 + 0.0), {}); for (let i = 0; i < 3; i++) pon('bloque', 'u_valv', 'aluMec', T(0.020 + (i - 1) * 0.046, 0.105, 0), g[i] ? { emis: [0.0, 0.0, 0.0] } : {}); }
