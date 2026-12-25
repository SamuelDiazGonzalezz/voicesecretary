// La suspensión: foto → 3D, cuatro McPherson, amortiguador en sección, recorrido, depósitos y topes, aterrizaje y geometría.
import { T, mm, I, S, RX, RY, RZ, ap, caja as luzCaja, defMat, MAT, PLATO, V as Ve, entre, suave, tramo } from '../motor3.js';
import { V, F, P, pausa } from '../linea.js'; import { sat, mez, pr, cur, pe, ida, via, camara, azar, rui } from '../curvas.js'; import { plano, estudio, CORTE, plan } from './base.js';
import { todo } from '../conjunto.js'; import { coche, rueda } from '../coche.js'; import { esquina, ejeSusp, cinematica, matLado, cortaDep, W0, B0, T0 } from '../suspension.js'; import { flecha } from '../extras.js'; import { AZULC } from './p2.js';
// ───── la foto del paso de rueda se convierte en el modelo; la chapa pasa a rayos X y se ven los cuatro McPherson
const iFoto = V(76) + 1.2; export const FOTO = { ini: V(76) - 0.02, fin: V(76) + 2.3 };
const CAM0 = [-0.142, -5.0, 0.4137, -0.142, 0, 0.4137, 9.26];
plano('mcpherson', iFoto, V(78) - 0.12, { tres: (u, D) => { const e = estudio('claro', [1.1, 0, 0.5], 1.9, 1, { pos: { ao: 0.45 }, suelo: { ...PLATO.claro.suelo, z: -0.17 } }); const b = pe(u, 1.4, 3.4, cur.es), x = mez(-0.9, 3.9, pe(u, 2.6, 5.2, cur.es)), osc = pe(u, 3.8, 4.9);
  const dz = (eje, l) => mez(-0.09, -0.02, b) + osc * 0.050 * Math.sin((eje === 'del' ? 5.1 : 4.6) * u + (l === 'I' ? 0 : 2.2) + (eje === 'del' ? 0 : 1.1)); const g = 200 * Math.max(0, u - 3.4) ** 2 / (1 + Math.max(0, u - 3.4)) * 0.9; const mr = 1 - pe(u, 1.35, 2.75, cur.es);
  e.region([plan([-1, 0, 0], [x, 0, 0])], CORTE); const cub = u < 5.2, op = pe(u, 2.6, 3.6);
  todo(e, { sin: ['interior', 'jaula', 'motor', 'refrig', 'escape', 'transmision', ...(cub ? [] : ['cuerpo', 'casco'])], dz, rueda: g, op: (q) => (q === 'cuerpo' || q === 'casco' ? { corte: 1 } : {}), sinSusp: ['rueda'] });
  for (const eje of ['del', 'tras']) for (const lado of ['I', 'D']) { const f = eje === 'del' && lado === 'I'; if (f && u < 1.3) continue; esquina(e, { eje, lado, dz: dz(eje, lado), gira: f ? g - 70 * mr : g, solo: ['rueda'], off: () => (f ? [-1.15 * mr ** 1.4, 0.95 * mr ** 0.8, -0.10 * mr] : [0, 0, 0]) }); }
  if (op > 0.01) coche(e, { pintura: 'pielClara', vidrio: 'pielClara', ruedas: false, sin: ['interior'], op: { par: [0, 0, 0, op] }, sinPieza: ['c_bajos', 'c_pasos', 'c_tina'] });
  return camara(e, [[0, ...CAM0], [1.3, ...CAM0], [4.6, -2.3, -4.2, 1.5, 0.95, 0, 0.42, 25], [D, 0.2, -4.7, 2.3, 1.22, 0, 0.40, 26]], u, { v0: 0, v1: 0.6 }); } });
