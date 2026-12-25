// La suspensión: foto → 3D, cuatro McPherson, amortiguador en sección, recorrido, depósitos y topes, aterrizaje y geometría.
import { T, mm, I, S, RX, RY, RZ, ap, caja as luzCaja, defMat, MAT, PLATO, V as Ve, entre, suave, tramo } from '../motor3.js';
import { V, F, P, pausa } from '../linea.js'; import { sat, mez, pr, cur, pe, ida, via, camara, azar, rui } from '../curvas.js'; import { plano, estudio, CORTE, plan } from './base.js';
import { todo } from '../conjunto.js'; import { coche, rueda } from '../coche.js'; import { esquina, ejeSusp, cinematica, matLado, W0, B0, T0 } from '../suspension.js'; import { AZULC } from './p2.js';
// ───── la foto del paso de rueda se convierte en el modelo; la chapa pasa a rayos X y se ven los cuatro McPherson
const iFoto = V(76) + 1.2; export const FOTO = { ini: V(76) - 0.02, fin: V(76) + 2.3 };
const CAM0 = [-0.142, -5.0, 0.4137, -0.142, 0, 0.4137, 9.26];
plano('mcpherson', iFoto, V(78) - 0.12, { tres: (u, D) => { const e = estudio('claro', [1.1, 0, 0.5], 1.9, 1, { pos: { ao: 0.45 } }); const t77 = V(77) - iFoto; const b = pe(u, 1.3, 4.6, cur.es), ru = pe(u, 1.6, 3.0, cur.ent), x = mez(-0.9, 3.9, pe(u, 2.4, 5.0, cur.es)); const osc = pe(u, 3.6, 4.6); const dz = (eje, l) => mez(-0.09, 0, pe(u, 1.4, 3.6, cur.es)) + osc * 0.052 * Math.sin((eje === 'del' ? 5.1 : 4.6) * u + (l === 'I' ? 0 : 2.2) + (eje === 'del' ? 0 : 1.1)); const fuera = u < 1.6;
  e.region([plan([-1, 0, 0], [x, 0, 0])], CORTE); const cub = u < 5.0; const op = u > 2.4 ? pe(u, 2.4, 3.4) : 0;
  todo(e, { sin: ['interior', 'jaula', 'motor', 'refrig', 'escape', 'transmision', ...(cub ? [] : ['cuerpo', 'casco'])], dz, rueda: u * 40, op: (g) => (g === 'cuerpo' || g === 'casco' ? { corte: 1 } : {}), off: (g, s, eje) => (g === 'susp' && s === 'rueda' ? [0, 0, 0] : [0, 0, 0]), sinSusp: fuera ? [] : [] });
  if (op > 0.01) coche(e, { pintura: 'pielClara', vidrio: 'pielClara', ruedas: false, sin: ['interior'], op: { par: [0, 0, 0, op] }, sinPieza: ['c_bajos', 'c_pasos', 'c_tina'] });
  return camara(e, [[0, ...CAM0], [1.3, ...CAM0], [4.6, -2.3, -4.2, 1.5, 0.95, 0, 0.44, 25], [D, 0.2, -4.7, 2.3, 1.22, 0, 0.42, 26]], u, { v0: 0, v1: 0.6 }); } });
