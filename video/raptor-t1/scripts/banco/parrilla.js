import { Escena, PLATO, luces } from '../../src/motor3.js'; import { coche } from '../../src/coche.js';
const E = (c = [-0.6, 0, 0.9], k = 1) => new Escena({ plato: PLATO.claro, luz: luces(c, 1.6, k), pos: { ao: 0.6 } });
export const fre = () => { const e = E(); coche(e, {}); return e.camara([-3.4, 0, 0.98], [-0.6, 0, 0.88], 26); };
export const cer = () => { const e = E(); coche(e, {}); return e.camara([-1.75, -0.95, 0.98], [-0.6, -0.36, 0.87], 26); };
export const cub = () => { const e = E(); coche(e, {}); return e.camara([-2.1, -0.35, 0.62], [-0.6, 0, 0.56], 24); };
export const env = () => { const e = E([-0.6, -0.2, 0.9], 1); coche(e, {}); return e.camara([-2.35, -1.0, 1.02], [-0.55, -0.10, 0.80], 27); };
