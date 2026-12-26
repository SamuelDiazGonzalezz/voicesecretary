// Vano motor con el capó abierto, para compararlo con la fotografía
import { estudio } from '../../src/planos/base.js'; import { todo } from '../../src/conjunto.js';
const v = (p, q, f, roll = 0) => (t) => { const e = estudio('claro', [-0.4, 0, 0.5], 1.3, 1, { pos: { ao: 0.4 } }); todo(e, { tierra: true, matCasco: 'azulVano', sin: ['interior', 'jaula', 'agua'], sinCuerpo: ['capo', 'lunas'] }); e.camara(p, q, f, { roll }); return e; };
export const foto = v([-1.50, 0.86, 1.72], [-0.34, -0.10, 0.62], 34, -9); export const alto = v([-1.05, 0.05, 2.6], [-0.30, 0, 0.6], 30); export const cerca = v([-1.35, 0.55, 1.25], [-0.55, -0.05, 0.62], 30); export const izq = v([-1.2, -1.0, 1.5], [-0.42, 0, 0.62], 32);
