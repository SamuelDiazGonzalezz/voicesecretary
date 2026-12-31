import { Escena, PLATO, luces, I, T } from '../../src/motor3.js'; import { raptor } from '../../src/conjunto.js'; import { mecanica } from '../../src/mecanica.js'; import { cabina } from '../../src/cabina.js';
const E = (c = [1.5, 0, 0.7], k = 1, p = 'claro') => new Escena({ plato: PLATO[p], luz: luces(c, 2.6, k), pos: { ao: 0.45 } });
export const ch = () => { const e = E(); raptor(e, { sin: ['piel', 'exterior'] }); mecanica(e, { th: 30, w: 20 }); return e.camara([-4.2, -3.6, 2.6], [1.5, 0, 0.75], 32); };
export const ch2 = () => { const e = E(); raptor(e, { sin: ['piel', 'exterior'] }); mecanica(e, { th: 30, w: 20 }); return e.camara([6.4, 3.8, 2.8], [1.6, 0, 0.75], 32); };
export const alto = () => { const e = E(); raptor(e, { sin: ['piel', 'exterior'] }); mecanica(e, { th: 30, w: 20 }); return e.camara([1.55, -0.01, 7.6], [1.55, 0, 0.5], 32); };
export const bajo = () => { const e = E(); raptor(e, { sin: ['piel', 'exterior'] }); mecanica(e, { th: 30, w: 20 }); return e.camara([-1.9, -0.5, 1.7], [0.45, 0.05, 0.62], 36); };
