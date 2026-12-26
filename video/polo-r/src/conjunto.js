// Coche completo por dentro y por fuera: cada grupo se puede apartar, hacer transparente o esconder. Metros, ejes del coche.
import { defMat, V, I, mm, T, RX, RY, RZ, S, ap, entre, suave, doblado } from './motor3.js';
import { carroceria, rueda, EJE } from './coche.js';
import { motor } from './propulsor.js';
import { caja, estado, conico, embragueFM, semieje, arbolLong, diferencial, DIF, RCON } from './transmision.js';
import { ejeSusp, cinematica, matLado } from './suspension.js';
import { jaula } from './jaula.js';
import { interior } from './interior.js';
defMat('manguito', { type: 0, col: '#141517', rough: 0.48, spec: 0.8 }); defMat('manguitoA', { type: 0, col: '#1c4f9c', rough: 0.42, spec: 0.8, coat: 0.3, coatR: 0.2 });
defMat('aluTubo', { type: 0, col: '#cfd2d5', rough: 0.20, metal: 1 }); defMat('nucleoAl', { type: 13, col: '#aeb2b6', rough: 0.40, metal: 1, scale: 1, axis: [0, 1, 0], col2: [0, 0, 1], par: [420, 110, 0, 0, 0, 0, 0, 0] });
defMat('piel', { type: 10, col: '#a9c0d6', rough: 0.1, metal: 0, par: [2.6, 0.012, 0.42, 0, 0, 0, 0, 0] }); // carrocería en rayos X
defMat('pielClara', { type: 10, col: '#51606f', rough: 0.1, metal: 0, par: [2.2, 0.03, 0.55, 0, 0, 0, 0, 0] });
export const MOTOR = T(-0.170, 0.200, 0.335), CAJA = mm(MOTOR, T(0, -0.219, 0));
export const DIFD = ap(CAJA, [DIF[0], -0.100, DIF[1]]), DIFT = [2.48, 0, 0.315], ZC = 0.300; // centros de los diferenciales y altura del árbol
const PTOX = DIFD[0] + 0.16;
// Mecánica completa. o.mot: grados del cigüeñal; o.s: estado de la caja; o.rueda: giro de rueda (°, positivo hacia delante); o.ab: embrague del freno de mano abierto 0..1; o.wT: giro del eje trasero si es distinto
export function transmision(e, o = {}) {
  const M0 = o.m ?? I, sin = new Set(o.sin ?? []), solo = o.solo ? new Set(o.solo) : null, ve = (g) => (solo ? solo.has(g) : !sin.has(g)), G = (g) => mm(M0, T(...(o.off?.(g) ?? [0, 0, 0]))), op = (g) => o.op?.(g) ?? {}; const w = o.rueda ?? 0, wT = o.wT ?? w, wp = -w * RCON, wpT = -wT * RCON;
  if (ve('caja')) { e.x_ = caja(e, o.s ?? estado(0), { m: mm(G('caja'), CAJA), sin: o.sinCaja, op: () => op('caja'), corte: o.corteCaja, mat: o.matCaja, difO: o.difD }); e.pon('g_pto', 'aluFund', mm(G('caja'), CAJA, T(DIF[0], 0, DIF[1])), op('caja')); }
  if (ve('arbol')) { arbolLong(e, [PTOX + 0.02, 0, DIFD[2]], [2.110, 0, DIFT[2]], wp, { m: G('arbol'), op: op('arbol'), mat: o.matArbol, resSop: o.resSop }); }
  if (ve('trasero')) { const m = mm(G('trasero'), T(...DIFT)); if (o.sinCarter !== true) e.pon('d_grupoT', o.matDifT ?? 'aluFundOsc', m, { ...op('trasero'), ...(o.corteT ? { corte: o.corteT } : {}) }); if (o.dentroT) { conico(e, -wpT, { m, dir: -1 }); diferencial(e, { m: mm(m, RX(90), RZ(wT)), ...(o.difT ?? {}) }); embragueFM(e, o.ab ?? 0, wp, wpT, { m: mm(m, T(-0.262, 0, 0)), corte: o.corteT }); } }
  if (ve('semiejes')) for (const eje of ['del', 'tras']) for (const lado of ['I', 'D']) { const s = lado === 'I' ? -1 : 1, L = matLado(eje, lado), c = o.cin?.(eje, lado) ?? cinematica(0, 0), b = ap(mm(L, c.M), [0, 0.660, 0.325]); const a = eje === 'del' ? [DIFD[0], DIFD[1] + s * 0.085, DIFD[2]] : [DIFT[0], s * 0.115, DIFT[2]]; semieje(e, a, b, -s * (eje === 'del' ? w : wT), { m: G('semiejes'), op: op('semiejes') }); } }
