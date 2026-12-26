// Volante, palanca, freno de mano y sensores
import { estudio } from '../../src/planos/base.js'; import { I, T, RX, RY, RZ, mm } from '../../src/motor3.js'; import '../../src/caja.js'; import '../../src/interior.js'; import '../../src/boxer.js'; import { volanteI, palancaI, frenoI, sensorRueda, sensorGiro, sensorPres, sensorMar, sensorG } from '../../src/mandos.js'; import { enMarco, FOTOS, resuelve } from '../camara-foto.mjs';
const es = (t = 'grafito', s = 0.25, c = [0, 0, 0]) => { const e = estudio(t, c, s, 1.15, { pos: { ao: 0.07 } }); e.suelo = null; return e; };
export const vol = (t) => { const e = es(); volanteI(e, RX(90), { leva: t }); e.camara([0.34, -0.78, 0.18], [0, 0.03, 0], 28); return e; };
export const volL = (t) => { const e = es(); volanteI(e, RX(90), { leva: t, matLeva: 'levaAm' }); e.camara([0.72, 0.05, 0.22], [0.02, 0.09, 0], 28); return e; };
export const pal = (t) => { const e = es('claro', 0.25, [0, 0, 0.15]); palancaI(e, T(-0.10, 0, 0), t); frenoI(e, T(0.06, 0.02, 0.05), 0); e.camara([0.02, 0.95, 0.35], [0.0, 0, 0.17], 28); return e; };
export const sen = (t) => { const e = es('grafito', 0.2); sensorRueda(e, T(-0.16, 0, 0), t * 20); sensorGiro(e, T(0.02, 0, 0), 10 + t * 10); sensorPres(e, T(0.10, -0.03, 0)); sensorMar(e, T(0.17, 0.03, 0)); sensorG(e, T(0.16, -0.05, 0)); e.camara([0.02, -0.40, 0.36], [0.02, 0, 0.01], 34); return e; };
export const FVOL = {"p": [-0.76524, -0.94167, -0.19386], "t": [-0.14656, -0.17017, -0.04547], "fov": 17.5, "sx": 0, "sy": 0, "roll": -9.5057};
export const volF = (t) => { const e = es('claro'); volanteI(e, RX(90), { leva: 0 }); e.camara(FVOL.p, FVOL.t, FVOL.fov, { roll: FVOL.roll }); return e; };
import { todo } from '../../src/conjunto.js';
const hab = (o = {}) => { const e = estudio('claro', [1.2, -0.1, 0.8], 1.0, 1, { pos: { ao: 0.35 } }); todo(e, { sin: ['motor', 'transmision', 'refrig', 'escape', 'suspension', 'agua'], sinCuerpo: ['capo', 'parF', 'parT', 'malet', 'puertaD', 'puertaI', 'lunas'], ...o }); return e; };
export const habA = () => { const e = hab({ sinInterior: ['asientoD'] }); e.camara([1.74, 0.42, 1.06], [1.05, -0.14, 0.60], 40); return e; };
export const habB = () => { const e = hab({ sinInterior: ['asientoD'] }); e.camara([1.55, 1.05, 0.92], [1.12, -0.12, 0.60], 30); return e; };
