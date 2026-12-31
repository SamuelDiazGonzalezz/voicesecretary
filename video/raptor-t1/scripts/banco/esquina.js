import { Escena, PLATO, luces, T } from '../../src/motor3.js'; import { esquina, EST, cinematica } from '../../src/suspension.js'; import { jaula } from '../../src/jaula.js';
const E = (c = [0, -0.7, 0.6]) => new Escena({ plato: PLATO.claro, luz: luces(c, 1.4, 1), pos: { ao: 0.6 } });
export const sinR = () => { const e = E(); esquina(e, { sin: ['rueda'] }); jaula(e, { solo: (q) => q.pts[0][0] < 0.7 && q.pts.at(-1)[0] < 0.7, cordones: true }); return e.camara([-1.6, -2.2, 1.15], [0.05, -0.62, 0.66], 30); };
export const conR = () => { const e = E(); esquina(e, { vira: 18 }); return e.camara([-1.7, -2.4, 1.1], [0.05, -0.75, 0.62], 30); };
export const baja = () => { const e = E(); esquina(e, { sin: ['rueda'], dz: -0.19 }); return e.camara([-2.6, -0.65, 0.75], [0.05, -0.65, 0.65], 28); };
export const sube = () => { const e = E(); esquina(e, { sin: ['rueda'], dz: 0.16 }); return e.camara([-2.6, -0.65, 0.75], [0.05, -0.65, 0.65], 28); };
