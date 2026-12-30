// El motor: capó, bloque XU, cilindrada, distribución por correa, compresión, inclinación hacia atrás, eje de guiñada y brida de admisión.
import { T, mm, I, S, RX, RY, RZ, ap, defMat, V as Ve, suave } from '../motor3.js';
import { P, F, PAUSAS } from '../linea.js'; import { sat, mez, pr, cur, pe, camara, azar } from '../curvas.js'; import { plano, estudio, CORTE, plan, medio, lado } from './base.js'; import { hilos, ruedasX } from './comun.js';
import { motor, turbo, EM, TURBO, RC, LB, yCil, zBulon, ENC, DIR } from '../propulsor.js'; import { todo, MOTOR, INCL } from '../conjunto.js';
export const abreCapo = (k) => mm(T(0.235, 0, 0.935), RY(52 * k), T(-0.235, 0, -0.935)); // gira sobre su borde trasero
defMat('gasC', { type: 10, col: '#ff3a35', rough: 0.1, par: [1.0, 0.38, 0.92, 0, 0, 0, 0, 0] });
export const ES = S(EM), SU = mm(T(0, 0, 0.190), ES); // el motor apoyado en el suelo del estudio

// ───── el capó se abre y la cámara baja al vano, hasta el encuadre de la fotografía
export const V0 = P('Bajo el capó') - 0.16, V1 = P('de aluminio de cuatro') - 0.10;
plano('capo', V0, V1, { cola: 0.5, tres: (u, D) => { const e = estudio('claro', [-0.1, 0, 0.6], 1.6, 1, { pos: { ao: 0.6 } }); const k = pe(u, 0.15, 1.45, cur.es); todo(e, { tierra: true, sin: ['escape'], girP: (g) => (g === 'capo' ? abreCapo(k) : I), th: 40 + u * 120, turbo: u * 500 }); return camara(e, [[0, -2.75, 0.55, 1.75, -0.25, 0.02, 0.66, 32], [D + 0.4, -1.28, 0.44, 1.52, -0.22, 0.06, 0.72, 40]], u, { v0: 0.6, v1: 0.3 }); } });

// ───── el motor se monta: del cigüeñal hacia fuera
const PASOS = { bloque: 0.15, camisas: 0.15, pistones: 0.0, ciguenal: 0.0, volante: 0.30, carter: 0.45, culata: 0.60, valvulas: 0.60, arbolA: 0.70, arbolE: 0.70, bujias: 0.75, bobinas: 0.80, tapa: 1.0, correa: 0.85, dorso: 0.85, tapaCor: 1.25, polea: 1.25, colecA: 1.15, inyeccion: 1.10, mariposa: 1.30, regul: 1.35, captadores: 1.35, cajaC: 1.40, colector: 1.10, turbo: 1.35, accesorios: 1.35 };
const SEP = { volante: [0, -0.34, 0], carter: [0, 0, -0.22], culata: [0, 0, 0.26], valvulas: [0, 0, 0.34], arbolA: [0, 0, 0.46], arbolE: [0, 0, 0.46], bujias: [0, 0, 0.52], bobinas: [0, 0, 0.60], tapa: [0, 0, 0.62], correa: [0, 0.26, 0], dorso: [0, 0.18, 0], tapaCor: [0, 0.42, 0], polea: [0, 0.48, 0], colecA: [-0.36, 0, 0.10], inyeccion: [-0.26, 0, 0.18], mariposa: [-0.36, 0.20, 0.10], regul: [-0.36, 0.16, 0.14], captadores: [-0.10, 0, 0.72], cajaC: [-0.44, 0, 0.24], colector: [0.34, 0, -0.02], turbo: [0.52, 0, -0.06], accesorios: [-0.42, 0, 0.10] };
plano('bloque', V1, P('con una cilindrada') - 0.06, { tres: (u, D) => { const e = estudio('grafito', [0, 0, 0.3], 0.8, 1.05, { pos: { ao: 0.22 } }); const off = (g, n) => { if (g === 'mazos') return n === 'tapa' ? [0, 0, 0] : off('cajaC'); const d = SEP[g]; if (!d) return [0, 0, 0]; const t = (PASOS[g] ?? 0) * 0.72; return Ve.mul(d, 1 - pe(u, t, t + 1.35, cur.sal)); }; motor(e, 30 + u * 150, { m: SU, off, turbo: u * 300, sin: ['cables', 'dorso'], mazo: pe(u, 1.85, 3.0, cur.es) }); return camara(e, [[0, -1.62, -0.98, 1.05, 0, 0, 0.37, 31], [D, -1.20, 0.68, 0.80, -0.03, 0.0, 0.33, 25.5]], u, { v0: 0.7, v1: 0.5 }); } });