// Refrigeración: intercooler delante, radiador inclinado detrás, tubos de carga y manguitos
export const INTER = mm(T(-0.665, 0, 0.330)), RADI = mm(T(-0.520, 0.05, 0.480), RY(-32));
export function refrigeracion(e, o = {}) { const M0 = o.m ?? I, sin = new Set(o.sin ?? []), G = (g) => mm(M0, T(...(o.off?.(g) ?? [0, 0, 0]))), op = (g) => o.op?.(g) ?? {};
  if (!sin.has('inter')) { const m = mm(G('inter'), INTER); e.pon('k_inter', 'aluCep', m, op('inter')).pon('k_interAl', 'nucleoAl', m, op('inter')).pon('k_interDep', 'aluFund', m, op('inter')); }
  if (!sin.has('radia')) { const m = mm(G('radia'), RADI); e.pon('k_radia', 'aluCep', m, op('radia')).pon('k_radiaAl', 'nucleoAl', m, op('radia')).pon('k_radiaDep', 'aluFund', m, op('radia')); }
  if (!sin.has('vano')) vano(e, { m: G('vano'), op: op('vano') });
  if (!sin.has('tubos')) for (const t of TUBERIAS) { e.tubo(t.p, t.r, t.mat, G('tubos'), { seg: 28, ...op('tubos') }); for (const [i, s] of t.ab ?? []) { const a = t.p[i], b = t.p[i + (i < t.p.length - 1 ? 1 : -1)], d = V.norm(V.sub(b, a)), c = V.add(a, V.mul(d, s)); e.tubo([V.add(c, V.mul(d, -0.007)), V.add(c, V.mul(d, 0.007))], t.r + 0.0035, 'anodMorado', G('tubos'), { seg: 28, ...op('tubos') }); } } }