// ───── amortiguador puesto en vertical, con el anclaje superior fijo en (0, 0, H)
const UN = Ve.norm([-36, 106, -520]); const VERT = (() => { const z = Ve.mul(UN, -1), x = Ve.norm(Ve.sub([1, 0, 0], Ve.mul(z, z[0]))), y = Ve.cross(z, x); return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0]; })(); export const pie = (H, g = 0) => mm(T(0, 0, H), RZ(g), VERT, T(...Ve.mul(T0, -1)));
defMat('trazo', { type: 9, col: '#3c9be8' }); defMat('trazoG', { type: 9, col: '#9aa4b0' }); defMat('aceiteF', { type: 16, col: '#f0a52c', par: [0.6, 1.0, 0, 0.12, 0, 0, 0, 0] });
// golpes de rueda: compresión (m) en función del tiempo, con dos baches grandes y rizado
const BACHE = (u) => 0.060 * Math.exp(-(((u - 1.7) / 0.16) ** 2)) + 0.085 * Math.exp(-(((u - 3.3) / 0.18) ** 2)) + 0.075 * Math.exp(-(((u - 4.7) / 0.15) ** 2)) + 0.012 * Math.sin(u * 9.0) + 0.008 * Math.sin(u * 14.3 + 1);
// corriente de aceite a través del pistón: trazos cuya fase sigue al recorrido, así que invierten el sentido en la extensión
const corriente = (e, M, c, k = 1, op = 1) => { const su = mm(M, c.sup), al = c.estira, f = al * 34; for (const s of [-1, 1]) { const p = [[16, 470], [17, 440], [18.4, 412], [18.6, 399], [18.6, 373], [19.5, 363], [24.5, 351], [25.8, 335], [25.8, 285]].map(([x, d]) => [s * x * 0.001, -0.0026, -d * 0.001]); e.tubo(suave(p, 8), 0.0016 * k, 'aceiteF', mm(M, T(...T0), RX(c.psi), INV, I), { seg: 10, par: [f, 0.030, 0, op], emis: 1.7, maxCapas: 12 }); } };
const INV = (() => { const v = VERT; return [v[0], v[4], v[8], 0, v[1], v[5], v[9], 0, v[2], v[6], v[10], 0]; })(); // ejes del amortiguador → ejes del coche
const interiorAm = (e, M, dz, o = {}) => { esquina(e, { lado: 'D', solo: o.solo ?? ['amort', 'amortInt', 'anclaje', 'muelles', 'deposito', 'aceite'], aceite: true, dz, m: M, corte: 1, corteDep: 2, off: o.off, mat: o.mat, op: (g) => (g === 'muelles' ? { corte: 1 } : {}) }); return cinematica(dz, 0); };
const abreDep = (e, M, dz, q = 0) => { const p = cortaDep(M, cinematica(dz, 0), [0, -1, 0]); e.region([[p[0], p[1], p[2], p[3] - q]], CORTE); };
plano('amortiguador', V(78) - 0.12, F(78) + 0.30, { cola: 0.34, tres: (u, D) => { const e = estudio('grafito', [0, 0, 0.30], 0.42, 1.1, { pos: { ao: 0.12 } }); e.suelo = null; const dz = BACHE(u); const M = pie(0.66, 0); const ab = pe(u, 0.7, 1.9, cur.es);
  e.region([plan([0, -1, 0], [0, -mez(0.075, 0, ab), 0])], CORTE); abreDep(e, M, dz, mez(0.05, 0, ab)); const c = interiorAm(e, M, dz); if (ab > 0.98) corriente(e, M, c, 1, pe(u, 1.9, 2.3));
  return camara(e, [[0, -0.62, -1.50, 0.62, -0.02, 0, 0.36, 24], [2.5, -0.20, -1.02, 0.34, 0.0, 0, 0.24, 21], [D, 0.10, -0.62, 0.25, 0.0, 0, 0.19, 19]], u, { v0: 0.6, v1: 0.6 }); } });

// ───── recorrido: 275 mm en tierra (de extensión a compresión) y asfalto, más bajo y duro
export const RT = 0.275; const REC = (u) => -RT / 2 + RT * pe(u, 0.9, 1.9, cur.es) - RT * pe(u, 2.5, 3.5, cur.es) + RT * 0.62 * pe(u, 3.9, 4.8, cur.es);
plano('recorrido', V(79) - 0.12, V(81) - 0.12, { tres: (u, D) => { const e = estudio('claro', [0, -0.7, 0.45], 0.8, 1, { pos: { ao: 0.3 }, suelo: { ...PLATO.claro.suelo, z: -0.18 } }); const dz = REC(u); esquina(e, { lado: 'I', dz, tierra: true, sin: ['conducto'] }); for (const y of [0.2]) e.pon('s_cuna', 'negroMate', I); return camara(e, [[0, -2.3, -1.25, 0.78, 0.0, -0.66, 0.42, 27], [D, -2.55, -0.60, 0.62, 0.0, -0.66, 0.42, 25]], u, { v0: 0.6, v1: 0.6, sx: -0.12 }); } });
export const ASF = (u) => pe(u, 1.2, 2.5, cur.es), altura = (k) => mez(0.060, -0.004, k);
plano('asfalto', V(81) - 0.12, V(82) - 0.12, { tres: (u, D) => { const e = estudio('claro', [0.6, 0, 0.6], 1.7, 1, { pos: { ao: 0.6 } }); const k = ASF(u), h = altura(k); // altura de la carrocería sobre su posición de asfalto
  const os = 0.024 * (1 - k) + 0.005 * k; const w = k > 0.5 ? 12 : 5.0; const M = mm(T(0, 0, h + os * Math.sin(w * u)), RX(0.5 * (1 - k) * Math.sin(3.7 * u + 1))); const dz = -(h + os * Math.sin(w * u));
  todo(e, { m: M, dz: 0, sin: ['interior', 'motor', 'refrig', 'escape', 'transmision', 'suspension', 'jaula'] }); for (const eje of ['del', 'tras']) ejeSusp(e, eje, { m: M, dz: [dz, dz], tierra: k < 0.5, sin: ['conducto'] });
  return camara(e, [[0, -5.3, -1.25, 0.72, 0.2, 0, 0.62, 21], [D, -5.35, -0.45, 0.66, 0.2, 0, 0.60, 20]], u, { v0: 0.6, v1: 0.6 }); } });

