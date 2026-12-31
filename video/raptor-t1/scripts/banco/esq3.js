import { Escena, PLATO, luces, T } from '../../src/motor3.js'; import { esquina } from '../../src/suspension.js';
const E = (c) => new Escena({ plato: PLATO.claro, luz: luces(c, 1.2, 1), pos: { ao: 0.6 } });
export const izq = () => { const e = E([0, -0.7, 0.7]); esquina(e, { sin: ['rueda'] }); return e.camara([1.15, -1.75, 1.05], [0.10, -0.62, 0.86], 22); };
export const der = () => { const e = E([0, 0.7, 0.7]); esquina(e, { sin: ['rueda'], lado: 'D' }); return e.camara([1.15, 1.75, 1.05], [0.10, 0.62, 0.86], 22); };