// ───── cilindrada: el motor de cristal y los cuatro volúmenes que barren los pistones
const VID = ['bloque', 'culata', 'tapa', 'camisas', 'carter']; export const VOL = (u) => [0, 1, 2, 3].map((i) => pe(u, 0.25 + i * 0.38, 0.95 + i * 0.38, cur.sal)); const COR = 0.0335; // del bulón a la cabeza del pistón
plano('cilindrada', P('con una cilindrada') - 0.06, P('culata de dieciséis') - 0.08, { tres: (u, D) => { const e = estudio('grafito', [0, 0, 0.3], 0.8, 1, { pos: { ao: 0.2 } }); const th = 60 + u * 52, v = VOL(u); motor(e, th, { m: SU, solo: VID, mat: () => 'vidrioMot', op: () => ({ maxCapas: 22 }) }); motor(e, th, { m: SU, solo: ['ciguenal', 'pistones', 'volante'] });
  for (let i = 0; i < 4; i++) { const z0 = zBulon(i, th) + COR, z1 = RC + LB + COR + 0.0015, a = z1 - (z1 - z0) * v[i], h = Math.max(0.0006, z1 - a); if (v[i] > 0.01) e.pon('u_cilindro', 'gasC', mm(SU, T(0, yCil(i), a + h / 2), S(0.0413, 0.0413, h)), { par: [0, 0, 0, 1.2 * v[i]], maxCapas: 22 }); }
  return camara(e, [[0, -1.30, 0.62, 0.86, 0, 0, 0.345, 26], [D, -1.42, -0.30, 0.74, 0, 0, 0.345, 25.5]], u, { v0: 0.4, v1: 0.5, sx: -0.27 }); } });

// ───── dieciséis válvulas, dos árboles y la correa: la cámara sube por la correa y recorre la culata
plano('valvulas', P('culata de dieciséis') - 0.08, P('relación de compresión') - 0.20, { tres: (u, D) => { const e = estudio('claro', [0, 0.05, 0.45], 0.7, 1, { pos: { ao: 0.12 } }); const th = 30 + u * 300; motor(e, th, { m: SU, sin: ['cables', 'tapa', 'tapaCor', 'dorso', 'captadores', 'cajaC', 'mazos', 'bobinas', 'colecA', 'mariposa', 'regul', 'turbo', 'accesorios', 'inyeccion', 'culata', 'bujias', 'colector', 'polea'], corte: 0 }); return camara(e, [[0, -0.34, 0.92, 0.94, 0, 0.12, 0.415, 27], [1.9, 0.30, 0.86, 0.84, 0, 0.13, 0.445, 26], [D, 0.62, 0.42, 1.12, 0, 0.0, 0.465, 24]], u, { v0: 0.5, v1: 0.5 }); } });

// ───── relación de compresión: un cilindro en sección, el gas pasa de 8,5 volúmenes a uno
export const TH_C = (u) => 180 + 180 * pe(u, 0.75, 2.9, cur.su); // del punto muerto inferior al superior

plano('compresion', P('relación de compresión') - 0.20, P('Una particularidad') - 0.10, { tres: (u, D) => { const e = estudio('grafito', [0, 0, 0.42], 0.5, 1.05, { pos: { ao: 0.10 } }); const i = 0, y = yCil(i), th = TH_C(u) + ENC[i]; e.region([plan([0, 1, 0], ap(SU, [0, y, 0]))], CORTE); motor(e, th, { m: SU, corte: 1, cortaPiston: false, corta: () => true, solo: ['bloque', 'camisas', 'culata'], cil: [i] }); motor(e, th, { m: SU, solo: ['pistones', 'valvulas', 'arbolA', 'arbolE', 'bujias'], cil: [i] }); motor(e, th, { m: SU, solo: ['ciguenal'] });
  const z0 = zBulon(i, th) + COR, z1 = RC + LB + COR + (2 * RC) / 7.5, k = pr(th - ENC[i], 180, 360); e.pon('u_cilindro', 'gasC', mm(SU, T(0, y, (z0 + z1) / 2), S(0.0408, 0.0408, z1 - z0)), { par: [0, 0, 0, 0.55 + 0.75 * k], maxCapas: 18 });
  return camara(e, [[0, -0.16, 1.16, 0.60, 0, y * EM, 0.395, 24], [D, 0.12, 1.02, 0.55, 0, y * EM, 0.405, 23]], u, { v0: 0.5, v1: 0.5, sx: -0.22 }); } });