// ───── muelles fuera: depósito externo y tope hidráulico interno
export const tMu = P(82, 'muelles') - V(82) + 0.12, tDe = P(83, 'depósitos') - V(82) + 0.12, tTo = P(83, 'topes') - V(82) + 0.12;
const GOLPE = (u) => 0.030 * Math.sin(u * 2.6) * (1 - pe(u, tTo - 0.8, tTo)) + 0.052 * ida(u, tDe - 0.1, tDe + 0.7, tDe + 0.9, tDe + 1.7, cur.es) + 0.112 * pe(u, tTo - 0.1, tTo + 1.5, cur.sal);
plano('topes', V(82) - 0.12, V(84) - 0.06, { tres: (u, D) => { const e = estudio('grafito', [0, 0, 0.30], 0.42, 1.1, { pos: { ao: 0.12 } }); e.suelo = null; const dz = GOLPE(u), M = pie(0.66, 0); const s = pe(u, tMu - 0.15, tMu + 1.0, cur.ent), ab = pe(u, tDe - 0.9, tDe - 0.1, cur.es), ac = pe(u, tTo - 1.0, tTo - 0.2, cur.es);
  e.region([plan([0, -1, 0], [0, -mez(0.075, 0, ac), 0])], CORTE); abreDep(e, M, dz, mez(0.05, 0, ab)); interiorAm(e, M, dz, { off: (g) => (g === 'muelles' ? [Ve.mul(UN, -0.62 * s)[0], Ve.mul(UN, -0.62 * s)[1], Ve.mul(UN, -0.62 * s)[2]] : g === 'anclaje' ? Ve.mul(UN, -0.62 * s) : [0, 0, 0]) });
  return camara(e, [[0, -0.75, -1.35, 0.62, -0.02, 0, 0.34, 25], [tMu + 0.4, -0.50, -1.12, 0.50, -0.04, 0, 0.25, 24], [tDe, -0.50, -0.80, 0.34, -0.09, -0.04, 0.16, 20], [tDe + 0.8, -0.46, -0.78, 0.33, -0.09, -0.04, 0.16, 20], [tTo + 0.1, -0.10, -0.62, 0.26, 0, 0, 0.165, 17], [D, 0.02, -0.60, 0.25, -0.004, 0, 0.170, 15]], u, { v0: 0.6, v1: 0.6 }); } });