const CAJ = mm(T(-0.395, -0.385, 0.655), S(0.85)), VAS = T(0.100, 0.372, 0.752), DEC = T(-0.470, 0.300, 0.690);
const rs = ap(RADI, [0.058, 0.280, 0.118]), ri = ap(RADI, [0.058, -0.280, -0.118]), rsd = ap(RADI, [0.110, 0.280, 0.118]), rid = ap(RADI, [0.100, -0.280, -0.118]);
export const TUBERIAS = [
  { p: suave([[0.1448, 0.077, 0.664], [0.1448, 0.074, 0.735], [0.108, 0.006, 0.812], [-0.030, -0.082, 0.822], [-0.250, -0.150, 0.782], [-0.420, -0.222, 0.690], [-0.500, -0.300, 0.545], [-0.523, -0.318, 0.452], [-0.591, -0.318, 0.408]], 12), r: 0.029, mat: 'aluTubo', ab: [[0, 0.012], [58, 0], [-10, 0]].map(([i, q]) => [i < 0 ? 96 + i : i, q]), g: 'carga' },
  { p: suave([[-0.591, 0.318, 0.408], [-0.523, 0.318, 0.452], [-0.440, 0.322, 0.478], [-0.396, 0.250, 0.462], [-0.388, 0.080, 0.410], [-0.394, -0.050, 0.374], [-0.397, -0.098, 0.402], [-0.396, -0.096, 0.446]], 12), r: 0.028, mat: 'aluTubo', ab: [[12, 0], [82, 0]], g: 'carga' },
  { p: suave([[0.082, 0.014, 0.571], [0.082, -0.040, 0.572], [0.068, -0.098, 0.588], [0.018, -0.172, 0.632], [-0.062, -0.262, 0.676], [-0.148, -0.350, 0.682], [-0.204, -0.385, 0.664], [-0.238, -0.385, 0.6585]], 12), r: 0.036, mat: 'carbono', ab: [[6, 0], [80, 0]], g: 'aire' },
  { p: suave([rs, rsd, [-0.430, 0.385, 0.700], [-0.250, 0.480, 0.760], [-0.040, 0.500, 0.775], [0.040, 0.452, 0.740], [0.062, 0.415, 0.708]], 12), r: 0.0185, mat: 'manguito', ab: [[3, 0], [68, 0]], g: 'agua' },
  { p: suave([ri, rid, [-0.360, -0.170, 0.300], [-0.345, -0.030, 0.262], [-0.325, 0.060, 0.310]], 10), r: 0.0185, mat: 'manguito', g: 'agua' },
  { p: suave([[0.050, 0.352, 0.774], [0.000, 0.352, 0.790], [-0.120, 0.446, 0.790], [-0.300, 0.424, 0.752], [-0.420, 0.330, 0.735], [-0.436, 0.300, 0.704]], 10), r: 0.0075, mat: 'malla', g: 'agua' },
  { p: suave([[0.060, 0.410, 0.774], [0.010, 0.452, 0.792], [-0.160, 0.492, 0.770], [-0.330, 0.455, 0.640], [-0.390, 0.380, 0.520], [-0.380, 0.330, 0.420]], 10), r: 0.0075, mat: 'malla', g: 'agua' },
  { p: suave([[-0.496, 0.279, 0.668], [-0.470, 0.180, 0.640], [-0.440, 0.060, 0.610], [-0.330, 0.020, 0.560]], 10), r: 0.0075, mat: 'malla', g: 'agua' },
];
export function vano(e, o = {}) { const M0 = o.m ?? I, op = o.op ?? {}; e.pon('a_airbox', 'carbono', mm(M0, CAJ), op).pon('a_vaso', 'aluCep', mm(M0, VAS, RZ(200)), op).pon('a_vasoTapa', 'rojo', mm(M0, VAS, RZ(150)), op).pon('a_decant', 'aluMec', mm(M0, DEC, RZ(-20)), op); }
export function escapeCoche(e, o = {}) { const p = suave([[0.150, 0.150, 0.420], [0.250, 0.130, 0.330], [0.420, 0.060, 0.235], [0.700, 0.055, 0.205], [1.300, 0.055, 0.205], [1.900, 0.060, 0.205], [2.150, 0.180, 0.225], [2.420, 0.330, 0.250], [2.700, 0.300, 0.265], [3.020, 0.200, 0.268]], 10); e.tubo(p, 0.036, 'titanio', o.m ?? I, { seg: 28, ...(o.op ?? {}) }); e.tubo([[1.15, 0.055, 0.205], [1.17, 0.055, 0.205], [1.55, 0.055, 0.205], [1.57, 0.055, 0.205]], 0.052, 'titanio', o.m ?? I, { seg: 32, rr: [0.7, 1, 1, 0.7], ...(o.op ?? {}) }); }
// Todo el coche. o.sin: grupos ocultos (cuerpo, casco, jaula, interior, motor, transmision, suspension, refrig, escape); o.off(g, sub); o.op(g, sub)
export function todo(e, o = {}) {
  const sin = new Set(o.sin ?? []), M0 = o.m ?? I, of = (g) => (s) => o.off?.(g, s) ?? [0, 0, 0], op = (g) => (s) => o.op?.(g, s) ?? {}, gm = (g) => mm(M0, T(...(o.off?.(g, null) ?? [0, 0, 0]))); const w = o.rueda ?? 0, dz = o.dz ?? 0;
  if (!sin.has('cuerpo')) carroceria(e, { m: M0, off: of('cuerpo'), sin: [...(o.sinCuerpo ?? []), 'interior'], pintura: o.pintura, vidrio: o.vidrio, sinPieza: o.sinPieza, op: o.op?.('cuerpo', null), luz: o.luz, gir: o.gir });
  if (!sin.has('casco')) e.pon(o.malaCasco ?? 'b_tina', o.matCasco ?? 'blancoCoche', gm('casco'), op('casco')(null));
  if (!sin.has('jaula')) jaula(e, { m: gm('jaula'), mat: o.matJaula ?? 'tuboBlanco', op: op('jaula')(null), seg: 18 });
  if (!sin.has('interior')) interior(e, { m: M0, off: of('interior'), op: op('interior'), sin: o.sinInterior, vira: (o.vira ?? 0) * 9, fm: o.fm, ...(o.int ?? {}) });
  if (!sin.has('motor')) motor(e, o.mot ?? 0, { m: mm(gm('motor'), MOTOR), off: of('motorP'), op: () => op('motor')(null), sin: o.sinMotor, tubo: 'bajante', turbo: o.turbo ?? 0, mat: o.matMotor });
  const cin = (eje, lado) => cinematica(typeof dz === 'function' ? dz(eje, lado) : dz, eje === 'del' ? (o.vira ?? 0) * (lado === 'I' ? -1 : 1) : 0);
  if (!sin.has('transmision')) transmision(e, { m: M0, off: of('transmision'), op: op('transmision'), sin: o.sinTrans, rueda: w, wT: o.wT, s: o.s, cin, matArbol: o.matArbol, matCaja: o.matCaja, matDifT: o.matDifT, sinCaja: o.sinCaja, dentroT: o.dentroT, ab: o.ab, sinCarter: o.sinCarter, difD: o.difD, difT: o.difT, resSop: o.resSop });
  if (!sin.has('suspension')) for (const eje of ['del', 'tras']) ejeSusp(e, eje, { m: M0, dz: ['I', 'D'].map((l) => (typeof dz === 'function' ? dz(eje, l) : dz)), vira: o.vira ?? 0, gira: w, tierra: o.tierra, off: (s, n) => o.off?.('susp', s, eje) ?? [0, 0, 0], op: (s) => o.op?.('susp', s, eje) ?? {}, sin: o.sinSusp ?? [] });
  if (!sin.has('refrig')) refrigeracion(e, { m: M0, off: of('refrig'), op: op('refrig'), sin: o.sinRefrig });
  if (!sin.has('escape')) escapeCoche(e, { m: gm('escape'), op: op('escape')(null) }); }