// ───── inclinación hacia atrás: el motor pasa de vertical a su posición en el vano
export const IN0 = P('Una particularidad') - 0.10, GI = (u) => INCL * pe(u, 2.55, 4.35, cur.su); export const MOTI = (u) => mm(T(-0.205, 0.165, 0.320), RY(GI(u)), S(EM));
export const CGM = [-0.012, 0.0, 0.175]; // centro de masas del motor en sus propios ejes
plano('inclina', IN0, P('y desplazar masa') - 0.08, { tres: (u, D) => { const e = estudio('claro', [-0.1, 0, 0.5], 1.2, 1, { pos: { ao: 0.45 } }); todo(e, { todoCuerpo: 'pielClara', vidrio: 'pielClara', sin: ['casco', 'interior', 'jaula', 'motor', 'vano', 'escape', 'transmision', 'suspension'], sinPieza: ['c_bajos', 'c_fondoF', 'c_condCapo'], matPasos: 'pielClara' }); ruedasX(e, { mat: 'pielClara' }); motor(e, 40 + u * 120, { m: MOTI(u), sin: ['cables', 'dorso'], turbo: u * 400 }); return camara(e, [[0, -2.1, 3.2, 1.35, 0.05, 0, 0.52, 27], [2.4, -0.42, 2.55, 0.66, -0.14, 0.15, 0.51, 24], [D, -0.32, 2.35, 0.58, -0.14, 0.15, 0.51, 23]], u, { v0: 0.6, v1: 0.4, sx: 0.16 * pe(u, 0.6, 2.4), deriva: 0.0025 * (1 - pe(u, 1, 2.2)) }); } });

// ───── eje de guiñada: el coche gira sobre su vertical y el motor queda más cerca de ella
export const GUI = [1.08, 0]; export const YAW = (u) => 17 * Math.sin((u - 0.2) * 1.35);
plano('guinada', P('y desplazar masa') - 0.08, P('Como en todo') - 0.10, { tres: (u, D) => { const e = estudio('grafito', [0.9, 0, 0.5], 1.8, 1.05, { pos: { ao: 0.6 } }); const M = mm(T(GUI[0], 0, 0), RZ(YAW(u)), T(-GUI[0], 0, 0)); todo(e, { m: M, todoCuerpo: 'piel', vidrio: 'piel', sin: ['casco', 'interior', 'jaula', 'vano', 'escape'], sinPieza: ['c_bajos', 'c_fondoF', 'c_condCapo'], sinMotor: ['dorso'], sinTren: ['arbol', 'trasero', 'semiejes'], sinSusp: ['conducto', 'latig'], th: 40 + u * 120, vira: -YAW(u) * 0.8, gir: 0 }); return camara(e, [[0, -3.1, -3.0, 3.1, 0.85, 0, 0.42, 30], [D, -2.2, -3.6, 3.0, 0.85, 0, 0.42, 29]], u, { v0: 0.6, v1: 0.5 }); } });

// ───── brida de 34 mm: el turbo se abre por la mitad y el aire se acelera en la garganta
export const TB = mm(T(0.02, 0, 0.24), RY(-90)), BR0 = P('Como en todo') - 0.10; export const abreT = (u) => pe(u, 1.35, 2.7, cur.es);
// Radio de la vena de aire a lo largo del eje, igual que en la pieza (z hacia la boca, m)
const PV = [[0.034, 0.0238], [0.0385, 0.0236], [0.061, 0.0166], [0.066, 0.0166], [0.074, 0.0184], [0.088, 0.0262], [0.110, 0.043], [0.190, 0.085]]; export const RVE = (z) => { for (let i = 1; i < PV.length; i++) if (z <= PV[i][0]) return mez(PV[i - 1][1], PV[i][1], sat((z - PV[i - 1][0]) / (PV[i][0] - PV[i - 1][0]))); return PV.at(-1)[1]; };
export const HILOSB = Array.from({ length: 30 }, (_, i) => { const a = Math.PI * ((i + 0.5) / 30 + (azar(i) - 0.5) * 0.04), r0 = 0.26 + 0.70 * Math.sqrt(azar(i + 60)), l = []; for (let j = 0; j <= 60; j++) { const z = 0.190 - (j / 60) * 0.156, R = RVE(z); l.push([Math.cos(a) * r0 * R, Math.sin(a) * r0 * R * 0.96 + 0.0006, z, sat(1.12 - (R - 0.0166) / 0.022)]); } return l; });
plano('brida', BR0, P('fijando el techo') - 0.08, { tres: (u, D) => { const e = estudio('grafito', [0, 0, 0.26], 0.42, 1.05, { pos: { ao: 0.06 } }); const k = abreT(u); if (k > 0.001) e.region([plan([0, -1, 0], [0, mez(-0.131, 0, k), 0])], CORTE); turbo(e, u * 900, { m: TB, giraC: 205, corte: k > 0.001 ? 1 : 0, tubo: false });
  if (u > 2.4) hilos(e, HILOSB, u, { m: TB, r: 0.00085, vel: 2.2, per: 0.40, op: pe(u, 2.4, 3.3), emis: 1.2, punta: 0.10 });
  return camara(e, [[0, -0.52, -0.52, 0.42, 0.0, 0.0, 0.245, 26], [2.9, -0.16, -0.56, 0.33, -0.030, 0.0, 0.245, 25], [D, -0.075, -0.40, 0.285, -0.048, 0.0, 0.242, 22]], u, { v0: 0.6, v1: 0.4 }); } });