// ───── aterrizaje: caída libre, compresión y asentamiento sin rebote; cada eje toca el suelo en su momento
const tAt = P(84, 'aterrizajes') - V(84) + 0.06; const CA = 1.05, XV = 3.1; // aceleración y avance a cámara lenta
const altEje = (u, tc) => { const v = -CA * 1.55; if (u < tc) { const q = tc - u; return 0.137 - v * q - 0.5 * CA * q * q; } const t = u - tc, w = 3.6, z = 0.62, wd = w * Math.sqrt(1 - z * z), x0 = 0.137; return Math.exp(-z * w * t) * (x0 * Math.cos(wd * t) + ((v + z * w * x0) / wd) * Math.sin(wd * t)); };
const libre = (u, tc) => { if (u < tc) return altEje(u, tc); const t = u - tc, v = -CA * 1.55, w = 3.6, z = 0.05, wd = w * Math.sqrt(1 - z * z), x0 = 0.137; return Math.exp(-z * w * t) * (x0 * Math.cos(wd * t) + ((v + z * w * x0) / wd) * Math.sin(wd * t)); };
export const vuelo = (u) => { const hd = altEje(u, tAt + 0.10), ht = altEje(u, tAt - 0.06); const x = -XV * (u - tAt); return { hd, ht, x, M: mm(T(x, 0, hd), RY((-Math.atan2(ht - hd, 2.48) * 180) / Math.PI)), cg: [x + 1.15, 0, 0.47 + hd + (ht - hd) * 0.464] }; };
plano('aterrizaje', V(84) - 0.06, pausa(85).t0, { tres: (u, D) => { const q = vuelo(u); const e = estudio('grafito', [q.x + 1.2, 0, 0.6], 2.0, 1, { pos: { ao: 0.7, bloom: 0.07 } }); const lim = (h) => Math.max(-0.137, -h); coche(e, { m: q.M, ruedas: false }); e.pon('b_tina', 'blancoCoche', q.M);
  ejeSusp(e, 'del', { m: q.M, dz: [lim(q.hd), lim(q.hd)], tierra: true, gira: ((-q.x) / 0.325) * 57.3 }); ejeSusp(e, 'tras', { m: q.M, dz: [lim(q.ht), lim(q.ht)], tierra: true, gira: ((-q.x) / 0.325) * 57.3 });
  const tr = [], fan = []; for (let i = 0; i <= 90; i++) { const t = Math.max(-0.5, u - 3.4) + ((u - Math.max(-0.5, u - 3.4)) * i) / 90; tr.push(vuelo(t).cg.map((v, j) => (j === 1 ? -1.02 : v))); } e.tubo(tr, 0.008, 'trazo', I, { seg: 10, emis: 1 });
  if (u > tAt + 0.1) { const cgL = (t) => { const v = vuelo(t); const h = (libre(t, tAt + 0.10) + libre(t, tAt - 0.06)) / 2; return [v.x + 1.15, -1.02, 0.47 + h]; }; const n = 80, t0 = Math.max(tAt + 0.05, u - 3.4); fan.push(...Array.from({ length: n + 1 }, (_, i) => cgL(t0 + ((u - t0) * i) / n))); e.tubo(fan, 0.0055, 'trazoG', I, { seg: 8, emis: 0.8 }); }
  const zs = 0.8 * Math.max(0, (q.hd + q.ht) / 2); return camara(e, [[0, q.x - 1.9, -6.4, 0.72 + zs * 0.4, q.x + 1.05, 0, 0.66 + zs, 28], [tAt, q.x - 0.9, -6.1, 0.72, q.x + 1.15, 0, 0.64 + zs, 27], [D, q.x + 0.4, -5.6, 0.80, q.x + 1.35, 0, 0.66 + zs, 26]], u, { v0: 0.6, v1: 0.6 }); } });

// ───── mangueta, trapecios y barra estabilizadora: se iluminan al nombrarlos
defMat('resalte', { type: 0, col: '#ffffff', rough: 0.34, metal: 0.35, coat: 0.5, coatR: 0.12 }); defMat('fuerza', { type: 0, col: '#1f7fe0', rough: 0.35, coat: 0.6, coatR: 0.1 });
const AZR = [0.016, 0.20, 0.62], NEG = [0.030, 0.031, 0.034], ORO = [0.62, 0.40, 0.13]; const mz3 = (a, b, k) => a.map((v, i) => mez(v, b[i], k));
const tMa = P(86, 'trapecios') - V(85) + 0.12, tBa = P(86, 'barras') - V(85) + 0.12, tMe = P(86, 'mecanizados') - V(85) + 0.12, FMAN = P(86, 'soportar') - 0.10;
plano('manguetas', V(85) - 0.12, FMAN, { tres: (u, D) => { const e = estudio('claro', [0.08, -0.6, 0.35], 0.55, 1, { pos: { ao: 0.16 }, suelo: { ...PLATO.claro.suelo, z: -0.02 } }); const kM = ida(u, 0.05, 0.35, tMa - 0.25, tMa + 0.05, cur.es), kT = ida(u, tMa - 0.12, tMa + 0.2, tBa - 0.2, tBa + 0.1, cur.es), kB = ida(u, tBa - 0.12, tBa + 0.2, tMe - 0.25, tMe + 0.1, cur.es);
  const cl = { brazo: mz3(NEG, AZR, kT), estab: mz3(NEG, AZR, kB) }; esquina(e, { lado: 'I', dz: -0.02, solo: ['amort', 'anclaje', 'muelles', 'deposito', 'mangueta', 'buje', 'brazo', 'direccion', 'estab'], mat: (g, n, m) => (n === 's_brazo' || (g === 'estab') ? 'resalte' : n === 's_mangueta' ? 'mangRes' : m), op: (g, n) => (n === 's_brazo' ? { tinte: cl.brazo } : g === 'estab' ? { tinte: cl.estab } : n === 's_mangueta' ? { tinte: mz3([0.56, 0.57, 0.59], AZR, kM) } : {}) }); e.pon('s_cuna', 'negroMate', I);
  return camara(e, [[0, 0.98, -1.62, 0.66, 0.03, -0.66, 0.36, 25], [tMa + 0.1, 0.92, -1.42, 0.60, 0.05, -0.56, 0.27, 25], [tBa + 0.35, 1.02, -1.02, 0.66, 0.16, -0.44, 0.31, 25], [tMe + 0.25, 0.50, -1.38, 0.46, 0.02, -0.70, 0.31, 21], [D, 0.30, -1.36, 0.42, 0.0, -0.71, 0.32, 19]], u, { v0: 0.6, v1: 0.6 }); } });
defMat('mangRes', { type: 0, col: '#ffffff', rough: 0.30, metal: 0.9 });
// ───── carga lateral: las ruedas empujan hacia dentro, la carrocería se inclina y la geometría aguanta
const FCAR = P(86, 'manteniendo') - 0.10;
plano('cargas', FMAN, FCAR, { tres: (u, D) => { const e = estudio('claro', [0, 0, 0.4], 0.95, 1, { pos: { ao: 0.35 } }); const k = pe(u, 0.1, 0.95, cur.sal), al = 2.6 * k; const M = mm(T(0, 0.02 * k, 0), RX(al)); const s = 0.79 * Math.sin((al * Math.PI) / 180);
  ejeSusp(e, 'del', { m: M, dz: [s, -s], sin: ['conducto'] }); for (const [y, f] of [[-0.79, 1.0], [0.79, 0.55]]) flecha(e, [-0.02, y - 0.62 * f - 0.14, 0.022], [-0.02, y - 0.14, 0.022], 0.017 * (0.7 + 0.3 * f), 'fuerza', pe(u, 0.12, 0.8, cur.sal));
  return camara(e, [[0, -3.6, -0.35, 0.50, 0, -0.10, 0.42, 27], [D, -3.45, -0.05, 0.46, 0, -0.10, 0.42, 27]], u, { v0: 0.6, v1: 0.6 }); } });
// ───── caída (de frente) y convergencia (desde arriba), con la rueda subiendo y bajando
const tCo = P(86, 'convergencia') - FCAR;
plano('geometria', FCAR, V(87) - 0.12, { cola: 0.8, tres: (u, D) => { const e = estudio('claro', [0, -0.75, 0.4], 0.7, 1, { pos: { ao: 0.25 }, suelo: { ...PLATO.claro.suelo, z: -0.16 } }); const dz = 0.040 - 0.075 * Math.cos((u / 1.75) * Math.PI); const c = esquina(e, { lado: 'I', dz, sin: ['conducto'] }); e.pon('s_cuna', 'negroMate', I); const E_ = matLado('del', 'I'); const w = (p) => ap(mm(E_, c.M), p); const q = pe(u, tCo - 0.75, tCo + 0.25, cur.es);
  const x = -0.42, ar = pe(u, 0.15, 0.7, cur.sal) * (1 - pe(u, tCo - 0.7, tCo - 0.35)); if (ar > 0.02) { e.tubo([w([W0[0] + x, W0[1], W0[2] - 0.46 * ar]), w([W0[0] + x, W0[1], W0[2] + 0.46 * ar])], 0.0040, 'trazo', I, { seg: 14, emis: 1 }); }
  const ac = pe(u, tCo - 0.1, tCo + 0.5, cur.sal); if (ac > 0.02) e.tubo([w([W0[0] - 0.62 * ac, W0[1], W0[2] + 0.38]), w([W0[0] + 0.62 * ac, W0[1], W0[2] + 0.38])], 0.0040, 'trazo', I, { seg: 14, emis: 1 });
  return camara(e, [[0, -2.75, -0.92, 0.42, 0, -0.66, 0.38, 24], [tCo - 0.75, -2.7, -0.80, 0.40, 0, -0.68, 0.38, 24], [tCo + 0.25, -0.55, -0.62, 3.0, 0.02, -0.62, 0.35, 25], [D, -0.50, -0.62, 3.0, 0.02, -0.62, 0.35, 24]], u, { v0: 0.6, v1: 0.6 }); } });
